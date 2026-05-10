import nodemailer from "nodemailer";

interface PasswordResetEmailData {
  to: string;
  username: string;
  resetUrl: string;
  expiresInMinutes: number;
}

class EmailService {
  private createTransporter() {
    const host = process.env.SMTP_HOST;
    const port = Number(process.env.SMTP_PORT || 587);
    const secure =
      String(process.env.SMTP_SECURE || "false").toLowerCase() === "true";
    const user = process.env.SMTP_USER;
    const pass = process.env.SMTP_PASS;

    if (!host || !user || !pass) {
      return null;
    }

    return nodemailer.createTransport({
      host,
      port,
      secure,
      auth: {
        user,
        pass,
      },
    });
  }

  async sendPasswordResetEmail(data: PasswordResetEmailData) {
    const transporter = this.createTransporter();
    const from =
      process.env.MAIL_FROM ||
      process.env.SMTP_USER ||
      "no-reply@shopsphere.local";

    const subject = "Đặt lại mật khẩu ShopSphere";
    const html = `
      <div style="font-family: Arial, sans-serif; background:#f7f8fa; padding:24px; color:#111827;">
        <div style="max-width:560px; margin:0 auto; background:#fff; border-radius:16px; padding:32px; border:1px solid #e5e7eb;">
          <h2 style="margin:0 0 16px; color:#0f172a;">Xin chào ${data.username},</h2>
          <p style="margin:0 0 16px; line-height:1.6;">Chúng tôi đã nhận được yêu cầu đặt lại mật khẩu cho tài khoản ShopSphere của bạn.</p>
          <p style="margin:0 0 24px; line-height:1.6;">Liên kết dưới đây có hiệu lực trong ${data.expiresInMinutes} phút:</p>
          <p style="margin:0 0 24px;"><a href="${data.resetUrl}" style="display:inline-block; background:#026987; color:#fff; text-decoration:none; padding:12px 20px; border-radius:999px; font-weight:700;">Đặt lại mật khẩu</a></p>
          <p style="margin:0 0 8px; font-size:14px; color:#6b7280;">Nếu bạn không yêu cầu thay đổi mật khẩu, hãy bỏ qua email này.</p>
          <p style="margin:0; font-size:14px; color:#6b7280; word-break:break-all;">Hoặc mở trực tiếp: ${data.resetUrl}</p>
        </div>
      </div>
    `;

    if (!transporter) {
      console.warn(
        "SMTP is not configured. Password reset link:",
        data.resetUrl,
      );
      return;
    }

    await transporter.sendMail({
      from,
      to: data.to,
      subject,
      html,
    });
  }
}

export default new EmailService();
