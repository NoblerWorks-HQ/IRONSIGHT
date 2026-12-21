import assert from 'node:assert/strict';
import test from 'node:test';

import {
  GIBS_LAYER, GIBS_MIN_DATE, SATELLITE_STORAGE_KEY,
  clampGibsDate, gibsTileUrl, isBlankTile, latestGibsDate, readSatellitePref, shiftGibsDate, toUtcDate, writeSatellitePref,
} from '../src/lib/gibs.ts';

// 00:30 UTC on 2026-12-21 is still 2026-12-20 in New York: dates must follow UTC.
const NOW = new Date('2026-12-21T00:30:00Z');

test('the tile template is the GIBS WMTS REST URL checked against the capabilities document', () => {
  assert.equal(
    gibsTileUrl('2026-12-20'),
    'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/VIIRS_NOAA21_CorrectedReflectance_TrueColor/default/2026-12-20/GoogleMapsCompatible_Level9/{z}/{y}/{x}.jpg',
  );
  assert.equal(GIBS_LAYER, 'VIIRS_NOAA21_CorrectedReflectance_TrueColor');
  assert.match(gibsTileUrl('2026-12-20', 'MODIS_Aqua_CorrectedReflectance_TrueColor'), /\/best\/MODIS_Aqua_CorrectedReflectance_TrueColor\/default\//);
});

test('the tile template refuses anything but a YYYY-MM-DD date', () => {
  assert.throws(() => gibsTileUrl('2026-12-20/../x'), /YYYY-MM-DD/);
  assert.throws(() => gibsTileUrl(''), /YYYY-MM-DD/);
});

test('the newest date is yesterday in UTC, because today is still arriving', () => {
  assert.equal(latestGibsDate(NOW), '2026-12-20');
  assert.equal(latestGibsDate(new Date('2027-01-01T23:59:59Z')), '2026-12-31');
  assert.equal(toUtcDate(NOW), '2026-12-21');
  assert.match(latestGibsDate(), /^\d{4}-\d{2}-\d{2}$/);
});

test('dates are clamped to the record and to yesterday', () => {
  assert.equal(clampGibsDate('2026-12-13', NOW), '2026-12-13');
  assert.equal(clampGibsDate('2026-12-21', NOW), '2026-12-20', 'today is not offered');
  assert.equal(clampGibsDate('2030-01-01', NOW), '2026-12-20');
  assert.equal(clampGibsDate('2001-01-01', NOW), GIBS_MIN_DATE);
  assert.equal(clampGibsDate(GIBS_MIN_DATE, NOW), GIBS_MIN_DATE);
  assert.equal(clampGibsDate('2026-12-13'), '2026-12-13');
});

test('anything that is not a real date falls back to yesterday', () => {
  for (const bad of [null, undefined, '', 'yesterday', '2026-2-3', '2026-02-30', '2026-13-01', '2026-12-20T00:00']) {
    assert.equal(clampGibsDate(bad, NOW), '2026-12-20', String(bad));
  }
});

test('stepping moves by whole days and stops at both ends', () => {
  assert.equal(shiftGibsDate('2026-12-20', -1, NOW), '2026-12-19');
  assert.equal(shiftGibsDate('2026-12-20', -7, NOW), '2026-12-13');
  assert.equal(shiftGibsDate('2026-03-01', -1, NOW), '2026-02-28');
  assert.equal(shiftGibsDate('2026-12-31', 0, NOW), '2026-12-20');
  assert.equal(shiftGibsDate('2026-12-19', 1, NOW), '2026-12-20');
  assert.equal(shiftGibsDate('2026-12-20', 1, NOW), '2026-12-20', 'cannot step into today');
  assert.equal(shiftGibsDate(GIBS_MIN_DATE, -1, NOW), GIBS_MIN_DATE);
  assert.equal(shiftGibsDate('garbage', -2, NOW), '2026-12-18');
  assert.match(shiftGibsDate('2026-12-01', -1), /^2026-11-30$/);
});

test('the layer is off unless saved on, and storage failures are harmless', () => {
  const store = new Map();
  const storage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) };
  assert.equal(readSatellitePref(storage), false);
  writeSatellitePref(storage, true);
  assert.equal(store.get(SATELLITE_STORAGE_KEY), 'on');
  assert.equal(readSatellitePref(storage), true);
  writeSatellitePref(storage, false);
  assert.equal(readSatellitePref(storage), false);

  assert.equal(readSatellitePref(undefined), false);
  writeSatellitePref(undefined, true);
  const broken = { getItem() { throw new Error('denied'); }, setItem() { throw new Error('quota'); } };
  assert.equal(readSatellitePref(broken), false);
  assert.doesNotThrow(() => writeSatellitePref(broken, true));
});

test('an all-black tile (GIBS has no imagery for that day yet) is recognised as blank', () => {
  assert.equal(isBlankTile(new Uint8ClampedArray(8 * 8 * 4)), true);
  assert.equal(isBlankTile([3, 5, 7, 255, 0, 0, 0, 255]), true, 'JPEG noise near black still counts as blank');
  assert.equal(isBlankTile([0, 0, 0, 255, 0, 120, 0, 255]), false);
  assert.equal(isBlankTile([0, 0, 40, 255]), false);
  assert.equal(isBlankTile([90, 0, 0, 255]), false);
  assert.equal(isBlankTile([20, 20, 20, 255], 30), true);
});
