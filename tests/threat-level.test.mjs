import assert from 'node:assert/strict';
import test from 'node:test';

import { assessThreat, levelFor } from '../src/lib/threat.ts';

const NOW = Date.parse('2026-12-10T12:00:00Z');
const ago = h => new Date(NOW - h * 3_600_000).toISOString();
const alert = (loc, h = 0) => ({ time: ago(h), locations: [loc] });
const strikes = (n, h = 1) => Array.from({ length: n }, () => ({ severity: 'critical', date: ago(h) }));
const net = pct => ({ countries: [{ name: 'Iran', probing: pct, routing: 100 }] });
const lane = changePercent => ({ chokepoints: [{ name: 'Hormuz', changePercent }] });
const calm = {
  alerts: { sourceOk: true, alerts: [] }, strikes: strikes(3, 48), drones: { count: 0, ballisticThreat: false },
  chokepoints: lane(2), connectivity: net(100), hasAlertFeed: true, hasDroneTracker: true,
};
const signal = (a, label) => a.signals.find(s => s.label === label);

test('quiet feeds score LOW and saturated feeds score CRITICAL', () => {
  assert.deepEqual([assessThreat(calm, NOW).score, assessThreat(calm, NOW).level], [0, 'LOW']);
  const worst = assessThreat({
    ...calm, alerts: { sourceOk: true, alerts: Array.from({ length: 40 }, (_, i) => alert(`c${i}`)) },
    strikes: strikes(25), drones: { count: 3, ballisticThreat: true }, chokepoints: lane(-95), connectivity: net(5),
  }, NOW);
  assert.deepEqual([worst.score, worst.level], [100, 'CRITICAL']);
});

test('a failed feed is left out, not scored as calm', () => {
  const down = assessThreat({ ...calm, alerts: { sourceOk: false, alerts: [] } }, NOW);
  assert.equal(signal(down, 'Air-raid alerts').available, false);
  assert.equal(signal(assessThreat({ ...calm, strikes: [] }, NOW), 'Strike reports').available, false);
  assert.deepEqual([down.partial, assessThreat(calm, NOW).partial], [true, false]);
});

test('no level is shown without enough live data', () => {
  const a = assessThreat({ hasAlertFeed: true, hasDroneTracker: false }, NOW);
  assert.deepEqual([a.level, a.score], [null, null]);
});

test('an alert open for over a day does not count as new activity', () => {
  const a = assessThreat({ ...calm, alerts: { sourceOk: true, alerts: [alert('Luhansk', 900), alert('Kyiv', 1)] } }, NOW);
  assert.equal(signal(a, 'Air-raid alerts').detail, '1 area under alert');
});

test('level thresholds', () => {
  assert.deepEqual([0, 19, 20, 40, 60, 80, 100].map(levelFor),
    ['LOW', 'LOW', 'GUARDED', 'ELEVATED', 'HIGH', 'CRITICAL', 'CRITICAL']);
});

test('a theater without a siren feed is scored on its other feeds', () => {
  const a = assessThreat({ ...calm, alerts: { sourceOk: false, alerts: [] }, hasAlertFeed: false, hasDroneTracker: false }, NOW);
  assert.equal(signal(a, 'Air-raid alerts'), undefined);
  assert.deepEqual([a.level, a.partial], ['LOW', false]);
});
