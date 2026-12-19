import nodemailer, { type Transporter } from 'nodemailer';
import { env, isConfiguredSecret } from '../config/env';
import { logger } from '../config/logger';

let transporter: Transporter | null = null;

export function isEmailConfigured(): boolean {
  return isConfiguredSecret(env.SMTP_USER) && isConfiguredSecret(env.SMTP_PASS);
}

function getTransporter(): Transporter | null {
  if (!isEmailConfigured()) return null;
  if (!transporter) {
    const secure = env.SMTP_SECURE ?? env.SMTP_PORT === 465;
    const normalizedPass = env.SMTP_PASS!.replace(/\s+/g, '');
    transporter = nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure,
      auth: {
        user: env.SMTP_USER!.trim(),
        pass: normalizedPass,
      },
      pool: !process.env.VERCEL,
      maxConnections: 3,
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 15000,
    });
  }
  return transporter;
}

export async function verifyEmailTransport(): Promise<boolean> {
  const tx = getTransporter();
  if (!tx) {
    logger.warn('SMTP not configured — email notifications disabled');
    return false;
  }
  try {
    await tx.verify();
    logger.info(`✅ SMTP email service verified (${env.SMTP_USER})`);
    return true;
  } catch (err) {
    logger.warn('SMTP verification failed', {
      error: err instanceof Error ? err.message : String(err),
    });
    return false;
  }
}

function escapeHtml(value: unknown): string {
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

function renderEmailShell(params: {
  preheader: string;
  badge?: string;
  title: string;
  greeting: string;
  bodyHtml: string;
  ctaLabel?: string;
  ctaUrl?: string;
  footerNote?: string;
}): string {
  const appName = escapeHtml(env.APP_NAME);
  const badgeHtml = params.badge
    ? `<div style="display:inline-block;background:#ecfdf5;color:#047857;border:1px solid #a7f3d0;font-size:11px;font-weight:700;padding:4px 10px;border-radius:999px;margin-bottom:14px;text-transform:uppercase;letter-spacing:0.5px;">${escapeHtml(params.badge)}</div>`
    : '';
  const ctaHtml =
    params.ctaLabel && params.ctaUrl
      ? `<div style="margin:26px 0 8px;">
           <a href="${escapeHtml(params.ctaUrl)}" style="display:inline-block;background:#059669;color:#ffffff;text-decoration:none;font-size:14px;font-weight:700;padding:12px 24px;border-radius:10px;">
             ${escapeHtml(params.ctaLabel)}
           </a>
         </div>`
      : '';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1.0" />
  <title>${escapeHtml(params.title)}</title>
</head>
<body style="margin:0;padding:0;background:#f4f6f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#111827;">
  <span style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(params.preheader)}</span>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:580px;background:#ffffff;border:1px solid #e5e7eb;border-radius:16px;overflow:hidden;">
          <tr>
            <td style="background:#064e3b;padding:20px 28px;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                <tr>
                  <td style="color:#ffffff;font-size:20px;font-weight:800;letter-spacing:-0.3px;">
                    <a href="${escapeHtml(env.APP_URL)}" style="color:#ffffff;text-decoration:none;">${appName}</a>
                  </td>
                  <td align="right" style="color:#a7f3d0;font-size:12px;font-weight:600;">
                    ${escapeHtml(env.APP_DOMAIN)}
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:28px;">
              ${badgeHtml}
              <h1 style="margin:0 0 12px;font-size:22px;line-height:1.3;font-weight:800;color:#0f172a;">
                ${escapeHtml(params.title)}
              </h1>
              <p style="margin:0 0 14px;font-size:14px;line-height:1.6;color:#334155;">
                ${escapeHtml(params.greeting)}
              </p>
              <div style="font-size:14px;line-height:1.65;color:#334155;">
                ${params.bodyHtml}
              </div>
              ${ctaHtml}
              <p style="margin:24px 0 0;font-size:12px;line-height:1.5;color:#64748b;">
                ${escapeHtml(params.footerNote ?? `This is an automated message from ${env.APP_NAME}. Please do not share sensitive codes or passwords with anyone.`)}
              </p>
            </td>
          </tr>
          <tr>
            <td style="background:#f8fafc;border-top:1px solid #e5e7eb;padding:14px 28px;font-size:11px;color:#94a3b8;text-align:center;">
              © ${new Date().getFullYear()} ${appName} · <a href="https://${escapeHtml(env.APP_DOMAIN)}" style="color:#64748b;text-decoration:none;">${escapeHtml(env.APP_DOMAIN)}</a> · <a href="mailto:${escapeHtml(env.SUPPORT_EMAIL)}" style="color:#059669;text-decoration:none;">${escapeHtml(env.SUPPORT_EMAIL)}</a>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export async function sendEmail(options: {
  to: string | null | undefined;
  subject: string;
  html: string;
  text?: string;
}): Promise<boolean> {
  const recipient = options.to?.trim();
  if (!recipient || !recipient.includes('@')) return false;

  const tx = getTransporter();
  if (!tx) {
    logger.debug('Skipped email send (SMTP unconfigured)', { to: recipient, subject: options.subject });
    return false;
  }

  const fromAddress = env.EMAIL_FROM?.trim() || `${env.APP_NAME} <${env.SMTP_USER}>`;
  try {
    const info = await tx.sendMail({
      from: fromAddress,
      replyTo: env.SUPPORT_EMAIL,
      to: recipient,
      subject: options.subject,
      html: options.html,
      text: options.text,
    });
    logger.info('Email sent', { to: recipient, subject: options.subject, messageId: info.messageId });
    return true;
  } catch (err) {
    logger.error('Failed to send email', {
      to: recipient,
      subject: options.subject,
      error: err instanceof Error ? err.message : String(err),
    });
    return false;
  }
}

export function fireAndForget(promise: Promise<unknown>, context: string): void {
  promise.catch((err) => {
    logger.warn(`Background task failed (${context})`, {
      error: err instanceof Error ? err.message : String(err),
    });
  });
}

// ─── Auth Emails ──────────────────────────────────────────────────────────────

export function sendWelcomeEmail(params: {
  to?: string | null;
  name?: string | null;
  role: 'shopper' | 'seller' | 'admin';
}): void {
  if (!params.to) return;
  const portalUrl =
    params.role === 'seller'
      ? `${env.APP_URL}/seller/products`
      : params.role === 'admin'
        ? `${env.APP_URL}/admin`
        : env.APP_URL;

  const roleDesc =
    params.role === 'seller'
      ? 'Your seller account is ready. Complete shop verification to start publishing products and receiving orders.'
      : params.role === 'admin'
        ? 'Your administrator account is active. You can monitor shops, orders, payouts, and moderation from the admin portal.'
        : 'Welcome to your neighbourhood marketplace! Explore verified local stores, compare deals, and enjoy same-day delivery.';

  fireAndForget(
    sendEmail({
      to: params.to,
      subject: `Welcome to ${env.APP_NAME}!`,
      html: renderEmailShell({
        preheader: `Your ${env.APP_NAME} account is ready.`,
        badge: `${params.role} account`,
        title: `Welcome to ${env.APP_NAME}`,
        greeting: `Hi ${params.name || 'there'},`,
        bodyHtml: `<p style="margin:0 0 12px;">${escapeHtml(roleDesc)}</p>`,
        ctaLabel: params.role === 'seller' ? 'Open Seller Portal' : params.role === 'admin' ? 'Open Admin Portal' : 'Start Shopping',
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
    params.method === 'google' ? 'Google Sign-In' : params.method === 'otp' ? 'Mobile OTP' : 'Email/Password';

  fireAndForget(
    sendEmail({
      to: params.to,
      subject: `New login to your ${env.APP_NAME} account`,
      html: renderEmailShell({
        preheader: `Signed in via ${methodLabel} at ${timestamp}.`,
        badge: 'Security Alert',
        title: 'New sign-in detected',
        greeting: `Hi ${params.name || 'there'},`,
        bodyHtml: `
          <p style="margin:0 0 12px;">We noticed a new sign-in to your <strong>${escapeHtml(env.APP_NAME)}</strong> ${escapeHtml(params.role)} account.</p>
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:12px 16px;font-size:13px;">
            <tr><td style="color:#64748b;padding:4px 0;">Method</td><td align="right" style="font-weight:700;color:#0f172a;">${escapeHtml(methodLabel)}</td></tr>
            <tr><td style="color:#64748b;padding:4px 0;">Role</td><td align="right" style="font-weight:700;color:#0f172a;text-transform:capitalize;">${escapeHtml(params.role)}</td></tr>
            <tr><td style="color:#64748b;padding:4px 0;">Time (IST)</td><td align="right" style="font-weight:700;color:#0f172a;">${escapeHtml(timestamp)}</td></tr>
          </table>
          <p style="margin:14px 0 0;font-size:13px;color:#64748b;">If this wasn&apos;t you, please reset your password immediately.</p>
        `,
        ctaLabel: 'Open Account',
        ctaUrl: `${env.APP_URL}/orders`,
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
  const resetUrl = `${env.APP_URL}/login?resetToken=${encodeURIComponent(params.token)}`;
  fireAndForget(
    sendEmail({
      to: params.to,
      subject: `Reset your ${env.APP_NAME} password`,
      html: renderEmailShell({
        preheader: 'Reset link valid for 15 minutes.',
        badge: 'Password Reset',
        title: 'Reset your password',
        greeting: `Hi ${params.name || 'there'},`,
        bodyHtml: `
          <p style="margin:0 0 12px;">Click the button below to choose a new password. This link expires in <strong>15 minutes</strong>.</p>
          <p style="margin:0;font-size:12px;color:#64748b;">Token: <code style="background:#f1f5f9;padding:2px 6px;border-radius:6px;">${escapeHtml(params.token.slice(0, 16))}…</code></p>
        `,
        ctaLabel: 'Reset Password',
        ctaUrl: resetUrl,
        footerNote: 'If you did not request a password reset, you can safely ignore this email.',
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
  fireAndForget(
    sendEmail({
      to: params.to,
      subject: `Your ${env.APP_NAME} password was changed`,
      html: renderEmailShell({
        preheader: 'Your password has been updated.',
        badge: 'Security Update',
        title: 'Password updated',
        greeting: `Hi ${params.name || 'there'},`,
        bodyHtml: `<p style="margin:0;">Your ${escapeHtml(env.APP_NAME)} password has been successfully updated. If you did not make this change, contact support immediately.</p>`,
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
        title: 'Application submitted!',
        greeting: `Hi ${params.ownerName || 'Seller'},`,
        bodyHtml: `<p style="margin:0;">We&apos;ve received your onboarding application for <strong>${escapeHtml(params.shopName)}</strong>. Our admin team is reviewing your documents and will notify you by email once approved.</p>`,
        ctaLabel: 'Check Verification Status',
        ctaUrl: `${env.APP_URL}/seller/verification`,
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
        title: 'New shop approval request',
        greeting: 'Hi Admin,',
        bodyHtml: `
          <p style="margin:0 0 12px;">A new seller shop has submitted verification documents and is waiting for approval:</p>
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:12px 16px;font-size:13px;">
            <tr><td style="color:#64748b;padding:4px 0;">Shop</td><td align="right" style="font-weight:700;">${escapeHtml(params.shopName)}</td></tr>
            <tr><td style="color:#64748b;padding:4px 0;">Owner</td><td align="right" style="font-weight:700;">${escapeHtml(params.ownerName || '—')}</td></tr>
            <tr><td style="color:#64748b;padding:4px 0;">Email</td><td align="right" style="font-weight:700;">${escapeHtml(params.ownerEmail || '—')}</td></tr>
            <tr><td style="color:#64748b;padding:4px 0;">City</td><td align="right" style="font-weight:700;">${escapeHtml(params.city || '—')}</td></tr>
          </table>
        `,
        ctaLabel: 'Review Applications',
        ctaUrl: `${env.APP_URL}/admin/approvals`,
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
}): void {
  if (!params.to) return;
  const copy = {
    approved: {
      subject: `Congratulations! ${params.shopName} is now live on ${env.APP_NAME}`,
      badge: 'Shop Approved',
      title: 'Your shop is approved!',
      body: `Great news! <strong>${escapeHtml(params.shopName)}</strong> has been verified and is now live on ${escapeHtml(env.APP_NAME)}. You can now add products and start accepting local orders.`,
      ctaLabel: 'Open Seller Dashboard',
      ctaUrl: `${env.APP_URL}/seller/products`,
    },
    rejected: {
      subject: `Update regarding ${params.shopName}'s application`,
      badge: 'Application Rejected',
      title: 'Shop application not approved',
      body: `We reviewed your application for <strong>${escapeHtml(params.shopName)}</strong> and couldn&apos;t approve it at this time. Please check your documents and contact support for details.`,
      ctaLabel: 'View Verification',
      ctaUrl: `${env.APP_URL}/seller/verification`,
    },
    suspended: {
      subject: `Important: ${params.shopName} has been suspended`,
      badge: 'Shop Suspended',
      title: 'Your shop has been suspended',
      body: `<strong>${escapeHtml(params.shopName)}</strong> has been temporarily suspended by the ${escapeHtml(env.APP_NAME)} moderation team. Please contact support to resolve this issue.`,
      ctaLabel: 'Open Settings',
      ctaUrl: `${env.APP_URL}/seller/settings`,
    },
  }[params.status];

  fireAndForget(
    sendEmail({
      to: params.to,
      subject: copy.subject,
      html: renderEmailShell({
        preheader: copy.title,
        badge: copy.badge,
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
  const rows = params.items
    .map(
      (i) =>
        `<tr>
           <td style="padding:8px 0;border-bottom:1px solid #f1f5f9;">${escapeHtml(i.name)} × ${i.quantity}</td>
           <td align="right" style="padding:8px 0;border-bottom:1px solid #f1f5f9;font-weight:700;">${escapeHtml(formatInr(Number(i.price) * i.quantity))}</td>
         </tr>`
    )
    .join('');

  fireAndForget(
    sendEmail({
      to: params.to,
      subject: `Order confirmed: ${shortId} (${formatInr(params.total)})`,
      html: renderEmailShell({
        preheader: `Thanks for your order ${shortId}.`,
        badge: 'Order Placed',
        title: `Order ${shortId} confirmed`,
        greeting: `Hi ${params.buyerName || 'Customer'},`,
        bodyHtml: `
          <p style="margin:0 0 12px;">Your order has been placed and sent to the store(s) for confirmation.</p>
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="font-size:13px;">
            ${rows}
            <tr><td style="padding:8px 0 4px;color:#64748b;">Subtotal</td><td align="right" style="padding:8px 0 4px;">${escapeHtml(formatInr(params.subtotal))}</td></tr>
            ${params.discount > 0 ? `<tr><td style="padding:2px 0;color:#059669;">Discount</td><td align="right" style="padding:2px 0;color:#059669;">-${escapeHtml(formatInr(params.discount))}</td></tr>` : ''}
            <tr><td style="padding:2px 0;color:#64748b;">Delivery</td><td align="right" style="padding:2px 0;">${params.deliveryCharge === 0 ? 'FREE' : escapeHtml(formatInr(params.deliveryCharge))}</td></tr>
            <tr><td style="padding:10px 0 0;border-top:1px solid #e2e8f0;font-weight:800;">Total (${escapeHtml(params.paymentMethod.toUpperCase())})</td><td align="right" style="padding:10px 0 0;border-top:1px solid #e2e8f0;font-weight:800;color:#059669;font-size:15px;">${escapeHtml(formatInr(params.total))}</td></tr>
          </table>
        `,
        ctaLabel: 'Track Order',
        ctaUrl: `${env.APP_URL}/order-tracking?id=${encodeURIComponent(params.orderId)}`,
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
  const rows = params.items
    .map(
      (i) =>
        `<tr>
           <td style="padding:7px 0;border-bottom:1px solid #f1f5f9;">${escapeHtml(i.name)} × ${i.quantity}</td>
           <td align="right" style="padding:7px 0;border-bottom:1px solid #f1f5f9;font-weight:700;">${escapeHtml(formatInr(Number(i.price) * i.quantity))}</td>
         </tr>`
    )
    .join('');

  fireAndForget(
    sendEmail({
      to: params.to,
      subject: `🛒 New Order ${shortId} for ${params.shopName} (${formatInr(params.shopSubtotal)})`,
      html: renderEmailShell({
        preheader: `You received a new order worth ${formatInr(params.shopSubtotal)}!`,
        badge: 'New Order Received',
        title: `New order ${shortId}`,
        greeting: `Hi ${params.sellerName || 'Seller'},`,
        bodyHtml: `
          <p style="margin:0 0 12px;"><strong>${escapeHtml(params.shopName)}</strong> just received a new order! Please review and accept it promptly.</p>
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:12px 16px;font-size:13px;margin-bottom:14px;">
            <tr><td style="color:#64748b;padding:3px 0;">Customer</td><td align="right" style="font-weight:700;">${escapeHtml(params.buyerName || 'Customer')}</td></tr>
            <tr><td style="color:#64748b;padding:3px 0;">Phone</td><td align="right" style="font-weight:700;">${escapeHtml(params.buyerPhone || '—')}</td></tr>
            <tr><td style="color:#64748b;padding:3px 0;">Payment</td><td align="right" style="font-weight:700;">${escapeHtml(params.paymentMethod.toUpperCase())}</td></tr>
            ${params.address ? `<tr><td style="color:#64748b;padding:3px 0;">Address</td><td align="right" style="font-weight:600;">${escapeHtml(params.address)}</td></tr>` : ''}
          </table>
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="font-size:13px;">
            ${rows}
            <tr><td style="padding:10px 0 0;font-weight:800;">Order Subtotal</td><td align="right" style="padding:10px 0 0;font-weight:800;color:#059669;font-size:15px;">${escapeHtml(formatInr(params.shopSubtotal))}</td></tr>
          </table>
        `,
        ctaLabel: 'Open Seller Orders',
        ctaUrl: `${env.APP_URL}/seller/orders`,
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

  fireAndForget(
    sendEmail({
      to: params.to,
      subject: `Order ${shortId} is now ${label}`,
      html: renderEmailShell({
        preheader: `Update from ${params.shopName}: ${label}.`,
        badge: 'Order Update',
        title: `Order ${shortId}: ${label}`,
        greeting: `Hi ${params.buyerName || 'Customer'},`,
        bodyHtml: `<p style="margin:0;"><strong>${escapeHtml(params.shopName)}</strong> updated your order <strong>${escapeHtml(shortId)}</strong> status to <strong>${escapeHtml(label)}</strong>.</p>`,
        ctaLabel: 'Track Order',
        ctaUrl: `${env.APP_URL}/order-tracking?id=${encodeURIComponent(params.orderId)}`,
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
        title: `Order ${shortId} cancelled`,
        greeting: `Hi ${params.sellerName || 'Seller'},`,
        bodyHtml: `<p style="margin:0;">Order <strong>${escapeHtml(shortId)}</strong> placed at <strong>${escapeHtml(params.shopName)}</strong> was cancelled by ${escapeHtml(params.buyerName || 'the customer')}.</p>`,
        ctaLabel: 'View Seller Orders',
        ctaUrl: `${env.APP_URL}/seller/orders`,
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
    approve: `Your product <strong>${escapeHtml(params.productName)}</strong> is approved and active on ${escapeHtml(env.APP_NAME)}.`,
    flag: `Your product <strong>${escapeHtml(params.productName)}</strong> has been flagged for review by our moderation team.`,
    remove: `Your product <strong>${escapeHtml(params.productName)}</strong> has been removed from public listings by our moderation team.`,
  }[params.action];

  fireAndForget(
    sendEmail({
      to: params.to,
      subject: `Product moderation update: ${params.productName}`,
      html: renderEmailShell({
        preheader: `Moderation update for ${params.productName}.`,
        badge: 'Moderation',
        title: `Product update: ${params.action}`,
        greeting: `Hi ${params.sellerName || 'Seller'},`,
        bodyHtml: `<p style="margin:0;">${copy} (${escapeHtml(params.shopName)})</p>`,
        ctaLabel: 'Manage Products',
        ctaUrl: `${env.APP_URL}/seller/products`,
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
        title: 'Payout sent!',
        greeting: `Hi ${params.sellerName || 'Seller'},`,
        bodyHtml: `
          <p style="margin:0 0 12px;">Your payout for <strong>${escapeHtml(params.shopName)}</strong> has been marked as processed.</p>
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:12px 16px;font-size:13px;">
            <tr><td style="color:#64748b;padding:3px 0;">Gross Amount</td><td align="right" style="font-weight:700;">${escapeHtml(formatInr(params.amount))}</td></tr>
            <tr><td style="color:#64748b;padding:3px 0;">Commission</td><td align="right" style="font-weight:700;color:#e11d48;">-${escapeHtml(formatInr(params.commission))}</td></tr>
            <tr><td style="color:#0f172a;padding:6px 0 0;border-top:1px solid #e2e8f0;font-weight:800;">Net Payout</td><td align="right" style="padding:6px 0 0;border-top:1px solid #e2e8f0;font-weight:800;color:#059669;">${escapeHtml(formatInr(params.net))}</td></tr>
          </table>
        `,
        ctaLabel: 'View Earnings',
        ctaUrl: `${env.APP_URL}/seller/earnings`,
      }),
    }),
    'sendPayoutProcessedEmail'
  );
}
