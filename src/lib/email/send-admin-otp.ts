import { Resend } from 'resend';

interface SendAdminOtpParams {
  email: string;
  name?: string | null;
  otp: string;
  reason?: 'SETUP' | 'RESET';
}

export async function sendAdminOtpEmail({
  email,
  name,
  otp,
  reason = 'SETUP',
}: SendAdminOtpParams): Promise<{ success: boolean; error?: string; simulated?: boolean; deliveryId?: string }> {
  const isReset = reason === 'RESET';
  const subject = isReset
    ? 'DhanAI Admin Security — OTP to Reset Two-Factor Authentication'
    : 'DhanAI Admin Access — Your One-Time Passcode for Dual-Factor Setup';

  const recipientName = name || 'Admin';

  const htmlContent = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 560px; margin: 0 auto; padding: 32px 24px; background: #090d16; color: #f8fafc; border-radius: 16px; border: 1px solid #1e293b;">
      <div style="display: flex; align-items: center; margin-bottom: 24px;">
        <div style="background: #2563eb; color: #ffffff; width: 36px; height: 36px; border-radius: 8px; display: inline-flex; align-items: center; justify-content: center; font-weight: 900; font-size: 18px; margin-right: 12px; text-align: center; line-height: 36px;">
          Đ
        </div>
        <span style="font-size: 18px; font-weight: 800; color: #ffffff; letter-spacing: -0.5px;">DhanAI Security Governance</span>
      </div>

      <h2 style="font-size: 20px; font-weight: 700; color: #ffffff; margin: 0 0 12px;">
        ${isReset ? 'Two-Factor Authentication Reset Request' : 'Admin Dual-Factor Authentication Setup'}
      </h2>

      <p style="font-size: 14px; line-height: 22px; color: #94a3b8; margin: 0 0 20px;">
        Hello <strong style="color: #e2e8f0;">${recipientName}</strong>,<br/>
        ${
          isReset
            ? 'A request was made from your profile to <strong>wipe and reset your Google Authenticator setup</strong> for the DhanAI Admin Panel.'
            : 'You are setting up <strong>Google Authenticator Dual-Factor Authentication (MFA)</strong> to access the DhanAI Admin Portal.'
        }
      </p>

      <div style="background: #0f172a; border: 1px solid #334155; border-radius: 12px; padding: 20px; text-align: center; margin: 24px 0;">
        <span style="font-size: 12px; font-weight: 600; text-transform: uppercase; letter-spacing: 1px; color: #64748b; display: block; margin-bottom: 8px;">
          Your One-Time Passcode (OTP)
        </span>
        <div style="font-family: monospace; font-size: 32px; font-weight: 800; letter-spacing: 6px; color: #38bdf8;">
          ${otp}
        </div>
        <span style="font-size: 12px; color: #94a3b8; display: block; margin-top: 8px;">
          Valid for 10 minutes · Do not share this code with anyone
        </span>
      </div>

      <p style="font-size: 12px; line-height: 18px; color: #64748b; margin: 24px 0 0;">
        If you did not request this administrative action, please check your account security immediately or contact the system administrator.
      </p>
    </div>
  `;

  // Always log in development so the admin/developer can immediately see it in the console
  console.log(`\n=========================================`);
  console.log(`[ADMIN OTP EMAIL] (${reason})`);
  console.log(`To: ${email}`);
  console.log(`Code: ${otp}`);
  console.log(`Valid for: 10 minutes`);
  console.log(`=========================================\n`);

  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey || apiKey === 're_placeholder' || apiKey.startsWith('demo-')) {
    return { success: true, simulated: true };
  }

  try {
    const resend = new Resend(apiKey);
    const fromAddress = process.env.EMAIL_FROM || 'DhanAI Security <onboarding@resend.dev>';
    const resendRes = await resend.emails.send({
      from: fromAddress,
      to: email,
      subject,
      html: htmlContent,
    });

    if (resendRes.error) {
      console.error('[sendAdminOtpEmail] Resend API error:', resendRes.error);
      return { success: false, error: resendRes.error.message };
    }

    console.log('[sendAdminOtpEmail] Successfully sent email via Resend, id:', resendRes.data?.id);
    return { success: true, deliveryId: resendRes.data?.id };
  } catch (error: any) {
    console.error('[sendAdminOtpEmail] Failed to send via Resend:', error?.message || error);
    return { success: false, error: error?.message };
  }
}
