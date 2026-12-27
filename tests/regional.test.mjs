import assert from 'node:assert/strict';
import test from 'node:test';

import { byLevel, regionalLevel } from '../src/lib/regional.ts';

const e = (severity, hoursAgo) => ({ severity, hoursAgo });

test('a news search that failed is NO DATA, never CLEAR', () => {
  assert.equal(regionalLevel(null), 'NO DATA');
  assert.equal(regionalLevel([]), 'CLEAR', 'it answered and found nothing');
});

test('only the last 12 hours raise the level', () => {
  assert.equal(regionalLevel([e('critical', 2), e('low', 1)]), 'CRITICAL');
  assert.equal(regionalLevel([e('high', 2)]), 'ALERT');
  assert.equal(regionalLevel([e('low', 2)]), 'MONITORING');
  assert.equal(regionalLevel([e('critical', 30)]), 'MONITORING');
});

test('countries sort by activity, with a gap above CLEAR', () => {
  const sorted = ['CLEAR', 'NO DATA', 'ALERT', 'CRITICAL', 'MONITORING'].map(level => ({ level })).sort(byLevel);
  assert.deepEqual(sorted.map(c => c.level), ['CRITICAL', 'ALERT', 'MONITORING', 'NO DATA', 'CLEAR']);
});
