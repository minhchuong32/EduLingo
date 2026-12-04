const mongoose = require("mongoose");
const Order = require("../models/Order");
const orderService = require("../services/orderService");
const paymentService = require("../services/paymentService");
const httpStatus = require("http-status").status || require("http-status");

const createOrder = async (req, res) => {
  try {
    const userId = req.user.id; // Lấy từ authMiddleware (verifyToken)
    const { courseId, paymentMethod } = req.body;

    const order = await orderService.createOrder(userId, { courseId, paymentMethod });

    let payUrl = paymentService.createVNPayUrl(order, req);

    return res.status(httpStatus.CREATED || 201).json({
      message: "Tạo đơn hàng thành công",
      order,
      payUrl
    });
  } catch (error) {
    console.error("Error in orderController.createOrder:", error);

    // Map các lỗi từ Service thành thông báo tiếng Việt
    if (error.message === "COURSE_NOT_FOUND") {
      return res.status(httpStatus.NOT_FOUND || 404).json({ message: "Không tìm thấy khóa học." });
    }
    if (error.message === "COURSE_NOT_PUBLISHED") {
      return res.status(httpStatus.BAD_REQUEST || 400).json({ message: "Khóa học chưa được xuất bản." });
    }

    // Nếu là lỗi nghiệp vụ khác do mình tự throw (có kèm statusCode, vd: "Bạn đã sở hữu khóa học này rồi!")
    if (error.statusCode) {
      return res.status(error.statusCode).json({ message: error.message });
    }

    // Mặc định lỗi 500
    return res.status(httpStatus.INTERNAL_SERVER_ERROR || 500).json({
      message: "Lỗi hệ thống khi tạo đơn hàng.",
      error: error.message,
    });
  }
};

// Giao dịch tự động giữa Server VNPay vs Server BE 
// Cơ chế gọi lại của VNPay: VNPay sẽ gọi liên tục vào 
// API IPN này nhiều lần (hoặc định kỳ) cho đến khi Backend 
// phản hồi xác nhận đã nhận thông tin thành công (RspCode: "00").
// Điều này đảm bảo trạng thái đơn hàng luôn được cập nhật 100% bất
// kể client gặp sự cố.
const handleVNPayIPN = async (req, res) => {
  try {
    const isValid = paymentService.verifyVNPayReturn({ ...req.query });
    if (!isValid) {
      return res.status(200).json({
        RspCode: "97",
        Message: "Checksum failed"
      });
    }

    const orderId = req.query.vnp_TxnRef;
    const responseCode = req.query.vnp_ResponseCode;
    const transactionId = req.query.vnp_TransactionNo;
    const vnpAmount = Number(req.query.vnp_Amount);

    // 1. Kiểm tra mã đơn hàng (vnp_TxnRef) tồn tại trong CSDL
    if (!mongoose.Types.ObjectId.isValid(orderId)) {
      return res.status(200).json({
        RspCode: "01",
        Message: "Order not found"
      });
    }

    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(200).json({
        RspCode: "01",
        Message: "Order not found"
      });
    }

    // 2. Kiểm tra số tiền (vnp_Amount) trùng khớp với số tiền của đơn hàng
    if (order.finalPrice * 100 !== vnpAmount) {
      return res.status(200).json({
        RspCode: "04",
        Message: "Amount invalid"
      });
    }

    // 3. Kiểm tra tình trạng giao dịch trước khi cập nhật (chỉ chấp nhận trạng thái pending)
    if (order.status !== "pending") {
      return res.status(200).json({
        RspCode: "02",
        Message: "This order has been updated to the payment status"
      });
    }

    // 4. Tiến hành cập nhật trạng thái đơn hàng và cấp quyền ghi danh
    if (responseCode === "00") {
      await orderService.processPayment(orderId, "success", transactionId);
    } else {
      await orderService.processPayment(orderId, "failed", transactionId);
    }

    return res.status(200).json({
      RspCode: "00",
      Message: "Success"
    });
  } catch (error) {
    console.error("Lỗi VNPay IPN:", error);
    return res.status(200).json({
      RspCode: "99",
      Message: "Unknown Error"
    });
  }
};
const handleVNPayReturn = async (req, res) => {
  try {
    const isValid = paymentService.verifyVNPayReturn({ ...req.query });
    const baseUrl = (process.env.FRONTEND_URL || "http://localhost:5173").replace(/\/$/, "");
    const queryString = new URLSearchParams(req.query).toString();

    if (!isValid) {
      return res.redirect(`${baseUrl}/payment-failed?${queryString}`);
    }

    const orderId = req.query.vnp_TxnRef;
    const transactionId = req.query.vnp_TransactionNo;
    const responseCode = req.query.vnp_ResponseCode;

    if (responseCode === "00") {
      // Cập nhật trạng thái đơn hàng & ghi danh tại đây (hỗ trợ localhost & dự phòng)
      const order = await orderService.processPayment(orderId, "success", transactionId);
      const params = new URLSearchParams(req.query);
      if (order && order.courseId) {
        params.append("courseId", order.courseId.toString());
      }
      return res.redirect(`${baseUrl}/payment-success?${params.toString()}`);
    }

    const order = await orderService.processPayment(orderId, "failed", transactionId);
    const params = new URLSearchParams(req.query);
    if (order && order.courseId) {
      params.append("courseId", order.courseId.toString());
    }
    return res.redirect(`${baseUrl}/payment-failed?${params.toString()}`);
  } catch (error) {
    console.error("Lỗi VNPay Return:", error);
    const baseUrl = (process.env.FRONTEND_URL || "http://localhost:5173").replace(/\/$/, "");
    return res.redirect(`${baseUrl}/payment-failed`);
  }
};

const cancelOrder = async (req, res) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;
    const result = await orderService.cancelPendingOrder(id, userId);
    return res.status(httpStatus.OK || 200).json(result);
  } catch (error) {
    if (error.message === "ORDER_NOT_FOUND_OR_NOT_PENDING") {
      return res.status(httpStatus.NOT_FOUND || 404).json({ message: "Không tìm thấy đơn hàng chờ thanh toán này." });
    }
    return res.status(httpStatus.INTERNAL_SERVER_ERROR || 500).json({
      message: "Lỗi hệ thống khi hủy đơn hàng.",
      error: error.message,
    });
  }
};

const handlePaymentCallback = async (req, res) => {
  try {
    const { orderId, status, paymentMethod, transactionId } = req.body;

    if (!orderId) {
      return res.status(httpStatus.BAD_REQUEST || 400).json({ message: "Thiếu orderId." });
    }

    const order = await orderService.processPayment(orderId, status, transactionId, paymentMethod);

    return res.status(httpStatus.OK || 200).json({
      message: "Xử lý callback thanh toán thành công.",
      order
    });
  } catch (error) {
    console.error("Lỗi khi xử lý payment callback:", error);
    if (error.message === "ORDER_NOT_FOUND") {
      return res.status(httpStatus.NOT_FOUND || 404).json({ message: "Không tìm thấy đơn hàng." });
    }
    return res.status(httpStatus.INTERNAL_SERVER_ERROR || 500).json({
      message: "Lỗi hệ thống khi xử lý callback.",
      error: error.message
    });
  }
};

const handleWebhook = async (req, res) => {
  try {
    const { orderId, paymentGatewayId, status } = req.body;

    if (!orderId || !status) {
      return res.status(httpStatus.BAD_REQUEST || 400).json({
        message: "Thiếu thông tin orderId hoặc status."
      });
    }

    const order = await orderService.handlePaymentWebhook({
      orderId,
      paymentGatewayId: paymentGatewayId || "",
      status
    });

    return res.status(httpStatus.OK || 200).json({
      message: "Cập nhật trạng thái thanh toán qua Webhook thành công.",
      order
    });
  } catch (error) {
    console.error("Error in orderController.handleWebhook:", error);

    if (error.message === "ORDER_NOT_FOUND") {
      return res.status(httpStatus.NOT_FOUND || 404).json({ message: "Không tìm thấy đơn hàng." });
    }
    if (error.message === "ORDER_NOT_PENDING") {
      return res.status(httpStatus.BAD_REQUEST || 400).json({ message: "Đơn hàng không ở trạng thái chờ thanh toán." });
    }

    return res.status(httpStatus.INTERNAL_SERVER_ERROR || 500).json({
      message: "Lỗi hệ thống khi xử lý webhook.",
      error: error.message
    });
  }
};

module.exports = {
  createOrder,
  handleVNPayReturn,
  cancelOrder,
  handlePaymentCallback,
  handleWebhook
};

