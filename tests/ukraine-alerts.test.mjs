import assert from 'node:assert/strict';
import test from 'node:test';

import { russiaUkraine } from '../src/lib/conflicts/russia-ukraine.ts';
import { parseKyivTime, parseUkraineAlerts } from '../src/lib/ukraineAlerts.ts';

const NOW = Date.parse('2026-12-11T03:15:20Z'); // 05:15:20 in Kyiv
const NAMES = ['Вінницька', 'Волинська', 'Дніпропетровська', 'Донецька', 'Житомирська', 'Закарпатська', 'Запорізька',
  'Івано-Франківська', 'Київська', 'Кіровоградська', 'Львівська', 'Миколаївська', 'Одеська', 'Полтавська', 'Рівненська',
  'Сумська', 'Тернопільська', 'Харківська', 'Херсонська', 'Хмельницька', 'Черкаська', 'Чернівецька', 'Чернігівська']
  .map(n => `${n} область`).concat('м. Київ');
const body = (on = {}, cachedat = '2026-12-11 05:15:13') => ({
  cachedat,
  states: {
    'Севастополь': { alertnow: true, changed: '2022-12-11 00:22:00' },
    'Луганська область': { alertnow: true, changed: '2022-04-04 19:45:39' },
    ...Object.fromEntries(NAMES.map(n => [n, { alertnow: n in on, changed: on[n] ?? cachedat }])),
  },
});

test('Kyiv local time converts in winter and summer', () => {
  assert.equal(new Date(parseKyivTime('2026-12-11 05:15:13')).toISOString(), '2026-12-11T03:15:13.000Z');
  assert.equal(new Date(parseKyivTime('2026-07-01 12:00:00')).toISOString(), '2026-07-01T09:00:00.000Z');
  assert.ok(Number.isNaN(parseKyivTime('soon')));
});

test('active regions are named in English, without the standing 2022 alerts', () => {
  assert.deepEqual(parseUkraineAlerts(body({ 'Київська область': '2026-12-11 05:12:34' }), NOW),
    [{ name: 'Kyiv oblast', nameOriginal: 'Київська область', since: '2026-12-11T03:12:34.000Z' }]);
  assert.deepEqual(parseUkraineAlerts(body(), NOW), []);
});

test('every region has a map position', () => {
  const all = parseUkraineAlerts(body(Object.fromEntries(NAMES.map(n => [n, '2026-12-11 05:00:00']))), NOW);
  assert.equal(all.length, 24);
  for (const a of all) assert.ok(russiaUkraine.client.alertCities[a.name.toLowerCase()], a.name);
});

test('stale, frozen, partial and malformed data are refused, not read as clear', () => {
  assert.equal(parseUkraineAlerts(body({}, '2026-12-11 04:30:00'), NOW), null, 'old feed');
  assert.equal(parseUkraineAlerts(body({ 'м. Київ': '2026-11-07 08:07:25' }), NOW), null, 'restamped but frozen');
  const partial = body(); delete partial.states['м. Київ'];
  assert.equal(parseUkraineAlerts(partial, NOW), null, 'missing region');
  for (const bad of [null, {}, { states: {} }, { cachedat: 'x', states: [] }]) assert.equal(parseUkraineAlerts(bad, NOW), null);
});
