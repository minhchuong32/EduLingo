const studySessionService = require("../services/studySessionService");
const httpStatus = require("http-status").status || require("http-status");

exports.startSession = async (req, res) => {
  try {
    const userId = req.user.id;
    const session = await studySessionService.startStudySession(userId, req.body);
    res.status(httpStatus.CREATED).json({
      message: "Bắt đầu phiên học thành công",
      session
    });
  } catch (error) {
    res.status(httpStatus.BAD_REQUEST).json({ message: error.message });
  }
};

exports.saveAnswer = async (req, res) => {
  try {
    const userId = req.user.id;
    const { sessionId } = req.params;
    const answer = await studySessionService.saveSessionAnswer(userId, sessionId, req.body);
    res.status(httpStatus.CREATED).json({
      message: "Lưu câu trả lời thành công",
      answer
    });
  } catch (error) {
    res.status(httpStatus.BAD_REQUEST).json({ message: error.message });
  }
};

exports.completeSession = async (req, res) => {
  try {
    const userId = req.user.id;
    const { sessionId } = req.params;
    const session = await studySessionService.completeStudySession(userId, sessionId);
    res.status(httpStatus.OK).json({
      message: "Hoàn thành phiên học thành công",
      session
    });
  } catch (error) {
    res.status(httpStatus.BAD_REQUEST).json({ message: error.message });
  }
};

exports.getDailyPlan = async (req, res) => {
  try {
    const userId = req.user.id;
    const { setId } = req.params;
    const plan = await studySessionService.getDailyPlan(userId, setId);
    res.status(httpStatus.OK).json(plan);
  } catch (error) {
    res.status(httpStatus.INTERNAL_SERVER_ERROR).json({ message: error.message });
  }
};

exports.getAllReviewCards = async (req, res) => {
  try {
    const userId = req.user.id;
    const cards = await studySessionService.getAllReviewCards(userId);
    res.status(httpStatus.OK).json({ cards });
  } catch (error) {
    res.status(httpStatus.INTERNAL_SERVER_ERROR).json({ message: error.message });
  }
};

exports.getCardsStudiedToday = async (req, res) => {
  try {
    const userId = req.user.id;
    const { setId } = req.params;
    const cards = await studySessionService.getCardsStudiedToday(userId, setId);
    res.status(httpStatus.OK).json({ cards });
  } catch (error) {
    res.status(httpStatus.INTERNAL_SERVER_ERROR).json({ message: error.message });
  }
};

exports.getLearningCards = async (req, res) => {
  try {
    const userId = req.user.id;
    const { setId } = req.params;
    const cards = await studySessionService.getLearningCards(userId, setId);
    res.status(httpStatus.OK).json({ cards });
  } catch (error) {
    res.status(httpStatus.INTERNAL_SERVER_ERROR).json({ message: error.message });
  }
};
