const express = require("express");
const authController = require("../controllers/authController");
const {
  loginLimiter,
  googleLoginLimiter,
  forgotPasswordLimiter,
  registerLimiter,
  otpLimiter,
  resetPasswordLimiter,
} = require("../middlewares/rateLimiter");
const {
  validateLogin,
  validateForgotPassword,
  validateVerifyOtp,
  validateResetPassword,
  validateRegister,
} = require("../validators/validator");

const router = express.Router();

router.post("/login", loginLimiter, validateLogin, authController.login);
router.post("/google", googleLoginLimiter, authController.googleLogin);
router.post("/register", registerLimiter, validateRegister, authController.register);
router.post("/refresh-token", authController.refreshToken);
router.post(
  "/forgot-password",
  forgotPasswordLimiter,
  validateForgotPassword,
  authController.forgotPassword
);
router.post("/verify-otp", otpLimiter, validateVerifyOtp, authController.verifyOtp);
router.post(
  "/reset-password",
  resetPasswordLimiter,
  validateResetPassword,
  authController.resetPassword
);
router.post("/logout", authController.logout);

module.exports = router;
