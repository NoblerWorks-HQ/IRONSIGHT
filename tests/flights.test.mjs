import assert from 'node:assert/strict';
import test from 'node:test';

import { FLIGHT_SOURCE_UNAVAILABLE, flightSourceHealth, hasAircraftList } from '../src/lib/flights.ts';

test('an adsb.lol source only counts when it returned an aircraft list', () => {
  assert.equal(hasAircraftList({ ac: [] }), true);
  assert.equal(hasAircraftList({ ac: [{ hex: 'ae0001' }] }), true);
  assert.equal(hasAircraftList({ ac: null }), false);
  assert.equal(hasAircraftList({}), false);
  assert.equal(hasAircraftList(null), false);
  assert.equal(hasAircraftList(undefined), false);
});

test('one failing adsb.lol feed is partial, both failing is unavailable', () => {
  assert.equal(flightSourceHealth(true, true), 'ok');
  assert.equal(flightSourceHealth(true, false), 'partial');
  assert.equal(flightSourceHealth(false, true), 'partial');
  assert.equal(flightSourceHealth(false, false), 'unavailable');
});

test('an unavailable response is an error, with no zero-activity fields or fresh timestamp', () => {
  assert.deepEqual(FLIGHT_SOURCE_UNAVAILABLE, { error: 'adsb.lol unavailable' });
  assert.equal('updated' in FLIGHT_SOURCE_UNAVAILABLE, false);
  assert.equal('total' in FLIGHT_SOURCE_UNAVAILABLE, false);
  assert.equal('flights' in FLIGHT_SOURCE_UNAVAILABLE, false);
});