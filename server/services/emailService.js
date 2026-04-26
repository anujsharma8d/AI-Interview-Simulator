const nodemailer = require('nodemailer');

// Create reusable transporter
const createTransporter = () => {
  return nodemailer.createTransport({
    service: process.env.EMAIL_SERVICE || 'gmail',
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS, // Use App Password for Gmail
    },
  });
};

/**
 * Send OTP email to user
 * @param {string} to - Recipient email
 * @param {string} otp - 6-digit OTP code
 * @param {string} name - Recipient name
 */
const sendOtpEmail = async (to, otp, name) => {
  const transporter = createTransporter();

  const mailOptions = {
    from: `"InterviewAI" <${process.env.EMAIL_USER}>`,
    to,
    subject: 'Your InterviewAI Login OTP',
    html: `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        </head>
        <body style="margin:0;padding:0;background:#0a0a0f;font-family:'Segoe UI',Arial,sans-serif;">
          <table width="100%" cellpadding="0" cellspacing="0" style="background:#0a0a0f;padding:40px 20px;">
            <tr>
              <td align="center">
                <table width="480" cellpadding="0" cellspacing="0" style="background:#111827;border-radius:16px;border:1px solid #1f2937;overflow:hidden;">
                  
                  <!-- Header -->
                  <tr>
                    <td style="background:linear-gradient(135deg,#4f46e5,#7c3aed);padding:32px;text-align:center;">
                      <div style="display:inline-flex;align-items:center;gap:10px;">
                        <div style="width:40px;height:40px;background:rgba(255,255,255,0.2);border-radius:10px;display:inline-block;line-height:40px;text-align:center;font-size:20px;">🧠</div>
                        <span style="font-size:22px;font-weight:700;color:#fff;vertical-align:middle;">InterviewAI</span>
                      </div>
                    </td>
                  </tr>

                  <!-- Body -->
                  <tr>
                    <td style="padding:40px 36px;">
                      <p style="margin:0 0 8px;font-size:24px;font-weight:700;color:#f9fafb;">
                        Hi ${name} 👋
                      </p>
                      <p style="margin:0 0 28px;font-size:15px;color:#9ca3af;line-height:1.6;">
                        Use the OTP below to complete your login. It expires in <strong style="color:#f9fafb;">10 minutes</strong>.
                      </p>

                      <!-- OTP Box -->
                      <div style="background:#1f2937;border:1px solid #374151;border-radius:12px;padding:28px;text-align:center;margin-bottom:28px;">
                        <p style="margin:0 0 8px;font-size:12px;font-weight:600;color:#6b7280;letter-spacing:2px;text-transform:uppercase;">Your OTP Code</p>
                        <div style="font-size:42px;font-weight:800;letter-spacing:12px;color:#6366f1;font-family:'Courier New',monospace;">
                          ${otp}
                        </div>
                      </div>

                      <p style="margin:0 0 6px;font-size:13px;color:#6b7280;">
                        ⏱ This code expires in <strong style="color:#9ca3af;">10 minutes</strong>.
                      </p>
                      <p style="margin:0;font-size:13px;color:#6b7280;">
                        🔒 If you didn't request this, you can safely ignore this email.
                      </p>
                    </td>
                  </tr>

                  <!-- Footer -->
                  <tr>
                    <td style="padding:20px 36px;border-top:1px solid #1f2937;text-align:center;">
                      <p style="margin:0;font-size:12px;color:#4b5563;">
                        © ${new Date().getFullYear()} InterviewAI · Secure Login
                      </p>
                    </td>
                  </tr>

                </table>
              </td>
            </tr>
          </table>
        </body>
      </html>
    `,
  };

  await transporter.sendMail(mailOptions);
};

module.exports = { sendOtpEmail };