import { isNewRestriction } from './airspace.ts';
import { countriesNamed } from './diplomacy.ts';
import type { AirspaceData, DiplomacyData, FlightData, NavalData } from './types/api';
import type { ThreatSignal } from './threat';

// BUILD-UP score for a watch theater: signs that forces are gathering, before any
// attack. Same rules as threat.ts: a signal without data is left out, never zero.
// A heuristic, not a forecast.

export type BuildUpLevel = 'LOW' | 'RAISED' | 'HIGH' | 'VERY HIGH';
export interface BuildUp {
  level: BuildUpLevel | null;
  score: number | null;
  partial: boolean;
  signals: ThreatSignal[];
}

// Day (YYYY-MM-DD, UTC) -> most support aircraft seen at once that day.
export type DailyPeaks = Record<string, number>;
export const LEARNING_DAYS = 7;
const KEEP_DAYS = 30;
const SHIP_DAYS = 14;
const DAY = 86_400_000;

// Tankers and surveillance: they gather before an operation and usually show on ADS-B.
const SUPPORT = /tanker|\bISR\b|SIGINT|AWACS|JSTARS|Hawkeye|Maritime Patrol|TACAMO/i;
export const countSupportAircraft = (flights: { type: string }[]) => flights.filter(f => SUPPORT.test(f.type)).length;

const dayOf = (now: number) => new Date(now).toISOString().slice(0, 10);

export function recordPeak(peaks: DailyPeaks, count: number, now: number): DailyPeaks {
  const today = dayOf(now);
  const oldest = dayOf(now - KEEP_DAYS * DAY);
  const kept = Object.fromEntries(Object.entries(peaks).filter(([d]) => d >= oldest && d <= today));
  return { ...kept, [today]: Math.max(kept[today] ?? 0, count) };
}

/** Median peak of the earlier days, or null while there are too few of them. */
export function usualPeak(peaks: DailyPeaks, now: number): { usual: number | null; days: number } {
  const earlier = Object.entries(peaks).filter(([d]) => d < dayOf(now)).map(([, n]) => n).sort((a, b) => a - b);
  if (earlier.length < LEARNING_DAYS) return { usual: null, days: earlier.length };
  const mid = Math.floor(earlier.length / 2);
  return { usual: earlier.length % 2 ? earlier[mid] : (earlier[mid - 1] + earlier[mid]) / 2, days: earlier.length };
}

export interface BuildUpInputs {
  flights: FlightData | null;
  peaks: DailyPeaks;
  naval: NavalData | null;
  diplomacy: DiplomacyData | null;
  airspace: AirspaceData | null;
}

const clamp01 = (n: number) => Math.max(0, Math.min(1, n));

export function assessBuildUp(input: BuildUpInputs, now: number = Date.now()): BuildUp {
  const signals: ThreatSignal[] = [];
  const add = (label: string, max: number, detail: string, ratio: number | null) => signals.push({
    label, max, detail, available: ratio !== null, points: ratio === null ? 0 : Math.round(clamp01(ratio) * max),
  });

  const { flights } = input;
  if (!flights || !flights.sourceOk) add('Tankers + surveillance aircraft', 30, 'no data', null);
  else {
    const count = countSupportAircraft(flights.flights);
    const peak = Math.max(count, input.peaks[dayOf(now)] ?? 0);
    const { usual, days } = usualPeak(input.peaks, now);
    if (usual === null) add('Tankers + surveillance aircraft', 30, `${count} now, learning what is usual (day ${days + 1} of ${LEARNING_DAYS + 1})`, null);
    // Three times the usual peak scores full points.
    else add('Tankers + surveillance aircraft', 30, `${count} now, peak ${peak} today, usually ${usual}`, (peak / Math.max(usual, 1) - 1) / 2);
  }

  const { naval } = input;
  if (!naval) add('US ships reported near', 25, 'no data', null);
  else {
    const ships = naval.ships.filter(s => s.navy.startsWith('US ') && s.type !== 'Hospital Ship'
      && s.lastReported && now - Date.parse(s.lastReported) < SHIP_DAYS * DAY).length;
    add('US ships reported near', 25, `${ships} in ${SHIP_DAYS} days`, ships / 6);
  }

  const { diplomacy } = input;
  if (!diplomacy) add('Embassy pull-outs', 25, 'no data', null);
  else {
    const countries = countriesNamed(diplomacy.headlines.map(h => h.title));
    const list = countries.length ? `: ${countries.slice(0, 6).join(', ')}${countries.length > 6 ? '…' : ''}` : '';
    add('Embassy pull-outs', 25, `${countries.length} countries named in 7 days${list}`, countries.length / 6);
  }

  const { airspace } = input;
  if (!airspace) add('New US airspace limits', 20, 'no data', null);
  else {
    const fresh = airspace.restrictions.filter(r => !r.routine && isNewRestriction(r, now)).length;
    add('New US airspace limits', 20, `${fresh} in 3 days`, fresh / 3);
  }

  const live = signals.filter(s => s.available);
  const liveMax = live.reduce((n, s) => n + s.max, 0);
  const partial = live.length < signals.length;
  if (liveMax < 50) return { level: null, score: null, partial, signals };
  const score = Math.round((live.reduce((n, s) => n + s.points, 0) / liveMax) * 100);
  const level = score >= 75 ? 'VERY HIGH' : score >= 50 ? 'HIGH' : score >= 25 ? 'RAISED' : 'LOW';
  return { level, score, partial, signals };
}
