const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  service: 'gmail', // You can change this to your email provider (e.g. Outlook, SendGrid)
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS, // For Gmail, use an App Password
  },
});

/**
 * Send an OTP code to the provided email address
 * @param {string} toEmail - The recipient's email address
 * @param {string} otp - The 6-digit OTP code to send
 */
async function sendOTPEmail(toEmail, otp) {
  const mailOptions = {
    from: `"UrbanPulse Security" <${process.env.SMTP_USER}>`,
    to: toEmail,
    subject: 'Your UrbanPulse Verification Code',
    text: `Your one-time password (OTP) is: ${otp}. This code expires in 5 minutes.`,
    html: `
      <div style="font-family: 'Helvetica Neue', Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #333;">
        <h2 style="color: #0d9488;">Verification Code</h2>
        <p>Hello,</p>
        <p>Your one-time password (OTP) to authenticate with UrbanPulse is:</p>
        <div style="background-color: #f8fafc; padding: 20px; border-radius: 8px; text-align: center; margin: 30px 0; border: 1px solid #e2e8f0;">
          <strong style="font-size: 36px; letter-spacing: 6px; color: #0f172a;">${otp}</strong>
        </div>
        <p style="color: #64748b; font-size: 14px; line-height: 1.5;">This code will expire in exactly 5 minutes. Please do not share this code with anyone. If you did not request this OTP, please safely ignore this email or secure your account.</p>
        <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 32px 0 16px 0;" />
        <p style="color: #94a3b8; font-size: 12px; text-align: center;">UrbanPulse Team • Making Cities Greener</p>
      </div>
    `,
  };

  try {
    const info = await transporter.sendMail(mailOptions);
    console.log(`OTP email dispatched successfully to ${toEmail}: ${info.messageId}`);
    return true;
  } catch (error) {
    console.error('Failed to send OTP email via Nodemailer:', error);
    return false;
  }
}

module.exports = {
  sendOTPEmail,
};
