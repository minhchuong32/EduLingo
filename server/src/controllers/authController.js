const httpStatus = require("http-status").status || require("http-status");
const authService = require("../services/authService");
const env = require("../config/env");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");

const getCookieOptions = (maxAge) => ({
  httpOnly: true,
  secure: env.cookieSameSite === "none" ? true : env.isProduction,
  sameSite: env.cookieSameSite,
  path: "/",
  ...(maxAge ? { maxAge } : {}),
});

const setAuthCookies = (res, accessToken, refreshToken) => {
  res.cookie("jwt", accessToken, getCookieOptions(15 * 60 * 1000));
  res.cookie("refreshToken", refreshToken, getCookieOptions(7 * 24 * 60 * 60 * 1000));
};

const login = asyncHandler(async (req, res) => {
  const { identifier, password } = req.body;
  try {
    const authResult = await authService.loginUser(identifier, password);
    setAuthCookies(res, authResult.accessToken, authResult.refreshToken);

    return res.status(httpStatus.OK).json({
      success: true,
      message: "Đăng nhập thành công",
      data: {
        redirect_url: authResult.redirect_url,
        accessToken: authResult.accessToken,
        user: authResult.user,
      },
    });
  } catch (error) {
    if (error.message === "UNAUTHORIZED") {
      throw new ApiError(httpStatus.UNAUTHORIZED, "Không tìm thấy người dùng hoặc sai mật khẩu.");
    }
    if (error.message === "ACCOUNT_NOT_VERIFIED") {
      throw new ApiError(
        httpStatus.FORBIDDEN,
        "Tài khoản chưa được kích hoạt. Vui lòng xác thực OTP."
      );
    }
    if (error.message === "ACCOUNT_BANNED") {
      throw new ApiError(httpStatus.FORBIDDEN, "Tài khoản bị khóa.");
    }
    throw error;
  }
});

const register = asyncHandler(async (req, res) => {
  try {
    const result = await authService.registerUser(req.body);
    return res.status(httpStatus.CREATED).json({
      success: true,
      message: result.message,
      data: null,
    });
  } catch (error) {
    if (error.message === "USER_ALREADY_EXISTS") {
      throw new ApiError(httpStatus.BAD_REQUEST, "Email hoặc Username đã tồn tại.");
    }
    throw error;
  }
});

const googleLogin = asyncHandler(async (req, res) => {
  const { idToken } = req.body;
  if (!idToken) {
    throw new ApiError(httpStatus.BAD_REQUEST, "Không tìm thấy Google Token.");
  }

  try {
    const authResult = await authService.loginWithGoogle(idToken);
    setAuthCookies(res, authResult.accessToken, authResult.refreshToken);

    return res.status(httpStatus.OK).json({
      success: true,
      message: "Đăng nhập Google thành công",
      data: {
        redirect_url: authResult.redirect_url,
        accessToken: authResult.accessToken,
        user: authResult.user,
      },
    });
  } catch (error) {
    if (error.message === "ACCOUNT_BANNED") {
      throw new ApiError(
        httpStatus.FORBIDDEN,
        "Tài khoản của bạn đã bị khóa. Vui lòng liên hệ Admin."
      );
    }
    throw new ApiError(httpStatus.UNAUTHORIZED, "Xác thực Google thất bại.");
  }
});

const refreshToken = asyncHandler(async (req, res) => {
  const incomingRefreshToken = req.cookies?.refreshToken;
  try {
    const tokens = await authService.refreshAccessToken(incomingRefreshToken);
    setAuthCookies(res, tokens.accessToken, tokens.refreshToken);

    return res.status(httpStatus.OK).json({
      success: true,
      message: "Làm mới phiên đăng nhập thành công.",
      data: {
        accessToken: tokens.accessToken,
      },
    });
  } catch {
    res.clearCookie("jwt", getCookieOptions());
    res.clearCookie("refreshToken", getCookieOptions());
    throw new ApiError(httpStatus.UNAUTHORIZED, "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.");
  }
});

const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  try {
    await authService.forgotPassword(email);
    return res.status(httpStatus.OK).json({
      success: true,
      message: "Mã OTP đã được gửi đến email của bạn. Vui lòng kiểm tra hộp thư.",
      data: null,
    });
  } catch (error) {
    if (error.message === "EMAIL_NOT_FOUND") {
      throw new ApiError(httpStatus.NOT_FOUND, "Email không tồn tại trong hệ thống.");
    }
    throw error;
  }
});

const verifyOtp = asyncHandler(async (req, res) => {
  const { email, otp, otpCode } = req.body;
  const code = otp || otpCode;

  try {
    const result = await authService.verifyOtp(email, code);
    if (result.resetToken) {
      return res.status(httpStatus.OK).json({
        success: true,
        message: "OTP hợp lệ. Bạn có thể đặt lại mật khẩu.",
        data: { resetToken: result.resetToken },
      });
    }

    return res.status(httpStatus.OK).json({
      success: true,
      message: result.message,
      data: null,
    });
  } catch (error) {
    const errorMessages = {
      USER_NOT_FOUND: "Không tìm thấy người dùng.",
      ALREADY_VERIFIED: "Tài khoản đã được xác thực trước đó.",
      INVALID_OTP: "Mã OTP không chính xác.",
      OTP_EXPIRED: "Mã OTP đã hết hạn.",
    };

    if (errorMessages[error.message]) {
      throw new ApiError(httpStatus.BAD_REQUEST, errorMessages[error.message]);
    }
    throw error;
  }
});

const resetPassword = asyncHandler(async (req, res) => {
  const { resetToken, newPassword } = req.body;
  try {
    await authService.resetPassword(resetToken, newPassword);
    return res.status(httpStatus.OK).json({
      success: true,
      message: "Mật khẩu đã được đặt lại thành công.",
      data: null,
    });
  } catch (error) {
    if (error.message === "INVALID_TOKEN") {
      throw new ApiError(httpStatus.BAD_REQUEST, "Token không hợp lệ hoặc đã hết hạn.");
    }
    if (error.message === "USER_NOT_FOUND") {
      throw new ApiError(httpStatus.NOT_FOUND, "Không tìm thấy người dùng.");
    }
    throw error;
  }
});

const logout = asyncHandler(async (req, res) => {
  await authService.logoutUser(req.cookies?.refreshToken);
  res.clearCookie("jwt", getCookieOptions());
  res.clearCookie("refreshToken", getCookieOptions());

  return res.status(httpStatus.OK).json({
    success: true,
    message: "Đăng xuất thành công",
    data: null,
  });
});

module.exports = {
  login,
  googleLogin,
  refreshToken,
  forgotPassword,
  verifyOtp,
  resetPassword,
  register,
  logout,
};
