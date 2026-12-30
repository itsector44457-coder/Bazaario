import { db } from '../../config/db';
import { env } from '../../config/env';
import { AppError } from '../../middleware/errorHandler';
import { parsePagination, buildMeta } from '../../utils/pagination';
import {
  getEffectiveSmtpSettings,
  getEmailConfigStatus,
  invalidateEmailSettingsCache,
  sendEmailDetailed,
  verifySmtpSettings,
  type EffectiveSmtpSettings,
} from '../../services/email.service';
import { renderAdminTemplateEmail, ADMIN_EMAIL_TEMPLATES } from '../../services/emailTemplates';
import { encryptSecret, maskSecret } from '../../utils/secretCrypto';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function listTemplates() {
  return ADMIN_EMAIL_TEMPLATES.map((t) => ({
    id: t.id,
    name: t.name,
    category: t.category,
    description: t.description,
    tone: t.tone,
    badge: t.badge,
    subject: t.subject,
    ctaLabel: t.ctaLabel,
    ctaPath: t.ctaPath,
    placeholders: t.placeholders,
  }));
}

function istNow(): string {
  return new Date().toLocaleString('en-IN', {
    day: 'numeric', month: 'long', year: 'numeric', hour: 'numeric', minute: '2-digit',
    timeZone: 'Asia/Kolkata',
  });
}

function assertEmail(value: string, label = 'Email'): string {
  const email = value.trim().toLowerCase();
  if (!EMAIL_RE.test(email)) throw new AppError(400, 'INVALID_EMAIL', `${label} sahi nahi hai: ${value}`);
  return email;
}

// ─── Settings (apni email ID connect karo) ────────────────────────────────────

interface RawSettingsRow {
  smtp_host: string | null;
  smtp_port: number | null;
  smtp_secure: boolean | null;
  smtp_user: string | null;
  smtp_pass_encrypted: string | null;
  from_name: string | null;
  from_address: string | null;
  reply_to: string | null;
  is_enabled: boolean | null;
}

async function readRawSettings(): Promise<RawSettingsRow | null> {
  try {
    const res = await db.query('SELECT * FROM admin_email_settings WHERE id = 1');
    return res.rowCount ? (res.rows[0] as RawSettingsRow) : null;
  } catch {
    return null; // migration abhi apply nahi hua — env fallback chalega
  }
}

/**
 * Super Admin form ke liye current settings.
 * Password kabhi plain nahi jaata — sirf has_password + mask.
 * Agar DB me kuch save nahi hai to .env wali values form me pehle se bhar ke dena.
 */
export async function getEmailSettingsForAdmin() {
  const status = await getEmailConfigStatus();
  const raw = await readRawSettings();
  const hasDbPassword = Boolean(raw?.smtp_pass_encrypted?.trim());
  const envConfigured = Boolean(env.SMTP_USER && env.SMTP_PASS);
  return {
    ...status,
    has_password: raw ? hasDbPassword : envConfigured,
    password_masked: maskSecret(raw?.smtp_pass_encrypted || (envConfigured ? 'set' : null)),
    password_source: raw && hasDbPassword ? 'admin-panel' : envConfigured ? 'environment' : 'none',
    settings: {
      smtp_host: raw?.smtp_host || env.SMTP_HOST,
      smtp_port: raw?.smtp_port ?? env.SMTP_PORT,
      smtp_secure: raw?.smtp_secure ?? (env.SMTP_SECURE ?? env.SMTP_PORT === 465),
      smtp_user: raw?.smtp_user || env.SMTP_USER || env.SUPPORT_EMAIL,
      from_name: raw?.from_name || env.APP_NAME,
      from_address: raw?.from_address || env.SUPPORT_EMAIL,
      reply_to: raw?.reply_to || env.SUPPORT_EMAIL,
      is_enabled: raw?.is_enabled ?? true,
    },
  };
}

export interface SaveEmailSettingsInput {
  smtp_host?: string;
  smtp_port?: number;
  smtp_secure?: boolean;
  smtp_user?: string;
  smtp_password?: string;
  from_name?: string;
  from_address?: string;
  reply_to?: string;
  is_enabled?: boolean;
}

export async function saveEmailSettings(adminId: string, input: SaveEmailSettingsInput) {
  const host = String(input.smtp_host ?? '').trim();
  const user = String(input.smtp_user ?? '').trim().toLowerCase();
  const port = Math.trunc(Number(input.smtp_port) || 465);
  if (!host) throw new AppError(400, 'INVALID_SMTP_HOST', 'SMTP host bharo (jaise smtp.hostinger.com)');
  if (port < 1 || port > 65535) throw new AppError(400, 'INVALID_SMTP_PORT', 'SMTP port 1-65535 ke beech hona chahiye');
  const fromAddress = input.from_address?.trim() ? assertEmail(input.from_address, 'From email') : user;
  const replyTo = input.reply_to?.trim() ? assertEmail(input.reply_to, 'Reply-to email') : fromAddress;
  if (user && !EMAIL_RE.test(user)) throw new AppError(400, 'INVALID_SMTP_USER', 'SMTP username sahi email ID honi chahiye (jaise connect@bazaario.online)');

  const existing = await readRawSettings();
  const newPassword = String(input.smtp_password ?? '').trim();
  if (!newPassword && !existing?.smtp_pass_encrypted) {
    throw new AppError(
      400,
      'SMTP_PASSWORD_REQUIRED',
      'Password/App-Password bharo. Hostinger ke liye apna mail password, Gmail ke liye App Password lagta hai.'
    );
  }
  const passEncrypted = newPassword ? encryptSecret(newPassword) : existing!.smtp_pass_encrypted;

  try {
    await db.query(
      `INSERT INTO admin_email_settings
         (id, smtp_host, smtp_port, smtp_secure, smtp_user, smtp_pass_encrypted,
          from_name, from_address, reply_to, is_enabled, updated_by, updated_at)
       VALUES (1, $1,$2,$3,$4,$5,$6,$7,$8,$9,$10, NOW())
       ON CONFLICT (id) DO UPDATE SET
         smtp_host = EXCLUDED.smtp_host, smtp_port = EXCLUDED.smtp_port,
         smtp_secure = EXCLUDED.smtp_secure, smtp_user = EXCLUDED.smtp_user,
         smtp_pass_encrypted = EXCLUDED.smtp_pass_encrypted,
         from_name = EXCLUDED.from_name, from_address = EXCLUDED.from_address,
         reply_to = EXCLUDED.reply_to, is_enabled = EXCLUDED.is_enabled,
         updated_by = EXCLUDED.updated_by, updated_at = NOW()`,
      [
        host, port, input.smtp_secure !== false, user, passEncrypted,
        String(input.from_name ?? 'Bazaario').trim() || 'Bazaario',
        fromAddress, replyTo, input.is_enabled !== false, adminId,
      ]
    );
  } catch (err) {
    throw new AppError(
      500,
      'EMAIL_SETTINGS_SAVE_FAILED',
      `Settings save nahi ho payi. Pehle migration 021 apply karo (npm run migrate:up). ${err instanceof Error ? err.message : ''}`
    );
  }

  invalidateEmailSettingsCache();
  const effective = await getEffectiveSmtpSettings(true);
  const verification = await verifySmtpSettings(effective);
  return { settings: await getEmailSettingsForAdmin(), verification };
}

/** Draft form values (abhi save nahi kiye) ya saved settings ka connection test. */
export async function testEmailConnection(input?: SaveEmailSettingsInput) {
  const base = await getEffectiveSmtpSettings(true);
  const merged: EffectiveSmtpSettings = {
    host: String(input?.smtp_host ?? '').trim() || base.host,
    port: Math.trunc(Number(input?.smtp_port) || base.port),
    secure: input?.smtp_secure ?? base.secure,
    user: String(input?.smtp_user ?? '').trim() || base.user,
    pass: String(input?.smtp_password ?? '').trim() || base.pass,
    fromName: String(input?.from_name ?? '').trim() || base.fromName,
    fromAddress: String(input?.from_address ?? '').trim() || base.fromAddress,
    replyTo: String(input?.reply_to ?? '').trim() || base.replyTo,
    source: base.source,
  };
  if (!merged.host || !merged.user || !merged.pass) {
    return { ok: false, error: 'SMTP host, email ID ya password adhura hai. Pehle "Apni email connect karo" me details bharo.' };
  }
  return verifySmtpSettings(merged);
}

// ─── Recipients ───────────────────────────────────────────────────────────────

interface ShopRecipient {
  shop_id: string;
  shop_name: string;
  owner_id: string;
  owner_name: string;
  owner_email: string;
  city: string;
  variables: Record<string, string>;
}

async function getShopRecipient(shopId: string): Promise<ShopRecipient> {
  const res = await db.query(
    `SELECT s.id, s.name AS shop_name, s.owner_id, s.city,
            u.name AS owner_name, u.email AS owner_email, u.phone AS owner_phone,
            c.name AS category_name
     FROM shops s JOIN users u ON u.id = s.owner_id
     LEFT JOIN categories c ON c.id = s.category_id
     WHERE s.id = $1`,
    [shopId]
  );
  if (!res.rowCount) throw new AppError(404, 'SHOP_NOT_FOUND', 'Shop nahi mili');
  const r = res.rows[0] as Record<string, string | null>;
  return {
    shop_id: String(r.id),
    shop_name: String(r.shop_name ?? ''),
    owner_id: String(r.owner_id),
    owner_name: String(r.owner_name ?? ''),
    owner_email: String(r.owner_email ?? ''),
    city: String(r.city ?? ''),
    variables: {
      shop_name: String(r.shop_name ?? ''),
      owner_name: String(r.owner_name ?? ''),
      city: String(r.city ?? ''),
      shop_city: String(r.city ?? ''),
      shop_category: String(r.category_name ?? ''),
      owner_email: String(r.owner_email ?? ''),
      shop_phone: String(r.owner_phone ?? ''),
      date: istNow(),
    },
  };
}

async function insertLog(entry: {
  shopId?: string | null;
  userId?: string | null;
  recipientEmail: string;
  recipientName?: string | null;
  templateId?: string | null;
  subject?: string | null;
  status: 'sent' | 'failed' | 'test';
  errorMessage?: string | null;
  senderEmail?: string | null;
  sentBy: string;
}): Promise<void> {
  try {
    await db.query(
      `INSERT INTO admin_email_logs
         (shop_id, user_id, recipient_email, recipient_name, template_id, subject,
          status, error_message, sender_email, sent_by)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
      [
        entry.shopId || null, entry.userId || null, entry.recipientEmail,
        entry.recipientName || null, entry.templateId || null, entry.subject || null,
        entry.status, entry.errorMessage || null, entry.senderEmail || null, entry.sentBy,
      ]
    );
  } catch {
    // Log table na ho (migration pending) to bhi email flow na ruke.
  }
}

export interface SendEmailInput {
  template_id: string;
  variables?: Record<string, string>;
  subject_override?: string;
  message_override?: string;
  cta_label_override?: string;
  cta_url_override?: string;
}

function renderFor(input: SendEmailInput, autoVars: Record<string, string>) {
  const variables: Record<string, string> = { ...autoVars };
  for (const [k, v] of Object.entries(input.variables ?? {})) {
    if (String(v ?? '').trim()) variables[k] = String(v);
  }
  if (!variables.date) variables.date = istNow();
  try {
    return renderAdminTemplateEmail({
      templateId: input.template_id,
      variables,
      subjectOverride: input.subject_override,
      messageOverride: input.message_override,
      ctaLabelOverride: input.cta_label_override,
      ctaUrlOverride: input.cta_url_override,
    });
  } catch (err) {
    throw new AppError(400, 'INVALID_TEMPLATE', err instanceof Error ? err.message : 'Template render nahi hua');
  }
}

async function deliver(adminId: string, input: SendEmailInput, recipient: {
  email: string; name?: string; shopId?: string | null; userId?: string | null; autoVars: Record<string, string>;
}) {
  const to = assertEmail(recipient.email, 'Shop owner email');
  const rendered = renderFor(input, recipient.autoVars);
  const result = await sendEmailDetailed({ to, subject: rendered.subject, html: rendered.html, text: rendered.text });
  await insertLog({
    shopId: recipient.shopId ?? null,
    userId: recipient.userId ?? null,
    recipientEmail: to,
    recipientName: recipient.name ?? null,
    templateId: input.template_id,
    subject: rendered.subject,
    status: result.ok ? 'sent' : 'failed',
    errorMessage: result.ok ? null : result.error,
    senderEmail: result.from,
    sentBy: adminId,
  });
  return {
    ok: result.ok,
    recipient_email: to,
    recipient_name: recipient.name ?? null,
    shop_id: recipient.shopId ?? null,
    subject: rendered.subject,
    from: result.from ?? null,
    error: result.error ?? null,
    template_id: input.template_id,
  };
}

/** SUPER ADMIN → kisi ek specific shop ko email (shop ke owner ki email par). */
export async function sendEmailToShop(adminId: string, shopId: string, input: SendEmailInput) {
  const shop = await getShopRecipient(shopId);
  if (!shop.owner_email) {
    throw new AppError(400, 'SHOP_NO_EMAIL', `${shop.shop_name} ke owner ki email ID nahi hai, isliye email nahi ja sakta.`);
  }
  return deliver(adminId, input, {
    email: shop.owner_email,
    name: shop.owner_name,
    shopId: shop.shop_id,
    userId: shop.owner_id,
    autoVars: shop.variables,
  });
}

/** SUPER ADMIN → kisi user (shopper/seller) ko email. */
export async function sendEmailToUser(adminId: string, userId: string, input: SendEmailInput) {
  const res = await db.query('SELECT id, name, email FROM users WHERE id = $1', [userId]);
  if (!res.rowCount) throw new AppError(404, 'USER_NOT_FOUND', 'User nahi mila');
  const u = res.rows[0] as { id: string; name: string | null; email: string | null };
  if (!u.email) throw new AppError(400, 'USER_NO_EMAIL', 'Is user ki email ID nahi hai.');
  return deliver(adminId, input, {
    email: u.email,
    name: u.name ?? undefined,
    userId: u.id,
    autoVars: { owner_name: u.name ?? '', date: istNow() },
  });
}

/** SUPER ADMIN → kisi bhi email par custom email. */
export async function sendCustomEmail(adminId: string, toEmail: string, toName: string | undefined, input: SendEmailInput) {
  return deliver(adminId, input, {
    email: toEmail,
    name: toName,
    autoVars: { owner_name: toName ?? '', date: istNow() },
  });
}

/** SUPER ADMIN → kai shops ko ek saath (selected shop_ids ya status wali saari shops). */
export async function broadcastEmail(
  adminId: string,
  input: SendEmailInput & { shop_ids?: string[]; status?: string }
) {
  let shopIds: string[] = [];
  if (Array.isArray(input.shop_ids) && input.shop_ids.length) {
    shopIds = input.shop_ids.slice(0, 200);
  } else {
    const status = ['approved', 'pending', 'suspended', 'rejected'].includes(String(input.status ?? ''))
      ? String(input.status)
      : 'approved';
    const res = await db.query(
      `SELECT s.id FROM shops s JOIN users u ON u.id = s.owner_id
       WHERE s.status = $1 AND COALESCE(u.email, '') <> '' ORDER BY s.created_at DESC LIMIT 500`,
      [status]
    );
    shopIds = res.rows.map((r: { id: string }) => r.id);
  }
  if (!shopIds.length) throw new AppError(400, 'NO_RECIPIENTS', 'Bhejne ke liye koi shop nahi mili (email wali shops chuno).');

  const results = [];
  for (const shopId of shopIds) {
    try {
      const shop = await getShopRecipient(shopId);
      results.push(
        await deliver(adminId, input, {
          email: shop.owner_email, name: shop.owner_name,
          shopId: shop.shop_id, userId: shop.owner_id, autoVars: shop.variables,
        })
      );
    } catch (err) {
      results.push({
        ok: false, recipient_email: '', shop_id: shopId, subject: '',
        error: err instanceof Error ? err.message : String(err), template_id: input.template_id,
      });
    }
  }
  return {
    total: results.length,
    sent: results.filter((r) => r.ok).length,
    failed: results.filter((r) => !r.ok).length,
    results,
  };
}

/** Apni email par test — connect@ wala connection sahi hai ya nahi, ek click me pata. */
export async function sendTestEmail(adminId: string, toEmail: string) {
  const to = assertEmail(toEmail, 'Test email');
  const status = await getEmailConfigStatus(true);
  const rendered = renderAdminTemplateEmail({
    templateId: 'test_email',
    variables: { date: istNow(), from_email: status.fromAddress },
  });
  const result = await sendEmailDetailed({ to, subject: rendered.subject, html: rendered.html, text: rendered.text });
  await insertLog({
    recipientEmail: to,
    templateId: 'test_email',
    subject: rendered.subject,
    status: result.ok ? 'test' : 'failed',
    errorMessage: result.ok ? null : result.error,
    senderEmail: result.from,
    sentBy: adminId,
  });
  return { ok: result.ok, to, from: result.from ?? status.from, error: result.error ?? null };
}

/** Live preview — bhejne se pehle Bazaario branded email exactly kaisa dikhega. */
export async function previewEmail(input: SendEmailInput & { shop_id?: string }) {
  let autoVars: Record<string, string> = { date: istNow() };
  if (input.shop_id) {
    const shop = await getShopRecipient(input.shop_id);
    autoVars = { ...autoVars, ...shop.variables };
  }
  const rendered = renderFor(input, autoVars);
  const status = await getEmailConfigStatus();
  return {
    subject: rendered.subject,
    html: rendered.html,
    text: rendered.text,
    from: status.from,
    template_id: rendered.template.id,
    template_name: rendered.template.name,
    variables: rendered.variables,
  };
}

export async function getEmailLogs(query: Record<string, unknown>) {
  const { page, limit, offset } = parsePagination(query as never);
  const conditions: string[] = [];
  const values: unknown[] = [];
  let idx = 1;
  if (query.status && query.status !== 'all') {
    conditions.push(`l.status = $${idx++}`); values.push(String(query.status));
  }
  if (query.q && String(query.q).trim()) {
    conditions.push(`(l.recipient_email ILIKE $${idx} OR COALESCE(l.subject,'') ILIKE $${idx} OR COALESCE(l.recipient_name,'') ILIKE $${idx})`);
    values.push(`%${String(query.q).trim()}%`); idx++;
  }
  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  try {
    const [data, count] = await Promise.all([
      db.query(
        `SELECT l.*, s.name AS shop_name, u.name AS sent_by_name
         FROM admin_email_logs l
         LEFT JOIN shops s ON s.id = l.shop_id
         LEFT JOIN users u ON u.id = l.sent_by
         ${where} ORDER BY l.created_at DESC LIMIT $${idx} OFFSET $${idx + 1}`,
        [...values, limit, offset]
      ),
      db.query(`SELECT COUNT(*) FROM admin_email_logs l ${where}`, values),
    ]);
    const total = parseInt(count.rows[0].count as string, 10);
    return { logs: data.rows, meta: buildMeta(total, page, limit) };
  } catch {
    return { logs: [], meta: buildMeta(0, page, limit) };
  }
}
