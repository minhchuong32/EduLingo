const rateLimit = require("express-rate-limit");
const httpStatus = require("http-status").status || require("http-status");

const createLimiter = (windowMs, max, message) =>
  rateLimit({
    windowMs,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (req, res) => {
      res.status(httpStatus.TOO_MANY_REQUESTS).json({
        success: false,
        message,
        data: null,
      });
    },
  });

const apiLimiter = createLimiter(
  15 * 60 * 1000,
  200,
  "Quá nhiều yêu cầu từ IP này. Vui lòng thử lại sau."
);

const loginLimiter = createLimiter(
  15 * 60 * 1000,
  10,
  "Vượt quá giới hạn đăng nhập. Vui lòng thử lại sau."
);

const googleLoginLimiter = createLimiter(
  15 * 60 * 1000,
  20,
  "Vượt quá giới hạn đăng nhập Google. Vui lòng thử lại sau."
);

const forgotPasswordLimiter = createLimiter(
  15 * 60 * 1000,
  20,
  "Bạn đã gửi quá nhiều yêu cầu. Vui lòng thử lại sau 15 phút."
);

const registerLimiter = createLimiter(
  5 * 60 * 1000,
  20,
  "Quá nhiều yêu cầu đăng ký trong 5 phút. Vui lòng thử lại sau ít phút."
);

const otpLimiter = createLimiter(
  15 * 60 * 1000,
  5,
  "Quá nhiều lần thử OTP. Vui lòng thử lại sau 15 phút."
);

const resetPasswordLimiter = createLimiter(
  15 * 60 * 1000,
  10,
  "Quá nhiều yêu cầu đặt lại mật khẩu. Vui lòng thử lại sau 15 phút."
);

module.exports = {
  apiLimiter,
  loginLimiter,
  googleLoginLimiter,
  forgotPasswordLimiter,
  registerLimiter,
  otpLimiter,
  resetPasswordLimiter,
};
