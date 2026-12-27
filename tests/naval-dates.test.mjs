import assert from 'node:assert/strict';
import test from 'node:test';

import { iranIsrael } from '../src/lib/conflicts/iran-israel.ts';
import { cuba } from '../src/lib/conflicts/cuba.ts';
import { russiaUkraine } from '../src/lib/conflicts/russia-ukraine.ts';
import { shipReportAge, toNavalVessel } from '../src/lib/ships.ts';

const ship = { name: 'X', hull: '1', type: 'Frigate', class: 'C', navy: 'N', lat: 1, lon: 2, status: 'Active', region: 'Red Sea' };

test('a vessel reports its recorded date, and never a made-up one', () => {
  assert.equal(toNavalVessel({ ...ship, reportedAt: '2026-12-07' }).lastReported, '2026-12-07');
  assert.equal(toNavalVessel(ship).lastReported, null);
});

test('report age flags old and undated positions', () => {
  const now = new Date('2026-12-10T12:00:00Z');
  assert.deepEqual(shipReportAge('2026-12-07', now), { label: 'as of Dec 7, 2026', stale: false });
  assert.equal(shipReportAge('2026-11-01', now).stale, true);
  assert.deepEqual(shipReportAge(null, now), { label: 'date unknown', stale: true });
  assert.deepEqual(shipReportAge('garbage', now), { label: 'date unknown', stale: true });
});

test('every dated vessel has a real past date and a source, in a listed region', () => {
  for (const c of [iranIsrael, russiaUkraine, cuba]) {
    assert.equal(new Set(c.server.ships.map(s => s.name)).size, c.server.ships.length, 'names key the map markers');
    for (const s of c.server.ships) {
      assert.ok(c.client.maritimeRegions.includes(s.region), `${s.name}: ${s.region}`);
      if (!s.reportedAt) continue;
      assert.ok(Date.parse(s.reportedAt) <= Date.now(), s.name);
      assert.match(s.sourceUrl ?? '', /^https:\/\//, s.name);
    }
  }
});
