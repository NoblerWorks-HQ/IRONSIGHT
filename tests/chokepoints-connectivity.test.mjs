import assert from 'node:assert/strict';
import test from 'node:test';

import { isoDay, summarizeChokepoint } from '../src/lib/chokepoints.ts';
import { connectivityStatus, percentOfNormal, summarizeCountry } from '../src/lib/connectivity.ts';

const DAY = 86_400_000;
const week = (end, n, portid = 'a') => Array.from({ length: 7 }, (_, i) => ({
  date: isoDay(Date.parse(end) - i * DAY), portid, n_total: n, n_tanker: 1,
}));

test('chokepoint compares the latest week with the same week last year', () => {
  // 2025-12-07 is 364 days before 2026-12-06, so both are Sundays.
  const rows = [...week('2026-12-06', 5), ...week('2025-12-07', 50), ...week('2026-12-06', 99, 'b')];
  const c = summarizeChokepoint('a', 'A', rows);
  assert.equal(c.latestDate, '2026-12-06');
  assert.equal(c.dailyAvg, 5);
  assert.equal(c.yearAgoAvg, 50);
  assert.equal(c.changePercent, -90);
});

test('chokepoint gives no percentage for a tiny, partial or missing baseline', () => {
  const now = week('2026-12-06', 1);
  assert.equal(summarizeChokepoint('a', 'A', [...now, ...week('2025-12-07', 2)]).changePercent, null);
  assert.equal(summarizeChokepoint('a', 'A', [...now, ...week('2025-12-07', 50).slice(0, 3)]).changePercent, null);
  assert.equal(summarizeChokepoint('a', 'A', now).yearAgoAvg, null);
  assert.equal(summarizeChokepoint('zz', 'Z', now), null);
});

const series = (values, datasource = 'bgp') => ({ entityCode: 'IR', datasource, from: 0, step: 600, values });
const flat = n => Array(100).fill(n);

test('connectivity reads the latest values against the median, skipping trailing nulls', () => {
  assert.equal(percentOfNormal(series([...flat(100), 40, 40, 40, null, null]), 105 * 600), 40);
  assert.equal(percentOfNormal(series([...flat(100), 0]), 101 * 600), 100, 'one bad round is not an outage');
});

test('connectivity refuses stale, short and missing series', () => {
  assert.equal(percentOfNormal(series(flat(100)), 100 * 600 + 7 * 3600), null);
  assert.equal(percentOfNormal(series([1, 2]), 1200), null);
  assert.equal(percentOfNormal(undefined, 0), null);
  assert.equal(connectivityStatus(null), 'UNKNOWN');
});

test('a country takes the worse of its two signals', () => {
  const r = summarizeCountry({ code: 'IR', name: 'Iran', flag: '' },
    [series(flat(100)), series([...flat(100), 10, 10, 10], 'ping-slash24')], 103 * 600);
  assert.deepEqual([r.routing, r.probing, r.status], [100, 10, 'BLACKOUT']);
});

test('the 24-hour change compares with the same signal a day earlier', () => {
  const at = values => summarizeCountry({ code: 'IR', name: 'Iran', flag: '' }, [series(values)], (values.length - 1) * 600).change24h;
  assert.equal(at([...Array(200).fill(100), ...Array(10).fill(60)]), -40);
  assert.equal(at(Array(300).fill(100)), 0);
  assert.equal(at(flat(100)), null, 'less than a day of data');
});
