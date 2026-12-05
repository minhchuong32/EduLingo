const jwt = require("jsonwebtoken");
const httpStatus = require("http-status").status || require("http-status");
const User = require("../models/User");
const env = require("../config/env");

const extractToken = (req) => {
  if (req.cookies?.jwt) return req.cookies.jwt;
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith("Bearer ")) {
    return authHeader.slice(7);
  }
  return null;
};

const verifyToken = async (req, res, next) => {
  const token = extractToken(req);

  if (!token) {
    return res.status(httpStatus.UNAUTHORIZED).json({
      success: false,
      message: "Bạn chưa đăng nhập hoặc phiên làm việc đã kết thúc.",
      data: null,
    });
  }

  try {
    const decoded = jwt.verify(token, env.jwtSecret);
    const user = await User.findById(decoded.id).select("isBanned");

    if (!user) {
      return res.status(httpStatus.UNAUTHORIZED).json({
        success: false,
        message: "Tài khoản không tồn tại.",
        data: null,
      });
    }

    if (user.isBanned) {
      return res.status(httpStatus.FORBIDDEN).json({
        success: false,
        message: "Tài khoản của bạn đã bị khóa. Vui lòng liên hệ Admin.",
        data: null,
      });
    }

    req.user = decoded;
    return next();
  } catch {
    return res.status(httpStatus.UNAUTHORIZED).json({
      success: false,
      message: "Token không hợp lệ hoặc đã hết hạn.",
      data: null,
    });
  }
};

const parseTokenOptional = (req, res, next) => {
  const token = extractToken(req);
  if (token) {
    try {
      req.user = jwt.verify(token, env.jwtSecret);
    } catch {
      // Ignore invalid optional token
    }
  }
  next();
};

const authorizeRole = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(httpStatus.UNAUTHORIZED).json({
        success: false,
        message: "Lỗi xác thực người dùng.",
        data: null,
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(httpStatus.FORBIDDEN).json({
        success: false,
        message: "Forbidden: Bạn không có quyền truy cập tài nguyên này.",
        data: null,
      });
    }

    return next();
  };
};

module.exports = {
  verifyToken,
  parseTokenOptional,
  authorizeRole,
};
