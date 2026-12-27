import assert from 'node:assert/strict';
import test from 'node:test';

import { fleetChanges, mergeFleet, parseFleetReport } from '../src/lib/fleet.ts';
import { iranIsrael } from '../src/lib/conflicts/iran-israel.ts';

const URL = 'https://news.usni.org/2026/12/21/tracker';
const TITLE = 'USNI News Fleet and Marine Tracker: Dec. 21, 2026';
const li = (name, hull) => `<li>USS <em>${name} </em>(${hull}), homeported at Naval Station Norfolk, Va.</li>`;
const HTML = `<p>Intro names USS <em>Nowhere</em> (DDG-1).</p>
<h2>In the Red Sea</h2>
<figure><img><figcaption>Sailors aboard USS <em>Caption</em> (DDG-2)</figcaption></figure>
<ul>${li('Alpha', 'DDG-51')}${li('Bravo', 'CG-59')}</ul>
<h2>In the Arabian Sea</h2>
<p>Assault ship USS <em>Makin Island</em> (LHD-8) is operating here. The Makin Island Amphibious Ready Group includes Makin Island, USS <em>Anchorage</em> (LPD-23) and Marines.</p>
<h3>Destroyers</h3><ul>${li('Charlie', 'DDG-60')}${li('Delta', 'LCS-18')}${li('Echo', 'CVN-77')}</ul>
<h2>In the Western Atlantic</h2>
<p>Hospital ship USNS <em>Comfort</em> (T-AH-20) departed. USCGC <em>Polar Star</em> (WAGB-10) too.</p>
<ul>${li('Foxtrot', 'DDG-1000')}</ul>`;
const report = parseFleetReport(TITLE, URL, HTML);
const areas = [
  { match: /red sea/i, region: 'Red Sea', lat: 19, lon: 39, spread: 0.8 },
  { match: /arabian sea/i, region: 'Arabian Sea', lat: 20, lon: 62, spread: 2 },
];
const ship = (hull, extra) => ({ name: `Saved ${hull}`, hull, type: 'Destroyer', class: 'C', navy: 'US Navy', lat: 1, lon: 2, status: 'Deployed', region: 'Red Sea', ...extra });
const usni = { reportedAt: '2026-12-07', sourceUrl: 'https://news.usni.org/old' };

test('the report is read by section, without captions, intro or group membership', () => {
  assert.equal(report.date, '2026-12-21');
  assert.deepEqual(report.vessels.map(v => v.hull),
    ['DDG-51', 'CG-59', 'LHD-8', 'DDG-60', 'LCS-18', 'CVN-77', 'T-AH-20', 'WAGB-10', 'DDG-1000']);
  assert.deepEqual(report.vessels[0], { name: 'USS Alpha', hull: 'DDG-51', area: 'Red Sea' });
});

test('an unreadable report is refused, not taken as an empty sea', () => {
  assert.equal(parseFleetReport(TITLE, URL, `<h2>In the Red Sea</h2>${li('Alpha', 'DDG-51')}`), null);
  assert.equal(parseFleetReport('Some other story', URL, HTML), null);
  assert.equal(parseFleetReport(TITLE, 'https://example.com/x', HTML), null);
});

test('ships are updated, moved, dropped and added from a newer report', () => {
  const merged = mergeFleet([
    ship('DDG-51', usni), // still here
    ship('DDG-60', usni), // moved to the Arabian Sea
    ship('DDG-1000', usni), // now in the Atlantic
    ship('DDG-99', usni), // no longer in the report
    ship('ESB-4', { reportedAt: '2026-12-01', sourceUrl: 'https://militarytimes.com/x' }), // from a news story
    ship('F-74', { navy: 'Iran Navy' }), // foreign, undated
  ], report, areas);
  const by = Object.fromEntries(merged.map(s => [s.hull, s]));
  assert.deepEqual([by['DDG-51'].lat, by['DDG-51'].reportedAt, by['DDG-51'].sourceUrl], [1, '2026-12-21', URL]);
  assert.deepEqual([by['DDG-60'].region, by['DDG-60'].lat], ['Arabian Sea', 20]);
  assert.ok(!by['DDG-1000'] && !by['DDG-99']);
  assert.equal(by['ESB-4'].reportedAt, '2026-12-01');
  assert.equal(by['F-74'].reportedAt, undefined);
  assert.equal(by['CVN-77'].type, 'Aircraft Carrier');
  assert.equal(by['CG-59'].class, 'Ticonderoga-class');
  assert.ok(!by['T-AH-20'], 'outside the theater');
  assert.ok(Math.abs(by['CG-59'].lat - 19) <= 0.8 && Math.abs(by['CG-59'].lon - 39) <= 0.8);
  assert.deepEqual(mergeFleet(merged, report, areas), merged, 'merging twice changes nothing');
});

test('without a report, or with an older one, the saved list stands', () => {
  const saved = [ship('DDG-99', { ...usni, reportedAt: '2026-12-26' })];
  assert.equal(mergeFleet(saved, null, areas), saved);
  assert.ok(mergeFleet(saved, report, areas).some(s => s.hull === 'DDG-99'));
});

test('changes between two reports name who arrived and where the others went', () => {
  const before = { ...report, date: '2026-12-14', vessels: [
    ...report.vessels.filter(v => v.hull !== 'CVN-77' && v.hull !== 'DDG-1000'),
    { name: 'USS Foxtrot', hull: 'DDG-1000', area: 'Red Sea' }, { name: 'USS Gone', hull: 'DDG-88', area: 'Red Sea' },
  ] };
  assert.deepEqual(fleetChanges(report, before, areas), [
    { name: 'USS Echo', hull: 'CVN-77', kind: 'arrived', where: 'Arabian Sea' },
    { name: 'USS Foxtrot', hull: 'DDG-1000', kind: 'left', where: 'Western Atlantic' },
    { name: 'USS Gone', hull: 'DDG-88', kind: 'left', where: null },
  ]);
});

test('every kind of hull gets a type', () => {
  const vessels = ['CVN-78', 'LHA-6', 'LPD-17', 'LSD-41', 'LSD-50', 'ESB-3', 'SSN-774', 'SSGN-726', 'LCS-19', 'T-AH-20', 'T-AO-206']
    .map(hull => ({ name: 'USS X', hull, area: 'Red Sea' }));
  for (const s of mergeFleet([], { date: '2026-12-21', url: URL, vessels }, areas)) assert.ok(s.type && s.class, s.hull);
});

test('area names of the real theaters resolve', () => {
  const region = heading => iranIsrael.server.fleetAreas.find(a => a.match.test(heading))?.region;
  assert.equal(region('Eastern Mediterranean Sea'), 'Eastern Med');
  assert.equal(region('Mediterranean Sea'), 'Mediterranean');
  assert.equal(region('Western Atlantic'), undefined);
});
