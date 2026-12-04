const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

/**
 * Gửi email OTP
 * @param {string} to - Email người nhận
 * @param {string} otp - Mã OTP
 * @param {string} type - 'register' hoặc 'reset'
 */
const sendOtpEmail = async (to, otp, type = "reset") => {
  const isRegister = type === "register";
  const subject = isRegister
    ? "Mã OTP xác thực đăng ký"
    : "Mã OTP đặt lại mật khẩu";
  const title = isRegister ? "🔐 Xác thực đăng ký" : "🔐 Đặt lại mật khẩu";
  const bodyText = isRegister
    ? "Chào mừng bạn! Sử dụng mã OTP bên dưới để hoàn tất đăng ký tài khoản của bạn:"
    : "Bạn đã yêu cầu đặt lại mật khẩu. Sử dụng mã OTP bên dưới:";

  const mailOptions = {
    from: `"Flashcard App" <${process.env.EMAIL_USER}>`,
    to,
    subject: subject,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 480px; margin: auto; padding: 24px; border: 1px solid #e0e0e0; border-radius: 8px;">
        <h2 style="color: #4F46E5; text-align: center;">${title}</h2>
        <p style="color: #333; line-height: 1.5;">${bodyText}</p>
        <div style="text-align: center; margin: 32px 0; background-color: #F3F4F6; padding: 16px; border-radius: 8px;">
          <span style="font-size: 36px; font-weight: bold; letter-spacing: 8px; color: #4F46E5;">${otp}</span>
        </div>
        <p style="color: #666; font-size: 14px;">Mã này có hiệu lực trong <strong>10 phút</strong>. Vì lý do bảo mật, tuyệt đối không chia sẻ mã này với bất kỳ ai.</p>
        <hr style="border: none; border-top: 1px solid #e0e0e0; margin: 24px 0;" />
        <p style="font-size: 12px; color: #aaa; text-align: center;">Nếu bạn không yêu cầu mã này, bạn có thể an tâm bỏ qua email này.</p>
      </div>
    `,
  };

  try {
    await transporter.sendMail(mailOptions);
    console.log(`OTP (${type}) sent to ${to}`);
  } catch (error) {
    console.error("Error sending email:", error);
    throw new Error("EMAIL_SEND_FAILED");
  }
};

const sendReminderEmail = async (to, username, cardsToReviewCount) => {
  const mailOptions = {
    from: `"Flashcard App" <${process.env.EMAIL_USER}>`,
    to,
    subject: "📚 Nhắc nhở ôn tập từ vựng",
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 480px; margin: auto; padding: 24px; border: 1px solid #e0e0e0; border-radius: 8px;">
        <h2 style="color: #4F46E5; text-align: center;">Đến giờ học rồi!</h2>
        <p style="color: #333; line-height: 1.5;">Chào <strong>${username}</strong>,</p>
        <p style="color: #333; line-height: 1.5;">Hôm nay bạn có <span style="font-size: 18px; font-weight: bold; color: #E11D48;">${cardsToReviewCount}</span> từ vựng đang chờ được ôn tập.</p>
        <p style="color: #333; line-height: 1.5;">Hãy vào ứng dụng để tiếp tục chuỗi ngày học chăm chỉ của bạn nhé!</p>
        <div style="text-align: center; margin: 32px 0;">
          <a href="${process.env.FRONTEND_URL || 'http://localhost:5173'}" style="background-color: #4F46E5; color: white; padding: 12px 24px; text-decoration: none; border-radius: 4px; font-weight: bold;">Vào học ngay</a>
        </div>
      </div>
    `,
  };

  try {
    await transporter.sendMail(mailOptions);
    console.log(`Reminder sent to ${to}`);
  } catch (error) {
    console.error("Error sending reminder email:", error);
  }
};

const sendEventRegistrationEmail = async (to, username, eventName, eventDetails) => {
  const mailOptions = {
    from: `"EduLingo" <${process.env.EMAIL_USER}>`,
    to,
    subject: `🎉 Đăng ký thành công sự kiện: ${eventName}`,
    html: `
      <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 500px; margin: auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 16px; background-color: #ffffff;">
        <h2 style="color: #064E3B; text-align: center; margin-bottom: 24px;">Đăng Ký Sự Kiện Thành Công!</h2>
        <p style="color: #334155; line-height: 1.6; font-size: 15px;">Xin chào <strong>${username}</strong>,</p>
        <p style="color: #334155; line-height: 1.6; font-size: 15px;">Chúc mừng bạn đã đăng ký tham gia thành công sự kiện <strong>${eventName}</strong>. Dưới đây là thông tin chi tiết:</p>
        
        <div style="background-color: #f0fdf4; border: 1px solid #dcfce7; padding: 16px; border-radius: 12px; margin: 20px 0;">
          <table style="width: 100%; font-size: 14px; color: #1e3a1e; border-collapse: collapse;">
            <tr style="border-bottom: 1px dashed #bbf7d0;">
              <td style="padding: 8px 0; font-weight: bold; width: 35%;">Thời gian:</td>
              <td style="padding: 8px 0;">${eventDetails.time} (Ngày ${eventDetails.day}/${eventDetails.month})</td>
            </tr>
            <tr style="border-bottom: 1px dashed #bbf7d0;">
              <td style="padding: 8px 0; font-weight: bold;">Thời lượng:</td>
              <td style="padding: 8px 0;">${eventDetails.duration}</td>
            </tr>
            <tr style="border-bottom: 1px dashed #bbf7d0;">
              <td style="padding: 8px 0; font-weight: bold;">Địa điểm:</td>
              <td style="padding: 8px 0;">${eventDetails.location}</td>
            </tr>
            <tr>
              <td style="padding: 8px 0; font-weight: bold;">Người tổ chức:</td>
              <td style="padding: 8px 0;">${eventDetails.organizer}</td>
            </tr>
          </table>
        </div>

        <div style="background-color: #fffbeb; border: 1px solid #fef3c7; padding: 16px; border-radius: 12px; margin: 20px 0; text-align: center;">
          <h3 style="color: #b45309; margin-top: 0; font-size: 16px; margin-bottom: 8px;">🔗 Đường dẫn tham gia (Zoom)</h3>
          <p style="margin: 0; font-size: 14px;">
            <a href="${eventDetails.zoomLink}" style="color: #2563eb; font-weight: bold; word-break: break-all;">${eventDetails.zoomLink}</a>
          </p>
        </div>

        <p style="color: #334155; line-height: 1.6; font-size: 15px;">Hẹn gặp lại bạn tại sự kiện!</p>
        <p style="color: #334155; line-height: 1.6; font-size: 15px;">Trân trọng,<br/><strong>Ban tổ chức EduLingo</strong></p>
        
        <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 24px 0;" />
        <p style="font-size: 11px; color: #94a3b8; text-align: center; margin: 0;">Email này được gửi tự động từ hệ thống EduLingo. Vui lòng không trả lời trực tiếp email này.</p>
      </div>
    `,
  };

  try {
    await transporter.sendMail(mailOptions);
    console.log(`Event registration email sent to ${to} for event ${eventName}`);
  } catch (error) {
    console.error("Error sending event registration email:", error);
    throw new Error("EMAIL_SEND_FAILED");
  }
};

module.exports = { sendOtpEmail, sendReminderEmail, sendEventRegistrationEmail };
