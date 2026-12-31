import nodemailer, { type Transporter } from 'nodemailer';
import crypto from 'crypto';
import { env, isConfiguredSecret } from '../config/env';
import { logger } from '../config/logger';
import { db } from '../config/db';
import { decryptSecret } from '../utils/secretCrypto';

let transporter: Transporter | null = null;
let transporterKey = '';

/**
 * Effective SMTP settings used for EVERY email (system + Super Admin).
 * Priority: Super Admin Email Center se saved settings (DB, encrypted password)
 *           → server .env (SMTP_* / EMAIL_FROM) fallback.
 * Isse Super Admin apni email ID — e.g. connect@bazaario.online — panel se hi
 * connect kar sakta hai, server restart / redeploy ki tension nahi.
 */
export interface EffectiveSmtpSettings {
  host: string;
  port: number;
  secure: boolean;
  user: string;
  pass: string;
  fromName: string;
  fromAddress: string;
  replyTo: string;
  source: 'admin-panel' | 'environment' | 'not-configured';
}

let cachedSettings: EffectiveSmtpSettings | null = null;
let cachedSettingsExpiresAt = 0;

function buildEnvSettings(): EffectiveSmtpSettings {
  const configured = isConfiguredSecret(env.SMTP_USER) && isConfiguredSecret(env.SMTP_PASS);
  const secure = env.SMTP_SECURE ?? env.SMTP_PORT === 465;
  // EMAIL_FROM may be "Bazaario <connect@bazaario.online>" or just an address.
  const rawFrom = env.EMAIL_FROM?.trim() || '';
  const match = rawFrom.match(/^(.*?)<([^>]+)>$/)?.slice(1);
  return {
    host: env.SMTP_HOST.trim(),
    port: env.SMTP_PORT,
    secure,
    user: env.SMTP_USER?.trim() || '',
    pass: env.SMTP_PASS?.trim() || '',
    fromName: (match?.[0]?.trim().replace(/^"|"$/g, '') || env.APP_NAME).toString(),
    fromAddress: (match?.[1] || rawFrom || env.SMTP_USER?.trim() || env.SUPPORT_EMAIL).trim(),
    replyTo: env.SUPPORT_EMAIL,
    source: configured ? 'environment' : 'not-configured',
  };
}

async function loadDbSettings(): Promise<EffectiveSmtpSettings | null> {
  try {
    const res = await db.query(
      `SELECT smtp_host, smtp_port, smtp_secure, smtp_user, smtp_pass_encrypted,
              from_name, from_address, reply_to, is_enabled
       FROM admin_email_settings WHERE id = 1`
    );
    if (!res.rowCount) return null;
    const row = res.rows[0] as Record<string, unknown>;
    if (row.is_enabled === false) return null;
    const pass = decryptSecret(String(row.smtp_pass_encrypted ?? '')) || '';
    const user = String(row.smtp_user ?? '').trim();
    const host = String(row.smtp_host ?? '').trim();
    if (!host || !user || !isConfiguredSecret(pass)) return null;
    return {
      host,
      port: Number(row.smtp_port) || 465,
      secure: row.smtp_secure !== false,
      user,
      pass,
      fromName: String(row.from_name ?? env.APP_NAME).trim() || env.APP_NAME,
      fromAddress: String(row.from_address ?? user).trim() || user,
      replyTo: String(row.reply_to ?? env.SUPPORT_EMAIL).trim() || env.SUPPORT_EMAIL,
      source: 'admin-panel',
    };
  } catch {
    // Table may not exist yet (migration pending) — silently fall back to env.
    return null;
  }
}

export async function getEffectiveSmtpSettings(forceRefresh = false): Promise<EffectiveSmtpSettings> {
  const now = Date.now();
  if (!forceRefresh && cachedSettings && now < cachedSettingsExpiresAt) return cachedSettings;
  const fromDb = await loadDbSettings();
  cachedSettings = fromDb ?? buildEnvSettings();
  cachedSettingsExpiresAt = now + 30_000;
  return cachedSettings;
}

/** Super Admin jab settings save kare — purana transporter + cache turant clear. */
export function invalidateEmailSettingsCache(): void {
  cachedSettings = null;
  cachedSettingsExpiresAt = 0;
  if (transporter) {
    transporter.close();
    transporter = null;
    transporterKey = '';
  }
}

export function isSmtpSettingsConfigured(settings: EffectiveSmtpSettings): boolean {
  return Boolean(settings.host && settings.user && isConfiguredSecret(settings.pass));
}

export interface EmailConfigStatus {
  configured: boolean;
  source: EffectiveSmtpSettings['source'];
  host: string;
  port: number;
  secure: boolean;
  user: string;
  from: string;
  fromAddress: string;
  replyTo: string;
  supportEmail: string;
}

export async function getEmailConfigStatus(forceRefresh = false): Promise<EmailConfigStatus> {
  const s = await getEffectiveSmtpSettings(forceRefresh);
  return {
    configured: isSmtpSettingsConfigured(s),
    source: s.source,
    host: s.host,
    port: s.port,
    secure: s.secure,
    user: s.user,
    from: `${s.fromName} <${s.fromAddress}>`,
    fromAddress: s.fromAddress,
    replyTo: s.replyTo,
    supportEmail: env.SUPPORT_EMAIL,
  };
}

type EmailTone = 'brand' | 'success' | 'info' | 'warning' | 'danger';

interface ToneStyle {
  badgeBg: string;
  badgeText: string;
  badgeBorder: string;
  ctaBg: string;
}

const TONE_STYLES: Record<EmailTone, ToneStyle> = {
  brand: {
    badgeBg: '#eff6ff',
    badgeText: '#08265c',
    badgeBorder: '#bfdbfe',
    ctaBg: '#08265c',
  },
  success: {
    badgeBg: '#ecfdf5',
    badgeText: '#047857',
    badgeBorder: '#a7f3d0',
    ctaBg: '#059669',
  },
  info: {
    badgeBg: '#eff6ff',
    badgeText: '#1d4ed8',
    badgeBorder: '#bfdbfe',
    ctaBg: '#08265c',
  },
  warning: {
    badgeBg: '#fff7ed',
    badgeText: '#c2410c',
    badgeBorder: '#fed7aa',
    ctaBg: '#ea580c',
  },
  danger: {
    badgeBg: '#fff1f2',
    badgeText: '#be123c',
    badgeBorder: '#fecdd3',
    ctaBg: '#be123c',
  },
};

export function isEmailConfigured(): boolean {
  if (cachedSettings && isSmtpSettingsConfigured(cachedSettings)) return true;
  return isConfiguredSecret(env.SMTP_USER) && isConfiguredSecret(env.SMTP_PASS);
}

function getFromAddress(settings?: EffectiveSmtpSettings): string {
  if (settings) return `${settings.fromName} <${settings.fromAddress}>`;
  const configured = env.EMAIL_FROM?.trim();
  if (configured) return configured;
  return `${env.APP_NAME} <${env.SMTP_USER?.trim() || env.SUPPORT_EMAIL}>`;
}

function getCleanDomain(): string {
  return env.APP_DOMAIN.trim()
    .replace(/^https?:\/\//i, '')
    .replace(/^www\./i, '')
    .replace(/\/+$/, '');
}

export function getAppBaseUrl(): string {
  return env.APP_URL.trim().replace(/\/+$/, '');
}

function getLogoUrl(): string {
  if (env.APP_LOGO_URL?.trim()) return env.APP_LOGO_URL.trim();
  const domain = getCleanDomain();
  // Point directly to www.<domain> so Gmail/Outlook image proxies skip the apex 308 redirect
  return `https://www.${domain}/Images/email-logo.png`;
}

function settingsFingerprint(s: EffectiveSmtpSettings): string {
  return crypto
    .createHash('sha256')
    .update(`${s.host}|${s.port}|${s.secure}|${s.user}|${callbackSafePass(s)}`)
    .digest('hex');
}

function callbackSafePass(s: EffectiveSmtpSettings): string {
  return s.host.toLowerCase().includes('gmail') ? s.pass.replace(/\s+/g, '') : s.pass;
}

export function createTransporterFor(settings: EffectiveSmtpSettings): Transporter | null {
  if (!isSmtpSettingsConfigured(settings)) return null;
  return nodemailer.createTransport({
    host: settings.host.trim(),
    port: settings.port,
    secure: settings.secure,
    auth: {
      user: settings.user.trim(),
      pass: callbackSafePass(settings),
    },
    pool: !process.env.VERCEL,
    maxConnections: 3,
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
  });
}

function getTransporter(settings: EffectiveSmtpSettings): Transporter | null {
  if (!isSmtpSettingsConfigured(settings)) return null;
  const key = settingsFingerprint(settings);
  if (!transporter || transporterKey !== key) {
    if (transporter) transporter.close();
    transporter = createTransporterFor(settings);
    transporterKey = key;
  }
  return transporter;
}

/** Connection verify — saved settings ya form me bhara hua draft, dono test kar sakte hain. */
export async function verifySmtpSettings(settings: EffectiveSmtpSettings): Promise<{ ok: boolean; error?: string }> {
  const tx = createTransporterFor(settings);
  if (!tx) return { ok: false, error: 'SMTP host, email ID ya password adhura hai. Pehle poori details bharo.' };
  try {
    await tx.verify();
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  } finally {
    tx.close();
  }
}

export async function verifyEmailTransport(): Promise<boolean> {
  const settings = await getEffectiveSmtpSettings();
  const tx = getTransporter(settings);
  if (!tx) {
    logger.warn('SMTP not configured — email notifications disabled (Super Admin > Email Center se connect karo)');
    return false;
  }
  try {
    await tx.verify();
    const from = getFromAddress(settings);
    logger.info(`✅ SMTP email service verified (${settings.host}:${settings.port} as ${from})`);
    if (settings.host.toLowerCase().includes('gmail') && !getCleanDomain().includes('gmail')) {
      logger.warn(
        `SMTP is still using Gmail (${settings.user}). Switch SMTP_HOST/SMTP_USER/SMTP_PASS/EMAIL_FROM to send from ${env.SUPPORT_EMAIL}.`
      );
    }
    return true;
  } catch (err) {
    logger.warn('SMTP verification failed', {
      host: settings.host,
      port: settings.port,
      user: settings.user,
      error: err instanceof Error ? err.message : String(err),
    });
    return false;
  }
}

export function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatInr(value: number): string {
  return `₹${Number(value || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;
}

function renderBrandWordmark(): string {
  const name = env.APP_NAME.trim();
  if (name.toLowerCase() === 'bazaario') {
    return `<span style="color:#08265c;">B</span><span style="color:#ff7300;">a</span><span style="color:#08265c;">zaario</span>`;
  }
  return `<span style="color:#08265c;">${escapeHtml(name)}</span>`;
}

export function renderInfoCard(rows: { label: string; value: string; valueColor?: string; bold?: boolean }[]): string {
  const body = rows
    .map((row, idx) => {
      const borderStyle = idx < rows.length - 1 ? 'border-bottom:1px solid #e2e8f0;' : '';
      return `<tr>
        <td style="padding:9px 0;${borderStyle}font-size:13px;line-height:1.4;color:#64748b;vertical-align:top;">${escapeHtml(row.label)}</td>
        <td align="right" style="padding:9px 0 9px 16px;${borderStyle}font-size:13px;line-height:1.4;color:${row.valueColor || '#0f172a'};font-weight:${row.bold === false ? '600' : '700'};vertical-align:top;">${escapeHtml(row.value)}</td>
      </tr>`;
    })
    .join('');

  return `<table role="presentation" border="0" width="100%" cellspacing="0" cellpadding="0" style="margin:18px 0 0;background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;border-collapse:separate;">
    <tr>
      <td style="padding:6px 18px;">
        <table role="presentation" border="0" width="100%" cellspacing="0" cellpadding="0">
          ${body}
        </table>
      </td>
    </tr>
  </table>`;
}

function renderOrderItemsTable(params: {
  items: { name: string; quantity: number; price: number }[];
  subtotal?: number;
  discount?: number;
  deliveryCharge?: number;
  totalLabel: string;
  totalValue: number;
}): string {
  const itemRows = params.items
    .map(
      (i) => `<tr>
        <td style="padding:10px 0;border-bottom:1px solid #f1f5f9;font-size:13px;line-height:1.45;color:#0f172a;">
          <strong>${escapeHtml(i.name)}</strong>
          <span style="color:#64748b;font-weight:500;"> &times; ${escapeHtml(i.quantity)}</span>
        </td>
        <td align="right" style="padding:10px 0 10px 12px;border-bottom:1px solid #f1f5f9;font-size:13px;line-height:1.45;font-weight:700;color:#0f172a;white-space:nowrap;">
          ${escapeHtml(formatInr(Number(i.price) * i.quantity))}
        </td>
      </tr>`
    )
    .join('');

  const summaryRows: string[] = [];
  if (params.subtotal !== undefined) {
    summaryRows.push(
      `<tr><td style="padding:10px 0 4px;font-size:13px;color:#64748b;">Subtotal</td><td align="right" style="padding:10px 0 4px;font-size:13px;color:#334155;font-weight:600;">${escapeHtml(formatInr(params.subtotal))}</td></tr>`
    );
  }
  if (params.discount !== undefined && params.discount > 0) {
    summaryRows.push(
      `<tr><td style="padding:3px 0;font-size:13px;color:#059669;">Discount</td><td align="right" style="padding:3px 0;font-size:13px;color:#059669;font-weight:700;">-${escapeHtml(formatInr(params.discount))}</td></tr>`
    );
  }
  if (params.deliveryCharge !== undefined) {
    summaryRows.push(
      `<tr><td style="padding:3px 0 10px;font-size:13px;color:#64748b;">Delivery</td><td align="right" style="padding:3px 0 10px;font-size:13px;color:${params.deliveryCharge === 0 ? '#059669' : '#334155'};font-weight:600;">${params.deliveryCharge === 0 ? 'FREE' : escapeHtml(formatInr(params.deliveryCharge))}</td></tr>`
    );
  }

  return `<table role="presentation" border="0" width="100%" cellspacing="0" cellpadding="0" style="margin:18px 0 0;background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;border-collapse:separate;">
    <tr>
      <td style="padding:10px 18px 6px;border-bottom:1px solid #e2e8f0;background:#f8fafc;border-top-left-radius:11px;border-top-right-radius:11px;">
        <table role="presentation" border="0" width="100%" cellspacing="0" cellpadding="0">
          <tr>
            <td style="font-size:11px;font-weight:700;letter-spacing:0.6px;text-transform:uppercase;color:#64748b;">Item</td>
            <td align="right" style="font-size:11px;font-weight:700;letter-spacing:0.6px;text-transform:uppercase;color:#64748b;">Amount</td>
          </tr>
        </table>
      </td>
    </tr>
    <tr>
      <td style="padding:4px 18px 14px;">
        <table role="presentation" border="0" width="100%" cellspacing="0" cellpadding="0">
          ${itemRows}
          ${summaryRows.join('')}
          <tr>
            <td style="padding:12px 0 0;border-top:2px solid #e2e8f0;font-size:14px;font-weight:800;color:#0f172a;">${escapeHtml(params.totalLabel)}</td>
            <td align="right" style="padding:12px 0 0;border-top:2px solid #e2e8f0;font-size:16px;font-weight:800;color:#059669;white-space:nowrap;">${escapeHtml(formatInr(params.totalValue))}</td>
          </tr>
        </table>
      </td>
    </tr>
  </table>`;
}

function htmlToPlainText(html: string): string {
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|h1|h2|h3|tr|li)>/gi, '\n')
    .replace(/<\/td>/gi, '  ')
    .replace(/<a\s+[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi, '$2 ($1)')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&times;/gi, 'x')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function renderEmailShell(params: {
  preheader: string;
  badge?: string;
  tone?: EmailTone;
  title: string;
  greeting: string;
  bodyHtml: string;
  ctaLabel?: string;
  ctaUrl?: string;
  showCtaLinkFallback?: boolean;
  footerNote?: string;
}): string {
  const tone = TONE_STYLES[params.tone ?? 'success'];
  const appName = escapeHtml(env.APP_NAME);
  const cleanDomain = getCleanDomain();
  const siteUrl = getAppBaseUrl();
  const logoUrl = getLogoUrl();
  const supportEmail = escapeHtml(env.SUPPORT_EMAIL);

  const badgeHtml = params.badge
    ? `<table role="presentation" border="0" cellspacing="0" cellpadding="0" style="margin:0 0 16px;">
         <tr>
           <td style="background:${tone.badgeBg};color:${tone.badgeText};border:1px solid ${tone.badgeBorder};font-size:11px;font-weight:700;padding:5px 12px;border-radius:999px;text-transform:uppercase;letter-spacing:0.6px;line-height:1.2;">
             ${escapeHtml(params.badge)}
           </td>
         </tr>
       </table>`
    : '';

  const ctaHtml =
    params.ctaLabel && params.ctaUrl
      ? `<table role="presentation" border="0" cellspacing="0" cellpadding="0" style="margin:26px 0 8px;">
           <tr>
             <td align="center" style="border-radius:10px;background:${tone.ctaBg};">
               <a href="${escapeHtml(params.ctaUrl)}" target="_blank" style="display:inline-block;background:${tone.ctaBg};color:#ffffff;text-decoration:none;font-size:14px;font-weight:700;padding:13px 26px;border-radius:10px;line-height:1.2;letter-spacing:0.1px;">
                 ${escapeHtml(params.ctaLabel)} &rarr;
               </a>
             </td>
           </tr>
         </table>${
           params.showCtaLinkFallback
             ? `<p style="margin:12px 0 0;font-size:12px;line-height:1.5;color:#64748b;word-break:break-all;">
                  If the button doesn&apos;t work, copy and paste this link into your browser:<br />
                  <a href="${escapeHtml(params.ctaUrl)}" style="color:#08265c;text-decoration:underline;">${escapeHtml(params.ctaUrl)}</a>
                </p>`
             : ''
         }`
      : '';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1.0" />
  <meta name="color-scheme" content="light" />
  <meta name="supported-color-schemes" content="light" />
  <title>${escapeHtml(params.title)}</title>
</head>
<body style="margin:0;padding:0;background-color:#f1f5f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0f172a;-webkit-font-smoothing:antialiased;">
  <div style="display:none;font-size:1px;color:#f1f5f9;line-height:1px;max-height:0;max-width:0;opacity:0;overflow:hidden;">
    ${escapeHtml(params.preheader)}&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;
  </div>
  <table role="presentation" border="0" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f1f5f9;padding:32px 14px;">
    <tr>
      <td align="center">
        <table role="presentation" border="0" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background-color:#ffffff;border:1px solid #e2e8f0;border-radius:16px;overflow:hidden;box-shadow:0 8px 28px rgba(15,23,42,0.06);border-collapse:separate;">
          <!-- Top Brand Accent Stripe -->
          <tr>
            <td style="height:5px;line-height:5px;font-size:0;background-color:#08265c;background-image:linear-gradient(90deg,#08265c 0%,#0077e6 42%,#059669 75%,#ff7300 100%);">&nbsp;</td>
          </tr>
          <!-- Logo Header -->
          <tr>
            <td style="padding:20px 28px;border-bottom:1px solid #eef2f6;background-color:#ffffff;">
              <table role="presentation" border="0" width="100%" cellspacing="0" cellpadding="0">
                <tr>
                  <td valign="middle">
                    <a href="${escapeHtml(siteUrl)}" target="_blank" style="text-decoration:none;">
                      <table role="presentation" border="0" cellspacing="0" cellpadding="0">
                        <tr>
                          <td valign="middle" style="padding-right:12px;">
                            <table role="presentation" border="0" cellspacing="0" cellpadding="0" style="background:#ffffff;border:1px solid #e2e8f0;border-radius:10px;border-collapse:separate;">
                              <tr>
                                <td style="padding:5px;">
                                  <img src="${escapeHtml(logoUrl)}" width="34" height="34" alt="${appName}" style="display:block;border:0;outline:none;text-decoration:none;width:34px;height:34px;" />
                                </td>
                              </tr>
                            </table>
                          </td>
                          <td valign="middle">
                            <div style="font-size:22px;font-weight:900;letter-spacing:-0.6px;line-height:1.05;">${renderBrandWordmark()}</div>
                            <div style="font-size:9px;font-weight:700;letter-spacing:1.3px;text-transform:uppercase;color:#64748b;margin-top:3px;">Hyperlocal Marketplace</div>
                          </td>
                        </tr>
                      </table>
                    </a>
                  </td>
                  <td align="right" valign="middle" style="padding-left:8px;">
                    <a href="${escapeHtml(siteUrl)}" target="_blank" style="display:inline-block;background:#f8fafc;border:1px solid #e2e8f0;border-radius:999px;padding:6px 12px;font-size:11px;font-weight:700;color:#08265c;text-decoration:none;white-space:nowrap;">
                      ${escapeHtml(cleanDomain)}
                    </a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <!-- Main Body -->
          <tr>
            <td style="padding:30px 28px 26px;background-color:#ffffff;">
              ${badgeHtml}
              <h1 style="margin:0 0 14px;font-size:23px;line-height:1.28;font-weight:800;letter-spacing:-0.35px;color:#0f172a;">
                ${escapeHtml(params.title)}
              </h1>
              <p style="margin:0 0 14px;font-size:14px;line-height:1.65;color:#334155;">
                ${escapeHtml(params.greeting)}
              </p>
              <div style="font-size:14px;line-height:1.65;color:#334155;">
                ${params.bodyHtml}
              </div>
              ${ctaHtml}
              <table role="presentation" border="0" width="100%" cellspacing="0" cellpadding="0" style="margin:28px 0 0;border-top:1px solid #eef2f6;">
                <tr>
                  <td style="padding-top:16px;font-size:12px;line-height:1.6;color:#64748b;">
                    ${escapeHtml(params.footerNote ?? `Need help? Simply reply to this email or reach us at ${env.SUPPORT_EMAIL}. Please never share passwords or OTP codes with anyone.`)}
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <!-- Footer -->
          <tr>
            <td style="background-color:#f8fafc;border-top:1px solid #e2e8f0;padding:20px 28px;text-align:center;">
              <p style="margin:0 0 10px;font-size:12px;line-height:1.4;color:#475569;font-weight:600;">
                <a href="${escapeHtml(siteUrl)}" style="color:#08265c;text-decoration:none;margin:0 8px;">Shop</a>
                <span style="color:#cbd5e1;">&middot;</span>
                <a href="${escapeHtml(`${siteUrl}/order-tracking`)}" style="color:#08265c;text-decoration:none;margin:0 8px;">Track Order</a>
                <span style="color:#cbd5e1;">&middot;</span>
                <a href="${escapeHtml(`${siteUrl}/seller/products`)}" style="color:#08265c;text-decoration:none;margin:0 8px;">Seller Portal</a>
                <span style="color:#cbd5e1;">&middot;</span>
                <a href="mailto:${supportEmail}" style="color:#059669;text-decoration:none;margin:0 8px;">Help</a>
              </p>
              <p style="margin:0 0 4px;font-size:11px;line-height:1.5;color:#64748b;">
                &copy; ${new Date().getFullYear()} ${appName} &middot; <a href="${escapeHtml(siteUrl)}" style="color:#64748b;text-decoration:none;">${escapeHtml(cleanDomain)}</a>
              </p>
              <p style="margin:0;font-size:11px;line-height:1.5;color:#94a3b8;">
                Contact: <a href="mailto:${supportEmail}" style="color:#059669;text-decoration:none;">${supportEmail}</a>
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export interface SendEmailResult {
  ok: boolean;
  error?: string;
  messageId?: string;
  from?: string;
}

/**
 * Detailed send — Super Admin Email Center isse history/error ke saath use karta hai.
 * Har email effective settings (panel wali connect@bazaario.online ya .env) se jaata hai.
 */
export async function sendEmailDetailed(options: {
  to: string | null | undefined;
  subject: string;
  html: string;
  text?: string;
}): Promise<SendEmailResult> {
  const recipient = options.to?.trim();
  if (!recipient || !recipient.includes('@')) {
    return { ok: false, error: 'Recipient email ID sahi nahi hai.' };
  }

  const settings = await getEffectiveSmtpSettings();
  const tx = getTransporter(settings);
  if (!tx) {
    logger.debug('Skipped email send (SMTP unconfigured)', { to: recipient, subject: options.subject });
    return {
      ok: false,
      error:
        'Email connect nahi hai. Super Admin > Email Center > "Apni email connect karo" me SMTP details bharo (jaise connect@bazaario.online), ya server .env me SMTP_USER/SMTP_PASS set karo.',
    };
  }

  const fromAddress = getFromAddress(settings);
  const plainText = options.text?.trim() || htmlToPlainText(options.html);

  try {
    const info = await tx.sendMail({
      from: fromAddress,
      replyTo: settings.replyTo || env.SUPPORT_EMAIL,
      to: recipient,
      subject: options.subject,
      html: options.html,
      text: plainText,
    });
    logger.info('Email sent', {
      from: fromAddress,
      to: recipient,
      subject: options.subject,
      messageId: info.messageId,
    });
    return { ok: true, messageId: info.messageId, from: fromAddress };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    logger.error('Failed to send email', {
      host: settings.host,
      from: fromAddress,
      to: recipient,
      subject: options.subject,
      error: message,
    });
    return { ok: false, error: message, from: fromAddress };
  }
}

export async function sendEmail(options: {
  to: string | null | undefined;
  subject: string;
  html: string;
  text?: string;
}): Promise<boolean> {
  const result = await sendEmailDetailed(options);
  return result.ok;
}

export function fireAndForget(promise: Promise<unknown>, context: string): void {
  promise.catch((err) => {
    logger.warn(`Background task failed (${context})`, {
      error: err instanceof Error ? err.message : String(err),
    });
  });
}

// ─── Auth Emails ──────────────────────────────────────────────────────────────

export async function sendEmailOtpEmail(params: {
  to: string;
  name?: string | null;
  otp: string;
  purpose: 'signup' | 'login';
  role: 'shopper' | 'seller';
  expiresMinutes?: number;
}): Promise<boolean> {
  const expiresMinutes = params.expiresMinutes ?? 10;
  const isSignup = params.purpose === 'signup';
  const roleLabel = params.role === 'seller' ? 'Seller' : 'Shopper';
  const title = isSignup ? 'Verify your email address' : 'Your sign-in verification code';
  const subject = isSignup
    ? `${params.otp} is your ${env.APP_NAME} signup verification code`
    : `${params.otp} is your ${env.APP_NAME} sign-in code`;
  const intro = isSignup
    ? `Use the 6-digit verification code below to verify your email and complete your ${roleLabel.toLowerCase()} account registration on ${env.APP_NAME}.`
    : `Use the 6-digit verification code below to sign in to your ${roleLabel.toLowerCase()} account on ${env.APP_NAME}.`;
  const spacedOtp = escapeHtml(params.otp);

  return sendEmail({
    to: params.to,
    subject,
    html: renderEmailShell({
      preheader: `Your ${env.APP_NAME} verification code is ${params.otp}. Valid for ${expiresMinutes} minutes.`,
      badge: isSignup ? `${roleLabel} Email Verification` : `${roleLabel} Sign-In OTP`,
      tone: isSignup ? 'success' : 'brand',
      title,
      greeting: `Hi ${params.name?.trim() || 'there'},`,
      bodyHtml: `
        <p style="margin:0 0 18px;">${escapeHtml(intro)}</p>
        <table role="presentation" border="0" width="100%" cellspacing="0" cellpadding="0" style="margin:6px 0 18px;">
          <tr>
            <td align="center" style="background:#f8fafc;border:2px dashed #cbd5e1;border-radius:14px;padding:22px 16px;">
              <div style="font-size:11px;font-weight:700;letter-spacing:1.2px;text-transform:uppercase;color:#64748b;margin-bottom:8px;">
                One-Time Verification Code
              </div>
              <div style="font-family:'SFMono-Regular',Consolas,'Liberation Mono',Menlo,monospace;font-size:34px;font-weight:800;letter-spacing:10px;color:#08265c;padding-left:10px;line-height:1.2;">
                ${spacedOtp}
              </div>
              <div style="font-size:12px;color:#64748b;margin-top:10px;">
                Expires in <strong style="color:#0f172a;">${expiresMinutes} minutes</strong>
              </div>
            </td>
          </tr>
        </table>
        ${renderInfoCard([
          { label: 'Purpose', value: isSignup ? 'Create Account' : 'Sign In' },
          { label: 'Account Type', value: roleLabel },
          { label: 'Email', value: params.to, bold: false },
        ])}
        <p style="margin:16px 0 0;font-size:12px;color:#64748b;">
          For your security, do not share this code with anyone. ${escapeHtml(env.APP_NAME)} will never ask you for your OTP over phone or chat.
        </p>
      `,
      footerNote: `If you did not request this verification code, you can safely ignore this email.`,
    }),
    text: `Your ${env.APP_NAME} ${isSignup ? 'signup' : 'sign-in'} verification code is ${params.otp}. It expires in ${expiresMinutes} minutes. Do not share this code with anyone.`,
  });
}

export function sendWelcomeEmail(params: {
  to?: string | null;
  name?: string | null;
  role: 'shopper' | 'seller' | 'admin';
}): void {
  if (!params.to) return;
  const siteUrl = getAppBaseUrl();
  const portalUrl =
    params.role === 'seller'
      ? `${siteUrl}/seller/products`
      : params.role === 'admin'
        ? `${siteUrl}/admin`
        : siteUrl;

  const roleDesc =
    params.role === 'seller'
      ? 'Your seller account is ready. Complete shop verification to publish products and start receiving local orders.'
      : params.role === 'admin'
        ? 'Your administrator account is active. You can monitor shops, orders, payouts, and moderation from the admin portal.'
        : 'Welcome to your neighbourhood marketplace! Explore verified local stores, discover daily deals, and get fast doorstep delivery.';

  const highlights =
    params.role === 'seller'
      ? [
          { label: 'Step 1', value: 'Submit shop & KYC details' },
          { label: 'Step 2', value: 'Add products & pricing' },
          { label: 'Step 3', value: 'Receive instant order alerts' },
        ]
      : params.role === 'admin'
        ? [
            { label: 'Access', value: 'Full admin console' },
            { label: 'Domain', value: getCleanDomain() },
          ]
        : [
            { label: 'Browse', value: 'Verified local stores' },
            { label: 'Orders', value: 'Live tracking updates' },
            { label: 'Support', value: env.SUPPORT_EMAIL },
          ];

  fireAndForget(
    sendEmail({
      to: params.to,
      subject: `Welcome to ${env.APP_NAME}!`,
      html: renderEmailShell({
        preheader: `Your ${env.APP_NAME} account is ready.`,
        badge: `${params.role} account`,
        tone: 'success',
        title: `Welcome to ${env.APP_NAME}!`,
        greeting: `Hi ${params.name || 'there'},`,
        bodyHtml: `<p style="margin:0;">${escapeHtml(roleDesc)}</p>${renderInfoCard(highlights)}`,
        ctaLabel:
          params.role === 'seller'
            ? 'Open Seller Portal'
            : params.role === 'admin'
              ? 'Open Admin Portal'
              : 'Start Shopping',
        ctaUrl: portalUrl,
      }),
    }),
    'sendWelcomeEmail'
  );
}

export function sendLoginAlertEmail(params: {
  to?: string | null;
  name?: string | null;
  role: 'shopper' | 'seller' | 'admin';
  method: 'password' | 'otp' | 'google';
}): void {
  if (!params.to) return;
  const timestamp = new Date().toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Asia/Kolkata',
  });
  const methodLabel =
    params.method === 'google' ? 'Google Sign-In' : params.method === 'otp' ? 'Mobile OTP' : 'Email / Password';
  const roleLabel = params.role.charAt(0).toUpperCase() + params.role.slice(1);

  fireAndForget(
    sendEmail({
      to: params.to,
      subject: `New login to your ${env.APP_NAME} account`,
      html: renderEmailShell({
        preheader: `Signed in via ${methodLabel} at ${timestamp}.`,
        badge: 'Security Alert',
        tone: 'info',
        title: 'New sign-in detected',
        greeting: `Hi ${params.name || 'there'},`,
        bodyHtml: `
          <p style="margin:0;">We noticed a new sign-in to your <strong>${escapeHtml(env.APP_NAME)}</strong> account:</p>
          ${renderInfoCard([
            { label: 'Method', value: methodLabel },
            { label: 'Account Type', value: roleLabel },
            { label: 'Time (IST)', value: timestamp },
          ])}
          <p style="margin:16px 0 0;font-size:13px;color:#64748b;">If this was you, no action is needed. If you don&apos;t recognize this sign-in, please reset your password immediately.</p>
        `,
        ctaLabel: 'Open My Account',
        ctaUrl: `${getAppBaseUrl()}/orders`,
      }),
    }),
    'sendLoginAlertEmail'
  );
}

export function sendPasswordResetEmail(params: {
  to: string;
  name?: string | null;
  token: string;
}): void {
  const resetUrl = `${getAppBaseUrl()}/login?resetToken=${encodeURIComponent(params.token)}`;
  fireAndForget(
    sendEmail({
      to: params.to,
      subject: `Reset your ${env.APP_NAME} password`,
      html: renderEmailShell({
        preheader: 'Reset link valid for 15 minutes.',
        badge: 'Password Reset',
        tone: 'brand',
        title: 'Reset your password',
        greeting: `Hi ${params.name || 'there'},`,
        bodyHtml: `
          <p style="margin:0;">We received a request to reset the password for your <strong>${escapeHtml(env.APP_NAME)}</strong> account. Click the button below to choose a new password.</p>
          ${renderInfoCard([
            { label: 'Link validity', value: '15 minutes', valueColor: '#c2410c' },
            { label: 'Account email', value: params.to, bold: false },
          ])}
        `,
        ctaLabel: 'Reset Password',
        ctaUrl: resetUrl,
        showCtaLinkFallback: true,
        footerNote: `If you did not request a password reset, you can safely ignore this email — your password will remain unchanged.`,
      }),
    }),
    'sendPasswordResetEmail'
  );
}

export function sendPasswordChangedEmail(params: {
  to?: string | null;
  name?: string | null;
}): void {
  if (!params.to) return;
  const timestamp = new Date().toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Asia/Kolkata',
  });
  fireAndForget(
    sendEmail({
      to: params.to,
      subject: `Your ${env.APP_NAME} password was changed`,
      html: renderEmailShell({
        preheader: 'Your password has been updated.',
        badge: 'Security Update',
        tone: 'info',
        title: 'Password updated',
        greeting: `Hi ${params.name || 'there'},`,
        bodyHtml: `
          <p style="margin:0;">Your <strong>${escapeHtml(env.APP_NAME)}</strong> password was successfully updated.</p>
          ${renderInfoCard([
            { label: 'Updated at (IST)', value: timestamp },
            { label: 'Support', value: env.SUPPORT_EMAIL },
          ])}
          <p style="margin:14px 0 0;font-size:13px;color:#64748b;">If you did not make this change, contact us immediately at ${escapeHtml(env.SUPPORT_EMAIL)}.</p>
        `,
      }),
    }),
    'sendPasswordChangedEmail'
  );
}

// ─── Shop Onboarding & Admin Emails ──────────────────────────────────────────

export function sendShopApplicationReceivedEmail(params: {
  to?: string | null;
  ownerName?: string | null;
  shopName: string;
}): void {
  if (!params.to) return;
  fireAndForget(
    sendEmail({
      to: params.to,
      subject: `Application received for ${params.shopName}`,
      html: renderEmailShell({
        preheader: `${params.shopName} is under review.`,
        badge: 'Shop Verification',
        tone: 'info',
        title: 'Application submitted!',
        greeting: `Hi ${params.ownerName || 'Seller'},`,
        bodyHtml: `
          <p style="margin:0;">We&apos;ve received your onboarding application for <strong>${escapeHtml(params.shopName)}</strong>. Our team is reviewing your documents and will email you as soon as your shop is verified.</p>
          ${renderInfoCard([
            { label: 'Shop Name', value: params.shopName },
            { label: 'Status', value: 'Under Review', valueColor: '#c2410c' },
          ])}
        `,
        ctaLabel: 'Check Verification Status',
        ctaUrl: `${getAppBaseUrl()}/seller/verification`,
      }),
    }),
    'sendShopApplicationReceivedEmail'
  );
}

export function sendAdminNewShopAlertEmail(params: {
  to?: string | null;
  shopName: string;
  ownerName?: string | null;
  ownerEmail?: string | null;
  city?: string | null;
}): void {
  if (!params.to) return;
  fireAndForget(
    sendEmail({
      to: params.to,
      subject: `New shop awaiting approval: ${params.shopName}`,
      html: renderEmailShell({
        preheader: `${params.shopName} submitted a seller application.`,
        badge: 'Action Required',
        tone: 'warning',
        title: 'New shop approval request',
        greeting: 'Hi Admin,',
        bodyHtml: `
          <p style="margin:0;">A new seller shop has submitted verification documents and is waiting for review:</p>
          ${renderInfoCard([
            { label: 'Shop', value: params.shopName },
            { label: 'Owner', value: params.ownerName || '—' },
            { label: 'Email', value: params.ownerEmail || '—', bold: false },
            { label: 'City', value: params.city || '—' },
          ])}
        `,
        ctaLabel: 'Review Applications',
        ctaUrl: `${getAppBaseUrl()}/admin/approvals`,
      }),
    }),
    'sendAdminNewShopAlertEmail'
  );
}

export function sendShopStatusEmail(params: {
  to?: string | null;
  ownerName?: string | null;
  shopName: string;
  status: 'approved' | 'rejected' | 'suspended';
  temporaryPassword?: string; // only sent on 'approved'
  loginEmail?: string;
}): void {
  if (!params.to) return;
  const siteUrl = getAppBaseUrl();
  const copy = {
    approved: {
      subject: `Congratulations! ${params.shopName} is now live on ${env.APP_NAME}`,
      badge: 'Shop Approved',
      tone: 'success' as EmailTone,
      title: 'Your shop is live!',
      body: params.temporaryPassword
        ? `Great news! <strong>${escapeHtml(params.shopName)}</strong> has been verified and is now live on ${escapeHtml(env.APP_NAME)}.<br><br>
           Your seller account is ready. Use the credentials below to sign in:<br><br>
           <table style="border-collapse:collapse;margin:16px 0;width:100%;">
             <tr><td style="padding:8px 12px;background:#f0fdf4;border:1px solid #bbf7d0;border-radius:6px 6px 0 0;font-size:13px;color:#374151;"><strong>Login Email / ID</strong></td><td style="padding:8px 12px;background:#f0fdf4;border:1px solid #bbf7d0;border-top:none;border-radius:0 0 6px 6px;font-size:13px;color:#059669;font-family:monospace;">${escapeHtml(params.loginEmail ?? params.to ?? '')}</td></tr>
             <tr><td style="padding:8px 12px;background:#f0fdf4;border:1px solid #bbf7d0;border-top:none;font-size:13px;color:#374151;"><strong>Temporary Password</strong></td><td style="padding:8px 12px;background:#f0fdf4;border:1px solid #bbf7d0;border-top:none;font-size:13px;color:#059669;font-family:monospace;letter-spacing:2px;">${escapeHtml(params.temporaryPassword)}</td></tr>
           </table>
           <strong style="color:#b45309;">⚠ You will be asked to create a new password on your first login. Keep this email safe.</strong>`
        : `Great news! <strong>${escapeHtml(params.shopName)}</strong> has been verified and is now live on ${escapeHtml(env.APP_NAME)}. You can start adding products and accepting orders from nearby shoppers.`,
      ctaLabel: 'Sign In to Seller Dashboard',
      ctaUrl: `${siteUrl}/login?role=seller`,
    },
    rejected: {
      subject: `Update regarding ${params.shopName}'s application`,
      badge: 'Application Rejected',
      tone: 'danger' as EmailTone,
      title: 'Shop application not approved',
      body: `We reviewed your application for <strong>${escapeHtml(params.shopName)}</strong> and couldn&apos;t approve it at this time. Please review your documents or reply to ${escapeHtml(env.SUPPORT_EMAIL)} for assistance.`,
      ctaLabel: 'View Verification',
      ctaUrl: `${siteUrl}/seller/verification`,
    },
    suspended: {
      subject: `Important: ${params.shopName} has been suspended`,
      badge: 'Shop Suspended',
      tone: 'danger' as EmailTone,
      title: 'Your shop has been suspended',
      body: `<strong>${escapeHtml(params.shopName)}</strong> has been temporarily suspended by the ${escapeHtml(env.APP_NAME)} moderation team. Please contact ${escapeHtml(env.SUPPORT_EMAIL)} to resolve this issue.`,
      ctaLabel: 'Open Settings',
      ctaUrl: `${siteUrl}/seller/settings`,
    },
  }[params.status];

  fireAndForget(
    sendEmail({
      to: params.to,
      subject: copy.subject,
      html: renderEmailShell({
        preheader: copy.title,
        badge: copy.badge,
        tone: copy.tone,
        title: copy.title,
        greeting: `Hi ${params.ownerName || 'Seller'},`,
        bodyHtml: `<p style="margin:0;">${copy.body}</p>`,
        ctaLabel: copy.ctaLabel,
        ctaUrl: copy.ctaUrl,
      }),
    }),
    'sendShopStatusEmail'
  );
}

export function sendSellerConversionEmail(params: {
  to?: string | null;
  userName?: string | null;
  temporaryPassword: string;
  loginEmail?: string | null;
}): void {
  if (!params.to) return;
  const siteUrl = getAppBaseUrl();

  fireAndForget(
    sendEmail({
      to: params.to,
      subject: `Your ${env.APP_NAME} seller account is ready — complete your shop registration`,
      html: renderEmailShell({
        preheader: 'Your seller account is ready',
        badge: 'Seller Account Ready',
        tone: 'success',
        title: 'Welcome aboard, Seller!',
        greeting: `Hi ${params.userName || 'Seller'},`,
        bodyHtml: `<p style="margin:0;">Good news! Your Bazaario account has been converted to a <strong>Seller account</strong>, so you can now sell your products on ${escapeHtml(env.APP_NAME)}.<br><br>
           Use the credentials below to sign in:<br><br>
           <table style="border-collapse:collapse;margin:16px 0;width:100%;">
             <tr><td style="padding:8px 12px;background:#f0fdf4;border:1px solid #bbf7d0;border-radius:6px 6px 0 0;font-size:13px;color:#374151;"><strong>Login Email / ID</strong></td><td style="padding:8px 12px;background:#f0fdf4;border:1px solid #bbf7d0;border-top:none;border-radius:0 0 6px 6px;font-size:13px;color:#059669;font-family:monospace;">${escapeHtml(params.loginEmail ?? params.to ?? '')}</td></tr>
             <tr><td style="padding:8px 12px;background:#f0fdf4;border:1px solid #bbf7d0;border-top:none;font-size:13px;color:#374151;"><strong>Temporary Password</strong></td><td style="padding:8px 12px;background:#f0fdf4;border:1px solid #bbf7d0;border-top:none;font-size:13px;color:#059669;font-family:monospace;letter-spacing:2px;">${escapeHtml(params.temporaryPassword)}</td></tr>
           </table>
           <strong style="color:#b45309;">⚠ You will be asked to create a new password on your first login. Keep this email safe.</strong><br><br>
           After signing in, you will be taken to the <strong>shop registration form</strong> — fill in your shop details, KYC documents and bank details, then submit. Our team will review your application, and once approved you will receive your storefront access email, just like any new seller.</p>`,
        ctaLabel: 'Sign In to Seller Dashboard',
        ctaUrl: `${siteUrl}/login?role=seller`,
      }),
    }),
    'sendSellerConversionEmail'
  );
}

export function sendDocumentRequiredEmail(params: {
  to?: string | null;
  ownerName?: string | null;
  shopName: string;
  documentLabel: string;
  message?: string | null;
}): void {
  if (!params.to) return;
  const siteUrl = getAppBaseUrl();

  fireAndForget(
    sendEmail({
      to: params.to,
      subject: `Document required for ${params.shopName} — please upload`,
      html: renderEmailShell({
        preheader: 'Document required for your shop',
        badge: 'Document Required',
        tone: 'warning',
        title: 'Something is needed from you',
        greeting: `Hi ${params.ownerName || 'Seller'},`,
        bodyHtml: `<p style="margin:0;">Our team needs the following document for <strong>${escapeHtml(params.shopName)}</strong>:<br><br><strong>${escapeHtml(params.documentLabel)}</strong>${params.message ? `<br><br>Note from our team: ${escapeHtml(params.message)}` : ''}<br><br>Please upload it from your Seller Panel (Verification page). Once uploaded, our team will review it and update you.</p>`,
        ctaLabel: 'Upload Document',
        ctaUrl: `${siteUrl}/seller/verification`,
      }),
    }),
    'sendDocumentRequiredEmail'
  );
}

// ─── Order Emails ─────────────────────────────────────────────────────────────

export function sendOrderPlacedBuyerEmail(params: {
  to?: string | null;
  buyerName?: string | null;
  orderId: string;
  items: { name: string; quantity: number; price: number }[];
  subtotal: number;
  discount: number;
  deliveryCharge: number;
  total: number;
  paymentMethod: string;
}): void {
  if (!params.to) return;
  const shortId = `#${params.orderId.slice(0, 8).toUpperCase()}`;

  fireAndForget(
    sendEmail({
      to: params.to,
      subject: `Order confirmed: ${shortId} (${formatInr(params.total)})`,
      html: renderEmailShell({
        preheader: `Thanks for your order ${shortId}.`,
        badge: 'Order Confirmed',
        tone: 'success',
        title: `Order ${shortId} confirmed`,
        greeting: `Hi ${params.buyerName || 'Customer'},`,
        bodyHtml: `
          <p style="margin:0;">Thank you for shopping with <strong>${escapeHtml(env.APP_NAME)}</strong>! Your order has been received and sent to the store(s) for confirmation.</p>
          ${renderOrderItemsTable({
            items: params.items,
            subtotal: params.subtotal,
            discount: params.discount,
            deliveryCharge: params.deliveryCharge,
            totalLabel: `Total (${params.paymentMethod.toUpperCase()})`,
            totalValue: params.total,
          })}
        `,
        ctaLabel: 'Track Order',
        ctaUrl: `${getAppBaseUrl()}/order-tracking?id=${encodeURIComponent(params.orderId)}`,
      }),
    }),
    'sendOrderPlacedBuyerEmail'
  );
}

export function sendOrderPlacedSellerEmail(params: {
  to?: string | null;
  sellerName?: string | null;
  shopName: string;
  buyerName?: string | null;
  buyerPhone?: string | null;
  orderId: string;
  items: { name: string; quantity: number; price: number }[];
  shopSubtotal: number;
  paymentMethod: string;
  address?: string;
}): void {
  if (!params.to) return;
  const shortId = `#${params.orderId.slice(0, 8).toUpperCase()}`;
  const details = [
    { label: 'Customer', value: params.buyerName || 'Customer' },
    { label: 'Phone', value: params.buyerPhone || '—' },
    { label: 'Payment', value: params.paymentMethod.toUpperCase() },
    ...(params.address ? [{ label: 'Delivery Address', value: params.address, bold: false }] : []),
  ];

  fireAndForget(
    sendEmail({
      to: params.to,
      subject: `New Order ${shortId} for ${params.shopName} (${formatInr(params.shopSubtotal)})`,
      html: renderEmailShell({
        preheader: `You received a new order worth ${formatInr(params.shopSubtotal)}!`,
        badge: 'New Order Received',
        tone: 'warning',
        title: `New order ${shortId}`,
        greeting: `Hi ${params.sellerName || 'Seller'},`,
        bodyHtml: `
          <p style="margin:0;"><strong>${escapeHtml(params.shopName)}</strong> just received a new order. Please review and confirm it promptly.</p>
          ${renderInfoCard(details)}
          ${renderOrderItemsTable({
            items: params.items,
            totalLabel: 'Order Subtotal',
            totalValue: params.shopSubtotal,
          })}
        `,
        ctaLabel: 'Open Seller Orders',
        ctaUrl: `${getAppBaseUrl()}/seller/orders`,
      }),
    }),
    'sendOrderPlacedSellerEmail'
  );
}

export function sendOrderStatusBuyerEmail(params: {
  to?: string | null;
  buyerName?: string | null;
  orderId: string;
  shopName: string;
  status: string;
}): void {
  if (!params.to) return;
  const shortId = `#${params.orderId.slice(0, 8).toUpperCase()}`;
  const label = params.status.replace(/_/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase());
  const isCancelled = params.status.toLowerCase().includes('cancel');

  fireAndForget(
    sendEmail({
      to: params.to,
      subject: `Order ${shortId} is now ${label}`,
      html: renderEmailShell({
        preheader: `Update from ${params.shopName}: ${label}.`,
        badge: isCancelled ? 'Order Cancelled' : 'Order Update',
        tone: isCancelled ? 'danger' : 'success',
        title: `Order ${shortId}: ${label}`,
        greeting: `Hi ${params.buyerName || 'Customer'},`,
        bodyHtml: `
          <p style="margin:0;"><strong>${escapeHtml(params.shopName)}</strong> updated your order status.</p>
          ${renderInfoCard([
            { label: 'Order ID', value: shortId },
            { label: 'Store', value: params.shopName },
            { label: 'Current Status', value: label, valueColor: isCancelled ? '#be123c' : '#047857' },
          ])}
        `,
        ctaLabel: 'Track Order',
        ctaUrl: `${getAppBaseUrl()}/order-tracking?id=${encodeURIComponent(params.orderId)}`,
      }),
    }),
    'sendOrderStatusBuyerEmail'
  );
}

export function sendOrderCancelledSellerEmail(params: {
  to?: string | null;
  sellerName?: string | null;
  shopName: string;
  buyerName?: string | null;
  orderId: string;
}): void {
  if (!params.to) return;
  const shortId = `#${params.orderId.slice(0, 8).toUpperCase()}`;
  fireAndForget(
    sendEmail({
      to: params.to,
      subject: `Order ${shortId} was cancelled by the customer`,
      html: renderEmailShell({
        preheader: `${params.buyerName || 'Customer'} cancelled order ${shortId}.`,
        badge: 'Order Cancelled',
        tone: 'danger',
        title: `Order ${shortId} cancelled`,
        greeting: `Hi ${params.sellerName || 'Seller'},`,
        bodyHtml: `
          <p style="margin:0;">An order placed at <strong>${escapeHtml(params.shopName)}</strong> was cancelled by the customer.</p>
          ${renderInfoCard([
            { label: 'Order ID', value: shortId },
            { label: 'Customer', value: params.buyerName || 'Customer' },
            { label: 'Status', value: 'Cancelled', valueColor: '#be123c' },
          ])}
        `,
        ctaLabel: 'View Seller Orders',
        ctaUrl: `${getAppBaseUrl()}/seller/orders`,
      }),
    }),
    'sendOrderCancelledSellerEmail'
  );
}

// ─── Moderation & Payout Emails ──────────────────────────────────────────────

export function sendProductModerationEmail(params: {
  to?: string | null;
  sellerName?: string | null;
  shopName: string;
  productName: string;
  action: 'approve' | 'remove' | 'flag';
}): void {
  if (!params.to) return;
  const copy = {
    approve: {
      tone: 'success' as EmailTone,
      badge: 'Product Approved',
      title: 'Product is now live',
      body: `Your product <strong>${escapeHtml(params.productName)}</strong> has been approved and is active on ${escapeHtml(env.APP_NAME)}.`,
    },
    flag: {
      tone: 'warning' as EmailTone,
      badge: 'Review Needed',
      title: 'Product flagged for review',
      body: `Your product <strong>${escapeHtml(params.productName)}</strong> has been flagged for review by our moderation team.`,
    },
    remove: {
      tone: 'danger' as EmailTone,
      badge: 'Product Removed',
      title: 'Product removed from listings',
      body: `Your product <strong>${escapeHtml(params.productName)}</strong> has been removed from public listings by our moderation team.`,
    },
  }[params.action];

  fireAndForget(
    sendEmail({
      to: params.to,
      subject: `Product moderation update: ${params.productName}`,
      html: renderEmailShell({
        preheader: `Moderation update for ${params.productName}.`,
        badge: copy.badge,
        tone: copy.tone,
        title: copy.title,
        greeting: `Hi ${params.sellerName || 'Seller'},`,
        bodyHtml: `
          <p style="margin:0;">${copy.body}</p>
          ${renderInfoCard([
            { label: 'Product', value: params.productName },
            { label: 'Shop', value: params.shopName },
          ])}
        `,
        ctaLabel: 'Manage Products',
        ctaUrl: `${getAppBaseUrl()}/seller/products`,
      }),
    }),
    'sendProductModerationEmail'
  );
}

export function sendPayoutProcessedEmail(params: {
  to?: string | null;
  sellerName?: string | null;
  shopName: string;
  amount: number;
  commission: number;
  net: number;
}): void {
  if (!params.to) return;
  fireAndForget(
    sendEmail({
      to: params.to,
      subject: `Payout processed for ${params.shopName}: ${formatInr(params.net)}`,
      html: renderEmailShell({
        preheader: `Your payout of ${formatInr(params.net)} has been processed.`,
        badge: 'Payout Processed',
        tone: 'success',
        title: 'Payout sent!',
        greeting: `Hi ${params.sellerName || 'Seller'},`,
        bodyHtml: `
          <p style="margin:0;">Your payout for <strong>${escapeHtml(params.shopName)}</strong> has been marked as processed.</p>
          ${renderInfoCard([
            { label: 'Gross Amount', value: formatInr(params.amount) },
            { label: 'Platform Commission', value: `-${formatInr(params.commission)}`, valueColor: '#be123c' },
            { label: 'Net Payout', value: formatInr(params.net), valueColor: '#047857' },
          ])}
        `,
        ctaLabel: 'View Earnings',
        ctaUrl: `${getAppBaseUrl()}/seller/earnings`,
      }),
    }),
    'sendPayoutProcessedEmail'
  );
}

// ─── Subscription Receipt / Invoice Emails ───────────────────────────────────

export function sendSubscriptionReceiptEmail(params: {
  to?: string | null;
  sellerName?: string | null;
  shopName?: string | null;
  subscriptionId?: string | null;
  txnid?: string | null;
  planName: string;
  planDescription?: string | null;
  billingCycle?: string | null;
  amount: number;
  paymentMethod?: string | null;
  paidAt?: string | null;
  status?: string | null;
  action?: 'renewal' | 'new' | 'upgrade' | 'downgrade';
}): void {
  if (!params.to) return;

  const txnid = params.txnid ?? 'N/A';
  const shortTxnid = txnid.length > 20 ? txnid.slice(0, 16) + '…' : txnid;
  const subIdShort = params.subscriptionId
    ? `#${params.subscriptionId.slice(0, 8).toUpperCase()}`
    : '#----';

  const cycleLabel =
    params.billingCycle === 'monthly'
      ? 'Monthly'
      : params.billingCycle === 'annual'
        ? 'Annual'
        : params.billingCycle === 'one_time'
          ? 'One-time'
          : params.billingCycle || 'Standard';

  const statusIsPaid = (params.status ?? 'paid').toLowerCase() === 'paid';
  const actionLabel =
    params.action === 'renewal' ? 'Subscription Renewal' : params.action === 'upgrade' ? 'Subscription Upgrade' : params.action === 'downgrade' ? 'Subscription Change' : 'Subscription Purchase';

  const receiptNumber = `INV-${new Date().getFullYear()}-${txnid.replace(/[^a-zA-Z0-9]/g, '').slice(-8).toUpperCase()}`;

  fireAndForget(
    sendEmail({
      to: params.to,
      subject: `${actionLabel} Receipt — ${params.planName} (${formatInr(params.amount)})`,
      html: renderEmailShell({
        preheader: `Your ${params.planName} subscription payment of ${formatInr(params.amount)} was received.`,
        badge: statusIsPaid ? 'Payment Received' : 'Payment Failed',
        tone: statusIsPaid ? 'success' : 'danger',
        title: `${actionLabel} Receipt`,
        greeting: `Hi ${params.sellerName || 'Seller'},`,
        bodyHtml: `
          <p style="margin:0 0 18px;">
            ${statusIsPaid
              ? `Your payment for the <strong>${escapeHtml(params.planName)}</strong> plan was successfully received. Thank you for renewing or continuing your ${escapeHtml(env.APP_NAME)} seller subscription.`
              : `We tried to process your payment for the <strong>${escapeHtml(params.planName)}</strong> plan, but the payment did not go through. Please try again if you still wish to subscribe.`}
          </p>

          <p style="margin:0 0 12px;font-size:13px;line-height:1.6;color:#64748b;">
            <strong>${escapeHtml(env.APP_NAME)}</strong>${params.shopName ? ` — Shop: ${escapeHtml(params.shopName)}` : ''}
          </p>

          ${renderInfoCard([
            { label: 'Receipt Number', value: receiptNumber },
            { label: 'Subscription', value: subIdShort },
            { label: 'Plan', value: params.planName },
            { label: 'Billing Cycle', value: cycleLabel },
            ...(params.planDescription
              ? [{ label: 'Plan Description', value: params.planDescription, bold: false }]
              : []),
            { label: 'Payment Method', value: (params.paymentMethod ?? 'Razorpay').toUpperCase() },
            { label: 'Transaction ID', value: shortTxnid },
            { label: 'Payment Status', value: statusIsPaid ? 'PAID' : 'FAILED', valueColor: statusIsPaid ? '#047857' : '#be123c' },
            ...(params.paidAt
              ? [{ label: 'Paid At (IST)', value: params.paidAt }]
              : []),
          ])}

          <table role="presentation" border="0" width="100%" cellspacing="0" cellpadding="0" style="margin:18px 0 0;background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;border-collapse:separate;">
            <tr>
              <td style="padding:14px 18px 4px;border-bottom:1px solid #e2e8f0;background:#f8fafc;">
                <table role="presentation" border="0" width="100%" cellspacing="0" cellpadding="0">
                  <tr>
                    <td style="font-size:11px;font-weight:700;letter-spacing:0.6px;text-transform:uppercase;color:#64748b;">Amount Charged</td>
                    <td align="right" style="font-size:11px;font-weight:700;letter-spacing:0.6px;text-transform:uppercase;color:#64748b;">Total</td>
                  </tr>
                </table>
              </td>
            </tr>
            <tr>
              <td style="padding:14px 18px;">
                <table role="presentation" border="0" width="100%" cellspacing="0" cellpadding="0">
                  <tr>
                    <td style="font-size:14px;font-weight:700;color:#0f172a;">${escapeHtml(params.planName)} (${escapeHtml(cycleLabel)})</td>
                    <td align="right" style="font-size:16px;font-weight:800;color:#059669;white-space:nowrap;">${escapeHtml(formatInr(params.amount))}</td>
                  </tr>
                </table>
              </td>
            </tr>
          </table>

          <p style="margin:18px 0 0;font-size:12px;line-height:1.6;color:#64748b;">
            This is a receipt for your ${escapeHtml(env.APP_NAME)} seller subscription payment. You can use it for your records.
            If you have any questions, reply to this email or contact us at ${escapeHtml(env.SUPPORT_EMAIL)}.
          </p>
        `,
        ctaLabel: statusIsPaid ? 'Open Seller Dashboard' : 'Retry Subscription',
        ctaUrl: statusIsPaid ? `${getAppBaseUrl()}/seller/products` : `${getAppBaseUrl()}/seller-registration`,
      }),
    }),
    'sendSubscriptionReceiptEmail'
  );
}
