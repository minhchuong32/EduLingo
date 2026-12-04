const httpStatus = require("http-status").status;
const analyticsService = require("../services/analyticsService");
const Course = require("../models/Course");
const Order = require("../models/Order");
const Enrollment = require("../models/Enrollment");
const mongoose = require("mongoose");

/**
 * GET /api/v1/teacher/dashboard
 * Lấy tổng hợp analytics cho teacher dashboard
 */
const getDashboard = async (req, res) => {
  try {
    const teacherId = req.user.id;

    // Lấy analytics từ analyticsService
    const analytics = await analyticsService.getTeacherAnalytics(teacherId);

    // Lấy thêm các thông tin tổng hợp của teacher
    const [
      totalCourses,
      activeCourses,
      pendingCourses,
      draftCourses,
    ] = await Promise.all([
      Course.countDocuments({ teacherId }),
      Course.countDocuments({ teacherId, status: "published" }),
      Course.countDocuments({ teacherId, status: "pending" }),
      Course.countDocuments({ teacherId, status: "draft" }),
    ]);

    // Tổng số học viên unique
    const courseIds = await Course.find({ teacherId }).distinct("_id");
    const totalStudents = await Enrollment.countDocuments({
      courseId: { $in: courseIds },
      status: "active",
    });

    // Tính doanh thu theo tháng (6 tháng gần nhất)
    const now = new Date();
    const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1);
    const monthlyRevenue = await Order.aggregate([
      {
        $match: {
          courseId: { $in: courseIds },
          status: "paid",
          createdAt: { $gte: sixMonthsAgo },
        },
      },
      {
        $group: {
          _id: {
            year: { $year: "$createdAt" },
            month: { $month: "$createdAt" },
          },
          revenue: { $sum: "$finalPrice" },
          orders: { $sum: 1 },
        },
      },
      { $sort: { "_id.year": 1, "_id.month": 1 } },
    ]);

    // Điền đủ 6 tháng kể cả tháng không có doanh thu
    const monthlyData = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const year = d.getFullYear();
      const month = d.getMonth() + 1;
      const found = monthlyRevenue.find(
        (r) => r._id.year === year && r._id.month === month
      );
      monthlyData.push({
        month: `T${month}`,
        year,
        revenue: found ? found.revenue : 0,
        orders: found ? found.orders : 0,
      });
    }

    // Phân bổ học viên theo từng khóa học (top 5)
    const studentsByCoursePipeline = await Enrollment.aggregate([
      { $match: { courseId: { $in: courseIds }, status: "active" } },
      { $group: { _id: "$courseId", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 5 },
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
          count: 1,
          title: "$courseInfo.title",
          status: "$courseInfo.status",
        },
      },
    ]);

    const maxStudents =
      studentsByCoursePipeline.length > 0 ? studentsByCoursePipeline[0].count : 1;
    const studentsByCourse = studentsByCoursePipeline.map((c) => ({
      courseId: c._id,
      title: c.title,
      count: c.count,
      percent: Math.round((c.count / maxStudents) * 100),
    }));

    // Doanh thu tháng này
    const thisMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const thisMonthRevenue = await Order.aggregate([
      {
        $match: {
          courseId: { $in: courseIds },
          status: "paid",
          createdAt: { $gte: thisMonthStart },
        },
      },
      { $group: { _id: null, total: { $sum: "$finalPrice" } } },
    ]);
    const currentMonthRevenue = thisMonthRevenue[0]?.total || 0;

    // Average rating
    const ratingAgg = await Course.aggregate([
      { $match: { teacherId: new mongoose.Types.ObjectId(teacherId), totalRatings: { $gt: 0 } } },
      {
        $group: {
          _id: null,
          avgRating: { $avg: "$averageRating" },
          totalRatings: { $sum: "$totalRatings" },
        },
      },
    ]);
    const avgRating = ratingAgg[0]?.avgRating
      ? parseFloat(ratingAgg[0].avgRating.toFixed(1))
      : 0;
    const totalRatings = ratingAgg[0]?.totalRatings || 0;

    // Lấy 5 reviews gần nhất thuộc các khóa học của giảng viên này
    const Review = require("../models/Review");
    const dbReviews = await Review.find({ courseId: { $in: courseIds } })
      .sort({ createdAt: -1 })
      .limit(5)
      .populate("userId", "username profile")
      .populate("courseId", "title");

    const formattedReviews = dbReviews.map((r) => {
      const studentName = r.userId?.profile?.fullName || r.userId?.username || "Học viên";
      const studentAvatar = r.userId?.profile?.avatarUrl && r.userId?.profile?.avatarUrl !== "default-avatar.png"
        ? r.userId.profile.avatarUrl
        : `https://ui-avatars.com/api/?name=${encodeURIComponent(studentName)}&background=064E3B&color=fff`;

      return {
        id: r._id,
        name: studentName,
        avatar: studentAvatar,
        rating: r.rating,
        time: r.createdAt,
        comment: r.comment || "Không để lại nhận xét.",
        courseTitle: r.courseId?.title || "Khóa học",
        teacherReply: r.teacherReply,
      };
    });

    // Lấy bài tập chờ chấm (isGraded: false)
    const QuizAttempt = require("../models/QuizAttempt");
    const totalPendingSubmissions = await QuizAttempt.countDocuments({
      courseId: { $in: courseIds },
      isGraded: false,
    });

    const pendingSubmissionsDb = await QuizAttempt.find({
      courseId: { $in: courseIds },
      isGraded: false,
    })
      .sort({ createdAt: 1 }) // Bài nộp cũ nhất lên trước
      .limit(5)
      .populate("userId", "username profile")
      .populate("lessonId", "title")
      .populate("courseId", "title");

    const pendingSubmissions = pendingSubmissionsDb.map((s) => {
      const studentName = s.userId?.profile?.fullName || s.userId?.username || "Học viên";
      const studentAvatar = s.userId?.profile?.avatarUrl && s.userId?.profile?.avatarUrl !== "default-avatar.png"
        ? s.userId.profile.avatarUrl
        : `https://ui-avatars.com/api/?name=${encodeURIComponent(studentName)}&background=f97316&color=fff`;

      return {
        id: s._id,
        name: studentName,
        avatar: studentAvatar,
        time: s.createdAt,
        lessonTitle: s.lessonId?.title || "Bài tập",
        courseTitle: s.courseId?.title || "Khóa học",
      };
    });

    return res.status(httpStatus.OK).json({
      overview: {
        currentMonthRevenue,
        totalStudents,
        avgRating,
        totalRatings,
        activeCourses,
        pendingCourses,
        draftCourses,
        totalCourses,
        totalPendingSubmissions,
      },
      monthlyRevenue: monthlyData,
      studentsByCourse,
      topCourses: analytics.topCourses || [],
      financials: analytics.financials || {},
      recentReviews: formattedReviews,
      pendingSubmissions,
    });
  } catch (error) {
    console.error("Teacher getDashboard error:", error);
    return res.status(httpStatus.INTERNAL_SERVER_ERROR).json({
      message: "Lỗi khi lấy dữ liệu dashboard.",
      error: error.message,
    });
  }
};

/**
 * GET /api/v1/teacher/courses
 * Lấy danh sách khóa học của teacher (có filter, phân trang)
 */
const getTeacherCourses = async (req, res) => {
  try {
    const teacherId = req.user.id;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;
    const search = req.query.search || "";
    const status = req.query.status || "all";

    const query = { teacherId };
    if (status !== "all") query.status = status;
    if (search) query.title = { $regex: search, $options: "i" };

    const [courses, total] = await Promise.all([
      Course.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Course.countDocuments(query),
    ]);

    // Gắn thêm số học viên cho từng khóa học
    const courseIds = courses.map((c) => c._id);
    const enrollmentCounts = await Enrollment.aggregate([
      { $match: { courseId: { $in: courseIds }, status: "active" } },
      { $group: { _id: "$courseId", count: { $sum: 1 } } },
    ]);
    const enrollmentMap = {};
    enrollmentCounts.forEach((e) => {
      enrollmentMap[e._id.toString()] = e.count;
    });

    // Gắn thêm doanh thu cho từng khóa học
    const revenueData = await Order.aggregate([
      { $match: { courseId: { $in: courseIds }, status: "paid" } },
      { $group: { _id: "$courseId", totalRevenue: { $sum: "$finalPrice" } } },
    ]);
    const revenueMap = {};
    revenueData.forEach((r) => {
      revenueMap[r._id.toString()] = r.totalRevenue;
    });

    const enrichedCourses = courses.map((c) => ({
      ...c,
      enrolledCount: enrollmentMap[c._id.toString()] || 0,
      totalRevenue: revenueMap[c._id.toString()] || 0,
    }));

    return res.status(httpStatus.OK).json({
      courses: enrichedCourses,
      pagination: {
        totalItems: total,
        totalPages: Math.ceil(total / limit),
        currentPage: page,
        limit,
      },
    });
  } catch (error) {
    console.error("Teacher getTeacherCourses error:", error);
    return res.status(httpStatus.INTERNAL_SERVER_ERROR).json({
      message: "Lỗi khi lấy danh sách khóa học.",
      error: error.message,
    });
  }
};

/**
 * GET /api/v1/teacher/courses/:id/students
 * Lấy danh sách học viên đăng ký khóa học
 */
const getCourseStudents = async (req, res) => {
  try {
    const teacherId = req.user.id;
    const courseId = req.params.id;

    // Xác thực khóa học có thuộc về teacher không
    const course = await Course.findOne({ _id: courseId, teacherId });
    if (!course) {
      return res.status(httpStatus.NOT_FOUND).json({ message: "Khóa học không tồn tại hoặc không có quyền truy cập." });
    }

    const enrollments = await Enrollment.find({ courseId })
      .populate("userId", "username email profile.fullName profile.avatarUrl")
      .sort({ createdAt: -1 })
      .lean();

    const students = enrollments.map(e => ({
      _id: e.userId?._id,
      username: e.userId?.username,
      email: e.userId?.email,
      fullName: e.userId?.profile?.fullName || "",
      avatarUrl: e.userId?.profile?.avatarUrl || "",
      progressPercent: e.progressPercent,
      enrolledAt: e.createdAt,
      status: e.status
    })).filter(s => s._id);

    return res.status(httpStatus.OK).json({ students });
  } catch (error) {
    console.error("Teacher getCourseStudents error:", error);
    return res.status(httpStatus.INTERNAL_SERVER_ERROR).json({
      message: "Lỗi khi lấy danh sách học viên.",
      error: error.message,
    });
  }
};

/**
 * GET /api/v1/teacher/submissions/pending
 * Lấy danh sách toàn bộ bài tập chờ chấm của giảng viên
 */
const getPendingSubmissionsList = async (req, res) => {
  try {
    const teacherId = req.user.id;
    const courseIds = await Course.find({ teacherId }).distinct("_id");
    const QuizAttempt = require("../models/QuizAttempt");
    const pendingSubmissionsDb = await QuizAttempt.find({
      courseId: { $in: courseIds },
      isGraded: false,
    })
      .sort({ createdAt: 1 })
      .populate("userId", "username profile email")
      .populate("lessonId", "title")
      .populate("courseId", "title");

    const pendingSubmissions = pendingSubmissionsDb.map((s) => {
      const studentName = s.userId?.profile?.fullName || s.userId?.username || "Học viên";
      const studentAvatar = s.userId?.profile?.avatarUrl && s.userId?.profile?.avatarUrl !== "default-avatar.png"
        ? s.userId.profile.avatarUrl
        : `https://ui-avatars.com/api/?name=${encodeURIComponent(studentName)}&background=f97316&color=fff`;

      return {
        id: s._id,
        name: studentName,
        email: s.userId?.email,
        avatar: studentAvatar,
        time: s.createdAt,
        lessonTitle: s.lessonId?.title || "Bài tập",
        courseTitle: s.courseId?.title || "Khóa học",
        lessonId: s.lessonId?._id,
        courseId: s.courseId?._id,
        answers: s.answers,
      };
    });

    return res.status(httpStatus.OK).json({ submissions: pendingSubmissions });
  } catch (error) {
    console.error("Teacher getPendingSubmissions error:", error);
    return res.status(httpStatus.INTERNAL_SERVER_ERROR).json({
      message: "Lỗi khi lấy danh sách bài tập chờ chấm.",
      error: error.message,
    });
  }
};

/**
 * GET /api/v1/teacher/reviews
 * Lấy toàn bộ đánh giá của học viên cho các khóa học của teacher
 */
const getTeacherReviewsList = async (req, res) => {
  try {
    const teacherId = req.user.id;
    const courseIds = await Course.find({ teacherId }).distinct("_id");
    const Review = require("../models/Review");

    const dbReviews = await Review.find({ courseId: { $in: courseIds } })
      .sort({ createdAt: -1 })
      .populate("userId", "username profile")
      .populate("courseId", "title");

    const formattedReviews = dbReviews.map((r) => {
      const studentName = r.userId?.profile?.fullName || r.userId?.username || "Học viên";
      const studentAvatar = r.userId?.profile?.avatarUrl && r.userId?.profile?.avatarUrl !== "default-avatar.png"
        ? r.userId.profile.avatarUrl
        : `https://ui-avatars.com/api/?name=${encodeURIComponent(studentName)}&background=064E3B&color=fff`;

      return {
        id: r._id,
        name: studentName,
        avatar: studentAvatar,
        rating: r.rating,
        time: r.createdAt,
        comment: r.comment || "Không để lại nhận xét.",
        courseTitle: r.courseId?.title || "Khóa học",
        courseId: r.courseId?._id,
        teacherReply: r.teacherReply || "",
      };
    });

    return res.status(httpStatus.OK).json({ reviews: formattedReviews });
  } catch (error) {
    console.error("Teacher getTeacherReviewsList error:", error);
    return res.status(httpStatus.INTERNAL_SERVER_ERROR).json({
      message: "Lỗi khi lấy danh sách đánh giá.",
      error: error.message,
    });
  }
};

/**
 * PUT /api/v1/teacher/reviews/:id/reply
 * Giáo viên trả lời một đánh giá
 */
const replyToReview = async (req, res) => {
  try {
    const teacherId = req.user.id;
    const reviewId = req.params.id;
    const { replyText } = req.body;

    const Review = require("../models/Review");
    const review = await Review.findById(reviewId).populate("courseId");

    if (!review) {
      return res.status(httpStatus.NOT_FOUND).json({ message: "Không tìm thấy đánh giá." });
    }

    // Kiểm tra quyền: khóa học của review này có phải của teacher này không
    if (review.courseId.teacherId.toString() !== teacherId) {
      return res.status(httpStatus.FORBIDDEN).json({ message: "Bạn không có quyền trả lời đánh giá này." });
    }

    review.teacherReply = replyText;
    await review.save();

    return res.status(httpStatus.OK).json({
      message: "Đã trả lời đánh giá.",
      review,
    });
  } catch (error) {
    console.error("Teacher replyToReview error:", error);
    return res.status(httpStatus.INTERNAL_SERVER_ERROR).json({
      message: "Lỗi khi trả lời đánh giá.",
      error: error.message,
    });
  }
};

module.exports = {
  getDashboard,
  getTeacherCourses,
  getCourseStudents,
  getPendingSubmissionsList,
  getTeacherReviewsList,
  replyToReview,
};
