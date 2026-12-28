import assert from 'node:assert/strict';
import test from 'node:test';

import { geocodeStrike } from '../src/components/map/strike-position.ts';
import { cuba } from '../src/lib/conflicts/cuba.ts';
import { stripPhrases } from '../src/lib/headlines.ts';
import { translatorFromEnv, createTranslator } from '../src/lib/translate.ts';

const { client, server } = cuba;
const ATTACK = /missile|strike|struck|attack|bomb|drone|explosion|invasion|military action/i;
const claim = title => stripPhrases(title, client.headlineNoise);
const pin = title => geocodeStrike(claim(title), '', client.strikeTargets, client.strikeLocations, client.attackWords)?.place ?? null;

test('talk of an attack is not read as an attack', () => {
  for (const title of [
    'US lawmakers increasingly warn Trump against taking military action in Cuba',
    'A Strike May Be Imminent',
    'Trump weighs airstrikes on Havana',
    'US could strike Havana within weeks, officials say',
    'Havana prepares for a possible US invasion',
    'Lessons of the Cuban Missile Crisis',
    'Carrier strike group passes Havana',
    'Nationwide blackout hits Havana',
    'Pentagon plans for potential drone strike near Havana',
    // Real headlines, November and December 2026
    'Congressional Opposition To A Cuba Strike Is Growing. Attacking Havana Becomes More Complicated After January 3.',
    'Drones from Iran and Russia in Cuba: what the Washington Post says',
    'Cuba Thought To Have Acquired Drones From Iran And Russia, Says Washington Post',
    'Is the United States going to attack Cuba? Pentagon planning is underway, but no operation is ordered',
    'Trial of accused USS Cole attack mastermind opens at Guantanamo',
    'Pentagon Is Reportedly Developing Military Strike Options Against Cuba as Trump Ramps Up Pressure on Havana',
    'Cuba Is Bracing for Possible U.S. Strike With Air-Raid Sirens and School Drills',
  ]) {
    assert.doesNotMatch(claim(title), ATTACK, title);
    assert.equal(pin(title), null, title);
  }
});

test('everyday news is not pinned as a strike', () => {
  for (const title of [
    'I have found myself talking to my mother about what to do in the event of a military attack against Havana',
    'House fire in Havana leaves family homeless',
    'White beaches of Varadero target tourists again',
    'New ferry launched in Mariel',
  ]) assert.equal(pin(title), null, title);
});

test('a reported attack still counts, also beside speculation', () => {
  for (const [title, place] of [
    ['US airstrikes hit Havana', 'Havana'],
    ['Trump warns of more to come after airstrike hits Mariel', 'Mariel'],
    ['US strikes Havana as fears of invasion grow', 'Havana'],
    ['Explosion reported in Holguín after drone attack', 'Holguín'],
    ['US strikes may have killed 20 in Matanzas', 'Matanzas'],
    ['Rocket attack on Guantanamo Bay', 'Guantanamo Bay (US base)'],
    ['Drone attack in Guantánamo', 'Guantánamo'],
    ['Explosions heard across Havana', 'Havana'],
    ['Missiles hit Bejucal', 'Bejucal'],
    ['Drone shot down over Key West', 'Key West'],
  ]) {
    assert.match(claim(title), ATTACK, title);
    assert.equal(pin(title), place, title);
  }
});

test('a theater without the option classifies headlines unchanged', () => {
  assert.equal(stripPhrases('US could strike', undefined), 'US could strike');
});

test('Cuba is a war since the 2026-12-28 strikes, and keeps its build-up score', () => {
  assert.equal(cuba.status, 'war');
  assert.equal(cuba.buildUp, true);
});

test('there is no siren feed, and the config says so on both sides', () => {
  assert.equal(server.alertProvider, 'none');
  assert.equal(client.hasAlertFeed, false);
});

test('every strike target has coordinates inside the theater', () => {
  for (const [key] of client.strikeTargets) {
    const [lat, lon] = client.strikeLocations[key] ?? [];
    assert.ok(lat > 19 && lat < 25 && lon > -86 && lon < -73, key);
  }
});

test('Mark Cuban is not Cuba', () => {
  for (const re of [server.newsRelevanceKeywords, server.polymarketKeywords]) {
    assert.doesNotMatch('Will Mark Cuban run for president?', re);
    assert.match('Will the Cuban government fall?', re);
    assert.match('US forces in Cuba by January?', re);
  }
});

test('Spanish is translated only when its source is marked as foreign', async () => {
  const t = createTranslator(async () => 'Blackout in Havana');
  assert.deepEqual(await t('Apagón en La Habana'), { text: 'Apagón en La Habana', ok: true });
  assert.deepEqual(await t('Apagón en La Habana', { foreign: true }), { text: 'Blackout in Havana', ok: true });
  const off = translatorFromEnv({ TRANSLATE: 'off' });
  assert.equal((await off('Apagón', { foreign: true })).ok, false, 'untranslated Spanish is labelled');
  assert.equal((await off('Blackout')).ok, true);
});

test('weapons in the news are not an attack', () => {
  for (const title of ['Cuba Rocket Launchers Reported Near Guantánamo, Residents Tell WSJ', 'Russia ships missiles to Cuba'])
    assert.doesNotMatch(claim(title), client.attackWords, title);
});
