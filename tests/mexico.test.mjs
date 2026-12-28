import assert from 'node:assert/strict';
import test from 'node:test';

import { geocodeStrike } from '../src/components/map/strike-position.ts';
import { mexico } from '../src/lib/conflicts/mexico.ts';
import { stripPhrases } from '../src/lib/headlines.ts';

const { client, server } = mexico;
const ATTACK = /missile|strike|struck|attack|bomb|drone|explosion|invasion|military action/i;
const claim = title => stripPhrases(title, client.headlineNoise);
const pin = title => geocodeStrike(claim(title), '', client.strikeTargets, client.strikeLocations, client.attackWords)?.place ?? null;

test('Mexico is a watch theater', () => {
  assert.equal(mexico.status, 'watch');
});

test('talk of US action against the cartels is not read as an attack', () => {
  for (const title of [
    'Trump says US will start hitting cartels on land in Mexico',
    'Pentagon weighs drone strikes on cartels in Sinaloa',
    'Sheinbaum rejects any US military action in Mexico',
    'US could strike cartel labs in Culiacán, officials say',
    'Mexico prepares for possible US strikes on cartels',
  ]) {
    assert.doesNotMatch(claim(title), ATTACK, title);
    assert.equal(pin(title), null, title);
  }
});

test('a reported strike is pinned, city before state', () => {
  for (const [title, place] of [
    ['US drone strike hits cartel lab in Culiacán', 'Culiacán'],
    ['Explosions reported in Sinaloa after US airstrike', 'Sinaloa'],
    ['Airstrike hits Nuevo Laredo warehouse', 'Nuevo Laredo'],
    ['US strikes cartel camp in Michoacán', 'Michoacán'],
  ]) {
    assert.match(claim(title), ATTACK, title);
    assert.equal(pin(title), place, title);
  }
});

test('every strike target has coordinates inside the theater', () => {
  const { latMin, latMax, lonMin, lonMax } = server.flightsBBox;
  for (const [key] of client.strikeTargets) {
    const at = client.strikeLocations[key];
    assert.ok(at, key);
    assert.ok(at[0] >= latMin && at[0] <= latMax && at[1] >= lonMin && at[1] <= lonMax, key);
  }
});

test('there is no siren feed, and the config says so on both sides', () => {
  assert.equal(server.alertProvider, 'none');
  assert.equal(client.hasAlertFeed, false);
});

test('Spanish outlets are marked for translation', () => {
  for (const name of ['El Universal', 'La Jornada', 'Infobae']) {
    assert.equal(server.newsFeeds.find(f => f.name === name)?.lang, 'es', name);
  }
  assert.ok(server.telegramChannels.filter(c => c.lang === 'es').length >= 5);
});

test('Mexico City Grand Prix markets are not about the cartels', () => {
  assert.match('Will the US strike Mexico by March?', server.polymarketKeywords);
  assert.match('Mexico City Grand Prix winner', server.polymarketExclude);
});

test('strikes elsewhere and everyday news are left out of the Mexico feeds', () => {
  assert.doesNotMatch('iran blames us for a rare drone strike in iraq', server.strikeAbout);
  assert.match('us drone strike hits cartel lab in culiacán', server.strikeAbout);
  for (const title of [
    'Clima CDMX y resto de México hoy: frente frío 15 entra con lluvias',
    'Sheinbaum: a un año del accidente del Tren Interoceánico',
    'What to Know About the U.S. Military Strikes on Cuba',
    'De la Espriella, Machado y Milei respaldan a EU tras acción militar en Cuba',
  ]) assert.doesNotMatch(title, server.newsRelevanceKeywords, title);
  for (const title of [
    'Trump says US will start hitting cartels on land',
    'Sheinbaum rechaza intervención militar de EU en México',
    'Sheinbaum rejects US intervention in Mexico',
    'Ejército despliega tropas en Culiacán',
  ]) assert.match(title, server.newsRelevanceKeywords, title);
});

test('FAA limits far from the border are left out', async () => {
  const { parseRestrictions } = await import('../src/lib/airspace.ts');
  const tfr = (facility, type, description) => ({ notam_id: description, type, facility, state: '', description, creation_date: '12/26/2026' });
  const kept = parseRestrictions([
    tfr('ZLA', 'SECURITY', 'Pasadena, CA, Wednesday, December 30, 2026'),
    tfr('ZHU', 'UAS PUBLIC GATHERING', 'New Orleans, LA, Friday, January 1, 2027'),
    tfr('ZAB', 'NATIONAL DEFENSE AIRSPACE', 'Santa Teresa, NM, Monday, December 28, 2026'),
    tfr('ZHU', 'SECURITY', 'Laredo, TX, Monday, December 28, 2026'),
  ], server.airspaceFacilities, server.airspaceAbout).map(r => r.place);
  assert.deepEqual(kept.sort(), ['Laredo, TX', 'Santa Teresa, NM']);
});
