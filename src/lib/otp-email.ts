function escapeHtml(value: string) {
  const entities: Record<string, string> = {
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;",
  };
  return value.replace(/[&<>"']/g, (character) => entities[character]);
}

export function createOtpEmail({
  name,
  otp,
  validMinutes,
}: {
  name: string;
  otp: string;
  validMinutes: number;
}) {
  const greetingName = name.trim() || "there";
  return {
    text: `Hello ${greetingName},

Your DMHCA verification code is: ${otp}
This code is valid for ${validMinutes} minutes.

Never share this code with anyone. DMHCA staff will never ask for your OTP via email, call, or message.
If you didn't request this code, please ignore this email.

Need help? Contact support@dmhca.in.
This is an automated message; please do not reply directly.`,
    html: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Your DMHCA verification code</title>
</head>
<body style="margin:0;padding:0;background-color:#fff8fb;font-family:Arial,Helvetica,sans-serif;color:#30213f;">
  <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="border-collapse:collapse;background-color:#fff8fb;">
    <tr>
      <td align="center" style="padding:24px 12px;">
        <!--[if mso]><table role="presentation" cellpadding="0" cellspacing="0" border="0" width="600"><tr><td><![endif]-->
        <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="max-width:600px;border-collapse:separate;border-spacing:0;background-color:#ffffff;border:1px solid #efdae3;border-radius:20px;overflow:hidden;">
          <tr>
            <td style="padding:26px 20px 24px;background-color:#f9e5ee;">
              <p style="margin:0;color:#8b1740;font-size:20px;font-weight:700;letter-spacing:1px;">DMHCA</p>
              <p style="margin:18px 0 7px;color:#bb124d;font-size:11px;font-weight:700;letter-spacing:2px;text-transform:uppercase;">Secure account access</p>
              <h1 style="margin:0;color:#30213f;font-size:27px;line-height:1.25;">Your verification code</h1>
              <p style="margin:10px 0 0;color:#5b5370;font-size:14px;line-height:1.5;">Your medical learning journey, one step closer.</p>
            </td>
          </tr>
          <tr>
            <td style="padding:24px 20px;">
              <p style="margin:0 0 12px;color:#30213f;font-size:16px;line-height:1.5;overflow-wrap:anywhere;word-break:break-word;">Hello ${escapeHtml(greetingName)},</p>
              <p style="margin:0;color:#5b5370;font-size:15px;line-height:1.6;">Use the one-time password below to complete your DMHCA account verification.</p>
              <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="margin:24px 0;border-collapse:separate;border-spacing:0;">
                <tr>
                  <td align="center" style="padding:20px 12px;background-color:#fff4f9;border:1px solid #efdae3;border-radius:14px;">
                    <p style="margin:0 0 10px;color:#8b1740;font-size:12px;font-weight:700;letter-spacing:1px;text-transform:uppercase;">One-time password</p>
                    <p style="margin:0;color:#8b1740;font-family:Courier New,monospace;font-size:30px;font-weight:700;letter-spacing:3px;line-height:1.3;">${escapeHtml(otp)}</p>
                    <p style="margin:12px 0 0;color:#5b5370;font-size:13px;">Valid for ${validMinutes} minutes</p>
                  </td>
                </tr>
              </table>
              <!--[if mso]></td></tr></table><![endif]-->
              <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="border-collapse:separate;border-spacing:0;">
                <tr>
                  <td style="padding:15px 16px;background-color:#f9eaf1;border-left:3px solid #bb124d;border-radius:6px;">
                    <p style="margin:0 0 5px;color:#70213e;font-size:14px;font-weight:700;">Keep your code private</p>
                    <p style="margin:0;color:#5b5370;font-size:13px;line-height:1.6;">Never share this code with anyone. DMHCA staff will never ask for your OTP via email, call, or message.</p>
                  </td>
                </tr>
              </table>
              <p style="margin:22px 0 0;color:#5b5370;font-size:13px;line-height:1.6;"><strong style="color:#30213f;">Didn't request this code?</strong><br>Please ignore this email.</p>
              <p style="margin:20px 0 0;padding-top:20px;border-top:1px solid #efdae3;color:#5b5370;font-size:13px;line-height:1.6;">Need help? Contact <a href="mailto:support@dmhca.in" style="color:#a20d43;text-decoration:underline;">support@dmhca.in</a>.</p>
            </td>
          </tr>
        </table>
        <p style="margin:16px 0 0;color:#786b76;font-size:12px;line-height:1.5;">This is an automated message; please do not reply directly.</p>
      </td>
    </tr>
  </table>
</body>
</html>`,
  };
}
