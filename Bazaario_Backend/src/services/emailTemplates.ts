import { env } from '../config/env';
import { escapeHtml, getAppBaseUrl, renderEmailShell, renderInfoCard } from './email.service';

/**
 * Bazaario Super Admin email templates.
 * Har template Bazaario branded shell (renderEmailShell) me render hota hai —
 * logo, Bazaario wordmark, footer links sab automatic.
 * Placeholders: {{shop_name}}, {{owner_name}}, {{city}} ... Super Admin UI
 * in variables ko shop select karte hi auto-bhar deta hai, baaki admin khud bharta hai.
 */

export type AdminEmailTone = 'brand' | 'success' | 'info' | 'warning' | 'danger';

export interface TemplatePlaceholder {
  key: string;
  label: string;
  example: string;
}

export interface AdminEmailTemplate {
  id: string;
  name: string;
  category: 'Shop' | 'Products' | 'Orders & Payments' | 'Offers' | 'Custom';
  description: string;
  tone: AdminEmailTone;
  badge: string;
  subject: string;
  title: string;
  greeting: string;
  body: string;
  ctaLabel?: string;
  ctaPath?: string;
  footerNote?: string;
  infoRows?: { label: string; value: string }[];
  placeholders: TemplatePlaceholder[];
}

const P = {
  owner: { key: 'owner_name', label: 'Shop owner ka naam', example: 'Rahul Sharma' },
  shop: { key: 'shop_name', label: 'Shop ka naam', example: 'Sharma General Store' },
  city: { key: 'city', label: 'City', example: 'Bhopal' },
  product: { key: 'product_name', label: 'Product ka naam', example: 'Tata Sampann Toor Dal 1kg' },
  price: { key: 'price', label: 'Price (₹)', example: '₹149' },
  amount: { key: 'amount', label: 'Amount (₹)', example: '₹2,450' },
  date: { key: 'date', label: 'Date', example: '15 August 2026' },
  message: { key: 'message', label: 'Aapka message', example: 'Namaste! Bazaario team ki taraf se ek khaas update hai...' },
  reason: { key: 'reason', label: 'Reason / detail', example: 'Kuch documents clear nahi padhe ja rahe the.' },
  offer: { key: 'offer', label: 'Offer detail', example: '40% tak OFF — sirf is hafte!' },
  linkText: { key: 'cta_url', label: 'Button link (URL)', example: '/deals' },
} as const;

export const ADMIN_EMAIL_TEMPLATES: AdminEmailTemplate[] = [
  {
    id: 'custom_message',
    name: 'Custom message — khud likho',
    category: 'Custom',
    description: 'Super Admin jo chahe likh ke kisi bhi shop ko bhej sakta hai. Subject + message neeche khud likho.',
    tone: 'brand',
    badge: 'Bazaario Update',
    subject: '{{subject_line}}',
    title: '{{subject_line}}',
    greeting: 'Namaste {{owner_name}},',
    body: '{{message}}',
    ctaLabel: 'Bazaario kholo',
    ctaPath: '/',
    footerNote: 'Ye email Bazaario Super Admin ne aapko bheja hai. Reply karke aap seedha humse baat kar sakte ho.',
    placeholders: [
      { key: 'subject_line', label: 'Subject / Title', example: 'Aapki shop ke liye ek khaas update' },
      P.owner, P.shop, P.city, P.message,
    ],
  },
  {
    id: 'shop_welcome',
    name: 'Welcome — nayi shop ko swagat',
    category: 'Shop',
    description: 'Nayi shop register karne par welcome + aage kya karna hai, uski guide.',
    tone: 'success',
    badge: 'Welcome to Bazaario',
    subject: 'Welcome to Bazaario, {{shop_name}}!',
    title: 'Welcome to Bazaario!',
    greeting: 'Namaste {{owner_name}},',
    body: 'Bazaario par **{{shop_name}}** ke register hone par badhai! Ab aapki shop {{city}} ke hazaron customers tak pahunch sakti hai.\n\nBas 3 steps baaki hain — pehle apne documents verify karwao, phir products add karo, aur orders milte hi delivery shuru kar do. Jitni jaldi products add karoge, utni jaldi sale shuru hogi.',
    ctaLabel: 'Seller Dashboard kholo',
    ctaPath: '/seller/products',
    infoRows: [
      { label: 'Shop', value: '{{shop_name}}' },
      { label: 'City', value: '{{city}}' },
      { label: 'Next step', value: 'Products add karo' },
    ],
    placeholders: [P.owner, P.shop, P.city],
  },
  {
    id: 'shop_approved',
    name: 'Shop approved — shop live ho gayi',
    category: 'Shop',
    description: 'Approval ke baad shop owner ko badhai + live hone ki jaankari.',
    tone: 'success',
    badge: 'Shop Approved',
    subject: 'Badhaai ho! {{shop_name}} ab Bazaario par LIVE hai',
    title: 'Aapki shop live ho gayi!',
    greeting: 'Badhaai ho {{owner_name}},',
    body: 'Great news! **{{shop_name}}** verify ho gayi hai aur ab Bazaario par live hai. Customers aapki shop dekh sakte hain aur order kar sakte hain.\n\nAbhi products add karo taaki customers ko turant kuch kharidne ko mile. Pehle 10 products add karne wali shops ko search me zyada dikhaya jaata hai.',
    ctaLabel: 'Products add karo',
    ctaPath: '/seller/products',
    infoRows: [
      { label: 'Shop', value: '{{shop_name}}' },
      { label: 'City', value: '{{city}}' },
      { label: 'Status', value: 'LIVE / Approved' },
    ],
    placeholders: [P.owner, P.shop, P.city],
  },
  {
    id: 'documents_needed',
    name: 'Documents / KYC reminder',
    category: 'Shop',
    description: 'Jin shops ke documents pending/clear nahi hain, unko reminder bhejne ke liye.',
    tone: 'warning',
    badge: 'Documents Required',
    subject: '{{shop_name}} ke liye documents baaki hain',
    title: 'Ek chhoti si jaankari baaki hai',
    greeting: 'Namaste {{owner_name}},',
    body: '**{{shop_name}}** ko Bazaario par live karne ke liye kuch documents clear tareeke se chahiye. Bina verification ke shop customers ko nahi dikhegi.\n\nNeeche diye gaye button se Seller Dashboard me jaakar saaf photos upload kar do — GST/PAN/Aadhaar aur bank details. Hamari team 24-48 ghante me verify karke live kar degi.\n\n{{reason}}',
    ctaLabel: 'Documents upload karo',
    ctaPath: '/seller/verification',
    infoRows: [{ label: 'Shop', value: '{{shop_name}}' }],
    placeholders: [P.owner, P.shop, P.city, P.reason],
  },
  {
    id: 'shop_rejected',
    name: 'Application update — changes needed',
    category: 'Shop',
    description: 'Application approve na ho to politely reason ke saath dobara apply karne ka option.',
    tone: 'danger',
    badge: 'Application Update',
    subject: '{{shop_name}} ke application ke baare me update',
    title: 'Application par update',
    greeting: 'Namaste {{owner_name}},',
    body: 'Bazaario join karne ke liye dhanyawaad. Is baar **{{shop_name}}** ka application approve nahi ho paya hai.\n\n{{reason}}\n\nAap upar wali jaankari sahi karke dobara apply kar sakte ho — humey khushi hogi aapko Bazaario par lane me. Koi sawal ho to is email par reply karo, team connect@bazaario.online par turant jawab degi.',
    ctaLabel: 'Dobara apply karo',
    ctaPath: '/seller-registration',
    infoRows: [{ label: 'Shop', value: '{{shop_name}}' }],
    placeholders: [P.owner, P.shop, P.reason],
  },
  {
    id: 'shop_suspended',
    name: 'Shop suspended notice',
    category: 'Shop',
    description: 'Policy / pending issue ki wajah se shop rokne par formal notice.',
    tone: 'danger',
    badge: 'Shop Suspended',
    subject: '{{shop_name}} ko kuch samay ke liye roka gaya hai',
    title: 'Shop par rok — jaankari ke liye',
    greeting: 'Namaste {{owner_name}},',
    body: '**{{shop_name}}** ko Bazaario ke marketplace rules ke kaaran kuch samay ke liye roka gaya hai. Is dauraan aapki shop customers ko nahi dikhegi aur naye orders nahi aayenge.\n\n{{reason}}\n\nAgar aapko lagta hai ye galti se hua hai, to is email par reply karke batao — team case dobara dekhegi.',
    ctaLabel: 'Seller Dashboard',
    ctaPath: '/seller/products',
    infoRows: [{ label: 'Shop', value: '{{shop_name}}' }],
    placeholders: [P.owner, P.shop, P.reason],
  },
  {
    id: 'product_added_by_admin',
    name: 'Super Admin ne product add kiya',
    category: 'Products',
    description: 'Jab Super Admin kisi shop me product add kare — shop owner ko turant is email se pata chalta hai.',
    tone: 'success',
    badge: 'New Product Added',
    subject: '{{product_name}} ab aapki shop par live hai',
    title: 'Aapki shop me naya product add hua!',
    greeting: 'Namaste {{owner_name}},',
    body: 'Bazaario team ne **{{shop_name}}** me ek naya product add kiya hai: **{{product_name}}** ({{price}}).\n\nProduct ab live hai aur customers use dekh aur kharid sakte hain. Aap chahein to Seller Dashboard se iski price, stock ya photo badal sakte ho — ya aise hi aur products bhi khud add kar sakte ho.',
    ctaLabel: 'Apne products dekho',
    ctaPath: '/seller/products',
    infoRows: [
      { label: 'Shop', value: '{{shop_name}}' },
      { label: 'Product', value: '{{product_name}}' },
      { label: 'Price', value: '{{price}}' },
    ],
    placeholders: [P.owner, P.shop, P.product, P.price],
  },
  {
    id: 'add_more_products',
    name: 'Aur products add karo — guide',
    category: 'Products',
    description: 'Kam products wali shops ko zyada products add karne ke liye motivate karne wala email.',
    tone: 'info',
    badge: 'Grow Your Sales',
    subject: '{{shop_name}} par aur products add karo, sale badhao!',
    title: 'Kam products = kam orders',
    greeting: 'Namaste {{owner_name}},',
    body: 'Humne dekha **{{shop_name}}** par abhi products kam hain. Bazaario par jin shops ke paas **zyada products** hote hain, unhe search me upar dikhaya jaata hai aur unke orders kai guna zyada aate hain.\n\nAaj hi 10-15 naye products add karo — roz ka saaman, offers wale items, aur jo sabse zyada bikta hai wo sab. Photo saaf rakho, sahi price likho, stock hamesha update rakho.\n\nProduct add karna sirf 2 minute leta hai. Koi dikkat aaye to is email par reply karo, team madad karegi.',
    ctaLabel: 'Abhi product add karo',
    ctaPath: '/seller/products',
    infoRows: [
      { label: 'Shop', value: '{{shop_name}}' },
      { label: 'Tip', value: 'Roz 5 naye products add karo' },
    ],
    placeholders: [P.owner, P.shop, P.city],
  },
  {
    id: 'product_approved',
    name: 'Product approved / moderation update',
    category: 'Products',
    description: 'Product review ke baad approve/flag/remove ki jaankari shop owner ko.',
    tone: 'success',
    badge: 'Product Update',
    subject: '{{product_name}} — Bazaario review update',
    title: 'Product review update',
    greeting: 'Namaste {{owner_name}},',
    body: 'Aapke product **{{product_name}}** ke baare me update hai.\n\n{{reason}}',
    ctaLabel: 'Products manage karo',
    ctaPath: '/seller/products',
    infoRows: [
      { label: 'Shop', value: '{{shop_name}}' },
      { label: 'Product', value: '{{product_name}}' },
    ],
    placeholders: [
      P.owner, P.shop, P.product,
      { key: 'reason', label: 'Review detail', example: 'Product approve ho gaya hai aur ab live hai. Badhaai ho!' },
    ],
  },
  {
    id: 'new_order_alert',
    name: 'Naya order aaya — alert',
    category: 'Orders & Payments',
    description: 'Shop par naya order aane par turant owner ko alert.',
    tone: 'info',
    badge: 'New Order',
    subject: '{{shop_name}} par naya order aaya hai!',
    title: 'Naya order milne par badhaai!',
    greeting: 'Namaste {{owner_name}},',
    body: '**{{shop_name}}** par ek naya order aaya hai. Jaldi pack karke delivery ke liye ready rakho — jitni jaldi bhejoge, utni achhi rating milegi.\n\nOrder ki poori detail Seller Dashboard me Orders section me mil jayegi.',
    ctaLabel: 'Orders dekho',
    ctaPath: '/seller/orders',
    infoRows: [
      { label: 'Shop', value: '{{shop_name}}' },
      { label: 'Amount', value: '{{amount}}' },
      { label: 'Date', value: '{{date}}' },
    ],
    placeholders: [P.owner, P.shop, P.amount, P.date],
  },
  {
    id: 'payout_processed',
    name: 'Payout processed — paisa bhej diya',
    category: 'Orders & Payments',
    description: 'Seller ko payout milne ki confirmation email.',
    tone: 'success',
    badge: 'Payout Sent',
    subject: 'Aapka payout bhej diya gaya hai — {{amount}}',
    title: 'Payout process ho gaya!',
    greeting: 'Namaste {{owner_name}},',
    body: '**{{shop_name}}** ka payout process ho gaya hai. Amount aapke bank account me jald hi dikhega.\n\nApni kamai (earnings) ki poori detail Seller Dashboard me dekh sakte ho. Aise hi mehnat karte raho, Bazaario aapke saath hai.',
    ctaLabel: 'Apni kamai dekho',
    ctaPath: '/seller/earnings',
    infoRows: [
      { label: 'Shop', value: '{{shop_name}}' },
      { label: 'Payout', value: '{{amount}}' },
      { label: 'Date', value: '{{date}}' },
    ],
    placeholders: [P.owner, P.shop, P.amount, P.date],
  },
  {
    id: 'subscription_reminder',
    name: 'Subscription renew reminder',
    category: 'Orders & Payments',
    description: 'Seller subscription khatam hone se pehle renew karne ka reminder.',
    tone: 'warning',
    badge: 'Subscription Reminder',
    subject: '{{shop_name}} ka subscription jald khatam hoga',
    title: 'Subscription renew karna na bhoolein',
    greeting: 'Namaste {{owner_name}},',
    body: '**{{shop_name}}** ka Bazaario seller subscription jald khatam hone wala hai. Agar subscription ruka to shop ki visibility aur orders par asar pad sakta hai.\n\nAaj hi renew karke apni shop ko bina rukawat ke chalate rakho. Renew karte hi saari suvidhaein pehle ki tarah milti rahengi.',
    ctaLabel: 'Abhi renew karo',
    ctaPath: '/seller/products',
    infoRows: [
      { label: 'Shop', value: '{{shop_name}}' },
      { label: 'Amount', value: '{{amount}}' },
    ],
    placeholders: [P.owner, P.shop, P.amount, P.date],
  },
  {
    id: 'commission_update',
    name: 'Commission / charges update',
    category: 'Orders & Payments',
    description: 'Commission rate badalne ya naye charges ki jaankari shop owner ko.',
    tone: 'info',
    badge: 'Charges Update',
    subject: '{{shop_name}} ke liye commission update',
    title: 'Commission me badlav ki jaankari',
    greeting: 'Namaste {{owner_name}},',
    body: '**{{shop_name}}** ke liye Bazaario commission me update hai. Neeche iski detail di gayi hai — ye badlav {{date}} se lagu hoga.\n\n{{reason}}\n\nAgar koi sawal hai to is email par reply karo. Hum chahte hain aap poori jaankari ke saath aage badhein.',
    ctaLabel: 'Apni kamai dekho',
    ctaPath: '/seller/earnings',
    infoRows: [
      { label: 'Shop', value: '{{shop_name}}' },
      { label: 'Detail', value: '{{amount}}' },
    ],
    placeholders: [
      P.owner, P.shop, P.amount, P.date,
      { key: 'reason', label: 'Detail / reason', example: 'Naya commission 7.70% lagu hoga. Isse zyada behtar service aur promotion milega.' },
    ],
  },
  {
    id: 'festive_offer',
    name: 'Festive / seasonal offer',
    category: 'Offers',
    description: 'Diwali, Eid, sale season par shop owners ko offer ki jaankari bhejne ke liye.',
    tone: 'success',
    badge: 'Special Offer',
    subject: '{{shop_name}} ke liye khaas offer: {{offer}}',
    title: 'Tyohar ka khaas mauka!',
    greeting: 'Namaste {{owner_name}},',
    body: 'Tyohar ka season aa gaya hai aur Bazaario par **{{shop_name}}** ke liye khaas mauka hai!\n\n{{offer}}\n\nAaj hi apne best products par offer lagao, stock update karo, aur is season ki sabse zyada sale pakdo. Customers tyohar me sabse zyada kharidte hain.',
    ctaLabel: 'Offers section kholo',
    ctaPath: '/deals',
    infoRows: [
      { label: 'Shop', value: '{{shop_name}}' },
      { label: 'Offer', value: '{{offer}}' },
      { label: 'Date', value: '{{date}}' },
    ],
    placeholders: [P.owner, P.shop, P.offer, P.date, P.city],
  },
  {
    id: 'festival_greeting',
    name: 'Festival greeting — badhai wala email',
    category: 'Offers',
    description: 'Diwali/Eid/Rakhi par sirf badhai aur shubhkamnayein bhejne ke liye.',
    tone: 'brand',
    badge: 'Festival Greetings',
    subject: 'Bazaario ki taraf se {{offer}} ki shubhkamnayein!',
    title: 'Aapko dher saari shubhkamnayein!',
    greeting: 'Namaste {{owner_name}},',
    body: 'Bazaario parivar ki taraf se aapko aur **{{shop_name}}** ke poore parivar ko **{{offer}}** ki dher saari badhaiyaan!\n\nAapki mehnat aur bharose ke liye dhanyawaad. Bazaario hamesha aapke vyapaar ke saath khada hai. Is tyohar par aapki shop par hamesha grahakon ki bheed lagi rahe, yahi shubhkamna hai.',
    ctaLabel: 'Bazaario par jao',
    ctaPath: '/',
    placeholders: [
      P.owner, P.shop, P.date,
      { key: 'offer', label: 'Tyohar ka naam', example: 'Diwali' },
    ],
  },
  {
    id: 'feedback_request',
    name: 'Feedback / review request',
    category: 'Offers',
    description: 'Shop owner se Bazaario service ka feedback maangne ke liye.',
    tone: 'info',
    badge: 'Your Feedback',
    subject: '{{shop_name}} — aapka feedback chahiye',
    title: 'Aapki raay hamare liye khaas hai',
    greeting: 'Namaste {{owner_name}},',
    body: 'Bazaario ke saath **{{shop_name}}** ka safar kaisa chal raha hai? Aapka feedback humein service behtar karne me madad karta hai.\n\n2 minute nikaal kar batao — kya achha laga, kya aur behtar ho sakta hai. Aapka har sujhaav hum dhyaan se padhte hain.',
    ctaLabel: 'Feedback do',
    ctaPath: '/contact',
    placeholders: [P.owner, P.shop],
  },
  {
    id: 'test_email',
    name: 'Test email — connection check',
    category: 'Custom',
    description: 'Apni connect@bazaario.online email connect karne ke baad connection test karne ke liye.',
    tone: 'success',
    badge: 'Test Email',
    subject: 'Bazaario Email Center — test email sakriya hai!',
    title: 'Test email mil gaya!',
    greeting: 'Namaste,',
    body: 'Ye ek **test email** hai. Agar aapko ye dikh raha hai, matlab Bazaario Super Admin Email Center sahi se connect hai aur emails **{{from_email}}** se ja rahe hain.\n\nAb aap kisi bhi shop ko, kisi bhi template se, yahin se email bhej sakte ho.',
    ctaLabel: 'Bazaario kholo',
    ctaPath: '/',
    infoRows: [
      { label: 'Sender', value: '{{from_email}}' },
      { label: 'Bheja gaya', value: '{{date}}' },
    ],
    placeholders: [P.date, { key: 'from_email', label: 'Sender email', example: 'connect@bazaario.online' }],
  },
];

export function getAdminEmailTemplate(id: string): AdminEmailTemplate | undefined {
  return ADMIN_EMAIL_TEMPLATES.find((t) => t.id === id);
}

function plainVars(template: AdminEmailTemplate, vars: Record<string, string>): Record<string, string> {
  const merged: Record<string, string> = {};
  for (const ph of template.placeholders) merged[ph.key] = vars[ph.key] ?? ph.example ?? '';
  for (const [k, v] of Object.entries(vars)) if (v !== undefined && v !== '') merged[k] = v;
  if (!merged.from_email) merged.from_email = env.SUPPORT_EMAIL;
  if (!merged.date && !template.placeholders.some((p) => p.key === 'date')) delete merged.date;
  return merged;
}

function applyPlain(text: string, vars: Record<string, string>): string {
  return text.replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (_m, key: string) => vars[key] ?? '');
}

/** Escaped-HTML me placeholder badalna — pehle poora text escape, phir {{var}} ko escaped value se badlo. */
function applyHtml(text: string, vars: Record<string, string>): string {
  const escaped = escapeHtml(text).replace(
    /\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g,
    (_m, key: string) => escapeHtml(vars[key] ?? '')
  );
  return escaped
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\n/g, '<br />');
}

function resolveCtaUrl(raw: string | undefined): string | undefined {
  const value = (raw ?? '').trim();
  if (!value) return undefined;
  if (/^https?:\/\//i.test(value)) return value;
  return `${getAppBaseUrl()}${value.startsWith('/') ? value : `/${value}`}`;
}

export interface RenderedAdminEmail {
  subject: string;
  html: string;
  text: string;
  template: AdminEmailTemplate;
  variables: Record<string, string>;
}

export function renderAdminTemplateEmail(params: {
  templateId: string;
  variables?: Record<string, string>;
  subjectOverride?: string;
  messageOverride?: string;
  ctaLabelOverride?: string;
  ctaUrlOverride?: string;
}): RenderedAdminEmail {
  const template = getAdminEmailTemplate(params.templateId);
  if (!template) throw new Error(`Template nahi mila: ${params.templateId}`);

  const vars = plainVars(template, params.variables ?? {});
  if (params.messageOverride?.trim()) vars.message = params.messageOverride.trim();
  if (params.subjectOverride?.trim()) vars.subject_line = params.subjectOverride.trim();

  const subject = applyPlain(params.subjectOverride?.trim() || template.subject, vars) || 'Bazaario update';
  const title = applyPlain(template.title, vars);
  const greeting = applyPlain(template.greeting, vars);
  const ctaUrl = resolveCtaUrl(params.ctaUrlOverride?.trim() || vars.cta_url || template.ctaPath);
  const ctaLabelRaw = params.ctaLabelOverride?.trim() || template.ctaLabel;
  const ctaLabel = ctaLabelRaw ? applyPlain(ctaLabelRaw, vars) : undefined;

  const bodySource = params.messageOverride?.trim() && template.id === 'custom_message'
    ? vars.message
    : template.body;
  const bodyHtml = bodySource
    .split(/\n{2,}/)
    .map((para) => `<p style="margin:0 0 14px;">${applyHtml(para.trim(), vars)}</p>`)
    .join('');

  const infoHtml = template.infoRows?.length
    ? renderInfoCard(
        template.infoRows.map((row) => ({ label: row.label, value: applyPlain(row.value, vars), bold: false }))
      )
    : '';

  const html = renderEmailShell({
    preheader: applyPlain(template.description, vars),
    badge: applyPlain(template.badge, vars),
    tone: template.tone,
    title,
    greeting,
    bodyHtml: `${bodyHtml}${infoHtml}`,
    ctaLabel,
    ctaUrl,
    footerNote: template.footerNote,
  });

  const textLines = [
    title,
    '',
    greeting,
    '',
    applyPlain(bodySource, vars).replace(/\*\*/g, ''),
    ...(template.infoRows?.map((r) => `${r.label}: ${applyPlain(r.value, vars)}`) ?? []),
    ...(ctaLabel && ctaUrl ? ['', `${ctaLabel}: ${ctaUrl}`] : []),
    '',
    `— ${env.APP_NAME} (connect@bazaario.online)`,
  ];

  return { subject, html, text: textLines.join('\n'), template, variables: vars };
}
