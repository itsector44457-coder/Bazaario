// Location helpers for nearby/state listings.
//
// State resolution: exact city -> state candidates from the MapmyIndia
// City List PDF (src/data/cityStateMap.ts, ~7,200 towns/cities), with
// pincode-prefix fallback. SQL carries only the cheap pincode CASE for
// filtering; precise labels are resolved in JS via resolveShopState() so
// no giant CASE is parsed on every query. No migration needed.

import { CITY_CANDIDATES } from '../data/cityStateMap';

export interface UserCoords {
  lat: number;
  lng: number;
}

export function parseUserCoords(query: Record<string, unknown>): UserCoords | null {
  const lat = Number(query.lat);
  const lng = Number(query.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return null;
  if (lat === 0 && lng === 0) return null;
  return { lat, lng };
}

export function parseRadiusKm(query: Record<string, unknown>): number | null {
  const r = Number(query.radius_km);
  if (!Number.isFinite(r) || r <= 0 || r > 500) return null;
  return r;
}

export function parseGeoState(query: Record<string, unknown>): string | null {
  const s = typeof query.state === 'string' ? query.state.trim() : '';
  if (!s || s.toLowerCase() === 'undefined' || s.toLowerCase() === 'null') return null;
  return s;
}

const PIN2_STATE: Record<string, string> = {
  '11': 'Delhi',
  '12': 'Haryana',
  '13': 'Haryana',
  '14': 'Punjab',
  '15': 'Punjab',
  '16': 'Chandigarh',
  '17': 'Himachal Pradesh',
  '18': 'Jammu and Kashmir',
  '19': 'Jammu and Kashmir',
  '20': 'Uttar Pradesh',
  '21': 'Uttar Pradesh',
  '22': 'Uttar Pradesh',
  '23': 'Uttar Pradesh',
  '24': 'Uttar Pradesh',
  '25': 'Uttar Pradesh',
  '26': 'Uttar Pradesh',
  '27': 'Uttar Pradesh',
  '28': 'Uttar Pradesh',
  '30': 'Rajasthan',
  '31': 'Rajasthan',
  '32': 'Rajasthan',
  '33': 'Rajasthan',
  '34': 'Rajasthan',
  '36': 'Gujarat',
  '37': 'Gujarat',
  '38': 'Gujarat',
  '39': 'Gujarat',
  '40': 'Maharashtra',
  '41': 'Maharashtra',
  '42': 'Maharashtra',
  '43': 'Maharashtra',
  '44': 'Maharashtra',
  '45': 'Madhya Pradesh',
  '46': 'Madhya Pradesh',
  '47': 'Madhya Pradesh',
  '48': 'Madhya Pradesh',
  '49': 'Chhattisgarh',
  '50': 'Telangana',
  '51': 'Andhra Pradesh',
  '52': 'Andhra Pradesh',
  '53': 'Andhra Pradesh',
  '56': 'Karnataka',
  '57': 'Karnataka',
  '58': 'Karnataka',
  '59': 'Karnataka',
  '60': 'Tamil Nadu',
  '61': 'Tamil Nadu',
  '62': 'Tamil Nadu',
  '63': 'Tamil Nadu',
  '64': 'Tamil Nadu',
  '67': 'Kerala',
  '68': 'Kerala',
  '69': 'Kerala',
  '70': 'West Bengal',
  '71': 'West Bengal',
  '72': 'West Bengal',
  '73': 'West Bengal',
  '74': 'West Bengal',
  '75': 'Odisha',
  '76': 'Odisha',
  '77': 'Odisha',
  '78': 'Assam',
  '80': 'Bihar',
  '81': 'Bihar',
  '82': 'Bihar',
  '83': 'Jharkhand',
  '84': 'Jharkhand',
  '85': 'Jharkhand',
};

/** State from a pincode alone (3-digit specials first, then 2-digit circle). */
export function pinState(pincode?: string | null): string {
  const p = (pincode ?? '').trim();
  if (p.startsWith('403')) return 'Goa';
  if (p.startsWith('194')) return 'Ladakh';
  // Uttarakhand shares the 24/26 circles with UP; these 3-digit series are UK-only.
  if (['246', '247', '248', '249', '262', '263', '264'].includes(p.slice(0, 3))) return 'Uttarakhand';
  return PIN2_STATE[p.slice(0, 2)] ?? 'Other';
}

// Reverse index: state -> lowercase cities (built once at module load).
const STATE_CITIES: Record<string, string[]> = {};
for (const [city, states] of Object.entries(CITY_CANDIDATES)) {
  for (const st of states) {
    (STATE_CITIES[st] ??= []).push(city);
  }
}

/** Every state/UT label in the city map (City-List PDF states + Chandigarh/Ladakh). */
export const ALL_STATES: string[] = Object.keys(STATE_CITIES).sort();

// Split for exact state-tab matching (same rule as resolveShopState):
// unambiguous cities belong to their only state; ambiguous names (same
// town in several states) need the pincode circle to agree; towns not
// in the map at all fall back to pincode.
const ALL_KNOWN_CITIES: string[] = Object.keys(CITY_CANDIDATES);

export function unambiguousCitiesOf(state: string): string[] {
  return (STATE_CITIES[state] ?? []).filter((c) => CITY_CANDIDATES[c].length === 1);
}

export function ambiguousCitiesOf(state: string): string[] {
  return (STATE_CITIES[state] ?? []).filter((c) => CITY_CANDIDATES[c].length > 1);
}

/** Display names (Title Case) of every known city/town in a state, sorted. */
export function citiesForState(state: string): string[] {
  const cities = STATE_CITIES[state] ?? [];
  return cities
    .map((c) => c.replace(/\b\w/g, (ch) => ch.toUpperCase()))
    .sort((a, b) => a.localeCompare(b));
}

/**
 * Precise state for a shop: city candidates from the PDF map, disambiguated
 * by pincode prefix when the same town name exists in several states.
 */
export function resolveShopState(city?: string | null, pincode?: string | null): string {
  const key = (city ?? '').trim().toLowerCase();
  const candidates = key ? CITY_CANDIDATES[key] : undefined;
  const pin = pinState(pincode);
  if (!candidates || candidates.length === 0) return pin;
  if (candidates.length === 1) return candidates[0];
  return pin !== 'Other' && candidates.includes(pin) ? pin : candidates[0];
}

/** Cheap SQL-side state from pincode prefix (label is refined in JS). */
function renderPinStateSql(alias: string): string {
  const a = alias;
  const pin3 = `left(trim(COALESCE(${a}.pincode,'')),3)`;
  const pin2 = `left(trim(COALESCE(${a}.pincode,'')),2)`;
  const pinIn = (prefixes: string[], state: string) =>
    `WHEN ${pin2} IN (${prefixes.map((p) => `'${p}'`).join(',')}) THEN '${state}'`;

  return `(CASE
    WHEN ${pin3} = '403' THEN 'Goa'
    WHEN ${pin3} = '194' THEN 'Ladakh'
    WHEN ${pin3} IN ('246','247','248','249','262','263','264') THEN 'Uttarakhand'
    WHEN ${pin2} = '16' THEN 'Chandigarh'
    ${pinIn(['11'], 'Delhi')}
    ${pinIn(['12', '13'], 'Haryana')}
    ${pinIn(['14', '15'], 'Punjab')}
    ${pinIn(['17'], 'Himachal Pradesh')}
    ${pinIn(['18', '19'], 'Jammu and Kashmir')}
    ${pinIn(['20', '21', '22', '23', '24', '25', '26', '27', '28'], 'Uttar Pradesh')}
    ${pinIn(['30', '31', '32', '33', '34'], 'Rajasthan')}
    ${pinIn(['36', '37', '38', '39'], 'Gujarat')}
    ${pinIn(['40', '41', '42', '43', '44'], 'Maharashtra')}
    ${pinIn(['45', '46', '47', '48'], 'Madhya Pradesh')}
    ${pinIn(['49'], 'Chhattisgarh')}
    ${pinIn(['50'], 'Telangana')}
    ${pinIn(['51', '52', '53'], 'Andhra Pradesh')}
    ${pinIn(['56', '57', '58', '59'], 'Karnataka')}
    ${pinIn(['60', '61', '62', '63', '64'], 'Tamil Nadu')}
    ${pinIn(['67', '68', '69'], 'Kerala')}
    ${pinIn(['70', '71', '72', '73', '74'], 'West Bengal')}
    ${pinIn(['75', '76', '77'], 'Odisha')}
    ${pinIn(['78'], 'Assam')}
    ${pinIn(['80', '81', '82'], 'Bihar')}
    ${pinIn(['83', '84', '85'], 'Jharkhand')}
    ELSE 'Other'
  END)`;
}

/**
 * Pre-rendered pincode-state CASE for alias `s` (used by every listing
 * query). MUST remain a plain string: services interpolate it directly
 * into SQL template literals — a function here stringifies its source
 * into the query and Postgres rejects it (production 500 regression).
 */
export const SHOP_PIN_STATE_SQL = renderPinStateSql('s');
export const shopPinStateSql = renderPinStateSql;

/** Haversine distance (km, 1 decimal) from shop coords to user coords. */
export function shopDistanceSql(alias: string, latIdx: number, lngIdx: number): string {
  return `(CASE WHEN ${alias}.lat IS NOT NULL AND ${alias}.lng IS NOT NULL THEN ROUND((6371 * acos(LEAST(1.0, GREATEST(-1.0, sin(radians($${latIdx}::float8)) * sin(radians(${alias}.lat::float8)) + cos(radians($${latIdx}::float8)) * cos(radians(${alias}.lat::float8)) * cos(radians(${alias}.lng::float8 - $${lngIdx}::float8))))))::numeric, 1)::float8 END)`;
}

export interface GeoApplyResult {
  conditions: string[];
  coords: UserCoords | null;
  hasGeo: boolean;
  /** Ready-to-interpolate SELECT fragment: `<expr> AS distance_km`. */
  distanceSelectSql: string;
}

/**
 * Appends geo filter params (lat/lng/state/radius/city) to `values`
 * (append-only, so placeholders are always values.length-based) and returns
 * WHERE conditions to AND in. `applyCity` adds a city condition (used by
 * products endpoints which have no city filter of their own); shops list
 * already has a partial-match city filter, so it passes false.
 *
 * State filter: shop matches when its (lowercased) city is in the state's
 * PDF city list OR its pincode prefix resolves to that state.
 */
export function applyGeoFilters(
  query: Record<string, unknown>,
  alias: string,
  values: unknown[],
  options: { applyCity?: boolean } = {}
): GeoApplyResult {
  const conditions: string[] = [];
  const coords = parseUserCoords(query);
  const state = parseGeoState(query);
  const radius = parseRadiusKm(query);
  const city =
    typeof query.city === 'string' && query.city.trim() ? query.city.trim() : null;

  let distExpr: string | null = null;
  if (coords) {
    const latIdx = values.length + 1;
    values.push(coords.lat);
    const lngIdx = values.length + 1;
    values.push(coords.lng);
    distExpr = shopDistanceSql(alias, latIdx, lngIdx);
  }

  if (state) {
    const pinCase = shopPinStateSql(alias);
    const cityExpr = `lower(trim(COALESCE(${alias}.city,'')))`;
    const clauses: string[] = [];

    const unambig = unambiguousCitiesOf(state);
    if (unambig.length > 0) {
      const ui = values.length + 1;
      values.push(unambig);
      clauses.push(`${cityExpr} = ANY($${ui}::text[])`);
    }
    const ambig = ambiguousCitiesOf(state);
    if (ambig.length > 0) {
      const ai = values.length + 1;
      values.push(ambig);
      const si = values.length + 1;
      values.push(state);
      clauses.push(`(${cityExpr} = ANY($${ai}::text[]) AND (${pinCase}) = $${si})`);
    }
    // Town not in the PDF map at all: pincode circle decides.
    const ki = values.length + 1;
    values.push(ALL_KNOWN_CITIES);
    const si2 = values.length + 1;
    values.push(state);
    clauses.push(`((${pinCase}) = $${si2} AND ${cityExpr} <> ALL($${ki}::text[]))`);

    conditions.push(`(${clauses.join(' OR ')})`);
  }

  if (coords && radius && distExpr) {
    const ri = values.length + 1;
    values.push(radius);
    let cond = `(${distExpr} <= $${ri}`;
    if (city) {
      const ci = values.length + 1;
      values.push(city);
      cond += ` OR (${alias}.lat IS NULL AND lower(COALESCE(${alias}.city,'')) = lower($${ci}))`;
    }
    cond += ')';
    conditions.push(cond);
  }

  if (options.applyCity && city) {
    const ci = values.length + 1;
    values.push(city);
    conditions.push(`${alias}.city ILIKE $${ci}`);
  }

  return {
    conditions,
    coords,
    hasGeo: Boolean(coords || state || radius || (options.applyCity && city)),
    distanceSelectSql: distExpr ? `${distExpr} AS distance_km` : 'NULL::float8 AS distance_km',
  };
}
