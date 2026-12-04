const Course = require("../models/Course");
const Enrollment = require("../models/Enrollment");
const Order = require("../models/Order");
const Revenue = require("../models/Revenue");
const moment = require("moment");

const createOrder = async (userId, { courseId, paymentMethod }) => {
  try {
    // 1. Tìm khóa học (Course). Đảm bảo tồn tại và trạng thái phải là 'published'.
    const course = await Course.findById(courseId);
    if (!course) {
      const error = new Error("COURSE_NOT_FOUND");
      error.statusCode = 404;
      throw error;
    }

    if (course.status !== "published") {
      const error = new Error("COURSE_NOT_PUBLISHED");
      error.statusCode = 400;
      throw error;
    }

    // 2. Kiểm tra xem học viên đã mua/sở hữu khóa học này chưa
    const existingEnrollment = await Enrollment.findOne({
      userId,
      courseId,
      status: "active",
    });

    if (existingEnrollment) {
      const error = new Error("Bạn đã sở hữu khóa học này rồi!");
      error.statusCode = 400;
      throw error;
    }

    // 3. Tính toán giá & Ăn chia doanh thu
    const originalPrice = course.price;
    const discountPrice = course.discountPrice;

    // finalPrice là discountPrice (nếu có), ngược lại là originalPrice
    const finalPrice = (discountPrice !== null && discountPrice !== undefined) ? discountPrice : originalPrice;

    const platformFee = finalPrice * 0.2; // 20% phí sàn giữ lại
    const teacherRevenue = finalPrice * 0.8; // 80% giáo viên sở hữu nhận được

    // 4. Tạo bản ghi Order với trạng thái ban đầu là 'pending'
    const newOrder = new Order({
      userId,
      courseId,
      originalPrice,
      discountPrice,
      finalPrice,
      platformFee,
      teacherRevenue,
      status: "pending",
      paymentMethod: paymentMethod || "vnpay",
    });

    await newOrder.save();

    // 5. Trả về bản ghi đơn hàng mới tạo
    return newOrder;
  } catch (error) {
    console.log("Error in orderService.createOrder: ", error);
    throw error;
  }
};
const updateRevenueStats = async (order, course) => {
  const date = order.paidAt || new Date();
  const dailyKey = moment(date).format("YYYY-MM-DD");
  const monthlyKey = moment(date).format("YYYY-MM");

  const teacherId = course.teacherId;

  const updateSingleStat = async (period, periodKey, scope, currentTeacherId = null) => {
    const query = {
      period,
      periodKey,
      scope,
      teacherId: currentTeacherId
    };

    let rev = await Revenue.findOne(query);
    if (!rev) {
      rev = new Revenue({
        ...query,
        totalOrders: 0,
        totalGrossRevenue: 0,
        totalPlatformFee: 0,
        totalTeacherPayout: 0,
        totalRefunded: 0,
        netRevenue: 0,
        topCourses: []
      });
    }

    rev.totalOrders += 1;
    rev.totalGrossRevenue += order.finalPrice;
    rev.totalPlatformFee += order.platformFee;
    rev.totalTeacherPayout += order.teacherRevenue;
    rev.netRevenue = rev.totalGrossRevenue - rev.totalRefunded;

    const courseIndex = rev.topCourses.findIndex(tc => tc.courseId.toString() === course._id.toString());
    if (courseIndex > -1) {
      rev.topCourses[courseIndex].orders += 1;
      rev.topCourses[courseIndex].revenue += order.finalPrice;
    } else {
      rev.topCourses.push({
        courseId: course._id,
        title: course.title,
        orders: 1,
        revenue: order.finalPrice
      });
    }

    rev.topCourses.sort((a, b) => b.orders - a.orders);
    if (rev.topCourses.length > 5) {
      rev.topCourses = rev.topCourses.slice(0, 5);
    }

    await rev.save();
  };

  await Promise.all([
    updateSingleStat("daily", dailyKey, "platform"),
    updateSingleStat("monthly", monthlyKey, "platform"),
    updateSingleStat("daily", dailyKey, "teacher", teacherId),
    updateSingleStat("monthly", monthlyKey, "teacher", teacherId)
  ]);
};

const processPayment = async (
  orderId,
  paymentStatus,
  transactionId = "",
  paymentMethod = ""
) => {
  const order = await Order.findById(orderId);

  if (!order) {
    const error = new Error("ORDER_NOT_FOUND");
    error.statusCode = 404;
    throw error;
  }

  if (order.status === "paid") {
    return order;
  }

  if (paymentStatus !== "success") {
    if (order.status === "pending") {
      order.status = "failed";
      await order.save();
    }

    return order;
  }

  order.status = "paid";
  order.paidAt = new Date();
  order.paymentGatewayId = transactionId;
  if (paymentMethod) {
    order.paymentMethod = paymentMethod;
  }

  await order.save();

  const existingEnrollment = await Enrollment.findOne({
    userId: order.userId,
    courseId: order.courseId,
    status: "active",
  });

  if (!existingEnrollment) {
    await Enrollment.create({
      userId: order.userId,
      courseId: order.courseId,
      orderId: order._id,
      status: "active",
    });

    const course = await Course.findById(order.courseId);
    if (course) {
      course.totalEnrollments += 1;
      course.totalRevenue += order.finalPrice;
      await course.save();

      // Cập nhật thống kê doanh thu (Revenue)
      try {
        await updateRevenueStats(order, course);
      } catch (revError) {
        console.error("Lỗi khi cập nhật thống kê doanh thu: ", revError);
      }

      // Publish COURSE_PURCHASE_SUCCESS to Redis Stream
      try {
        const { publishEvent } = require("./redisStreamService");
        const { NOTIFICATION_EVENT_TYPES } = require("../utils/notificationConstants");
        
        await publishEvent("mystream:notifications", {
          eventType: NOTIFICATION_EVENT_TYPES.COURSE_PURCHASE_SUCCESS,
          recipientId: order.userId.toString(),
          payload: {
            courseId: course._id.toString(),
            courseName: course.title,
          },
          createdAt: new Date().toISOString()
        });

        // Publish COURSE_STUDENT_REGISTERED to Redis Stream for the teacher
        if (course.teacherId) {
          const User = require("../models/User");
          const student = await User.findById(order.userId);
          const studentName = student?.profile?.fullName || student?.username || "Một học viên";

          await publishEvent("mystream:notifications", {
            eventType: NOTIFICATION_EVENT_TYPES.COURSE_STUDENT_REGISTERED,
            recipientId: course.teacherId.toString(),
            payload: {
              courseId: course._id.toString(),
              courseName: course.title,
              studentName: studentName
            },
            createdAt: new Date().toISOString()
          });
        }
      } catch (streamError) {
        console.error("Lỗi khi publish event mua khóa học vào Redis Stream:", streamError);
      }
    }
  }

  return order;
};

const cancelPendingOrder = async (orderId, userId) => {
  try {
    const order = await Order.findOne({ _id: orderId, userId, status: "pending" });
    if (!order) {
      const error = new Error("ORDER_NOT_FOUND_OR_NOT_PENDING");
      error.statusCode = 404;
      throw error;
    }
    await Order.deleteOne({ _id: orderId });
    return { message: "Hủy đơn hàng thành công." };
  } catch (error) {
    console.log("Error in orderService.cancelPendingOrder: ", error);
    throw error;
  }
};

const handlePaymentWebhook = async ({ orderId, paymentGatewayId, status }) => {
  try {
    const order = await Order.findById(orderId);
    if (!order) {
      const error = new Error("ORDER_NOT_FOUND");
      error.statusCode = 404;
      throw error;
    }

    if (order.status !== "pending") {
      const error = new Error("ORDER_NOT_PENDING");
      error.statusCode = 400;
      throw error;
    }

    if (status === "success") {
      order.status = "paid";
      order.paidAt = new Date();
      order.paymentGatewayId = paymentGatewayId || "";
      await order.save();

      // Tạo Enrollment nếu chưa có
      const existingEnrollment = await Enrollment.findOne({
        userId: order.userId,
        courseId: order.courseId,
        status: "active"
      });

      if (!existingEnrollment) {
        await Enrollment.create({
          userId: order.userId,
          courseId: order.courseId,
          orderId: order._id,
          status: "active"
        });

        // Cập nhật thống kê của Course
        const course = await Course.findById(order.courseId);
        if (course) {
          course.totalEnrollments += 1;
          course.totalRevenue += order.finalPrice;
          await course.save();

          // Cập nhật thống kê doanh thu (Revenue)
          try {
            await updateRevenueStats(order, course);
          } catch (revError) {
            console.error("Lỗi khi cập nhật thống kê doanh thu: ", revError);
          }
        }
      }
    } else {
      order.status = "failed";
      await order.save();
    }

    return order;
  } catch (error) {
    console.error("Error in orderService.handlePaymentWebhook: ", error);
    throw error;
  }
};

module.exports = {
  createOrder,
  processPayment,
  cancelPendingOrder,
  handlePaymentWebhook,
};

