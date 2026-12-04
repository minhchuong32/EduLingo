const httpStatus = require("http-status").status;
const reviewService = require("../services/reviewService");

const getCourseReviews = async (req, res) => {
  try {
    const { id } = req.params;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 5;

    const result = await reviewService.getCourseReviews(id, page, limit);

    return res.status(httpStatus.OK).json(result);
  } catch (error) {
    return res.status(httpStatus.INTERNAL_SERVER_ERROR).json({
      message: "Lỗi khi lấy danh sách đánh giá.",
      error: error.message,
    });
  }
};

const createOrUpdateReview = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    const { rating, comment } = req.body;

    if (!rating || rating < 1 || rating > 5) {
      return res.status(httpStatus.BAD_REQUEST).json({
        message: "Rating không hợp lệ (phải từ 1 đến 5).",
      });
    }

    // Lấy objectId thực sự nếu id không phải mongodb ObjectId hợp lệ thì sẽ fail ở populate/find
    const mongoose = require("mongoose");
    if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(httpStatus.BAD_REQUEST).json({ message: "ID khóa học không hợp lệ."});
    }

    const review = await reviewService.createOrUpdateReview(
      new mongoose.Types.ObjectId(id),
      new mongoose.Types.ObjectId(userId),
      rating,
      comment
    );

    return res.status(httpStatus.OK).json({
      message: "Đánh giá của bạn đã được ghi nhận thành công.",
      review,
    });
  } catch (error) {
    if (error.statusCode === 403) {
      return res.status(httpStatus.FORBIDDEN).json({
        message: error.message,
      });
    }
    return res.status(httpStatus.INTERNAL_SERVER_ERROR).json({
      message: "Lỗi khi gửi đánh giá.",
      error: error.message,
    });
  }
};

module.exports = {
  getCourseReviews,
  createOrUpdateReview,
};
