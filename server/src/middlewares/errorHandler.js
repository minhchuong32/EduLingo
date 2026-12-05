const httpStatus = require("http-status").status || require("http-status");
const ApiError = require("../utils/ApiError");
const env = require("../config/env");
const logger = require("../utils/logger");

const notFoundHandler = (req, res, next) => {
  next(new ApiError(httpStatus.NOT_FOUND, `Không tìm thấy đường dẫn: ${req.originalUrl}`));
};

// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  let statusCode = err.statusCode || httpStatus.INTERNAL_SERVER_ERROR;
  let message = err.message || "Lỗi server nội bộ.";

  if (err.name === "CastError") {
    statusCode = httpStatus.BAD_REQUEST;
    message = `ID không hợp lệ: ${err.value}`;
  } else if (err.code === 11000) {
    statusCode = httpStatus.CONFLICT;
    const field = Object.keys(err.keyValue || {})[0] || "dữ liệu";
    message = `Giá trị ${field} đã tồn tại.`;
  } else if (err.name === "ValidationError") {
    statusCode = httpStatus.BAD_REQUEST;
    message = Object.values(err.errors)
      .map((e) => e.message)
      .join(", ");
  } else if (err.name === "JsonWebTokenError" || err.name === "TokenExpiredError") {
    statusCode = httpStatus.UNAUTHORIZED;
    message = "Token không hợp lệ hoặc đã hết hạn.";
  } else if (err.name === "MulterError") {
    statusCode = httpStatus.BAD_REQUEST;
    message = `Lỗi tải tệp lên: ${err.message}`;
  }

  if (statusCode >= 500) {
    logger.error(err);
    if (env.isProduction) {
      message = "Đã có lỗi xảy ra từ phía server!";
    }
  }

  return res.status(statusCode).json({
    success: false,
    message,
    data: null,
    ...(env.isProduction ? {} : { stack: err.stack }),
  });
};

module.exports = {
  notFoundHandler,
  errorHandler,
};

