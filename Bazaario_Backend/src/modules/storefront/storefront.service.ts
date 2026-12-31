import { db } from '../../config/db';
import { AppError } from '../../middleware/errorHandler';
import { resolveCategoryAndChildren } from '../../utils/categories';
import { applyGeoFilters, resolveShopState, SHOP_PIN_STATE_SQL } from '../../utils/geo';
import type { Request } from 'express';

export interface StartupPopupConfig {
  enabled: boolean;
  badge: string;
  title: string;
  message: string;
  image_url: string;
  cta_label: string;
  cta_url: string;
  frequency: 'once_per_session' | 'once_per_day' | 'always';
  delay_ms: number;
  updated_at?: string;
}

export interface DealsConfig {
  mode: 'auto' | 'curated';
  badge: string;
  title: string;
  subtitle: string;
  updated_at?: string;
}

export interface MarketplaceShowcaseConfig {
  mode: 'auto' | 'curated';
  badge: string;
  title_line_1: string;
  title_line_2: string;
  description: string;
  cta_label: string;
  cta_url: string;
  updated_at?: string;
}

const DEFAULT_POPUP: StartupPopupConfig = {
  enabled: false,
  badge: 'Special Offer',
  title: 'Welcome to Bazaario',
  message: 'Shop verified local stores near you with fast doorstep delivery and fresh daily deals.',
  image_url: '',
  cta_label: 'Explore Deals',
  cta_url: '/deals',
  frequency: 'once_per_session',
  delay_ms: 800,
};

const DEFAULT_DEALS_CONFIG: DealsConfig = {
  mode: 'auto',
  badge: 'Flash Neighborhood Deals',
  title: 'Deals of the Day',
  subtitle: 'Limited-time offers from local shops — direct from store inventory.',
};

const DEFAULT_SHOWCASE_CONFIG: MarketplaceShowcaseConfig = {
  mode: 'auto',
  badge: 'The Bazaario edit',
  title_line_1: 'Your marketplace,',
  title_line_2: 'made local.',
  description: 'Discover standout finds from neighborhood shops and bring more of your city home.',
  cta_label: 'Explore the marketplace',
  cta_url: '/local',
};

function sanitizeUrl(raw: unknown, allowRelative = true): string {
  const value = String(raw ?? '').trim();
  if (!value) return '';
  if (allowRelative && value.startsWith('/')) return value;
  if (/^https?:\/\//i.test(value)) return value;
  throw new AppError(400, 'INVALID_URL', 'URL must start with https://, http://, or /');
}

async function getSetting<T extends object>(key: string, fallback: T): Promise<T & { updated_at?: string }> {
  const res = await db.query(
    'SELECT value, updated_at FROM storefront_settings WHERE key = $1',
    [key]
  );
  if (!res.rowCount) {
    return { ...fallback };
  }
  const row = res.rows[0] as { value: Partial<T>; updated_at: string };
  return {
    ...fallback,
    ...(row.value ?? {}),
    updated_at: row.updated_at ? new Date(row.updated_at).toISOString() : undefined,
  };
}

async function saveSetting<T extends object>(key: string, value: T): Promise<T & { updated_at: string }> {
  const res = await db.query(
    `INSERT INTO storefront_settings (key, value, updated_at)
     VALUES ($1, $2::jsonb, NOW())
     ON CONFLICT (key)
     DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()
     RETURNING value, updated_at`,
    [key, JSON.stringify(value)]
  );
  const row = res.rows[0] as { value: T; updated_at: string };
  return {
    ...row.value,
    updated_at: new Date(row.updated_at).toISOString(),
  };
}

export async function getStartupPopup(): Promise<StartupPopupConfig> {
  return getSetting<StartupPopupConfig>('startup_popup', DEFAULT_POPUP);
}

export async function getDealsConfig(): Promise<DealsConfig> {
  return getSetting<DealsConfig>('deals_config', DEFAULT_DEALS_CONFIG);
}

export async function getMarketplaceShowcase(): Promise<MarketplaceShowcaseConfig> {
  return getSetting<MarketplaceShowcaseConfig>('marketplace_showcase', DEFAULT_SHOWCASE_CONFIG);
}

export async function getPublicStorefront() {
  const [popup, deals_config, showcase] = await Promise.all([
    getStartupPopup(),
    getDealsConfig(),
    getMarketplaceShowcase(),
  ]);
  return { popup, deals_config, showcase };
}

export async function updateStartupPopup(body: Record<string, unknown>): Promise<StartupPopupConfig> {
  const current = await getStartupPopup();
  const frequency =
    body.frequency === 'always' || body.frequency === 'once_per_day' || body.frequency === 'once_per_session'
      ? body.frequency
      : current.frequency;
  const delayMs =
    body.delay_ms !== undefined
      ? Math.min(10000, Math.max(0, Math.round(Number(body.delay_ms) || 0)))
      : current.delay_ms;

  const next: StartupPopupConfig = {
    enabled: body.enabled !== undefined ? Boolean(body.enabled) : current.enabled,
    badge: body.badge !== undefined ? String(body.badge).trim().slice(0, 60) : current.badge,
    title: body.title !== undefined ? String(body.title).trim().slice(0, 140) : current.title,
    message: body.message !== undefined ? String(body.message).trim().slice(0, 600) : current.message,
    image_url: body.image_url !== undefined ? sanitizeUrl(body.image_url, true) : current.image_url,
    cta_label: body.cta_label !== undefined ? String(body.cta_label).trim().slice(0, 50) : current.cta_label,
    cta_url: body.cta_url !== undefined ? sanitizeUrl(body.cta_url, true) : current.cta_url,
    frequency,
    delay_ms: delayMs,
  };

  if (next.enabled && !next.title) {
    throw new AppError(400, 'TITLE_REQUIRED', 'Popup title is required when popup is enabled');
  }

  return saveSetting('startup_popup', next);
}

export async function updateDealsConfig(body: Record<string, unknown>): Promise<DealsConfig> {
  const current = await getDealsConfig();
  const mode = body.mode === 'curated' || body.mode === 'auto' ? body.mode : current.mode;
  const next: DealsConfig = {
    mode,
    badge: body.badge !== undefined ? String(body.badge).trim().slice(0, 60) : current.badge,
    title: body.title !== undefined ? String(body.title).trim().slice(0, 100) : current.title,
    subtitle: body.subtitle !== undefined ? String(body.subtitle).trim().slice(0, 220) : current.subtitle,
  };
  return saveSetting('deals_config', next);
}

export async function updateMarketplaceShowcase(
  body: Record<string, unknown>
): Promise<MarketplaceShowcaseConfig> {
  const current = await getMarketplaceShowcase();
  const mode = body.mode === 'curated' || body.mode === 'auto' ? body.mode : current.mode;
  const next: MarketplaceShowcaseConfig = {
    mode,
    badge: body.badge !== undefined ? String(body.badge).trim().slice(0, 60) : current.badge,
    title_line_1:
      body.title_line_1 !== undefined ? String(body.title_line_1).trim().slice(0, 80) : current.title_line_1,
    title_line_2:
      body.title_line_2 !== undefined ? String(body.title_line_2).trim().slice(0, 80) : current.title_line_2,
    description:
      body.description !== undefined ? String(body.description).trim().slice(0, 260) : current.description,
    cta_label: body.cta_label !== undefined ? String(body.cta_label).trim().slice(0, 50) : current.cta_label,
    cta_url: body.cta_url !== undefined ? sanitizeUrl(body.cta_url, true) : current.cta_url,
  };
  return saveSetting('marketplace_showcase', next);
}

export async function getShowcaseProducts(query: Request['query'] = {}) {
  const showcase = await getMarketplaceShowcase();
  const category = query.category ? String(query.category) : '';
  const limit = Math.min(48, Math.max(1, parseInt(String(query.limit ?? '12'), 10) || 12));

  const conditions = [`p.is_active = true`, `p.status != 'draft'`];
  const values: unknown[] = [];
  let idx = 1;

  if (showcase.mode === 'curated') {
    conditions.push(`p.is_showcase = true`);
  }
  if (category && category !== 'all') {
    const categoryIds = await resolveCategoryAndChildren(category);
    if (categoryIds) {
      conditions.push(`p.category_id = ANY($${idx++}::uuid[])`);
      values.push(categoryIds);
    }
  }

  const geo = applyGeoFilters(query, 's', values, { applyCity: true });
  conditions.push(...geo.conditions);
  idx = values.length + 1;


  const orderBy =
    showcase.mode === 'curated'
      ? `p.showcase_priority DESC, p.rating DESC, p.created_at DESC`
      : `p.is_showcase DESC, p.showcase_priority DESC, p.is_featured DESC, p.rating DESC, p.created_at DESC`;

  const res = await db.query(
    `SELECT p.*,
       s.name as shop_name,
       s.city as shop_city, s.pincode as shop_pincode,
       s.distance_label as store_distance,
       ${geo.distanceSelectSql},
       (${SHOP_PIN_STATE_SQL}) AS shop_state,
       s.has_delivery,
       s.has_pickup,
       c.name as category_name,
       c.slug as category_slug,
       CASE
         WHEN p.original_price IS NOT NULL AND p.original_price > p.price
         THEN ROUND(((p.original_price - p.price) / p.original_price * 100)::numeric, 0)::int
         ELSE 0
       END as discount_percentage
     FROM products p
     LEFT JOIN shops s ON s.id = p.shop_id
     LEFT JOIN categories c ON c.id = p.category_id
     WHERE ${conditions.join(' AND ')}
     ORDER BY ${geo.coords ? 'distance_km ASC NULLS LAST, ' : ''}${orderBy}
     LIMIT $${idx}`,
    [...values, limit]
  );

  res.rows.forEach((r: { shop_city?: string; shop_pincode?: string; shop_state?: string }) => {
    r.shop_state = resolveShopState(r.shop_city, r.shop_pincode);
  });
  return { showcase, products: res.rows };
}

export async function listAdminCurationProducts(query: Request['query']) {
  const { q, filter } = query;
  const limit = Math.min(100, Math.max(1, parseInt(String(query.limit ?? '60'), 10) || 60));

  const conditions = [`p.is_active = true`, `p.status != 'draft'`];
  const values: unknown[] = [];
  let idx = 1;

  if (q && String(q).trim()) {
    conditions.push(`(p.name ILIKE $${idx} OR COALESCE(s.name, '') ILIKE $${idx} OR COALESCE(c.name, '') ILIKE $${idx})`);
    values.push(`%${String(q).trim()}%`);
    idx++;
  }
  if (filter === 'deals') {
    conditions.push(`p.is_deal = true`);
  } else if (filter === 'showcase') {
    conditions.push(`p.is_showcase = true`);
  }

  const res = await db.query(
    `SELECT p.id, p.name, p.price, p.original_price, p.stock_count, p.in_stock, p.images, p.tag,
       p.rating, p.reviews_count, p.is_deal, p.deal_priority, p.deal_expires_at,
       p.is_showcase, p.showcase_priority, p.is_featured, p.created_at,
       s.name as shop_name, c.name as category_name, c.slug as category_slug,
       CASE
         WHEN p.original_price IS NOT NULL AND p.original_price > p.price
         THEN ROUND(((p.original_price - p.price) / p.original_price * 100)::numeric, 0)::int
         ELSE 0
       END as discount_percentage
     FROM products p
     LEFT JOIN shops s ON s.id = p.shop_id
     LEFT JOIN categories c ON c.id = p.category_id
     WHERE ${conditions.join(' AND ')}
     ORDER BY p.is_deal DESC, p.deal_priority DESC, p.is_showcase DESC, p.showcase_priority DESC, p.created_at DESC
     LIMIT $${idx}`,
    [...values, limit]
  );

  return res.rows;
}

export async function updateProductCuration(productId: string, body: Record<string, unknown>) {
  const fields: string[] = [];
  const values: unknown[] = [];
  let idx = 1;

  if (body.is_deal !== undefined) {
    fields.push(`is_deal = $${idx++}`);
    values.push(Boolean(body.is_deal));
  }
  if (body.deal_priority !== undefined) {
    const num = Math.max(0, Math.min(999, Math.round(Number(body.deal_priority) || 0)));
    fields.push(`deal_priority = $${idx++}`);
    values.push(num);
  }
  if (body.deal_expires_at !== undefined) {
    if (!body.deal_expires_at) {
      fields.push(`deal_expires_at = NULL`);
    } else {
      const parsed = new Date(String(body.deal_expires_at));
      if (Number.isNaN(parsed.getTime())) {
        throw new AppError(400, 'INVALID_DATE', 'Invalid deal expiry date');
      }
      fields.push(`deal_expires_at = $${idx++}`);
      values.push(parsed.toISOString());
    }
  }
  if (body.is_showcase !== undefined) {
    fields.push(`is_showcase = $${idx++}`);
    values.push(Boolean(body.is_showcase));
  }
  if (body.showcase_priority !== undefined) {
    const num = Math.max(0, Math.min(999, Math.round(Number(body.showcase_priority) || 0)));
    fields.push(`showcase_priority = $${idx++}`);
    values.push(num);
  }
  if (body.tag !== undefined) {
    const tag = String(body.tag ?? '').trim().slice(0, 50);
    fields.push(`tag = $${idx++}`);
    values.push(tag || null);
  }
  if (body.price !== undefined) {
    const price = Number(body.price);
    if (!Number.isFinite(price) || price <= 0) {
      throw new AppError(400, 'INVALID_PRICE', 'Price must be greater than 0');
    }
    fields.push(`price = $${idx++}`);
    values.push(price);
  }
  if (body.original_price !== undefined) {
    if (body.original_price === null || body.original_price === '') {
      fields.push(`original_price = NULL`);
    } else {
      const orig = Number(body.original_price);
      if (!Number.isFinite(orig) || orig < 0) {
        throw new AppError(400, 'INVALID_PRICE', 'Original price must be valid');
      }
      fields.push(`original_price = $${idx++}`);
      values.push(orig);
    }
  }

  if (!fields.length) {
    throw new AppError(400, 'NO_FIELDS', 'No curation fields provided');
  }

  values.push(productId);
  const res = await db.query(
    `UPDATE products
     SET ${fields.join(', ')}
     WHERE id = $${idx}
     RETURNING id, name, price, original_price, tag, is_deal, deal_priority, deal_expires_at, is_showcase, showcase_priority`,
    values
  );

  if (!res.rowCount) {
    throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Product not found');
  }
  return res.rows[0];
}
