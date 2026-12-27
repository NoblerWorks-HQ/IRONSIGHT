import assert from 'node:assert/strict';
import test from 'node:test';

import { isNewRestriction, parseRestrictions } from '../src/lib/airspace.ts';
import { assessBuildUp, countSupportAircraft, recordPeak, usualPeak } from '../src/lib/buildup.ts';
import { buildChanges } from '../src/lib/changes.ts';
import { cuba } from '../src/lib/conflicts/cuba.ts';
import { countriesNamed, isPullOut } from '../src/lib/diplomacy.ts';
import { parseGridPost, summarizeGrid } from '../src/lib/grid.ts';

const NOW = Date.parse('2026-12-27T12:00:00Z');
const DAY = 86_400_000;
const ago = days => new Date(NOW - days * DAY).toISOString();

// --- Power grid: wording from real Cubadebate posts, December 2026 ---
test('the forecast is read, not yesterday\'s peak', () => {
  assert.deepEqual(parseGridPost('Unión Eléctrica pronostica 1 020 MW de afectación para la máxima demanda de hoy. La máxima afectación por déficit de capacidad de generación fue de 1 638 MW a las 18:50 horas.'),
    { forecastMw: 1020, lastPeakMw: 1638, demandMw: null });
  assert.deepEqual(parseGridPost('UNE prevé entrada de unidad de Renté y una afectación de 1 660 MW en el horario pico. Una disponibilidad de 1 130 MW con una demanda máxima de 2 760 MW, para un déficit de 1 630 MW'),
    { forecastMw: 1660, lastPeakMw: null, demandMw: 2760 });
  assert.equal(parseGridPost('UNE: La máxima afectación en el día de ayer fue de 1 702 MW a las 18:30 horas.'), null);
  assert.equal(parseGridPost('Nuevo parque solar de 21 MW'), null);
});

test('grid summary: one report a day, stale means none, collapse is flagged', () => {
  const post = (id, date, text) => ({ id, date, text });
  const posts = [
    post(1, ago(1.1), 'UNE pronostica una afectación de 1 000 MW'),
    post(3, ago(0.1), 'UNE pronostica una afectación de 1 400 MW'),
    post(2, ago(0.2), 'UNE pronostica una afectación de 1 390 MW'),
  ];
  const s = summarizeGrid(posts, 'c', NOW);
  assert.deepEqual([s.latest.forecastMw, s.latest.url, s.previousMw, s.collapse], [1400, 'https://t.me/c/3', 1000, null]);
  assert.equal(summarizeGrid([post(1, ago(5), 'UNE: afectación de 1 000 MW')], 'c', NOW).latest, null);
  assert.equal(summarizeGrid([], 'c', NOW).latest, null);
  assert.equal(summarizeGrid([post(9, ago(1), 'Desconexión total del SEN en la mañana de hoy')], 'c', NOW).collapse.url, 'https://t.me/c/9');
});

// --- FAA list ---
const tfr = (over = {}) => ({ notam_id: '6/1', type: 'SECURITY', facility: 'ZMA', state: 'FL', description: 'Key West, FL, Friday, December 25, 2026 UTC', creation_date: '12/26/2026', ...over });
test('airspace limits are filtered by centre; presidential travel is routine', () => {
  const list = parseRestrictions([
    tfr({ creation_date: '10/18/2026', notam_id: 'old' }), tfr(), tfr({ type: 'VIP', description: 'West Palm Beach, FL' }),
    tfr({ facility: 'ZLA' }), tfr({ creation_date: '' }),
  ], ['ZMA', 'ZSU']);
  assert.deepEqual(list.map(r => [r.place, r.created, r.routine]), [
    ['Key West, FL', '2026-12-26', false], ['West Palm Beach, FL', '2026-12-26', true], ['Key West, FL', '2026-10-18', false]]);
  assert.deepEqual(list.map(r => isNewRestriction(r, NOW)), [true, true, false]);
});

// --- Embassies: real headlines, December 2026 ---
test('only headlines about a mission leaving or closing count', () => {
  const about = cuba.server.diplomacyAbout;
  for (const t of ['US Embassy Suspends Routine Services In Cuba Amid Fears Of A Military Escalation',
    'Diplomats Leave Cuba as U.S. Moves Warships Near Island',
    'Why did Trinidad and Tobago pull its diplomats from Cuba?']) assert.ok(isPullOut(t, about), t);
  for (const t of ['Cuban Embassy working with airline to move travelers left behind in Cancun',
    'US warship spotted off Cuba as fears of military strike mount',
    'Algeria temporarily closes Ukraine embassy', 'Mexico reopens embassy in Cuba after closure',
    'Spain has no plans to close embassy in Cuba']) assert.ok(!isPullOut(t, about), t);
});

test('one withdrawal in many headlines counts once, and the US only by its own mission', () => {
  assert.deepEqual(countriesNamed(['Trinidad and Tobago pulls diplomats from Cuba', 'Trinidad recalls diplomats as US tensions grow',
    'It follows Colombia, Costa Rica and Ecuador']), ['Colombia', 'Costa Rica', 'Ecuador', 'Trinidad']);
  assert.deepEqual(countriesNamed(['US Embassy suspends services in Cuba']), ['US']);
  assert.deepEqual(countriesNamed([]), []);
});

// --- Build-up score ---
const flights = n => ({ total: 0, military: n, sourceOk: true, source: '', updated: '', flights: Array(n).fill({ type: 'Aerial Tanker' }) });
const naval = (n, over = {}) => ({ totalTracked: n, changes: [], tracker: null, trackerOk: true, updated: '', note: '',
  ships: Array.from({ length: n }, (_, i) => ({ name: `USS ${i}`, navy: 'US Navy', type: 'Destroyer', lastReported: ago(2).slice(0, 10), sourceUrl: 'https://x.test' })), ...over });
const diplomacy = n => ({ updated: '', headlines: Array.from({ length: n }, (_, i) => ({ title: `Embassy ${i} ${['Spain', 'Mexico', 'Peru', 'Chile', 'Brazil', 'India'][i] ?? ''}`.trim(), source: '', url: 'https://x.test', time: ago(0.5) })) });
const airspace = { source: '', updated: '', restrictions: parseRestrictions([tfr(), tfr({ type: 'VIP' })], ['ZMA']) };
const learned = Object.fromEntries(Array.from({ length: 8 }, (_, i) => [ago(i + 1).slice(0, 10), 4]));

test('support aircraft are tankers and surveillance, not transports or fighters', () => {
  assert.equal(countSupportAircraft(['Aerial Tanker', 'ISR Drone (UAV)', 'Maritime Patrol', 'SIGINT/ELINT', 'Fighter (F-35)', 'Strategic Airlift (C-17)', 'Helicopter'].map(type => ({ type }))), 4);
});

test('the usual number is learned from earlier days only, and old days expire', () => {
  assert.deepEqual(usualPeak({ '2026-12-27': 50 }, NOW), { usual: null, days: 0 });
  assert.deepEqual(usualPeak({ ...learned, '2026-12-27': 50 }, NOW), { usual: 4, days: 8 });
  const peaks = recordPeak({ '2026-10-01': 9, '2026-12-27': 5 }, 3, NOW);
  assert.deepEqual(peaks, { '2026-12-27': 5 });
});

test('build-up: learning or failed signals are left out, never scored as zero', () => {
  const r = assessBuildUp({ flights: flights(12), peaks: {}, naval: naval(6), diplomacy: diplomacy(10), airspace }, NOW);
  assert.equal(r.signals[0].available, false);
  assert.match(r.signals[0].detail, /day 1 of 8/);
  assert.deepEqual([r.level, r.partial], ['VERY HIGH', true]);
  assert.equal(r.signals[3].points, 7, 'the VIP limit does not count');
  const down = assessBuildUp({ flights: { ...flights(0), sourceOk: false }, peaks: {}, naval: null, diplomacy: null, airspace: null }, NOW);
  assert.deepEqual([down.level, down.score], [null, null]);
});

test('build-up: three times the usual aircraft scores full, the usual scores none', () => {
  const at = n => assessBuildUp({ flights: flights(n), peaks: learned, naval: naval(0), diplomacy: diplomacy(0), airspace: { ...airspace, restrictions: [] } }, NOW);
  assert.equal(at(12).signals[0].points, 30);
  assert.deepEqual([at(4).score, at(4).level, at(4).partial], [0, 'LOW', false]);
  const old = assessBuildUp({ flights: flights(4), peaks: learned, diplomacy: diplomacy(0), airspace, naval: naval(3, { ships: [
    { navy: 'US Navy', type: 'Hospital Ship', lastReported: ago(1) }, { navy: 'US Navy', type: 'Destroyer', lastReported: ago(20) }, { navy: 'Cuban Navy', type: 'Frigate', lastReported: ago(1) }] }) }, NOW);
  assert.equal(old.signals[1].points, 0, 'hospital, old and foreign ships do not count');
});

// --- What changed ---
const quiet = { watch: true, strikes: [{ severity: 'low', date: ago(0.1), title: 'x', url: '' }], naval: naval(0), diplomacy: diplomacy(0),
  connectivity: { countries: [{ name: 'Cuba', change24h: 1 }] }, grid: { latest: { forecastMw: 1400, date: ago(0.1), url: '' }, previousMw: 1390, collapse: null }, airspace: { restrictions: [] } };

test('a quiet day has no changes and nothing waiting', () => {
  assert.deepEqual(buildChanges(quiet, NOW), { changes: [], waiting: [] });
});

test('every feed that has not answered is named', () => {
  const none = { watch: true, strikes: null, naval: null, diplomacy: null, connectivity: null, grid: null, airspace: null };
  assert.deepEqual(buildChanges(none, NOW).waiting, ['attack headlines', 'ships', 'embassies', 'internet', 'power grid', 'US airspace']);
  assert.deepEqual(buildChanges({ ...none, watch: false, grid: undefined, airspace: undefined }, NOW).waiting, ['ships', 'embassies', 'internet']);
  assert.deepEqual(buildChanges({ ...quiet, naval: naval(0, { trackerOk: false }), grid: { ...quiet.grid, latest: null } }, NOW).waiting, ['weekly fleet report', 'power report']);
});

test('movement in each feed becomes one line', () => {
  const { changes } = buildChanges({
    watch: true,
    strikes: [{ severity: 'critical', date: ago(0.1), title: 'Airstrike hits Havana', url: 'u' }],
    naval: naval(1, { tracker: { date: ago(3).slice(0, 10), url: 'u' }, changes: [
      { name: 'USS A', hull: '1', kind: 'arrived', where: 'Caribbean' }, { name: 'USS B', hull: '2', kind: 'left', where: 'Red Sea' }, { name: 'USS C', hull: '3', kind: 'left', where: null }] }),
    diplomacy: diplomacy(3),
    connectivity: { countries: [{ name: 'Cuba', change24h: -22.4 }, { name: 'Jamaica', change24h: null }] },
    grid: { latest: { forecastMw: 1400, date: ago(0.1), url: 'u' }, previousMw: 1020, collapse: { date: ago(1), url: 'u' } },
    airspace,
  }, NOW);
  assert.deepEqual(changes.map(c => c.text), [
    '1 attack headline: Airstrike hits Havana', 'Arrived: USS A (Caribbean)', 'No longer listed here: USS B (now Red Sea), USS C',
    'Reported near: USS 0', 'Embassy 0 Spain (+2 more headlines)', 'Cuba internet down 22 points in 24h', 'Grid collapse reported',
    'Power shortfall up 380 MW to 1,400 MW', 'New US airspace limit: Key West, FL']);
});
