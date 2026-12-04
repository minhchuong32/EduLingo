const Course = require("../models/Course");
const Review = require("../models/Review");
const Enrollment = require("../models/Enrollment");

const getHomePageData = async () => {
    const baseQuery = { status: "published" };

    const promotionalCoursesPromise = Course.find({
        ...baseQuery,
        discountPrice: { $gt: 0, $ne: null },
    })
        .populate("teacherId", "username avatar")
        .limit(4);

    const newestCoursesPromise = Course.find(baseQuery)
        .sort({ createdAt: -1 })
        .limit(4);

    const bestSellingCoursesPromise = Course.find(baseQuery)
        .sort({ totalEnrollments: -1 })
        .limit(10);

    const mostViewedCoursesPromise = Course.find(baseQuery)
        .sort({ views: -1 })
        .limit(10);

    // Lấy 3 review có comment, rating ≥ 4, mới nhất
    const recentReviewsPromise = Review.find({ rating: { $gte: 4 }, comment: { $ne: "" } })
        .sort({ createdAt: -1 })
        .limit(3)
        .populate("userId", "username profile")
        .populate("courseId", "title");

    // Thống kê tổng quát nền tảng
    const totalStudentsPromise = Enrollment.countDocuments({ status: "active" });
    const totalCoursesPromise = Course.countDocuments({ status: "published" });
    const ratingAggPromise = Course.aggregate([
        { $match: { status: "published", totalRatings: { $gt: 0 } } },
        { $group: { _id: null, avgRating: { $avg: "$averageRating" } } },
    ]);

    const [promotionalCourses, newestCourses, bestSellingCourses, mostViewedCourses,
        recentReviews, totalStudents, totalCourses, ratingAgg] =
        await Promise.all([
            promotionalCoursesPromise,
            newestCoursesPromise,
            bestSellingCoursesPromise,
            mostViewedCoursesPromise,
            recentReviewsPromise,
            totalStudentsPromise,
            totalCoursesPromise,
            ratingAggPromise,
        ]);

    const avgRating = ratingAgg[0]?.avgRating
        ? parseFloat(ratingAgg[0].avgRating.toFixed(1))
        : 0;

    return {
        promotionalCourses,
        newestCourses,
        bestSellingCourses,
        mostViewedCourses,
        recentReviews,
        platformStats: { totalStudents, totalCourses, avgRating },
    };
};

module.exports = {
    getHomePageData,
};
