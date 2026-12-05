import nodemailer from 'nodemailer';

function getSmtpConfig() {
  const user = process.env.SMTP_USER?.trim() || '';
  const pass = process.env.SMTP_PASS?.trim() || '';
  const host = process.env.SMTP_HOST?.trim() || 'smtp.gmail.com';
  const port = Number(process.env.SMTP_PORT || 465);
  const from = process.env.SMTP_FROM?.trim() || user;

  return { host, port, user, pass, from };
}

export function isMailerConfigured(): boolean {
  const { user, pass } = getSmtpConfig();
  return Boolean(user && pass);
}

/**
 * Sends a 6-digit password reset code using configured SMTP credentials.
 */
export async function sendPasswordResetEmail(params: {
  to: string;
  name: string;
  code: string;
}): Promise<void> {
  const { host, port, user, pass, from } = getSmtpConfig();

  if (!user || !pass) {
    throw new Error('SMTP_USER and SMTP_PASS are not configured.');
  }

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
  });

  await transporter.sendMail({
    from: `"TCC ActiPass" <${from}>`,
    to: params.to,
    subject: 'TCC ActiPass — Password Reset Code',
    text: [
      `Hello ${params.name},`,
      '',
      `Your password reset code is: ${params.code}`,
      '',
      'This code will expire in 15 minutes.',
      'If you did not request a password reset, you can safely ignore this email.',
    ].join('\n'),
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; border: 1px solid #e5d8c8; border-radius: 12px;">
        <h2 style="color: #500c14; margin: 0 0 12px;">TCC ActiPass Password Reset</h2>
        <p style="color: #334155; font-size: 14px; line-height: 1.5;">
          Hello <strong>${params.name}</strong>,
        </p>
        <p style="color: #334155; font-size: 14px; line-height: 1.5;">
          Use the 6-digit verification code below to reset your password:
        </p>
        <div style="background: #faf7f2; border: 1px solid #d9cbba; border-radius: 8px; padding: 16px; text-align: center; margin: 20px 0;">
          <span style="font-size: 28px; font-weight: bold; letter-spacing: 6px; color: #500c14; font-family: monospace;">
            ${params.code}
          </span>
        </div>
        <p style="color: #64748b; font-size: 12px; line-height: 1.5;">
          This code expires in <strong>15 minutes</strong>. If you did not request this, you can safely ignore this email.
        </p>
      </div>
    `,
  });
}
