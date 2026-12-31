/**
 * Geo SQL regression tests (node:test, no database needed).
 *
 * Regression: SHOP_PIN_STATE_SQL was an arrow function but listing
 * services interpolated it into SQL template literals WITHOUT calling
 * it, so its source text ("(alias = 's') => {...}") landed in the
 * query and Postgres returned 500 on every listing endpoint.
 * These tests pin the generated SQL fragments to plain strings.
 *
 * Run with: npm test   (backend package.json runs this file too)
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  ALL_STATES,
  ambiguousCitiesOf,
  applyGeoFilters,
  citiesForState,
  unambiguousCitiesOf,
  resolveShopState,
  SHOP_PIN_STATE_SQL,
  shopPinStateSql,
} from '../src/utils/geo';

test('SHOP_PIN_STATE_SQL is a plain SQL string, not a function', () => {
  assert.equal(typeof SHOP_PIN_STATE_SQL, 'string');
  assert.ok(SHOP_PIN_STATE_SQL.startsWith('(CASE'));
  assert.ok(SHOP_PIN_STATE_SQL.includes('s.pincode'));
  assert.ok(!SHOP_PIN_STATE_SQL.includes('=>'), 'function source leaked into SQL');
  assert.ok(!SHOP_PIN_STATE_SQL.includes('alias'), 'function source leaked into SQL');
});

test('shopPinStateSql renders the CASE for a custom alias', () => {
  const sql = shopPinStateSql('sx');
  assert.ok(sql.startsWith('(CASE'));
  assert.ok(sql.includes('sx.pincode'));
  assert.ok(!sql.includes('=>'));
});

test('state filter produces a parameterized ANY condition without function source', () => {
  const values: unknown[] = ['approved'];
  const geo = applyGeoFilters({ state: 'Madhya Pradesh' }, 's', values);
  assert.equal(geo.conditions.length, 1);
  assert.ok(geo.conditions[0].includes('= ANY('));
  assert.ok(!geo.conditions[0].includes('=>'));
  assert.ok(Array.isArray(values[1]), 'cities list should be a bound array param');
});

test('unknown state falls back to the pincode CASE only', () => {
  const values: unknown[] = ['approved'];
  const geo = applyGeoFilters({ state: 'Atlantis' }, 's', values);
  assert.equal(geo.conditions.length, 1);
  assert.ok(geo.conditions[0].includes('CASE'));
  assert.ok(!geo.conditions[0].includes('=>'));
});

test('coords produce a distance select + radius condition without function source', () => {
  const values: unknown[] = ['approved'];
  const geo = applyGeoFilters(
    { lat: '23.2599', lng: '77.4126', radius_km: '10' },
    's',
    values
  );
  assert.ok(geo.coords);
  assert.ok(geo.distanceSelectSql.includes('acos('));
  assert.ok(geo.distanceSelectSql.includes('AS distance_km'));
  assert.equal(geo.conditions.length, 1);
  assert.ok(geo.conditions[0].includes('<='));
  assert.ok(!geo.distanceSelectSql.includes('=>'));
  assert.ok(!geo.conditions[0].includes('=>'));
});

test('no geo params -> NULL distance select, no conditions', () => {
  const values: unknown[] = ['approved'];
  const geo = applyGeoFilters({}, 's', values);
  assert.equal(geo.conditions.length, 0);
  assert.equal(geo.distanceSelectSql, 'NULL::float8 AS distance_km');
  assert.equal(geo.hasGeo, false);
});

test('resolveShopState spot checks (city map + pincode disambiguation)', () => {
  assert.equal(resolveShopState('Bhopal', '462001'), 'Madhya Pradesh');
  assert.equal(resolveShopState('Dehradun', '248001'), 'Uttarakhand');
  assert.equal(resolveShopState('Panaji', '403001'), 'Goa');
  assert.equal(resolveShopState('UnknownTownXYZ', '999999'), 'Other');
});

test('ALL_STATES covers the full City-List PDF state map (36 labels)', () => {
  assert.equal(ALL_STATES.length, 36);
  for (const st of ['Madhya Pradesh', 'Goa', 'Delhi', 'Chandigarh', 'Ladakh', 'Dadra and Nagar Haveli and Daman and Diu']) {
    assert.ok(ALL_STATES.includes(st), `missing ${st}`);
  }
  assert.ok(!ALL_STATES.includes('Other'));
});

test('citiesForState returns Title-Case cities; unknown state -> []', () => {
  const mp = citiesForState('Madhya Pradesh');
  assert.ok(mp.includes('Bhopal'));
  assert.ok(mp.includes('Indore'));
  assert.ok(citiesForState('Delhi').includes('New Delhi'));
  assert.deepEqual(citiesForState('Atlantis'), []);
});

test('state split: Kolar is ambiguous (MP+Karnataka), Ujjain is unambiguous MP', () => {
  assert.ok(unambiguousCitiesOf('Madhya Pradesh').includes('ujjain'));
  assert.ok(!unambiguousCitiesOf('Madhya Pradesh').includes('kolar'));
  assert.ok(ambiguousCitiesOf('Madhya Pradesh').includes('kolar'));
  assert.ok(ambiguousCitiesOf('Karnataka').includes('kolar'));
});

test('state filter: known cities excluded from pincode clause (one shop, one tab)', () => {
  const values: unknown[] = ['approved'];
  const geo = applyGeoFilters({ state: 'Madhya Pradesh' }, 's', values);
  assert.ok(geo.conditions[0].includes('<> ALL('), 'unknown-city pincode clause missing');
  assert.ok(!geo.conditions[0].includes('=>'));
  const allKnown = values.find(
    (v) => Array.isArray(v) && (v as string[]).length > 7000 && (v as string[]).includes('bhopal')
  );
  assert.ok(Array.isArray(allKnown), 'ALL_KNOWN_CITIES param missing');
});
