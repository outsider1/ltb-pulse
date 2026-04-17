const BREVO_API = 'https://api.brevo.com/v3/smtp/email'

export async function sendUpdateCodeEmail({
  to,
  updateCode,
  role,
  applicationCode,
  region,
  filedDate,
}: {
  to: string
  updateCode: string
  role: string
  applicationCode: string
  region: string
  filedDate: string
}) {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://ltbpulse.ca'
  const updateUrl = `${siteUrl}/update?code=${updateCode}`

  const html = `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"></head>
<body style="font-family: Arial, sans-serif; background: #f9fafb; margin: 0; padding: 40px 20px;">
  <div style="max-width: 480px; margin: 0 auto; background: white; border-radius: 12px; border: 1px solid #e5e7eb; overflow: hidden;">
    <div style="background: #185FA5; padding: 24px 32px;">
      <h1 style="color: white; margin: 0; font-size: 20px; font-weight: 700;">LTB Pulse</h1>
      <p style="color: #bfdbfe; margin: 4px 0 0; font-size: 13px;">Ontario LTB Wait Times</p>
    </div>
    <div style="padding: 32px;">
      <h2 style="color: #111827; margin: 0 0 8px; font-size: 18px;">Timeline logged!</h2>
      <p style="color: #6b7280; font-size: 14px; margin: 0 0 24px; line-height: 1.6;">
        Your anonymous entry has been added to the tracker. Here is your update code —
        save it so you can come back and update your timeline when things change.
      </p>
      <div style="background: #E6F1FB; border: 2px solid #185FA5; border-radius: 10px; padding: 20px; text-align: center; margin-bottom: 24px;">
        <p style="color: #185FA5; font-size: 12px; font-weight: 600; margin: 0 0 8px; text-transform: uppercase; letter-spacing: 0.05em;">Your Update Code</p>
        <p style="color: #185FA5; font-size: 28px; font-weight: 700; letter-spacing: 0.15em; font-family: monospace; margin: 0 0 8px;">${updateCode}</p>
        <p style="color: #3b82f6; font-size: 12px; margin: 0;">Save this to update your timeline later</p>
      </div>
      <div style="background: #f9fafb; border-radius: 8px; padding: 16px; margin-bottom: 24px;">
        <p style="color: #9ca3af; font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.05em; margin: 0 0 10px;">What you submitted</p>
        <table style="width: 100%; font-size: 13px; border-collapse: collapse;">
          <tr><td style="color: #6b7280; padding: 3px 0;">Role</td><td style="color: #111827; font-weight: 500; text-align: right; text-transform: capitalize;">${role}</td></tr>
          <tr><td style="color: #6b7280; padding: 3px 0;">Application</td><td style="color: #111827; font-weight: 500; text-align: right;">${applicationCode}</td></tr>
          <tr><td style="color: #6b7280; padding: 3px 0;">Region</td><td style="color: #111827; font-weight: 500; text-align: right;">${region}</td></tr>
          <tr><td style="color: #6b7280; padding: 3px 0;">Filed date</td><td style="color: #111827; font-weight: 500; text-align: right;">${filedDate}</td></tr>
        </table>
      </div>
      <a href="${updateUrl}" style="display: block; background: #185FA5; color: white; text-align: center; padding: 14px; border-radius: 10px; text-decoration: none; font-weight: 600; font-size: 14px; margin-bottom: 24px;">
        Update my timeline
      </a>
      <p style="color: #9ca3af; font-size: 12px; line-height: 1.6; margin: 0;">
        Or go to <a href="${siteUrl}/update" style="color: #185FA5;">${siteUrl}/update</a> and enter your code manually.
      </p>
    </div>
    <div style="background: #f9fafb; border-top: 1px solid #e5e7eb; padding: 16px 32px;">
      <p style="color: #9ca3af; font-size: 11px; margin: 0; line-height: 1.6;">
        LTB Pulse is a community project and is not affiliated with Tribunals Ontario
        or the Government of Ontario. You received this because you entered your email
        when submitting a timeline.
      </p>
    </div>
  </div>
</body>
</html>`

  const res = await fetch(BREVO_API, {
    method: 'POST',
    headers: {
      'api-key': process.env.BREVO_API_KEY!,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      sender:      { name: 'LTB Pulse', email: 'hello@ltbpulse.ca' },
      to:          [{ email: to }],
      subject:     `Your LTB Pulse update code: ${updateCode}`,
      htmlContent: html,
    }),
  })

  if (!res.ok) {
    const err = await res.text()
    console.error('Brevo email error:', err)
  }
}
