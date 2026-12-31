// Location helpers for nearby/state listings.
//
// State is DERIVED in SQL (no `state` column exists on shops): known-city
// lists first, then Indian pincode-prefix circles. This keeps the feature
// working without a migration; the derivation is approximate for obscure
// pincodes (labelled 'Other') but exact for cities/pincodes in the lists.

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

export const SHOP_STATE_SQL = (alias = 's') => {
  const a = alias;
  const at = (cities: string[], state: string) =>
    `WHEN lower(COALESCE(${a}.city,'')) IN (${cities.map((c) => `'${c}'`).join(',')}) THEN '${state}'`;
  const pin3 = `left(trim(COALESCE(${a}.pincode,'')),3)`;
  const pin2 = `left(trim(COALESCE(${a}.pincode,'')),2)`;
  const pinIn = (prefixes: string[], state: string) =>
    `WHEN ${pin2} IN (${prefixes.map((p) => `'${p}'`).join(',')}) THEN '${state}'`;

  return `(CASE
    WHEN ${pin3} = '403' THEN 'Goa'
    ${at(['panaji', 'panajim', 'margao', 'vasco', 'vasco da gama', 'mapusa', 'ponda', 'bicholim', 'canacona', 'curchorem', 'valpoi'], 'Goa')}
    ${at(['chandigarh'], 'Chandigarh')}
    ${at(['bhopal', 'indore', 'jabalpur', 'gwalior', 'ujjain', 'ratlam', 'sagar', 'rewa', 'satna', 'khandwa', 'burhanpur', 'dewas', 'vidisha', 'raisen', 'chhindwara', 'hoshangabad', 'narmadapuram', 'betul', 'seoni', 'mandla', 'damoh', 'katni', 'singrauli', 'panna', 'shahdol', 'dhar', 'jhabua', 'khargone', 'balaghat', 'shivpuri', 'guna', 'ashoknagar', 'datia', 'tikamgarh', 'chhatarpur', 'mandsaur', 'neemuch', 'barwani', 'ali rajpur', 'anuppur', 'umaria', 'sidhi', 'bhind', 'morena', 'sheopur', 'khurai', 'bina', 'lalitpur'], 'Madhya Pradesh')}
    ${at(['mumbai', 'pune', 'nagpur', 'thane', 'nashik', 'kolhapur', 'solapur', 'amravati', 'latur', 'jalgaon', 'akola', 'dhule', 'ahmednagar', 'aurangabad', 'chhatrapati sambhajinagar', 'satara', 'sangli', 'ratnagiri', 'gondia', 'bhandara', 'wardha', 'yavatmal', 'nanded', 'parbhani', 'osmanabad', 'dharashiv', 'beed', 'hingoli', 'washim', 'buldhana', 'chandrapur', 'gadchiroli', 'palghar', 'raigad', 'sindhudurg', 'kalyan', 'vasai', 'panvel', 'ulhasnagar', 'miraj', 'ichalkaranji', 'baramati', 'lonawala', 'mahabaleshwar', 'shirdi', 'pandharpur', 'malegaon', 'bhusawal'], 'Maharashtra')}
    ${at(['delhi', 'new delhi'], 'Delhi')}
    ${at(['lucknow', 'kanpur', 'agra', 'varanasi', 'prayagraj', 'allahabad', 'meerut', 'ghaziabad', 'noida', 'greater noida', 'aligarh', 'bareilly', 'gorakhpur', 'jhansi', 'saharanpur', 'moradabad', 'firozabad', 'mathura', 'ayodhya', 'gonda', 'rampur', 'shahjahanpur', 'bulandshahr', 'amroha', 'bijnor', 'muzaffarnagar', 'shamli', 'hathras', 'etah', 'budaun', 'pilibhit', 'sitapur', 'bahraich', 'barabanki', 'unnao', 'hardoi', 'fatehpur', 'pratapgarh', 'jaunpur', 'azamgarh', 'mau', 'ballia', 'deoria', 'siddharthnagar'], 'Uttar Pradesh')}
    ${at(['jaipur', 'jodhpur', 'udaipur', 'kota', 'bikaner', 'ajmer', 'alwar', 'bharatpur', 'sikar', 'jhunjhunu', 'ganganagar', 'hanumangarh', 'tonk', 'bundi', 'baran', 'jhalawar', 'banswara', 'dungarpur', 'pratapgarh', 'pali', 'sirohi', 'jalore', 'barmer', 'jaisalmer', 'churu', 'nagaur', 'beawar', 'kishangarh', 'bhilwara', 'chittorgarh', 'sriganganagar', 'dholpur', 'karauli', 'sawai madhopur', 'doosa', 'bundi'], 'Rajasthan')}
    ${at(['ahmedabad', 'surat', 'vadodara', 'rajkot', 'bhavnagar', 'jamnagar', 'gandhinagar', 'anand', 'bharuch', 'valsad', 'junagadh', 'navsari', 'veraval', 'porbandar', 'bhuj', 'anjar', 'palanpur', 'mehsana', 'himatnagar', 'dahod', 'godhra', 'nadiad', 'surendranagar', 'morbi', 'amreli', 'botad', 'kalol', 'kadi', 'anand', 'vapi', 'silvassa'], 'Gujarat')}
    ${at(['bengaluru', 'bangalore', 'mysuru', 'mysore', 'hubballi', 'hubli', 'mangaluru', 'mangalore', 'belagavi', 'kalaburagi', 'davanagere', 'ballari', 'bellary', 'vijayapura', 'bijapur', 'shivamogga', 'shimoga', 'tumakuru', 'tumkur', 'hassan', 'mandya', 'chitradurga', 'gadag', 'kolar', 'chikkaballapur', 'ramanagara', 'udupi', 'chikmagalur', 'raichur', 'bidar', 'yadgir', 'kopal', 'haveri', 'dharwad', 'bagalkot', 'gadag', 'karwar', 'hospet'], 'Karnataka')}
    ${at(['chennai', 'coimbatore', 'madurai', 'salem', 'tiruchirappalli', 'trichy', 'tirunelveli', 'vellore', 'erode', 'thanjavur', 'thoothukudi', 'tutticorin', 'nagercoil', 'nagarcoil', 'hosur', 'cuddalore', 'karur', 'sivakasi', 'pollachi', 'pudukkottai', 'namakkal', 'dharmapuri', 'krishnagiri', 'villupuram', 'ooty', 'kodaikanal', 'dindigul', 'virudhunagar', 'theni', 'nallathanni'], 'Tamil Nadu')}
    ${at(['puducherry', 'pondicherry'], 'Puducherry')}
    ${at(['kochi', 'cochin', 'thiruvananthapuram', 'trivandrum', 'kozhikode', 'calicut', 'thrissur', 'trichur', 'kollam', 'quilon', 'palakkad', 'malappuram', 'kannur', 'alappuzha', 'alleppey', 'pathanamthitta', 'kottayam', 'idukki', 'kasaragod', 'palakkad'], 'Kerala')}
    ${at(['kolkata', 'calcutta', 'siliguri', 'durgapur', 'howrah', 'darjeeling', 'jalpaiguri', 'asansol', 'malda', 'berhampore', 'krishnanagar', 'kalyani', 'barrackpore', 'haldia'], 'West Bengal')}
    ${at(['hyderabad', 'secunderabad', 'warangal', 'nizamabad', 'karimnagar', 'khammam', 'ramagundam', 'mahbubnagar', 'adilabad', 'medak', 'siddipet', 'jangaon', 'suryapet', 'miryalaguda', 'nalgonda'], 'Telangana')}
    ${at(['visakhapatnam', 'vizag', 'vijayawada', 'guntur', 'nellore', 'chittoor', 'tirupati', 'rajahmundry', 'kakinada', 'anantapur', 'kadapa', 'cuddapah', 'kurnool', 'ongole', 'machilipatnam', 'adoni', 'madanapalle', 'hindupur', 'tenali', 'proddatur', 'eluru', 'bhimavaram', 'kurnool'], 'Andhra Pradesh')}
    ${at(['patna', 'gaya', 'bhagalpur', 'muzaffarpur', 'darbhanga', 'purnia', 'arrah', 'begusarai', 'katihar', 'kishanganj', 'saharsa', 'samastipur', 'sasaram', 'madhubani', 'motihari', 'siwan', 'chhapra', 'bettiah', 'biharsharif', 'munger', 'sultanganj'], 'Bihar')}
    ${at(['ranchi', 'jamshedpur', 'dhanbad', 'bokaro', 'hazaribag', 'giridih', 'deoghar', 'palamu', 'daltanganj', 'dumka', 'chaibasa', 'lohardaga', 'pakur', 'sahibganj', 'latehar', 'gumla', 'simdega', 'khunti', 'ramgarh', 'koderma', 'chatra', 'godda', 'bokaro steel city'], 'Jharkhand')}
    ${at(['bhubaneswar', 'cuttack', 'rourkela', 'berhampur', 'sambalpur', 'puri', 'balangir', 'balasore', 'bhadrak', 'baripada', 'keonjhar', 'jharsuguda', 'sundargarh', 'dhenkanal', 'angul', 'jajpur', 'kendrapara'], 'Odisha')}
    ${at(['guwahati', 'silchar', 'dibrugarh', 'jorhat', 'tezpur', 'nagaon', 'tinsukia', 'sibsagar', 'kokrajhar', 'dhubri', 'goalpara', 'nalbari', 'barpeta', 'morigaon', 'golaghat', 'karimganj', 'hailakandi', 'north lakhimpur', 'lakhimpur', 'dhemaji'], 'Assam')}
    ${at(['ludhiana', 'amritsar', 'jalandhar', 'jalndhar', 'patiala', 'bathinda', 'mohali', 'hoshiarpur', 'pathankot', 'fazilka', 'firozpur', 'kapurthala', 'sangrur', 'barnala', 'mansa', 'muktsar', 'moga', 'faridkot', 'malout', 'sunam', 'rajpura', 'khanna', 'nawanshahr', 'rupnagar', 'ropar', 'nangal'], 'Punjab')}
    ${at(['gurugram', 'gurgaon', 'faridabad', 'panipat', 'ambala', 'karnal', 'hisar', 'rohtak', 'sonipat', 'yamunanagar', 'bhiwani', 'sirsa', 'bahadurgarh', 'jhajjar', 'palwal', 'hansi', 'kaithal', 'rewari', 'narnaul', 'fatehabad', 'gohana', 'tohana', 'panchkula'], 'Haryana')}
    ${at(['raipur', 'bilaspur', 'durg', 'bhilai', 'rajnandgaon', 'korba', 'raigarh', 'jagdalpur', 'ambikapur', 'dhamtari', 'kanker', 'balod', 'bemetara', 'mungeli', 'janjgir'], 'Chhattisgarh')}
    ${at(['shimla', 'manali', 'dharamshala', 'solan', 'hamirpur', 'kullu', 'una', 'mandi', 'chamba', 'kangra', 'palampur', 'jogindernagar', 'sundarnagar', 'nalagarh', 'baddi', 'paonta sahib', 'keylong'], 'Himachal Pradesh')}
    ${at(['srinagar', 'jammu', 'anantnag', 'baramulla', 'kupwara', 'pulwama', 'sopore', 'bandipora', 'ganderbal', 'kishtwar', 'doda', 'ramban', 'rajouri', 'poonch', 'udhampur', 'kathua'], 'Jammu and Kashmir')}
    ${at(['leh', 'kargil'], 'Ladakh')}
    ${at(['dehradun', 'haridwar', 'nainital', 'rishikesh', 'mussoorie', 'haldwani', 'rudrapur', 'kashipur', 'roorkee', 'kotdwar', 'pauri', 'tehri', 'chamoli', 'almora', 'pithoragarh', 'bageshwar', 'champawat'], 'Uttarakhand')}
    ${at(['itanagar'], 'Arunachal Pradesh')}
    ${at(['agartala'], 'Tripura')}
    ${at(['aizawl'], 'Mizoram')}
    ${at(['kohima', 'dimapur'], 'Nagaland')}
    ${at(['imphal'], 'Manipur')}
    ${at(['shillong'], 'Meghalaya')}
    ${at(['gangtok'], 'Sikkim')}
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
};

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
 * WHERE conditions to AND in. `applyCity` adds an exact city condition
 * (used by products endpoints which have no city filter of their own);
 * shops list already has a partial-match city filter, so it passes false.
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
    const i = values.length + 1;
    values.push(state);
    conditions.push(`(${SHOP_STATE_SQL(alias)}) = $${i}`);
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
