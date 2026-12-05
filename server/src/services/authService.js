const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { OAuth2Client } = require("google-auth-library");
const User = require("../models/User");
const env = require("../config/env");
const hashPassword = require("../utils/hashPassword");
const emailService = require("./emailService");
const otpService = require("./otpService");

const googleClient = new OAuth2Client(env.googleClientId);

const hashToken = (token) =>
  crypto.createHash("sha256").update(token).digest("hex");

const getRedirectUrl = (role) => {
  if (role === "admin") return "/admin/dashboard";
  if (role === "teacher") return "/teacher/dashboard";
  return "/user/profile";
};

const issueTokensForUser = async (user) => {
  const payload = { id: user._id.toString(), role: user.role };
  const accessToken = jwt.sign(payload, env.jwtSecret, { expiresIn: "15m" });
  const refreshToken = jwt.sign(payload, env.refreshSecret, { expiresIn: "7d" });

  user.refreshTokenHash = hashToken(refreshToken);
  user.lastLogin = new Date();
  await user.save();

  return {
    accessToken,
    refreshToken,
    redirect_url: getRedirectUrl(user.role),
    user: {
      id: user._id,
      username: user.username,
      email: user.email,
      role: user.role,
    },
  };
};

const loginUser = async (identifier, password) => {
  const user = await User.findOne({
    $or: [{ email: identifier }, { username: identifier }],
  });

  if (!user) {
    throw new Error("UNAUTHORIZED");
  }

  if (user.isBanned) {
    throw new Error("ACCOUNT_BANNED");
  }

  if (!user.isVerified) {
    throw new Error("ACCOUNT_NOT_VERIFIED");
  }

  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch) {
    throw new Error("UNAUTHORIZED");
  }

  return issueTokensForUser(user);
};

const registerUser = async (userData) => {
  const { username, email, password } = userData;

  const existingUser = await User.findOne({ $or: [{ email }, { username }] });
  if (existingUser) {
    throw new Error("USER_ALREADY_EXISTS");
  }

  const hashedPassword = await hashPassword(password);
  const { code, expiresAt } = otpService.createOtp();
  const hashedOtp = await bcrypt.hash(code, 10);

  const newUser = new User({
    username,
    email,
    password: hashedPassword,
    role: "user", // Luôn gán 'user', chặn leo thang đặc quyền
    isVerified: false,
    otp: { code: hashedOtp, expiresAt },
  });

  await newUser.save();
  await emailService.sendOtpEmail(email, code, "register");

  return {
    message: "Đăng ký thành công. Vui lòng kiểm tra email để lấy mã OTP.",
  };
};

const forgotPassword = async (email) => {
  const user = await User.findOne({ email });
  if (!user) {
    throw new Error("EMAIL_NOT_FOUND");
  }

  const { code, expiresAt } = otpService.createOtp();
  const hashedOtp = await bcrypt.hash(code, 10);

  user.otp = {
    code: hashedOtp,
    expiresAt,
  };
  await user.save();

  await emailService.sendOtpEmail(email, code, "reset");
};

const verifyOtp = async (email, otpCode) => {
  const user = await User.findOne({ email });
  if (!user) {
    throw new Error("USER_NOT_FOUND");
  }

  if (!user.otp || !user.otp.code) {
    throw new Error("INVALID_OTP");
  }

  if (new Date() > user.otp.expiresAt) {
    throw new Error("OTP_EXPIRED");
  }

  const isMatch = await bcrypt.compare(otpCode, user.otp.code);
  if (!isMatch) {
    throw new Error("INVALID_OTP");
  }

  if (!user.isVerified) {
    user.isVerified = true;
    user.otp = undefined;
    await user.save();
    return { message: "Xác thực tài khoản thành công!" };
  }

  const resetToken = jwt.sign(
    { id: user._id, purpose: "reset_password" },
    env.jwtSecret,
    { expiresIn: "10m" }
  );

  return { resetToken };
};

const resetPassword = async (resetToken, newPassword) => {
  let decoded;
  try {
    decoded = jwt.verify(resetToken, env.jwtSecret);
  } catch {
    throw new Error("INVALID_TOKEN");
  }

  if (decoded.purpose !== "reset_password") {
    throw new Error("INVALID_TOKEN");
  }

  const user = await User.findById(decoded.id);
  if (!user) {
    throw new Error("USER_NOT_FOUND");
  }

  user.password = await bcrypt.hash(newPassword, 10);
  user.otp = undefined;
  user.refreshTokenHash = null;
  await user.save();
};

const loginWithGoogle = async (googleIdToken) => {
  const ticket = await googleClient.verifyIdToken({
    idToken: googleIdToken,
    audience: env.googleClientId,
  });

  const payload = ticket.getPayload();
  const { sub: googleId, email, name, picture } = payload;

  let user = await User.findOne({
    $or: [{ googleId }, { email }],
  });

  if (!user) {
    const baseUsername = email.split("@")[0];
    const randomSuffix = Math.floor(Math.random() * 10000);

    user = await User.create({
      username: `${baseUsername}_${randomSuffix}`,
      email,
      googleId,
      isVerified: true,
      role: "user",
      profile: {
        fullName: name,
        avatarUrl: picture,
      },
    });
  } else {
    if (user.isBanned) {
      throw new Error("ACCOUNT_BANNED");
    }
    if (!user.googleId) {
      user.googleId = googleId;
      user.isVerified = true;
    }
  }

  return issueTokensForUser(user);
};

const refreshAccessToken = async (refreshToken) => {
  if (!refreshToken) {
    throw new Error("INVALID_REFRESH_TOKEN");
  }

  let decoded;
  try {
    decoded = jwt.verify(refreshToken, env.refreshSecret);
  } catch {
    throw new Error("INVALID_REFRESH_TOKEN");
  }

  const user = await User.findById(decoded.id).select("+refreshTokenHash");
  if (!user || user.isBanned) {
    throw new Error("INVALID_REFRESH_TOKEN");
  }

  const incomingHash = hashToken(refreshToken);
  if (!user.refreshTokenHash || user.refreshTokenHash !== incomingHash) {
    // Reuse detection: invalidate stored token
    user.refreshTokenHash = null;
    await user.save();
    throw new Error("INVALID_REFRESH_TOKEN");
  }

  const payload = { id: user._id.toString(), role: user.role };
  const newAccessToken = jwt.sign(payload, env.jwtSecret, { expiresIn: "15m" });
  const newRefreshToken = jwt.sign(payload, env.refreshSecret, { expiresIn: "7d" });

  user.refreshTokenHash = hashToken(newRefreshToken);
  await user.save();

  return {
    accessToken: newAccessToken,
    refreshToken: newRefreshToken,
  };
};

const logoutUser = async (refreshToken) => {
  if (!refreshToken) return;
  try {
    const decoded = jwt.verify(refreshToken, env.refreshSecret);
    await User.findByIdAndUpdate(decoded.id, { refreshTokenHash: null });
  } catch {
    // Ignore expired/invalid refresh token on logout
  }
};

module.exports = {
  loginUser,
  registerUser,
  forgotPassword,
  verifyOtp,
  resetPassword,
  loginWithGoogle,
  refreshAccessToken,
  logoutUser,
};
