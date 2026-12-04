const Review = require("../models/Review");
const Course = require("../models/Course");
const Enrollment = require("../models/Enrollment");

const getCourseReviews = async (courseId, page = 1, limit = 5) => {
  try {
    const skip = (page - 1) * limit;

    const [reviews, totalItems] = await Promise.all([
      Review.find({ courseId })
        .populate("userId", "username")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Review.countDocuments({ courseId }),
    ]);

    return {
      reviews,
      pagination: {
        totalItems,
        totalPages: Math.ceil(totalItems / limit),
        currentPage: parseInt(page),
        limit: parseInt(limit),
      },
    };
  } catch (error) {
    console.log("Error in reviewService.getCourseReviews: ", error);
    throw error;
  }
};

const createOrUpdateReview = async (courseId, userId, rating, comment) => {
  try {
    // 1. Kiểm tra xem user có enrollment khóa học này không
    const enrollment = await Enrollment.findOne({
      courseId,
      userId,
      status: "active",
    });

    if (!enrollment) {
      const err = new Error("Chỉ học viên đã đăng ký khóa học mới được đánh giá.");
      err.statusCode = 403;
      throw err;
    }

    // 2. Tìm review cũ, nếu có thì update, chưa có thì tạo mới
    let review = await Review.findOne({ courseId, userId });
    if (review) {
      review.rating = rating;
      review.comment = comment;
      await review.save();
    } else {
      review = new Review({
        courseId,
        userId,
        rating,
        comment,
      });
      await review.save();
    }

    // 3. Tính toán lại averageRating và totalRatings cho khóa học
    const stats = await Review.aggregate([
      { $match: { courseId: courseId } },
      {
        $group: {
          _id: "$courseId",
          averageRating: { $avg: "$rating" },
          totalRatings: { $sum: 1 },
        },
      },
    ]);

    if (stats.length > 0) {
      // Làm tròn điểm đánh giá đến 1 chữ số thập phân
      const newAvg = Math.round(stats[0].averageRating * 10) / 10;
      const newTotal = stats[0].totalRatings;

      await Course.findByIdAndUpdate(courseId, {
        averageRating: newAvg,
        totalRatings: newTotal,
      });
    }

    // Trả về review với thông tin user (để frontend hiển thị ngay lập tức)
    await review.populate("userId", "username");
    return review;
  } catch (error) {
    console.log("Error in reviewService.createOrUpdateReview: ", error);
    throw error;
  }
};

module.exports = {
  getCourseReviews,
  createOrUpdateReview,
};
