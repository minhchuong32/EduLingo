const Course = require("../models/Course.js");
const Enrollment = require("../models/Enrollment.js");
const Order = require("../models/Order.js");
const getAllCourses = async (page = 1, limit = 9, filters = {}) => {
  try {
    const skip = (page - 1) * limit;
    const query = { status: "published" };

    // Lọc theo từ khóa tìm kiếm (title)
    if (filters.search) {
      query.title = { $regex: filters.search, $options: "i" };
    }

    // Lọc theo danh mục
    if (filters.category && filters.category !== "All") {
      query.category = filters.category;
    }

    // Lọc theo cấp độ
    if (filters.level && filters.level !== "All") {
      query.level = filters.level;
    }

    // Lọc theo giá (Miễn phí/Có phí)
    if (filters.priceType === "free") {
      query.price = 0;
    } else if (filters.priceType === "paid") {
      query.price = { $gt: 0 };
    }

    // Sắp xếp
    let sortOption = { createdAt: -1 }; // Mặc định mới nhất
    if (filters.sortBy === "priceAsc") {
      sortOption = { price: 1 };
    } else if (filters.sortBy === "priceDesc") {
      sortOption = { price: -1 };
    } else if (filters.sortBy === "popular") {
      sortOption = { totalEnrollments: -1 };
    } else if (filters.sortBy === "rating") {
      sortOption = { averageRating: -1 };
    }

    const [courses, totalCourses] = await Promise.all([
      Course.find(query)
        .populate("teacherId", "username email")
        .skip(skip)
        .limit(limit)
        .sort(sortOption),
      Course.countDocuments(query),
    ]);

    return {
      courses,
      pagination: {
        totalItems: totalCourses,
        totalPages: Math.ceil(totalCourses / limit),
        currentPage: parseInt(page),
        limit: parseInt(limit),
      },
    };
  } catch (error) {
    console.log("Error in courseService.getAllCourses: ", error);
    throw error;
  }
};

const getCourseById = async (id) => {
  try {
    const course = await Course.findByIdAndUpdate(
      id,
      { $inc: { views: 1 } },
      { returnDocument: "after" },
    ).populate("teacherId", "username email");
    return course;
  } catch (error) {
    console.log("Error in courseService.getCourseById: ", error);
    throw error;
  }
};

const createCourse = async (courseData, teacherId) => {
  try {
    const newCourse = new Course({
      ...courseData,
      teacherId,
      status: "draft",
    });
    await newCourse.save();
    return newCourse;
  } catch (error) {
    console.log("Error in courseService.createCourse: ", error);
    throw error;
  }
};

const submitCourseForApproval = async (courseId, userId) => {
  try {
    const course = await Course.findById(courseId);
    if (!course) {
      const err = new Error("COURSE_NOT_FOUND");
      err.statusCode = 404;
      throw err;
    }

    if (course.teacherId.toString() !== userId) {
      const err = new Error("FORBIDDEN");
      err.statusCode = 403;
      throw err;
    }

    course.status = "pending";
    await course.save();
    return course;
  } catch (error) {
    console.log("Error in courseService.submitCourseForApproval: ", error);
    throw error;
  }
};

const getPendingCourses = async (page = 1, limit = 10) => {
  try {
    const skip = (page - 1) * limit;

    const [courses, totalItems] = await Promise.all([
      Course.find({ status: "pending" })
        .populate("teacherId", "username email")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Course.countDocuments({ status: "pending" }),
    ]);

    return {
      courses,
      pagination: {
        totalItems,
        totalPages: Math.ceil(totalItems / limit),
        currentPage: parseInt(page),
        limit: parseInt(limit),
      },
    };
  } catch (error) {
    console.log("Error in courseService.getPendingCourses: ", error);
    throw error;
  }
};

const moderateCourse = async (courseId, moderationData) => {
  try {
    const course = await Course.findById(courseId);
    if (!course) {
      const err = new Error("COURSE_NOT_FOUND");
      err.statusCode = 404;
      throw err;
    }

    // Chỉ xử lý khóa học đang ở trạng thái pending
    if (course.status !== "pending") {
      const err = new Error("COURSE_NOT_PENDING");
      err.statusCode = 400;
      throw err;
    }

    course.status = moderationData.status;

    if (moderationData.status === "published") {
      course.publishedAt = new Date();
      course.reviewNote = ""; // xóa ghi chú từ chối cũ (nếu có)
    } else {
      // rejected
      course.reviewNote = moderationData.reviewNote || "";
    }

    await course.save();
    return course;
  } catch (error) {
    console.log("Error in courseService.moderateCourse: ", error);
    throw error;
  }
};

const getMyCourses = async (userId) => {
  try {
    // 1. Lấy danh sách khóa học đã thanh toán (active enrollments)
    const enrollments = await Enrollment.find({
      userId,
      status: "active"
    }).populate({
      path: "courseId",
      populate: {
        path: "teacherId",
        select: "username email"
      }
    });

    // 2. Lấy danh sách khóa học đang chờ thanh toán (pending orders)
    const pendingOrders = await Order.find({
      userId,
      status: "pending"
    }).populate({
      path: "courseId",
      populate: {
        path: "teacherId",
        select: "username email"
      }
    });

    // Map dữ liệu sạch để trả về frontend (khóa học đã thanh toán)
    const paidCourses = enrollments
      .filter(e => e.courseId) // Đảm bảo khóa học tồn tại
      .map(e => ({
        enrollmentId: e._id,
        progressPercent: e.progressPercent,
        lessonsCompleted: e.lessonsCompleted,
        lastAccessedAt: e.lastAccessedAt,
        ...e.courseId.toObject()
      }));

    // Tập hợp các ID khóa học đã thanh toán
    const paidCourseIds = new Set(paidCourses.map(c => c._id.toString()));

    // Lọc các đơn hàng chờ thanh toán: loại bỏ các khóa học đã thanh toán và loại bỏ đơn hàng trùng lặp (chỉ lấy đơn mới nhất)
    const uniquePendingMap = new Map();
    const sortedPendingOrders = [...pendingOrders].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    for (const order of sortedPendingOrders) {
      if (!order.courseId) continue;

      const courseIdStr = order.courseId._id.toString();

      // Bỏ qua nếu đã thanh toán
      if (paidCourseIds.has(courseIdStr)) continue;

      // Chỉ lấy đơn hàng mới nhất
      if (!uniquePendingMap.has(courseIdStr)) {
        uniquePendingMap.set(courseIdStr, {
          orderId: order._id,
          originalPrice: order.originalPrice,
          discountPrice: order.discountPrice,
          finalPrice: order.finalPrice,
          paymentMethod: order.paymentMethod,
          createdAt: order.createdAt,
          ...order.courseId.toObject()
        });
      }
    }

    const pendingCourses = Array.from(uniquePendingMap.values());

    return {
      paid: paidCourses,
      pending: pendingCourses
    };
  } catch (error) {
    console.log("Error in courseService.getMyCourses: ", error);
    throw error;
  }
};

const updateCourse = async (courseId, updateData, teacherId) => {
  try {
    const course = await Course.findById(courseId);
    if (!course) {
      const err = new Error("COURSE_NOT_FOUND");
      err.statusCode = 404;
      throw err;
    }

    if (course.teacherId.toString() !== teacherId.toString()) {
      const err = new Error("UNAUTHORIZED");
      err.statusCode = 403;
      throw err;
    }

    // Update fields
    const fieldsToUpdate = [
      'title', 'description', 'thumbnailUrl', 'images', 'introVideoUrl',
      'category', 'level', 'tags', 'price', 'discountPrice', 'currency'
    ];

    fieldsToUpdate.forEach(field => {
      if (updateData[field] !== undefined) {
        course[field] = updateData[field];
      }
    });

    // Support section update if provided
    if (updateData.sections) {
      course.sections = updateData.sections;
    }

    await course.save();
    return course;
  } catch (error) {
    console.log("Error in courseService.updateCourse: ", error);
    throw error;
  }
};

const completeLesson = async (courseId, userId) => {
  try {
    const enrollment = await Enrollment.findOne({ courseId, userId, status: "active" });
    if (!enrollment) {
      const err = new Error("ENROLLMENT_NOT_FOUND");
      err.statusCode = 404;
      throw err;
    }

    const Lesson = require("../models/Lesson.js");
    const totalLessons = await Lesson.countDocuments({
      courseId,
      title: { $not: /^\[SECTION\]/ },
      type: { $ne: 'quiz' }
    });

    enrollment.lessonsCompleted += 1;
    if (totalLessons > 0 && enrollment.lessonsCompleted > totalLessons) {
      enrollment.lessonsCompleted = totalLessons;
    }

    enrollment.progressPercent = totalLessons === 0 ? 0 : Math.round((enrollment.lessonsCompleted / totalLessons) * 100);
    if (enrollment.progressPercent >= 100) {
      enrollment.progressPercent = 100;
      if (!enrollment.completedAt) enrollment.completedAt = new Date();
    }

    enrollment.lastAccessedAt = new Date();
    await enrollment.save();
    return enrollment;
  } catch (error) {
    console.log("Error in courseService.completeLesson: ", error);
    throw error;
  }
};

module.exports = {
  getAllCourses,
  getCourseById,
  createCourse,
  submitCourseForApproval,
  getPendingCourses,
  moderateCourse,
  getMyCourses,
  updateCourse,
  completeLesson,
};
