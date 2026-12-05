const profileService = require("../services/profileService");
const httpStatus = require("http-status").status || require("http-status");
const UserStreak = require("../models/UserStreak");
const CardProgress = require("../models/CardProgress");
const User = require("../models/User");
const { StudySession } = require("../models/StudySession");
const mongoose = require("mongoose");

const buildProfileResponse = (user, streak, studyProgress) => ({
  userId: user._id,
  username: user.username,
  email: user.email,
  role: user.role,
  xp: user.xp || 0,
  profile: user.profile,
  streak: streak || {
    currentStreak: 0,
    longestStreak: 0,
    totalDaysStudied: 0,
    totalCardsAllTime: 0,
    studyHistory: []
  },
  studyProgress: studyProgress || {
    totalLearned: 0,
    totalMemorized: 0
  },
  createdAt: user.createdAt,
  updatedAt: user.updatedAt,
});

const getProfile = async (req, res) => {
  try {
    let user = await profileService.getUserProfile(req.user.id);

    // Auto-recalculate XP if it's 0 but they have historical study sessions
    if (!user.xp || user.xp === 0) {
      const stats = await StudySession.aggregate([
        { $match: { userId: new mongoose.Types.ObjectId(req.user.id), isCompleted: true } },
        {
          $group: {
            _id: null,
            totalCardsStudied: { $sum: "$cardsStudied" },
            totalCorrectAnswers: { $sum: "$correctAnswers" },
            totalNewCardsLearned: { $sum: "$newCardsLearned" }
          }
        }
      ]);

      if (stats && stats.length > 0) {
        const { totalCardsStudied, totalCorrectAnswers, totalNewCardsLearned } = stats[0];
        const calculatedXp = (totalCardsStudied * 5) + (totalCorrectAnswers * 10) + (totalNewCardsLearned * 10);
        if (calculatedXp > 0) {
          user = await User.findByIdAndUpdate(req.user.id, { xp: calculatedXp }, { new: true });
        }
      }
    }

    const streak = await UserStreak.findOne({ userId: req.user.id });
    const totalLearned = await CardProgress.countDocuments({
      userId: req.user.id,
      status: { $in: ["review", "memorized"] }
    });
    const totalMemorized = await CardProgress.countDocuments({
      userId: req.user.id,
      status: "memorized"
    });

    const studyProgress = { totalLearned, totalMemorized };
    const profileResponse = buildProfileResponse(user, streak, studyProgress);

    return res.status(httpStatus.OK).json({
      success: true,
      message: "Lấy thông tin profile thành công",
      data: profileResponse,
    });
  } catch (error) {
    if (error.message === "USER_NOT_FOUND") {
      return res.status(httpStatus.NOT_FOUND).json({ success: false, message: "Không tìm thấy người dùng.", data: null });
    }

    console.error(error);
    return res.status(httpStatus.INTERNAL_SERVER_ERROR).json({ success: false, message: "Lỗi server nội bộ.", data: null });
  }
};

const updateProfile = async (req, res) => {
  try {
    const user = await profileService.updateUserProfile(req.user.id, req.body);

    const streak = await UserStreak.findOne({ userId: req.user.id });
    const totalLearned = await CardProgress.countDocuments({
      userId: req.user.id,
      status: { $in: ["review", "memorized"] }
    });
    const totalMemorized = await CardProgress.countDocuments({
      userId: req.user.id,
      status: "memorized"
    });

    const studyProgress = { totalLearned, totalMemorized };

    return res.status(httpStatus.OK).json({
      success: true,
      message: "Cập nhật profile thành công",
      data: buildProfileResponse(user, streak, studyProgress),
    });
  } catch (error) {
    if (error.message === "USER_NOT_FOUND") {
      return res.status(httpStatus.NOT_FOUND).json({ success: false, message: "Không tìm thấy người dùng.", data: null });
    }

    if (error.message === "NO_PROFILE_DATA") {
      return res.status(httpStatus.BAD_REQUEST).json({
        success: false,
        message: "Vui lòng cung cấp ít nhất một trường để cập nhật.",
        data: null,
      });
    }

    console.error(error);
    return res.status(httpStatus.INTERNAL_SERVER_ERROR).json({ success: false, message: "Lỗi server nội bộ.", data: null });
  }
};

const userProfile = getProfile;
const adminProfile = getProfile;
const teacherProfile = getProfile;

module.exports = {
  userProfile,
  adminProfile,
  teacherProfile,
  updateProfile,
};
