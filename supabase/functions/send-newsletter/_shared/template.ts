// Pure HTML/text email template builder — no Deno, no npm imports.
// Safe to import in vitest tests.

export interface RenderEmailArgs {
  bodyHtml: string
  bodyText: string | null
  siteUrl: string
  unsubscribeUrl: string
}

// Absolute, HTTPS URL of the official site logo as served by the production
// website (Vite copies public/ into the deployed static bundle, so
// /images/logo.png is the same asset the live site renders in its header and
// footer). Built from the configured site URL so it always matches the origin
// that owns the unsubscribe links.
export function buildLogoUrl(siteUrl: string): string {
  const origin = siteUrl.replace(/\/+$/, '')
  return `${origin}/images/logo.png`
}

export function stripHtmlTags(html: string): string {
  return html
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|h[1-6]|li|tr)>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

export function renderEmailHtml(args: RenderEmailArgs): string {
  const logoUrl = buildLogoUrl(args.siteUrl)
  return `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style type="text/css">
    @media only screen and (max-width:620px) {
      .mail-container { width: 100% !important; max-width: 100% !important; }
      .mail-cell-inner { padding-left: 20px !important; padding-right: 20px !important; }
    }
  </style>
</head>
<body style="margin:0;padding:0;background-color:#f4f7fb;font-family:Arial,Helvetica,'Segoe UI',Tahoma,sans-serif;">
<table role="presentation" width="100%" border="0" cellpadding="0" cellspacing="0" bgcolor="#f4f7fb" style="background-color:#f4f7fb;">
  <tr>
    <td align="center" valign="top" style="padding:24px 12px;">
      <table role="presentation" class="mail-container" border="0" cellpadding="0" cellspacing="0" width="600" bgcolor="#ffffff" style="background-color:#ffffff;border-radius:10px;max-width:600px;width:100%;">
        <tr>
          <td align="center" bgcolor="#ffffff" style="padding:28px 24px 22px;border-bottom:3px solid #0066cc;">
            <a href="${args.siteUrl}" target="_blank" style="text-decoration:none;border:0;">
              <img
                src="${logoUrl}"
                alt="TECH VISION DZ"
                width="180"
                height="92"
                style="display:block;border:0;outline:none;text-decoration:none;max-width:100%;height:auto;"
              />
            </a>
          </td>
        </tr>
        <tr>
          <td dir="auto" lang="ar" style="padding:24px 32px;font-size:16px;line-height:1.7;color:#2c2e33;">
            ${args.bodyHtml}
          </td>
        </tr>
        <tr>
          <td class="mail-cell-inner" style="padding:20px 32px;border-top:1px solid #e6e9ef;text-align:center;font-size:12px;color:#666b76;line-height:1.6;">
            <a href="${args.siteUrl}" target="_blank" style="color:#0066cc;text-decoration:none;font-weight:bold;font-size:13px;">TECH VISION DZ</a>
            <p style="margin:10px 0 4px 0;">استلمت هذا البريد لأنك مشترك في النشرة البريدية للموقع.</p>
            <p style="margin:0;"><a href="${args.unsubscribeUrl}" style="color:#cc0000;text-decoration:underline;">إلغاء الاشتراك من هذه النشرة</a></p>
          </td>
        </tr>
      </table>
    </td>
  </tr>
</table>
</body>
</html>`
}

export function renderEmailText(args: RenderEmailArgs): string {
  const bodyText =
    args.bodyText && args.bodyText.length > 0
      ? args.bodyText
      : stripHtmlTags(args.bodyHtml)

  return [
    'TECH VISION DZ',
    '',
    bodyText,
    '',
    '---',
    'You received this email because you are subscribed to our newsletter.',
    `To unsubscribe, visit: ${args.unsubscribeUrl}`,
  ].join('\n')
}