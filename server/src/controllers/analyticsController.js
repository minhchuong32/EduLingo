const analyticsService = require("../services/analyticsService");
const httpStatus = require("http-status").status || require("http-status");

exports.getUserAnalytics = async (req, res) => {
  try {
    const userId = req.user.id;
    const analytics = await analyticsService.getUserAnalytics(userId);
    res.status(httpStatus.OK).json(analytics);
  } catch (error) {
    res.status(httpStatus.INTERNAL_SERVER_ERROR).json({ message: error.message });
  }
};

exports.getTeacherAnalytics = async (req, res) => {
  try {
    const teacherId = req.user.id;
    const analytics = await analyticsService.getTeacherAnalytics(teacherId);
    res.status(httpStatus.OK).json(analytics);
  } catch (error) {
    res.status(httpStatus.INTERNAL_SERVER_ERROR).json({ message: error.message });
  }
};

exports.getAdminAnalytics = async (req, res) => {
  try {
    const analytics = await analyticsService.getAdminAnalytics();
    res.status(httpStatus.OK).json(analytics);
  } catch (error) {
    res.status(httpStatus.INTERNAL_SERVER_ERROR).json({ message: error.message });
  }
};

