import nodemailer from 'nodemailer';
import dns from 'dns';
import AppError from './AppError.js';
import logger from './logger.js'; // Assuming winston logger exists, we'll fallback to console if not imported

// FIX: Node 17+ defaults to IPv6, which causes silent timeouts on Render when connecting to Google's SMTP.
// This forces Node to use IPv4 for DNS resolution.
dns.setDefaultResultOrder('ipv4first');

/**
 * Brand config — change these once, every email updates.
 */
const BRAND = {
  name: 'JobMate',
  color: '#4f46e5',
  colorDark: '#4338ca',
  bg: '#f4f4f7',
  cardBg: '#ffffff',
  text: '#1f2937',
  muted: '#6b7280',
  border: '#e5e7eb',
  danger: '#dc2626',
  logoUrl: process.env.EMAIL_LOGO_URL || '', // optional, falls back to text logo
  supportEmail: process.env.SUPPORT_EMAIL || 'support@jobmate.com',
  websiteUrl: process.env.WEBSITE_URL || 'https://jobmate.in',
  address: process.env.COMPANY_ADDRESS || '', // optional, good practice for deliverability/CAN-SPAM
};
const transporter = this.newTransport();

await transporter.verify();

console.log("SMTP Ready");
export default class Email {
  constructor(user, url = '') {
    this.to = user.email;
    this.firstName = user.name ? user.name.split(' ')[0] : 'there';
    this.url = url;
    this.from = process.env.EMAIL_FROM || `${BRAND.name} <noreply@jobmate.com>`;
  }


  newTransport() {
    return nodemailer.createTransport({
      host: 'smtp.gmail.com',
      port: 465,
      secure: true, // Use port 465 for secure connection, which works better with Google App Passwords
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
      // THIS IS THE CRITICAL FIX FOR RENDER IPV6 ISSUES:
      family: 4, // Force IPv4
    });
  }

  /**
   * Shared HTML shell. Every template renders its content via `bodyHtml`
   * and gets consistent header/footer, dark-mode support, and mobile layout.
   * Table-based layout + inline styles are used deliberately — this is what
   * survives Outlook, Gmail, and Apple Mail without breaking.
   */
  layout({ preheader = '', bodyHtml = '' }) {
    return `<!DOCTYPE html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<meta http-equiv="X-UA-Compatible" content="IE=edge" />
<meta name="color-scheme" content="light dark" />
<meta name="supported-color-schemes" content="light dark" />
<title>${BRAND.name}</title>
<!--[if mso]>
<noscript>
  <xml>
    <o:OfficeDocumentSettings>
      <o:PixelsPerInch>96</o:PixelsPerInch>
    </o:OfficeDocumentSettings>
  </xml>
</noscript>
<![endif]-->
<style>
  body, table, td, a { -webkit-text-size-adjust: 100%; -ms-text-size-adjust: 100%; }
  table, td { mso-table-lspace: 0pt; mso-table-rspace: 0pt; }
  img { -ms-interpolation-mode: bicubic; border: 0; height: auto; line-height: 100%; outline: none; text-decoration: none; }
  body { margin: 0; padding: 0; width: 100% !important; height: 100% !important; background-color: ${BRAND.bg}; }
  a { color: ${BRAND.color}; }

  .btn:hover { background-color: ${BRAND.colorDark} !important; }

  @media screen and (max-width: 600px) {
    .container { width: 100% !important; }
    .px-32 { padding-left: 20px !important; padding-right: 20px !important; }
  }

  @media (prefers-color-scheme: dark) {
    .bg-body { background-color: #0b0b0f !important; }
    .bg-card { background-color: #17171d !important; }
    .text-main { color: #f3f4f6 !important; }
    .text-muted { color: #9ca3af !important; }
    .border-soft { border-color: #2a2a33 !important; }
  }
</style>
</head>
<body class="bg-body" style="margin:0; padding:0; background-color:${BRAND.bg};">
  <!-- Preheader: shows as inbox preview text, hidden in body -->
  <div style="display:none; max-height:0; overflow:hidden; opacity:0; font-size:1px; line-height:1px; color:${BRAND.bg};">
    ${preheader}
    ${'&nbsp;&zwnj;'.repeat(40)}
  </div>

  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:${BRAND.bg};">
    <tr>
      <td align="center" style="padding: 40px 16px;">
        <table role="presentation" class="container" width="600" cellpadding="0" cellspacing="0" style="width:600px; max-width:600px;">

          <!-- Logo / brand header -->
          <tr>
            <td align="center" style="padding-bottom: 24px;">
              ${BRAND.logoUrl
        ? `<img src="${BRAND.logoUrl}" alt="${BRAND.name}" width="140" style="display:block;" />`
        : `<span style="font-family: -apple-system, Segoe UI, Roboto, Helvetica, Arial, sans-serif; font-size: 22px; font-weight: 700; color: ${BRAND.color};">${BRAND.name}</span>`
      }
            </td>
          </tr>

          <!-- Card -->
          <tr>
            <td class="bg-card" style="background-color:${BRAND.cardBg}; border-radius: 12px; overflow: hidden; box-shadow: 0 1px 3px rgba(0,0,0,0.06);">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td class="px-32" style="padding: 40px 40px;">
                    ${bodyHtml}
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td align="center" style="padding: 24px 16px 0;">
              <table role="presentation" cellpadding="0" cellspacing="0">
                <tr>
                  <td align="center" style="font-family: -apple-system, Segoe UI, Roboto, Helvetica, Arial, sans-serif; font-size: 12px; line-height: 20px; color: ${BRAND.muted};">
                    Need help? <a href="mailto:${BRAND.supportEmail}" style="color:${BRAND.muted}; text-decoration: underline;">${BRAND.supportEmail}</a>
                    &nbsp;&middot;&nbsp;
                    <a href="${BRAND.websiteUrl}" style="color:${BRAND.muted}; text-decoration: underline;">${BRAND.websiteUrl.replace(/^https?:\/\//, '')}</a>
                    ${BRAND.address ? `<br/>${BRAND.address}` : ''}
                    <br/>&copy; ${new Date().getFullYear()} ${BRAND.name}. All rights reserved.
                  </td>
                </tr>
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

  // Reusable content-level pieces --------------------------------------

  heading(text) {
    return `<h1 class="text-main" style="margin: 0 0 16px; font-family: -apple-system, Segoe UI, Roboto, Helvetica, Arial, sans-serif; font-size: 22px; line-height: 1.3; font-weight: 700; color: ${BRAND.text};">${text}</h1>`;
  }

  paragraph(text) {
    return `<p class="text-main" style="margin: 0 0 16px; font-family: -apple-system, Segoe UI, Roboto, Helvetica, Arial, sans-serif; font-size: 15px; line-height: 1.6; color: ${BRAND.text};">${text}</p>`;
  }

  button(label, url) {
    return `
      <table role="presentation" cellpadding="0" cellspacing="0" style="margin: 28px 0;">
        <tr>
          <td align="center" style="border-radius: 8px;" bgcolor="${BRAND.color}">
            <a href="${url}" target="_blank" class="btn"
              style="display:inline-block; padding: 13px 28px; font-family: -apple-system, Segoe UI, Roboto, Helvetica, Arial, sans-serif; font-size: 15px; font-weight: 600; color: #ffffff; text-decoration: none; border-radius: 8px;">
              ${label}
            </a>
          </td>
        </tr>
      </table>`;
  }

  fallbackLink(url) {
    return `
      <p class="text-muted" style="margin: 0 0 4px; font-family: -apple-system, Segoe UI, Roboto, Helvetica, Arial, sans-serif; font-size: 13px; color: ${BRAND.muted};">
        Or copy and paste this link into your browser:
      </p>
      <p style="margin: 0; font-family: -apple-system, Segoe UI, Roboto, Helvetica, Arial, sans-serif; font-size: 13px; word-break: break-all;">
        <a href="${url}" style="color:${BRAND.color};">${url}</a>
      </p>`;
  }

  banner(text, tone = 'info') {
    const palette = {
      info: { bg: '#eef2ff', border: '#c7d2fe', color: BRAND.colorDark },
      warning: { bg: '#fffbeb', border: '#fde68a', color: '#b45309' },
      danger: { bg: '#fef2f2', border: '#fecaca', color: BRAND.danger },
    }[tone];

    return `
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin: 4px 0 24px;">
        <tr>
          <td style="background-color:${palette.bg}; border: 1px solid ${palette.border}; border-radius: 8px; padding: 12px 16px;">
            <p style="margin:0; font-family: -apple-system, Segoe UI, Roboto, Helvetica, Arial, sans-serif; font-size: 13px; line-height: 1.5; color:${palette.color};">
              ${text}
            </p>
          </td>
        </tr>
      </table>`;
  }

  divider() {
    return `<hr class="border-soft" style="border: none; border-top: 1px solid ${BRAND.border}; margin: 24px 0;" />`;
  }

  detailRow(label, value) {
    return `
      <tr>
        <td style="padding: 6px 0; font-family: -apple-system, Segoe UI, Roboto, Helvetica, Arial, sans-serif; font-size: 13px; color: ${BRAND.muted}; width: 140px;">${label}</td>
        <td style="padding: 6px 0; font-family: -apple-system, Segoe UI, Roboto, Helvetica, Arial, sans-serif; font-size: 13px; color: ${BRAND.text}; font-weight: 600;">${value}</td>
      </tr>`;
  }

  // Sending ---------------------------------------------------------------

  async send(subject, textContent, htmlContent = null) {
    try {
      const transporter = this.newTransport();
      await transporter.verify();
      console.log("SMTP Ready");

      const mailOptions = {
        from: this.from,
        to: this.to,
        subject,
        text: textContent,
        ...(htmlContent && { html: htmlContent }),
      };

      const info = await transporter.sendMail(mailOptions);
      if (logger && logger.info) {
        logger.info(`Email sent to ${this.to}: ${info.messageId}`);
      } else {
        console.log(`Email sent to ${this.to}: ${info.messageId}`);
      }
      return info;
    } catch (error) {
      if (logger && logger.error) {
        logger.error('Error sending email', { error: error.message, stack: error.stack });
      } else {
        console.error('Error sending email:', error);
      }
      throw new AppError('There was an error sending the email. Try again later!', 500);
    }
  }

  // Templates ---------------------------------------------------------------

  async sendWelcome() {
    const text = `Welcome to ${BRAND.name}, ${this.firstName}!\n\nWe're glad to have you on board. You can now start applying to jobs and managing your profile.\n\nGet started: ${this.url}`;

    const body = `
      ${this.heading(`Welcome, ${this.firstName} 👋`)}
      ${this.paragraph(`We're glad to have you on board at ${BRAND.name}. Your account is ready — you can start applying to jobs and building out your profile right away.`)}
      ${this.button('Get Started', this.url)}
      ${this.fallbackLink(this.url)}
    `;

    const html = this.layout({
      preheader: `Your ${BRAND.name} account is ready to go.`,
      bodyHtml: body,
    });

    await this.send(`Welcome to ${BRAND.name}!`, text, html);
  }

  async sendPasswordReset() {
    const text = `Hi ${this.firstName},\n\nYou requested a password reset. Use the link below to reset your password. This link is valid for 10 minutes.\n\n${this.url}\n\nIf you didn't request this, you can safely ignore this email — your password won't be changed.`;

    const body = `
      ${this.heading('Reset your password')}
      ${this.paragraph(`Hi ${this.firstName}, we received a request to reset the password for your ${BRAND.name} account.`)}
      ${this.button('Reset Password', this.url)}
      ${this.fallbackLink(this.url)}
      ${this.divider()}
      ${this.banner('This link expires in 10 minutes. If you didn\'t request a password reset, you can safely ignore this email.', 'warning')}
    `;

    const html = this.layout({
      preheader: 'Reset your password — this link expires in 10 minutes.',
      bodyHtml: body,
    });

    await this.send('Reset your password (valid for 10 minutes)', text, html);
  }

  async sendLoginAlert(ip, userAgent) {
    const text = `Hi ${this.firstName},\n\nA new login to your ${BRAND.name} account was detected.\n\nIP Address: ${ip || 'Unknown'}\nDevice/Browser: ${userAgent || 'Unknown'}\n\nIf this was you, no action is needed. If you didn't log in, please reset your password immediately.`;

    const body = `
      ${this.heading('New login detected')}
      ${this.paragraph(`Hi ${this.firstName}, we noticed a new login to your ${BRAND.name} account.`)}
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin: 8px 0 24px;">
        ${this.detailRow('IP Address', ip || 'Unknown')}
        ${this.detailRow('Device / Browser', userAgent || 'Unknown')}
        ${this.detailRow('Time', new Date().toUTCString())}
      </table>
      ${this.paragraph('If this was you, no action is needed.')}
      ${this.banner('If you did not log in recently, please reset your password immediately and contact support.', 'danger')}
      ${this.button('Secure My Account', `${BRAND.websiteUrl}/account/security`)}
    `;

    const html = this.layout({
      preheader: 'We noticed a new login to your account.',
      bodyHtml: body,
    });

    await this.send('Security alert: new login to your account', text, html);
  }
}