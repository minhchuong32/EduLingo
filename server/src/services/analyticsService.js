const UserStudyProgress = require("../models/UserStudyProgress");
const UserStreak = require("../models/UserStreak");
const { StudySession } = require("../models/StudySession");
const Course = require("../models/Course");
const Order = require("../models/Order");
const User = require("../models/User");
const CardProgress = require("../models/CardProgress");

exports.getUserAnalytics = async (userId) => {
  // Tổng hợp từ UserStudyProgress
  const totalLearned = await CardProgress.countDocuments({ userId, status: { $ne: 'new' } });
  const totalMemorized = await CardProgress.countDocuments({ userId, status: 'memorized' });

  // Streak và Heatmap
  const streak = await UserStreak.findOne({ userId });
  const currentStreak = streak ? streak.currentStreak : 0;
  const longestStreak = streak ? streak.longestStreak : 0;
  const totalDaysStudied = streak ? streak.totalDaysStudied : 0;
  const studyHistory = streak ? streak.studyHistory : [];

  // Tỷ lệ chính xác
  const sessions = await StudySession.find({ userId, isCompleted: true });
  let totalCardsStudied = 0;
  let totalCorrectAnswers = 0;
  sessions.forEach(s => {
    totalCardsStudied += s.cardsStudied || 0;
    totalCorrectAnswers += s.correctAnswers || 0;
  });

  const accuracy = totalCardsStudied > 0 ? ((totalCorrectAnswers / totalCardsStudied) * 100).toFixed(2) : 0;

  // Dự đoán trình độ đơn giản
  let estimatedLevel = "A1";
  if (totalLearned > 2000) estimatedLevel = "C1";
  else if (totalLearned > 1000) estimatedLevel = "B2";
  else if (totalLearned > 500) estimatedLevel = "B1";
  else if (totalLearned > 200) estimatedLevel = "A2";

  // Tìm thống kê của ngày hôm nay
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayEntry = studyHistory.find(h => {
    const hDate = new Date(h.date);
    hDate.setHours(0, 0, 0, 0);
    return hDate.getTime() === today.getTime();
  });
  const todayLearned = todayEntry ? (todayEntry.cardsStudied || 0) : 0;
  const todayRemembered = todayEntry ? (todayEntry.correctAnswers || 0) : 0;

  return {
    overview: {
      totalLearned,
      totalMemorized,
      currentStreak,
      longestStreak,
      totalDaysStudied,
      accuracy: parseFloat(accuracy),
      estimatedLevel,
      todayLearned,
      todayRemembered
    },
    studyHistory
  };
};

/**
 * Admin analytics with optional date-range filtering.
 * @param {string|null} startDate – ISO date string
 * @param {string|null} endDate   – ISO date string
 */
exports.getAdminAnalytics = async (startDate, endDate) => {
  const orderMatch = { status: "paid" };
  if (startDate || endDate) {
    orderMatch.paidAt = {};
    if (startDate) orderMatch.paidAt.$gte = new Date(startDate);
    if (endDate) orderMatch.paidAt.$lte = new Date(endDate);
  }

  const [financials, growth, topCourses, signUpTrend, revenueTrend, pendingInstructorApprovals] =
    await Promise.all([
      aggregateFinancials(orderMatch),
      getGrowthStats(),
      aggregateTopCourses(orderMatch),
      getSignUpTrend(startDate, endDate),
      getRevenueTrend(orderMatch),
      exports.getPendingInstructorApprovals(),
    ]);

  const MONTHLY_GOAL_TARGET = 50000000;
  const achieved = financials.totalGrossRevenue || 0;
  const monthlyGoal = {
    target: MONTHLY_GOAL_TARGET,
    achieved,
    percentage: Math.min(100, Math.round((achieved / MONTHLY_GOAL_TARGET) * 100)),
  };

  return {
    summary: {
      totalRevenue: financials.totalGrossRevenue,
      platformFee: financials.totalPlatformFee,
      teacherPayout: financials.totalTeacherRevenue,
      totalOrders: financials.totalOrders,
      totalUsers: growth.totalUsers,
      totalTeachers: growth.totalTeachers,
      totalCourses: growth.totalCourses,
      publishedCourses: growth.publishedCourses,
    },
    signUpTrend,
    revenueTrend,
    topCourses,
    pendingInstructorApprovals,
    monthlyGoal,
  };
};

exports.getTeacherAnalytics = async (teacherId) => {
  const courseIds = await Course.find({ teacherId }).distinct("_id");

  if (!courseIds || courseIds.length === 0) {
    return {
      financials: {
        totalOrders: 0,
        totalGrossRevenue: 0,
        totalPlatformFee: 0,
        totalTeacherRevenue: 0,
      },
      topCourses: [],
    };
  }

  const match = { courseId: { $in: courseIds }, status: "paid" };
  const [financials, topCourses] = await Promise.all([
    aggregateFinancials(match),
    aggregateTopCourses(match),
  ]);

  return {
    financials,
    topCourses,
  };
};

/**
 * Get list of teachers awaiting approval.
 */
exports.getPendingInstructorApprovals = async () => {
  return await User.find(
    { role: "teacher", "teacherProfile.isApproved": false },
    { password: 0, otp: 0 }
  ).sort({ createdAt: -1 }).lean();
};

/**
 * Approve a teacher account.
 */
exports.approveInstructor = async (userId) => {
  return await User.findByIdAndUpdate(
    userId,
    { "teacherProfile.isApproved": true },
    { new: true, select: "-password -otp" }
  );
};

/**
 * Revoke / reject a teacher account approval.
 */
exports.rejectInstructor = async (userId) => {
  return await User.findByIdAndUpdate(
    userId,
    { "teacherProfile.isApproved": false },
    { new: true, select: "-password -otp" }
  );
};

// ─── Private Helpers ────────────────────────────────────────────────────────

/**
 * Aggregate financial stats from Orders.
 */
const aggregateFinancials = async (matchCondition) => {
  const stats = await Order.aggregate([
    { $match: matchCondition },
    {
      $group: {
        _id: null,
        totalOrders: { $sum: 1 },
        totalGrossRevenue: { $sum: "$finalPrice" },
        totalPlatformFee: { $sum: "$platformFee" },
        totalTeacherRevenue: { $sum: "$teacherRevenue" },
      },
    },
  ]);

  const result = stats[0] || {
    totalOrders: 0,
    totalGrossRevenue: 0,
    totalPlatformFee: 0,
    totalTeacherRevenue: 0,
  };
  delete result._id;
  return result;
};

/**
 * Aggregate top N courses based on sales volume.
 */
const aggregateTopCourses = async (matchCondition, limit = 5) => {
  return await Order.aggregate([
    { $match: matchCondition },
    {
      $group: {
        _id: "$courseId",
        salesCount: { $sum: 1 },
        totalRevenue: { $sum: "$finalPrice" },
      },
    },
    { $sort: { salesCount: -1 } },
    { $limit: limit },
    {
      $lookup: {
        from: "courses",
        localField: "_id",
        foreignField: "_id",
        as: "courseInfo",
      },
    },
    { $unwind: "$courseInfo" },
    {
      $project: {
        _id: 1,
        salesCount: 1,
        totalRevenue: 1,
        title: "$courseInfo.title",
        price: "$courseInfo.price",
        thumbnailUrl: "$courseInfo.thumbnailUrl",
      },
    },
  ]);
};

/**
 * Get platform-wide user and course growth counts.
 */
const getGrowthStats = async () => {
  const [totalUsers, totalTeachers, totalCourses, publishedCourses] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ role: "teacher" }),
    Course.countDocuments(),
    Course.countDocuments({ status: "published" }),
  ]);
  return { totalUsers, totalTeachers, totalCourses, publishedCourses };
};

/**
 * Daily user registration trend within the optional date window.
 */
const getSignUpTrend = async (startDate, endDate) => {
  const match = {};
  if (startDate || endDate) {
    match.createdAt = {};
    if (startDate) match.createdAt.$gte = new Date(startDate);
    if (endDate) match.createdAt.$lte = new Date(endDate);
  }
  return await User.aggregate([
    { $match: match },
    {
      $group: {
        _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
        count: { $sum: 1 },
      },
    },
    { $sort: { _id: 1 } },
    { $project: { _id: 0, date: "$_id", count: 1 } },
  ]);
};

/**
 * Daily revenue trend — uses the already-built orderMatch so date range is consistent.
 */
const getRevenueTrend = async (orderMatch) => {
  return await Order.aggregate([
    { $match: orderMatch },
    {
      $group: {
        _id: { $dateToString: { format: "%Y-%m-%d", date: "$paidAt" } },
        revenue: { $sum: "$finalPrice" },
      },
    },
    { $sort: { _id: 1 } },
    { $project: { _id: 0, date: "$_id", revenue: 1 } },
  ]);
};
