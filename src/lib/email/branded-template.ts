import "server-only";

import { brandAssets } from "@/lib/branding/brand-assets";
import { escapeEmailHtml } from "@/lib/email/resend";

type BrandedEmailOptions = {
  title: string;
  message: string;
  actionLabel: string;
  actionUrl: string;
  notice?: string;
};

export function createBrandedEmailHtml({
  title,
  message,
  actionLabel,
  actionUrl,
  notice,
}: BrandedEmailOptions) {
  const safeTitle = escapeEmailHtml(title);
  const safeMessage = escapeEmailHtml(message);
  const safeActionLabel = escapeEmailHtml(actionLabel);
  const safeActionUrl = escapeEmailHtml(actionUrl);
  const logoUrl = escapeEmailHtml(new URL(brandAssets.light.header, actionUrl).href);

  return `<!doctype html>
<html lang="ro">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>${safeTitle}</title>
  </head>
  <body style="margin:0;background-color:#e3efff;color:#10233f;font-family:Arial,sans-serif;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#e3efff;">
      <tr>
        <td align="center" style="padding:24px 16px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;border:1px solid #bfd2e8;border-radius:16px;background-color:#ffffff;">
            <tr>
              <td align="left" style="padding:24px;color:#10233f;font-family:Arial,sans-serif;">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                  <tr><td style="padding:0 0 16px;">
                    <img src="${logoUrl}" alt="Universident" width="160" height="32" style="display:block;border:0;color:#10233f;font-size:16px;font-weight:bold;">
                  </td></tr>
                  <tr><td style="padding:0 0 16px;">
                    <h1 style="margin:0;font-size:24px;line-height:1.3;">${safeTitle}</h1>
                  </td></tr>
                  <tr><td style="padding:0 0 16px;">
                    <p style="margin:0;font-size:16px;line-height:1.5;">${safeMessage}</p>
                  </td></tr>
                  <tr><td${notice ? ' style="padding:0 0 16px;"' : ""}>
                    <a href="${safeActionUrl}" style="display:inline-block;border-radius:10px;background-color:#2563eb;color:#ffffff;padding:12px 18px;font-size:16px;line-height:1.5;text-decoration:none;font-weight:bold;">${safeActionLabel}</a>
                  </td></tr>${notice ? `
                  <tr><td>
                    <p style="margin:0;color:#5b6f8a;font-size:14px;line-height:1.5;">${escapeEmailHtml(notice)}</p>
                  </td></tr>` : ""}
                </table>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}
