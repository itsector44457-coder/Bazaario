import { apiFetch, apiFetchWithMeta } from './client';
import type { PaginationMeta } from './client';

export interface AdminEmailTemplateSummary {
  id: string;
  name: string;
  category: string;
  description: string;
  tone: string;
  badge: string;
  subject: string;
  ctaLabel?: string;
  ctaPath?: string;
  placeholders: { key: string; label: string; example: string }[];
}

export interface AdminEmailSettings {
  configured: boolean;
  source: 'admin-panel' | 'environment' | 'not-configured';
  host: string;
  port: number;
  secure: boolean;
  user: string;
  from: string;
  fromAddress: string;
  replyTo: string;
  supportEmail: string;
  has_password: boolean;
  password_masked: string;
  password_source: string;
  settings: {
    smtp_host: string;
    smtp_port: number;
    smtp_secure: boolean;
    smtp_user: string;
    from_name: string;
    from_address: string;
    reply_to: string;
    is_enabled: boolean;
  };
}

export interface SaveEmailSettingsInput {
  smtp_host: string;
  smtp_port: number;
  smtp_secure: boolean;
  smtp_user: string;
  smtp_password?: string;
  from_name: string;
  from_address: string;
  reply_to: string;
  is_enabled: boolean;
}

export interface SendEmailPayload {
  template_id: string;
  variables?: Record<string, string>;
  subject_override?: string;
  message_override?: string;
  cta_label_override?: string;
  cta_url_override?: string;
}

export interface SendEmailResult {
  ok: boolean;
  recipient_email: string;
  recipient_name?: string | null;
  shop_id?: string | null;
  subject: string;
  from?: string | null;
  error?: string | null;
  template_id: string;
}

export interface BroadcastResult {
  total: number;
  sent: number;
  failed: number;
  results: SendEmailResult[];
}

export interface AdminEmailLog {
  id: string;
  shop_id?: string | null;
  recipient_email: string;
  recipient_name?: string | null;
  template_id?: string | null;
  subject?: string | null;
  status: 'sent' | 'failed' | 'test';
  error_message?: string | null;
  sender_email?: string | null;
  shop_name?: string | null;
  sent_by_name?: string | null;
  created_at: string;
}

export interface EmailPreview {
  subject: string;
  html: string;
  from: string;
  template_id: string;
  template_name: string;
}

export interface DemoCatalogResult {
  demo_seller_email: string;
  demo_seller_password: string;
  shops_created: number;
  shops_existing: number;
  products_created: number;
  products_existing: number;
  total_catalog_products: number;
  per_shop: { shop: string; products_added: number; products_existing: number }[];
}

export async function getAdminEmailTemplates(): Promise<AdminEmailTemplateSummary[]> {
  const data = await apiFetch<AdminEmailTemplateSummary[]>('/admin/email/templates');
  return Array.isArray(data) ? data : [];
}

export async function getAdminEmailSettings(): Promise<AdminEmailSettings> {
  return apiFetch<AdminEmailSettings>('/admin/email/settings');
}

export async function saveAdminEmailSettings(data: SaveEmailSettingsInput): Promise<{
  settings: AdminEmailSettings;
  verification: { ok: boolean; error?: string };
}> {
  return apiFetch('/admin/email/settings', { method: 'PUT', body: JSON.stringify(data) });
}

export async function testAdminEmailConnection(data?: Partial<SaveEmailSettingsInput>): Promise<{
  ok: boolean;
  error?: string;
}> {
  return apiFetch('/admin/email/settings/test-connection', {
    method: 'POST',
    body: JSON.stringify(data ?? {}),
  });
}

export async function sendAdminTestEmail(email: string): Promise<{ ok: boolean; to: string; from: string; error?: string | null }> {
  return apiFetch('/admin/email/test', { method: 'POST', body: JSON.stringify({ email }) });
}

export async function previewAdminEmail(payload: SendEmailPayload & { shop_id?: string }): Promise<EmailPreview> {
  return apiFetch('/admin/email/preview', { method: 'POST', body: JSON.stringify(payload) });
}

export async function sendEmailToShop(shopId: string, payload: SendEmailPayload): Promise<SendEmailResult> {
  return apiFetch('/admin/email/send-to-shop', {
    method: 'POST',
    body: JSON.stringify({ shop_id: shopId, ...payload }),
  });
}

export async function sendCustomAdminEmail(
  email: string,
  name: string,
  payload: SendEmailPayload
): Promise<SendEmailResult> {
  return apiFetch('/admin/email/send-custom', {
    method: 'POST',
    body: JSON.stringify({ email, name, ...payload }),
  });
}

export async function broadcastAdminEmail(
  payload: SendEmailPayload & { shop_ids?: string[]; status?: string }
): Promise<BroadcastResult> {
  return apiFetch('/admin/email/broadcast', { method: 'POST', body: JSON.stringify(payload) });
}

export async function getAdminEmailLogs(params?: {
  status?: string;
  q?: string;
  page?: number;
  limit?: number;
}): Promise<{ logs: AdminEmailLog[]; meta: PaginationMeta }> {
  const { data, meta } = await apiFetchWithMeta<AdminEmailLog[]>('/admin/email/logs', {
    params: params as Record<string, string | number | boolean | undefined | null>,
  });
  return { logs: Array.isArray(data) ? data : [], meta };
}

export async function seedDemoCatalog(): Promise<DemoCatalogResult> {
  return apiFetch<DemoCatalogResult>('/admin/demo-catalog/seed', { method: 'POST' });
}
