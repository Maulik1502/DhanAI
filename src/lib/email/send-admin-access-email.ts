import { Resend } from 'resend';

interface SendAdminAccessParams {
  email: string;
  name?: string | null;
  action: 'GRANT' | 'UPDATE' | 'REVOKE';
  grantedByEmail: string;
  modules?: string[];
  notes?: string | null;
}

export async function sendAdminAccessEmail({
  email,
  name,
  action,
  grantedByEmail,
  modules = [],
  notes,
}: SendAdminAccessParams): Promise<{ success: boolean; error?: string; simulated?: boolean }> {
  const titles = {
    GRANT: 'Administrative Access Granted — DhanAI Governance Console',
    UPDATE: 'Administrative Permissions Updated — DhanAI Governance Console',
    REVOKE: 'Administrative Access Revoked — DhanAI Governance Console',
  };

  const subject = titles[action] || 'DhanAI Administrative Notification';
  const recipientName = name || 'Admin Operator';

  const actionDescriptions = {
    GRANT: `You have been officially granted <strong>Delegated Administrator access</strong> to the DhanAI Governance Console by <strong>${grantedByEmail}</strong>.`,
    UPDATE: `Your administrative access permissions have been updated by <strong>${grantedByEmail}</strong>.`,
    REVOKE: `Your administrative privileges on the DhanAI Governance Console have been revoked by <strong>${grantedByEmail}</strong>.`,
  };

  const htmlContent = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 580px; margin: 0 auto; padding: 32px 24px; background: #090d16; color: #f8fafc; border-radius: 16px; border: 1px solid #1e293b;">
      <div style="display: flex; align-items: center; margin-bottom: 24px;">
        <div style="background: #7c3aed; color: #ffffff; width: 38px; height: 38px; border-radius: 10px; display: inline-flex; align-items: center; justify-content: center; font-weight: 900; font-size: 18px; margin-right: 12px; text-align: center; line-height: 38px;">
          🛡️
        </div>
        <div>
          <span style="font-size: 18px; font-weight: 800; color: #ffffff; letter-spacing: -0.5px; display: block;">DhanAI Governance</span>
          <span style="font-size: 11px; color: #a78bfa; font-weight: 600; text-transform: uppercase;">Security & Role-Based Access Control</span>
        </div>
      </div>

      <h2 style="font-size: 19px; font-weight: 700; color: #ffffff; margin: 0 0 14px;">
        ${action === 'REVOKE' ? 'Administrative Access Status: Revoked' : 'Administrative Privileges Notice'}
      </h2>

      <p style="font-size: 14px; line-height: 22px; color: #94a3b8; margin: 0 0 20px;">
        Hello <strong style="color: #e2e8f0;">${recipientName}</strong>,<br/>
        ${actionDescriptions[action]}
      </p>

      ${
        action !== 'REVOKE' && modules.length > 0
          ? `
          <div style="background: #0f172a; border: 1px solid #334155; border-radius: 12px; padding: 20px; margin: 20px 0;">
            <span style="font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 1px; color: #a78bfa; display: block; margin-bottom: 12px;">
              Active Permitted Modules
            </span>
            <ul style="margin: 0; padding-left: 20px; font-size: 13px; color: #cbd5e1; line-height: 22px;">
              ${modules.map((m) => `<li><strong>${m}</strong></li>`).join('')}
            </ul>
            ${notes ? `<p style="font-size: 12px; color: #94a3b8; margin-top: 12px; border-top: 1px solid #1e293b; padding-top: 10px;"><em>Notes: ${notes}</em></p>` : ''}
          </div>
          `
          : ''
      }

      ${
        action !== 'REVOKE'
          ? `
          <div style="background: #1e1b4b; border: 1px solid #4338ca; border-radius: 12px; padding: 16px; margin: 20px 0; font-size: 12px; color: #c7d2fe; line-height: 18px;">
            🔒 <strong>Mandatory Dual-Factor Authentication:</strong> Before accessing the Admin Portal, you must complete your Google Authenticator MFA setup under your DhanAI Profile.
          </div>
          `
          : ''
      }

      <p style="font-size: 12px; line-height: 18px; color: #64748b; margin: 24px 0 0;">
        If you have questions regarding this change, please contact the Master Administrator (${grantedByEmail}).
      </p>
    </div>
  `;

  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey || apiKey.startsWith('re_dummy') || apiKey.length < 10) {
    console.log(`[EMAIL SIMULATED] To: ${email} | Subject: ${subject} | Action: ${action}`);
    return { success: true, simulated: true };
  }

  try {
    const resend = new Resend(apiKey);
    const fromAddress = process.env.EMAIL_FROM || 'DhanAI Security <security@dhanai.com>';
    await resend.emails.send({
      from: fromAddress,
      to: email,
      subject,
      html: htmlContent,
    });
    return { success: true };
  } catch (error: any) {
    console.error('[EMAIL DISPATCH ERROR]', error);
    return { success: false, error: error.message };
  }
}
