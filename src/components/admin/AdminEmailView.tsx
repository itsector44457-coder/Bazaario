'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  History,
  LayoutTemplate,
  Loader2,
  Mail,
  Plug,
  Search,
  Send,
  Settings2,
  Store,
  X,
} from 'lucide-react';
import {
  useAdminEmailLogs,
  useAdminEmailSettings,
  useAdminEmailTemplates,
  useAdminShops,
  useAdminShopDetail,
  useSaveAdminEmailSettings,
} from '@/lib/hooks/useAdmin';
import {
  broadcastAdminEmail,
  previewAdminEmail,
  sendCustomAdminEmail,
  sendEmailToShop,
  sendAdminTestEmail,
  testAdminEmailConnection,
  type AdminEmailTemplateSummary,
  type EmailPreview,
  type SaveEmailSettingsInput,
} from '@/lib/api/adminEmail';
import { useQueryClient } from '@tanstack/react-query';

type Tab = 'compose' | 'settings' | 'templates' | 'history';
type RecipientMode = 'shop' | 'custom' | 'broadcast';

const AUTO_KEYS = new Set(['shop_name', 'owner_name', 'city', 'shop_city', 'shop_category', 'owner_email', 'shop_phone', 'date', 'from_email']);
const inputCls =
  'w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-emerald-500';

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[11px] font-bold uppercase tracking-wide text-slate-500">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-[11px] leading-snug text-slate-400">{hint}</span>}
    </label>
  );
}

export default function AdminEmailView({ initialShopId }: { initialShopId?: string }) {
  const qc = useQueryClient();
  const [tab, setTab] = useState<Tab>('compose');
  const [mode, setMode] = useState<RecipientMode>('shop');
  const [shopSearch, setShopSearch] = useState('');
  const [selectedShopId, setSelectedShopId] = useState<string>(initialShopId ?? '');
  const [customEmail, setCustomEmail] = useState('');
  const [customName, setCustomName] = useState('');
  const [broadcastStatus, setBroadcastStatus] = useState('approved');
  const [templateId, setTemplateId] = useState('custom_message');
  const [variables, setVariables] = useState<Record<string, string>>({});
  const [subjectLine, setSubjectLine] = useState('');
  const [messageText, setMessageText] = useState('');
  const [ctaLabel, setCtaLabel] = useState('');
  const [ctaUrl, setCtaUrl] = useState('');
  const [preview, setPreview] = useState<EmailPreview | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [banner, setBanner] = useState<{ ok: boolean; text: string } | null>(null);
  const [isSending, setIsSending] = useState(false);
  const [testEmail, setTestEmail] = useState('');
  const [isTesting, setIsTesting] = useState(false);
  const previewSeq = useRef(0);

  const templatesQuery = useAdminEmailTemplates();
  const settingsQuery = useAdminEmailSettings();
  const templates = templatesQuery.data ?? [];
  const template: AdminEmailTemplateSummary | undefined =
    templates.find((t) => t.id === templateId) ?? templates[0];

  const shopsQuery = useAdminShops({ q: shopSearch.trim() || undefined, limit: 20 });
  const broadcastCountQuery = useAdminShops({ status: broadcastStatus, limit: 1 });
  const initialShopQuery = useAdminShopDetail(
    initialShopId && !shopsQuery.data?.shops.some((s) => s.id === initialShopId) ? initialShopId : undefined
  );
  const selectedShop =
    shopsQuery.data?.shops.find((s) => s.id === selectedShopId) ??
    (initialShopQuery.data && initialShopQuery.data.shop.id === selectedShopId ? initialShopQuery.data.shop : undefined);

  const settings = settingsQuery.data;
  const saveSettings = useSaveAdminEmailSettings();

  // ── Settings form ──────────────────────────────────────────────────────────
  const [form, setForm] = useState<SaveEmailSettingsInput>({
    smtp_host: 'smtp.hostinger.com',
    smtp_port: 465,
    smtp_secure: true,
    smtp_user: 'connect@bazaario.online',
    smtp_password: '',
    from_name: 'Bazaario',
    from_address: 'connect@bazaario.online',
    reply_to: 'connect@bazaario.online',
    is_enabled: true,
  });
  const [formLoadedKey, setFormLoadedKey] = useState('');
  const settingsKey = settings ? `${settings.from}|${settings.host}|${settings.settings.smtp_user}` : '';
  if (settings && formLoadedKey !== settingsKey) {
    // Server settings pehli baar aane par form bharo — baad me user ki editing disturb nahi hogi.
    setFormLoadedKey(settingsKey);
    setForm({
      smtp_host: settings.settings.smtp_host,
      smtp_port: settings.settings.smtp_port,
      smtp_secure: settings.settings.smtp_secure,
      smtp_user: settings.settings.smtp_user,
      smtp_password: '',
      from_name: settings.settings.from_name,
      from_address: settings.settings.from_address,
      reply_to: settings.settings.reply_to,
      is_enabled: settings.settings.is_enabled,
    });
  }

  const changeTemplate = (id: string) => {
    setTemplateId(id);
    setVariables({});
    setCtaLabel('');
    setCtaUrl('');
  };

  // ── Live preview (Bazaario branded) ────────────────────────────────────────
  const payload = useMemo(() => {
    const vars: Record<string, string> = { ...variables };
    if (subjectLine.trim()) vars.subject_line = subjectLine.trim();
    return {
      template_id: templateId,
      variables: vars,
      subject_override: templateId === 'custom_message' && subjectLine.trim() ? subjectLine.trim() : undefined,
      message_override: templateId === 'custom_message' && messageText.trim() ? messageText.trim() : undefined,
      cta_label_override: ctaLabel.trim() || undefined,
      cta_url_override: ctaUrl.trim() || undefined,
      shop_id: mode === 'shop' && selectedShopId ? selectedShopId : undefined,
    };
  }, [templateId, variables, subjectLine, messageText, ctaLabel, ctaUrl, mode, selectedShopId]);

  useEffect(() => {
    if (tab !== 'compose' || !templateId) return;
    const seq = ++previewSeq.current;
    const timer = setTimeout(async () => {
      try {
        const result = await previewAdminEmail(payload);
        if (seq !== previewSeq.current) return;
        setPreview(result);
        setPreviewError(null);
      } catch (err) {
        if (seq !== previewSeq.current) return;
        setPreviewError(err instanceof Error ? err.message : 'Preview load nahi hua');
      }
    }, 450);
    return () => clearTimeout(timer);
  }, [payload, tab, templateId]);

  const invalidateLogs = () => qc.invalidateQueries({ queryKey: ['admin', 'email-logs'] });

  async function handleSend() {
    setBanner(null);
    setIsSending(true);
    try {
      if (mode === 'shop') {
        if (!selectedShopId) throw new Error('Pehle ek shop chuno jisko email bhejni hai.');
        const result = await sendEmailToShop(selectedShopId, payload);
        if (!result.ok) throw new Error(result.error ?? 'Email nahi gaya.');
        setBanner({
          ok: true,
          text: `Email bhej diya gaya — ${selectedShop?.name ?? 'shop'} (${result.recipient_email}) ko, "${result.subject}" (${result.from}).`,
        });
      } else if (mode === 'custom') {
        if (!customEmail.includes('@')) throw new Error('Sahi email ID likho jiss par bhejna hai.');
        const result = await sendCustomAdminEmail(customEmail.trim(), customName.trim(), payload);
        if (!result.ok) throw new Error(result.error ?? 'Email nahi gaya.');
        setBanner({ ok: true, text: `Email bhej diya gaya — ${result.recipient_email} ko (${result.from}).` });
      } else {
        const count = broadcastCountQuery.data?.meta.total ?? 0;
        if (!window.confirm(`"${broadcastStatus}" status wali ${count} shops ko ye email bheja jayega. Pakka bhej dein?`)) return;
        const result = await broadcastAdminEmail({
          template_id: payload.template_id,
          variables: payload.variables,
          subject_override: payload.subject_override,
          message_override: payload.message_override,
          cta_label_override: payload.cta_label_override,
          cta_url_override: payload.cta_url_override,
          status: broadcastStatus,
        });
        const firstError = result.results.find((r) => !r.ok)?.error;
        setBanner({
          ok: result.failed === 0,
          text: `Broadcast poora: ${result.sent}/${result.total} emails gaye, ${result.failed} fail hue.${firstError ? ` Pehli galti: ${firstError}` : ''}`,
        });
      }
      invalidateLogs();
    } catch (err) {
      setBanner({ ok: false, text: err instanceof Error ? err.message : 'Email nahi bheja ja saka.' });
    } finally {
      setIsSending(false);
    }
  }

  async function handleTestSend() {
    const to = testEmail.trim() || settings?.fromAddress || settings?.settings.smtp_user || '';
    if (!to.includes('@')) {
      setBanner({ ok: false, text: 'Test email ID likho ya pehle Settings me apni email connect karo.' });
      return;
    }
    setIsTesting(true);
    setBanner(null);
    try {
      const result = await sendAdminTestEmail(to);
      setBanner(
        result.ok
          ? { ok: true, text: `Test email chala gaya — ${result.from} se ${result.to} par.` }
          : { ok: false, text: result.error ?? 'Test email nahi gaya. Settings check karo.' }
      );
      invalidateLogs();
    } catch (err) {
      setBanner({ ok: false, text: err instanceof Error ? err.message : 'Test email fail ho gaya.' });
    } finally {
      setIsTesting(false);
    }
  }

  async function handleTestConnection() {
    setIsTesting(true);
    setBanner(null);
    try {
      const result = await testAdminEmailConnection(form);
      setBanner(
        result.ok
          ? { ok: true, text: `Connection sahi hai! ${form.smtp_user} (${form.smtp_host}:${form.smtp_port}) se email ja sakta hai.` }
          : { ok: false, text: `Connection fail: ${result.error ?? 'SMTP details check karo.'}` }
      );
    } catch (err) {
      setBanner({ ok: false, text: err instanceof Error ? err.message : 'Connection test fail.' });
    } finally {
      setIsTesting(false);
    }
  }

  async function handleSaveSettings() {
    setIsTesting(true);
    setBanner(null);
    try {
      const result = await saveSettings.mutateAsync(form);
      setForm((f) => ({ ...f, smtp_password: '' }));
      setBanner(
        result.verification.ok
          ? { ok: true, text: `Email connect ho gayi! ${result.settings.from} ab Super Admin se har email isi se jayegi.` }
          : { ok: false, text: `Settings save ho gayi, lekin connection test fail hua: ${result.verification.error ?? 'details check karo.'} Dobara try karo ya password/host sahi karo.` }
      );
    } catch (err) {
      setBanner({ ok: false, text: err instanceof Error ? err.message : 'Settings save nahi ho payi.' });
    } finally {
      setIsTesting(false);
    }
  }

  const applyPreset = (host: string, port: number, secure: boolean, user: string) =>
    setForm((f) => ({ ...f, smtp_host: host, smtp_port: port, smtp_secure: secure, smtp_user: user, from_address: user, reply_to: user }));

  const useTemplate = (id: string) => {
    changeTemplate(id);
    setTab('compose');
    setBanner(null);
  };

  const tabs: { id: Tab; label: string; icon: React.ElementType }[] = [
    { id: 'compose', label: 'Email bhejo', icon: Send },
    { id: 'settings', label: 'Apni email connect karo', icon: Settings2 },
    { id: 'templates', label: 'Bazaario templates', icon: LayoutTemplate },
    { id: 'history', label: 'Bheje gaye emails', icon: History },
  ];

  return (
    <div className="space-y-6">
      <header>
        <h1 className="flex items-center gap-2.5 text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">
          <Mail className="h-7 w-7 text-emerald-600" /> Email Center
        </h1>
        <p className="mt-1 max-w-3xl text-sm text-slate-500">
          Super Admin se kisi bhi specific shop ko Bazaario branded email bhejo — apni email ID{' '}
          <strong className="text-slate-700">connect@bazaario.online</strong> connect karke, seedha yahin se.
          System emails (OTP, order, payout) bhi isi email se jate hain.
        </p>
      </header>

      {/* Status cards */}
      <div className="grid gap-3 sm:grid-cols-3">
        <div className={`rounded-2xl border p-4 ${settings?.configured ? 'border-emerald-200 bg-emerald-50/70' : 'border-amber-200 bg-amber-50/70'}`}>
          <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500">Email connection</p>
          <p className="mt-1 flex items-center gap-1.5 text-sm font-black text-slate-900">
            {settingsQuery.isLoading ? (
              <Loader2 className="h-4 w-4 animate-spin text-slate-400" />
            ) : settings?.configured ? (
              <><CheckCircle2 className="h-4 w-4 text-emerald-600" /> Connected</>
            ) : (
              <><AlertCircle className="h-4 w-4 text-amber-600" /> Connect nahi hai</>
            )}
          </p>
          <p className="mt-1 truncate text-xs text-slate-500">
            {settings
              ? `${settings.host}:${settings.port} · ${settings.source === 'admin-panel' ? 'Panel se connect' : settings.source === 'environment' ? 'Server (.env) se' : 'Setup baaki hai'}`
              : 'Loading…'}
          </p>
        </div>
        <div className="rounded-2xl border border-gray-200/80 bg-white p-4">
          <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500">Email kis se jayegi</p>
          <p className="mt-1 truncate text-sm font-black text-slate-900">{settings?.from ?? 'Bazaario <connect@bazaario.online>'}</p>
          <p className="mt-1 truncate text-xs text-slate-500">Reply-To: {settings?.replyTo ?? 'connect@bazaario.online'}</p>
        </div>
        <div className="rounded-2xl border border-gray-200/80 bg-white p-4">
          <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500">Test email bhejo</p>
          <div className="mt-1.5 flex gap-2">
            <input
              value={testEmail}
              onChange={(e) => setTestEmail(e.target.value)}
              placeholder={settings?.fromAddress ?? 'connect@bazaario.online'}
              className="min-w-0 flex-1 rounded-xl border border-gray-200 px-3 py-2 text-sm outline-none focus:border-emerald-500"
            />
            <button
              type="button"
              onClick={handleTestSend}
              disabled={isTesting}
              className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-slate-900 px-3 py-2 text-xs font-bold text-white hover:bg-slate-700 disabled:opacity-50"
            >
              {isTesting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
              Test
            </button>
          </div>
        </div>
      </div>

      {banner && (
        <div role="alert" className={`flex items-start gap-2 rounded-xl border p-4 text-sm ${banner.ok ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-rose-200 bg-rose-50 text-rose-700'}`}>
          {banner.ok ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" /> : <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />}
          <span>{banner.text}</span>
        </div>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Email Center sections">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2.5 text-sm font-bold transition ${active ? 'bg-emerald-600 text-white shadow-sm' : 'border border-gray-200 bg-white text-slate-700 hover:bg-slate-50'}`}
            >
              <Icon className="h-4 w-4" /> {t.label}
            </button>
          );
        })}
      </div>

      {tab === 'compose' && (
        <div className="grid items-start gap-6 lg:grid-cols-2">
          <div className="space-y-5 rounded-2xl border border-gray-200/80 bg-white p-5">
            {/* Recipient mode */}
            <div>
              <p className="mb-2 text-[11px] font-bold uppercase tracking-wide text-slate-500">1) Kisko bhejna hai?</p>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'shop', label: 'Ek shop ko' },
                    { id: 'custom', label: 'Custom email' },
                    { id: 'broadcast', label: 'Saari shops' },
                  ] as { id: RecipientMode; label: string }[]
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setMode(m.id)}
                    className={`rounded-xl px-2 py-2.5 text-xs font-bold transition ${mode === m.id ? 'bg-slate-900 text-white' : 'border border-gray-200 text-slate-700 hover:bg-slate-50'}`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            {mode === 'shop' && (
              <div>
                <Field label="Specific shop chuno" hint="Shop select karte hi owner ka naam, shop ka naam aur city email me auto bhar jayega.">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      value={shopSearch}
                      onChange={(e) => setShopSearch(e.target.value)}
                      placeholder="Shop, owner ya email search karo…"
                      className={`${inputCls} pl-9`}
                    />
                  </div>
                </Field>
                {selectedShop && (
                  <div className="mt-3 flex items-start justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3">
                    <div className="min-w-0 text-xs text-slate-700">
                      <p className="flex items-center gap-1.5 font-black text-slate-900"><Store className="h-3.5 w-3.5 text-emerald-700" /> {selectedShop.name}</p>
                      <p className="mt-1 truncate">
                        {selectedShop.owner_name || 'Owner'} · {selectedShop.owner_email || 'Email nahi hai'} · {selectedShop.city || ''}
                      </p>
                    </div>
                    <button type="button" onClick={() => setSelectedShopId('')} className="rounded-lg p-1 text-slate-400 hover:bg-white hover:text-slate-700" aria-label="Shop hatao">
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                )}
                <div className="mt-2 max-h-52 space-y-1 overflow-y-auto">
                  {shopsQuery.isLoading && <p className="py-3 text-center text-xs text-slate-400">Shops load ho rahi hain…</p>}
                  {!shopsQuery.isLoading && (shopsQuery.data?.shops ?? []).length === 0 && (
                    <p className="py-3 text-center text-xs text-slate-400">Koi shop nahi mili. Pehle Shops page se shop add karo.</p>
                  )}
                  {(shopsQuery.data?.shops ?? []).map((shop) => (
                    <button
                      key={shop.id}
                      type="button"
                      onClick={() => setSelectedShopId(shop.id)}
                      className={`flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs transition ${selectedShopId === shop.id ? 'border-emerald-500 bg-emerald-50' : 'border-gray-100 hover:bg-slate-50'}`}
                    >
                      <span className="min-w-0">
                        <span className="block truncate font-bold text-slate-900">{shop.name}</span>
                        <span className="block truncate text-slate-500">{shop.owner_email || 'Bina email ke'} · {shop.city || ''}</span>
                      </span>
                      <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold capitalize text-slate-600">{shop.status}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {mode === 'custom' && (
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Email ID"><input value={customEmail} onChange={(e) => setCustomEmail(e.target.value)} placeholder="shop@example.com" className={inputCls} /></Field>
                <Field label="Naam (optional)"><input value={customName} onChange={(e) => setCustomName(e.target.value)} placeholder="Owner ka naam" className={inputCls} /></Field>
              </div>
            )}

            {mode === 'broadcast' && (
              <Field label="Kin shops ko bhejna hai?" hint="Email sirf unhi shops ko jayegi jinki owner email ID saved hai.">
                <select value={broadcastStatus} onChange={(e) => setBroadcastStatus(e.target.value)} className={inputCls}>
                  <option value="approved">Saari APPROVED shops ({broadcastCountQuery.data?.meta.total ?? '…'})</option>
                  <option value="pending">Saari PENDING shops ({broadcastCountQuery.data?.meta.total ?? '…'})</option>
                  <option value="suspended">Saari SUSPENDED shops</option>
                  <option value="rejected">Saari REJECTED shops</option>
                </select>
              </Field>
            )}

            {/* Template */}
            <div>
              <p className="mb-2 text-[11px] font-bold uppercase tracking-wide text-slate-500">2) Bazaario template chuno</p>
              <select value={template?.id ?? templateId} onChange={(e) => changeTemplate(e.target.value)} className={inputCls}>
                {templates.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.category} — {t.name}
                  </option>
                ))}
              </select>
              {template && <p className="mt-1.5 text-xs leading-snug text-slate-400">{template.description}</p>}
            </div>

            {/* Dynamic fields */}
            {template && template.placeholders.length > 0 && (
              <div>
                <p className="mb-2 text-[11px] font-bold uppercase tracking-wide text-slate-500">3) Details bharo</p>
                <div className="space-y-3">
                  {template.placeholders.map((ph) => {
                    if (ph.key === 'message') {
                      return (
                        <Field key={ph.key} label={`${ph.label} *`} hint="Yehi message shop owner ko dikhega. Har paragraph ke liye khaali line chhodo.">
                          <textarea
                            value={messageText}
                            onChange={(e) => setMessageText(e.target.value)}
                            rows={6}
                            placeholder={ph.example}
                            className={`${inputCls} resize-y`}
                          />
                        </Field>
                      );
                    }
                    const isAuto = AUTO_KEYS.has(ph.key) && mode === 'shop';
                    const isSubject = ph.key === 'subject_line';
                    return (
                      <Field
                        key={ph.key}
                        label={ph.label}
                        hint={isAuto ? 'Shop select karte hi auto bhar gaya hai — chahein to yahan badal sakte ho.' : undefined}
                      >
                        <input
                          value={isSubject ? subjectLine : variables[ph.key] ?? ''}
                          onChange={(e) => {
                            if (isSubject) setSubjectLine(e.target.value);
                            else setVariables((v) => ({ ...v, [ph.key]: e.target.value }));
                          }}
                          placeholder={ph.example}
                          className={inputCls}
                        />
                      </Field>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Button ka text (optional)"><input value={ctaLabel} onChange={(e) => setCtaLabel(e.target.value)} placeholder={template?.ctaLabel ?? ''} className={inputCls} /></Field>
              <Field label="Button link (optional)"><input value={ctaUrl} onChange={(e) => setCtaUrl(e.target.value)} placeholder={template?.ctaPath ?? '/'} className={inputCls} /></Field>
            </div>

            <button
              type="button"
              onClick={handleSend}
              disabled={isSending}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-black text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-50"
            >
              {isSending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              {mode === 'broadcast' ? 'Saari shops ko email bhejo' : mode === 'shop' ? 'Is shop ko email bhejo' : 'Email bhejo'}
            </button>
            <p className="text-center text-[11px] text-slate-400">
              Email <strong>{settings?.from ?? 'Bazaario <connect@bazaario.online>'}</strong> se jayegi. Bheja gaya email History me save hoga.
            </p>
          </div>

          {/* Preview */}
          <div className="overflow-hidden rounded-2xl border border-gray-200/80 bg-white lg:sticky lg:top-24">
            <div className="flex items-center justify-between border-b border-gray-100 px-5 py-3">
              <p className="flex items-center gap-2 text-sm font-black text-slate-900"><Eye className="h-4 w-4 text-emerald-600" /> Live preview</p>
              <span className="text-[11px] text-slate-400">Bilkul aisa hi dikhega</span>
            </div>
            <div className="border-b border-gray-100 bg-slate-50 px-5 py-3 text-xs text-slate-600">
              <p><span className="font-bold text-slate-400">From:</span> {preview?.from ?? settings?.from ?? '—'}</p>
              <p className="mt-0.5"><span className="font-bold text-slate-400">Subject:</span> {preview?.subject ?? '…'}</p>
            </div>
            {previewError ? (
              <p className="p-6 text-center text-sm text-rose-600">{previewError}</p>
            ) : preview ? (
              <iframe title="Email preview" sandbox="" srcDoc={preview.html} className="h-[560px] w-full bg-slate-100" />
            ) : (
              <div className="flex h-[560px] items-center justify-center gap-2 text-sm text-slate-400"><Loader2 className="h-4 w-4 animate-spin" /> Preview ban raha hai…</div>
            )}
          </div>
        </div>
      )}

      {tab === 'settings' && (
        <div className="max-w-3xl space-y-5 rounded-2xl border border-gray-200/80 bg-white p-5 sm:p-6">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-black text-slate-900"><Plug className="h-5 w-5 text-emerald-600" /> Apni email ID connect karo</h2>
            <p className="mt-1 text-sm leading-relaxed text-slate-500">
              Yahan apni email (jaise <strong className="text-slate-700">connect@bazaario.online</strong>) ki SMTP details bharo —
              uske baad saare emails (OTP, order, payout aur Super Admin se bheje gaye) isi email se jayenge.
              Password server par encrypted save hota hai aur kabhi dikhaya nahi jata.
              {settings?.has_password && (
                <> Abhi password <strong className="text-slate-700">{settings.password_masked}</strong> ({settings.password_source === 'admin-panel' ? 'panel se' : 'server .env se'}) laga hai — blank chhoda to wahi chalega.</>
              )}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <span className="py-1.5 text-xs font-bold text-slate-500">Preset:</span>
            <button type="button" onClick={() => applyPreset('smtp.hostinger.com', 465, true, 'connect@bazaario.online')} className="rounded-full border border-gray-200 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50">Hostinger — connect@bazaario.online</button>
            <button type="button" onClick={() => applyPreset('smtp.gmail.com', 465, true, form.smtp_user)} className="rounded-full border border-gray-200 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50">Gmail</button>
            <button type="button" onClick={() => applyPreset('smtp-mail.outlook.com', 587, false, form.smtp_user)} className="rounded-full border border-gray-200 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50">Outlook (587, bina SSL)</button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="SMTP Host" hint="Hostinger: smtp.hostinger.com · Gmail: smtp.gmail.com">
              <input value={form.smtp_host} onChange={(e) => setForm({ ...form, smtp_host: e.target.value })} className={inputCls} placeholder="smtp.hostinger.com" />
            </Field>
            <Field label="SMTP Port" hint="SSL ke liye 465, bina SSL ke aam taur par 587">
              <input type="number" value={form.smtp_port} onChange={(e) => setForm({ ...form, smtp_port: Number(e.target.value) })} className={inputCls} />
            </Field>
            <Field label="Aapki Email ID (SMTP username)" hint="Jiss email se bhejna hai — connect@bazaario.online">
              <input value={form.smtp_user} onChange={(e) => setForm({ ...form, smtp_user: e.target.value })} className={inputCls} placeholder="connect@bazaario.online" />
            </Field>
            <Field label="Password / App Password" hint={settings?.has_password ? 'Blank = purana password hi chalega' : 'Hostinger mail password, ya Gmail ka App Password (normal password nahi chalega)'}>
              <input type="password" value={form.smtp_password ?? ''} onChange={(e) => setForm({ ...form, smtp_password: e.target.value })} className={inputCls} placeholder={settings?.has_password ? '•••••••••• (saved)' : 'Password likho'} autoComplete="new-password" />
            </Field>
            <Field label="From naam (kis naam se dikhe)"><input value={form.from_name} onChange={(e) => setForm({ ...form, from_name: e.target.value })} className={inputCls} placeholder="Bazaario" /></Field>
            <Field label="From email"><input value={form.from_address} onChange={(e) => setForm({ ...form, from_address: e.target.value })} className={inputCls} placeholder="connect@bazaario.online" /></Field>
            <Field label="Reply-To email" hint="Shop owner reply karega to is par aayega"><input value={form.reply_to} onChange={(e) => setForm({ ...form, reply_to: e.target.value })} className={inputCls} placeholder="connect@bazaario.online" /></Field>
            <label className="flex items-end gap-2 pb-1 text-sm font-semibold text-slate-700">
              <input type="checkbox" checked={form.is_enabled} onChange={(e) => setForm({ ...form, is_enabled: e.target.checked })} className="h-4 w-4 accent-emerald-600" />
              Email system ON rakho
            </label>
          </div>

          <label className="flex items-center gap-2 text-sm font-semibold text-slate-700">
            <input type="checkbox" checked={form.smtp_secure} onChange={(e) => setForm({ ...form, smtp_secure: e.target.checked })} className="h-4 w-4 accent-emerald-600" />
            Secure connection (SSL/TLS) — port 465 ke liye ON rakho
          </label>

          <div className="flex flex-wrap gap-2 border-t border-gray-100 pt-4">
            <button type="button" onClick={handleSaveSettings} disabled={isTesting || saveSettings.isPending} className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-black text-white hover:bg-emerald-700 disabled:opacity-50">
              {(isTesting || saveSettings.isPending) ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plug className="h-4 w-4" />}
              Save karo aur connect karo
            </button>
            <button type="button" onClick={handleTestConnection} disabled={isTesting} className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50">
              Bina save kiye connection test karo
            </button>
          </div>
          <p className="text-xs leading-relaxed text-slate-400">
            Tip: pehle upar test email bhej kar dekho. Agar email nahi ja raha, to password Galat hone ya Gmail me App Password na banane ki wajah se hota hai.
            Hostinger par naya mail banane ke liye hPanel → Emails → connect@bazaario.online wala password yahin bharo.
          </p>
        </div>
      )}

      {tab === 'templates' && <TemplatesTab templates={templates} onUse={useTemplate} />}
      {tab === 'history' && <HistoryTab />}
    </div>
  );
}

function TemplatesTab({ templates, onUse }: { templates: AdminEmailTemplateSummary[]; onUse: (id: string) => void }) {
  const [category, setCategory] = useState('all');
  const categories = useMemo(() => ['all', ...Array.from(new Set(templates.map((t) => t.category)))], [templates]);
  const visible = category === 'all' ? templates : templates.filter((t) => t.category === category);
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {categories.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setCategory(c)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${category === c ? 'bg-slate-900 text-white' : 'border border-gray-200 bg-white text-slate-700 hover:bg-slate-50'}`}
          >
            {c === 'all' ? 'Saare templates' : c}
          </button>
        ))}
      </div>
      <p className="text-sm text-slate-500">
        Har template Bazaario branded hai (logo + design automatic). Template chuno, shop select karo — baaki sab auto bhar jayega.
      </p>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {visible.map((t) => (
          <div key={t.id} className="flex flex-col rounded-2xl border border-gray-200/80 bg-white p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-black uppercase tracking-wide text-emerald-700">{t.category}</span>
              <span className="text-[10px] font-bold text-slate-400">{t.placeholders.length} details</span>
            </div>
            <h3 className="mt-2.5 text-sm font-black text-slate-900">{t.name}</h3>
            <p className="mt-1 flex-1 text-xs leading-relaxed text-slate-500">{t.description}</p>
            <p className="mt-2 truncate rounded-lg bg-slate-50 px-2.5 py-1.5 text-[11px] text-slate-500" title={t.subject}>
              Subject: {t.subject}
            </p>
            <button
              type="button"
              onClick={() => onUse(t.id)}
              className="mt-3 inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-black text-white hover:bg-emerald-700"
            >
              <Send className="h-3.5 w-3.5" /> Is template se bhejo
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

function HistoryTab() {
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('all');
  const [page, setPage] = useState(1);
  const query = useAdminEmailLogs({ q: q.trim() || undefined, status, page, limit: 20 });
  const logs = query.data?.logs ?? [];
  const meta = query.data?.meta;

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row">
        <label className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={q}
            onChange={(e) => { setQ(e.target.value); setPage(1); }}
            placeholder="Email, shop ya subject search karo…"
            className={`${inputCls} pl-9`}
          />
        </label>
        <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-slate-700">
          <option value="all">Saare status</option>
          <option value="sent">Sirf bheje gaye</option>
          <option value="failed">Sirf fail hue</option>
          <option value="test">Sirf test emails</option>
        </select>
      </div>

      <div className="overflow-hidden rounded-2xl border border-gray-200/80 bg-white">
        {query.isLoading ? (
          <p className="flex items-center justify-center gap-2 p-10 text-sm text-slate-500"><Loader2 className="h-4 w-4 animate-spin" /> History load ho rahi hai…</p>
        ) : query.isError ? (
          <p className="p-10 text-center text-sm text-rose-600">History load nahi hui — migration 021 apply hua hai?</p>
        ) : logs.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-xs">
              <thead>
                <tr className="border-b border-gray-100 bg-slate-50 text-[10px] font-black uppercase text-slate-400">
                  <th className="px-4 py-3">Kab bheja</th>
                  <th className="px-4 py-3">Kisko</th>
                  <th className="px-4 py-3">Shop</th>
                  <th className="px-4 py-3">Subject</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {logs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/70">
                    <td className="whitespace-nowrap px-4 py-3 text-slate-500">
                      {new Date(log.created_at).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-800">{log.recipient_name || '—'}</p>
                      <p className="text-slate-500">{log.recipient_email}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{log.shop_name || '—'}</td>
                    <td className="max-w-[260px] px-4 py-3">
                      <p className="truncate font-medium text-slate-800" title={log.subject ?? ''}>{log.subject || '—'}</p>
                      {log.error_message && <p className="mt-0.5 line-clamp-2 text-rose-500">{log.error_message}</p>}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`rounded-full border px-2.5 py-1 text-[10px] font-black uppercase ${log.status === 'failed' ? 'border-rose-200 bg-rose-50 text-rose-700' : log.status === 'test' ? 'border-sky-200 bg-sky-50 text-sky-700' : 'border-emerald-200 bg-emerald-50 text-emerald-700'}`}>
                        {log.status === 'sent' ? 'Bhej diya' : log.status === 'test' ? 'Test' : 'Fail'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="p-10 text-center text-sm text-slate-500">Abhi tak Super Admin se koi email nahi bheja gaya. “Email bhejo” tab se pehla email bhejo.</p>
        )}
      </div>

      {meta && meta.totalPages > 1 && (
        <div className="flex items-center justify-end gap-3 text-sm">
          <button type="button" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-bold disabled:opacity-50">Pichhla</button>
          <span className="text-xs text-slate-500">{meta.page} / {meta.totalPages}</span>
          <button type="button" disabled={page >= meta.totalPages} onClick={() => setPage((p) => p + 1)} className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-bold disabled:opacity-50">Agla</button>
        </div>
      )}
    </div>
  );
}
