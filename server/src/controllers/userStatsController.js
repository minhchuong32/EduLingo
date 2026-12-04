const userStatsService = require("../services/userStatsService");
const httpStatus = require("http-status").status || require("http-status");

/**
 * Ghi nhận hành động học tập, cộng XP và cập nhật streak của user
 */
const completeLearningAction = async (req, res) => {
  try {
    const userId = req.user.id;
    const { actionType, actionId, xp, metadata } = req.body;

    const result = await userStatsService.updateUserXpAndStreak(userId, {
      actionType,
      actionId,
      xp,
      metadata,
    });

    return res.status(200).json({
      message: "Ghi nhận hành động học tập thành công.",
      data: result,
    });
  } catch (error) {
    console.error("Error in completeLearningAction controller:", error);
    return res.status(500).json({
      message: "Lỗi hệ thống khi ghi nhận hành động học tập.",
      error: error.message,
    });
  }
};

module.exports = {
  completeLearningAction,
};
