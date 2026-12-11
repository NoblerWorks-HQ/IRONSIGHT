import assert from 'node:assert/strict';
import test from 'node:test';

import { newHeat, parseFirms } from '../src/lib/fires.ts';

const HEAD = 'latitude,longitude,bright_ti4,scan,track,acq_date,acq_time,satellite,confidence,version,bright_ti5,frp,daynight';
const row = ({ lat = 30, lon = 48, date = '2026-12-10', time = '2230', conf = 'nominal', frp = 20, dn = 'N' } = {}) =>
  `${lat},${lon},367,0.4,0.4,${date},${time},N20,${conf},2.0NRT,290,${frp},${dn}`;
const box = { latMin: 20, latMax: 42, lonMin: 25, lonMax: 65 };
const parse = (...rows) => parseFirms([HEAD, ...rows, ''].join('\n'), box);

test('parses rows inside the box and pads short times', () => {
  const d = parse(row({ time: '26' }), row({ lat: 50 }), 'broken,row');
  assert.equal(d.length, 1);
  assert.equal(d[0].datetime, '2026-12-10T00:26:00Z');
});

test('heat in a new place is flagged, a flare that burned earlier in the week is not', () => {
  const recent = parse(row(), row({ lat: 35 }));
  const week = parse(row({ lat: 30.015, date: '2026-12-06' }), row(), row({ lat: 35 }));
  assert.deepEqual([...newHeat(recent, week)].map(d => d.lat), [35], 'the same-day rows in the week file are not history');
});

test('daytime, weak and low-confidence detections are never flagged', () => {
  const recent = parse(row({ dn: 'D' }), row({ lat: 31, frp: 4.9 }), row({ lat: 32, conf: 'low' }));
  assert.equal(newHeat(recent, []).size, 0);
  assert.equal(newHeat([], []).size, 0);
});
