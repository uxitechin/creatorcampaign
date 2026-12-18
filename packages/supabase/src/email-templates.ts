export interface BrandedEmailContent {
  subject: string;
  html: string;
  text: string;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildFourDigitOtpEmailTemplate({
  rawOtp,
  subject,
  headline,
  greeting,
  intro,
  footerNote,
  ignoreNote,
}: {
  rawOtp: string;
  subject: string;
  headline: string;
  greeting: string;
  intro: string;
  footerNote: string;
  ignoreNote: string;
}): BrandedEmailContent {
  const safeOtp = escapeHtml(rawOtp.trim());

  const html = `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapeHtml(subject)}</title>
  </head>
  <body style="margin:0;padding:0;background-color:#FFF8EF;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#25211E;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#FFF8EF;padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:520px;background-color:#FFFFFF;border-radius:24px;border:1px solid #F2DFCF;box-shadow:0 12px 30px rgba(217,71,30,0.08);overflow:hidden;">
            <tr>
              <td style="background:linear-gradient(135deg,#F15A24,#D9471E);padding:24px 32px;text-align:center;">
                <div style="display:inline-block;background-color:rgba(255,255,255,0.18);color:#FFFFFF;font-size:11px;font-weight:800;letter-spacing:1.2px;text-transform:uppercase;padding:6px 12px;border-radius:999px;">
                  CREATORS CAMPAIGN
                </div>
                <h1 style="margin:14px 0 0 0;color:#FFFFFF;font-size:22px;font-weight:800;line-height:1.3;">
                  ${escapeHtml(headline)}
                </h1>
              </td>
            </tr>
            <tr>
              <td style="padding:32px;">
                <p style="margin:0 0 14px 0;font-size:15px;font-weight:700;color:#25211E;">
                  ${escapeHtml(greeting)}
                </p>
                <p style="margin:0 0 24px 0;font-size:14px;line-height:1.6;color:#5C4F47;">
                  ${escapeHtml(intro)}
                </p>
                <div style="margin:0 0 24px 0;padding:22px 16px;background-color:#FFF4EC;border:2px dashed #F15A24;border-radius:16px;text-align:center;">
                  <div style="font-size:11px;font-weight:700;letter-spacing:1px;text-transform:uppercase;color:#C93B1B;margin-bottom:10px;">
                    4-Digit Verification Code
                  </div>
                  <div style="font-size:36px;font-weight:800;letter-spacing:12px;padding-left:12px;color:#25211E;font-family:'Courier New',Courier,monospace;">
                    ${safeOtp}
                  </div>
                </div>
                <p style="margin:0 0 12px 0;font-size:13px;line-height:1.6;color:#5C4F47;">
                  This 4-digit code expires in 10 minutes.
                </p>
                <p style="margin:0 0 24px 0;font-size:13px;line-height:1.6;color:#75665D;">
                  ${escapeHtml(ignoreNote)}
                </p>
                <p style="margin:0;font-size:14px;font-weight:700;color:#25211E;">
                  Regards,<br />
                  <span style="color:#D9471E;">CREATORS CAMPAIGN Team</span>
                </p>
              </td>
            </tr>
            <tr>
              <td style="background-color:#FAF1E8;padding:16px 32px;text-align:center;font-size:11px;color:#75665D;border-top:1px solid #F0E1D4;">
                ${escapeHtml(footerNote)}
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  const text = [
    greeting,
    '',
    intro,
    '',
    `4-Digit Verification Code: ${rawOtp.trim()}`,
    '',
    'This 4-digit code expires in 10 minutes.',
    ignoreNote,
    '',
    'Regards,',
    'CREATORS CAMPAIGN Team',
  ].join('\n');

  return { subject, html, text };
}

/**
 * Generates the branded CREATORS CAMPAIGN 4-digit Email OTP verification template
 * using our orange (#F15A24) and warm cream (#FFF8EF) visual identity.
 */
export function buildOwnerOtpVerificationEmail(rawOtp: string): BrandedEmailContent {
  return buildFourDigitOtpEmailTemplate({
    rawOtp,
    subject: 'Verify Your Business Owner Account',
    headline: 'Verify Your Business Owner Account',
    greeting: 'Welcome to Creators Campaign!',
    intro:
      'Enter the 4-digit verification code below on the registration page to confirm your email address and complete your Business Owner account setup.',
    ignoreNote: 'If you did not request this registration, you can safely ignore this email.',
    footerNote: 'Businesses Create. Creators Apply. · Email Verification',
  });
}

/**
 * Generates the branded CREATORS CAMPAIGN 4-digit Password Reset OTP email template.
 */
export function buildOwnerPasswordResetOtpEmail(rawOtp: string): BrandedEmailContent {
  return buildFourDigitOtpEmailTemplate({
    rawOtp,
    subject: 'Reset Your Business Owner Password',
    headline: 'Password Reset Verification Code',
    greeting: 'Reset Your Password',
    intro:
      'Enter the 4-digit verification code below on the Owner Sign In page to verify your identity and set a new password.',
    ignoreNote:
      'If you did not request a password reset, you can safely ignore this email and keep your current password.',
    footerNote: 'Businesses Create. Creators Apply. · Password Recovery',
  });
}
