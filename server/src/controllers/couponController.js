const httpStatus = require("http-status").status || require("http-status");

const MOCK_COUPONS = {
  "EDULINGO10": 10,
  "GIAM20": 20
};

const validateCoupon = async (req, res) => {
  try {
    const { code } = req.body;

    if (!code) {
      return res.status(httpStatus.BAD_REQUEST).json({ message: "Vui lòng nhập mã giảm giá." });
    }

    const formattedCode = code.trim().toUpperCase();
    const percent = MOCK_COUPONS[formattedCode];

    if (percent === undefined) {
      return res.status(httpStatus.BAD_REQUEST).json({ message: "Mã giảm giá không hợp lệ" });
    }

    return res.status(httpStatus.OK).json({
      code: formattedCode,
      percent
    });
  } catch (error) {
    console.error("couponController.validateCoupon error:", error);
    return res.status(httpStatus.INTERNAL_SERVER_ERROR).json({ message: "Lỗi server nội bộ." });
  }
};

module.exports = {
  validateCoupon
};
