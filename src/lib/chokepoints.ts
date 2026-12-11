import type { ChokepointTraffic } from './types/api';

// IMF PortWatch daily transit counts -> "last 7 days vs the same week last year".
// Counts come from AIS, so a ship running dark is not counted.

export interface TransitRow {
  date: string; // YYYY-MM-DD
  portid: string;
  n_total: number;
  n_tanker: number;
}

const DAY = 86_400_000;
const WINDOW = 7;
// 52 whole weeks, so weekdays line up.
export const YEAR_AGO_DAYS = 364;
// Below this many ships a day a percentage is noise (Kerch, where AIS is mostly off).
const MIN_BASELINE = 5;

export function isoDay(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

const mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length;
const round1 = (n: number) => Math.round(n * 10) / 10;

export function summarizeChokepoint(id: string, name: string, rows: TransitRow[]): ChokepointTraffic | null {
  const mine = rows.filter(r => r.portid === id && Number.isFinite(r.n_total));
  if (mine.length === 0) return null;

  const latest = mine.reduce((a, b) => (a.date > b.date ? a : b)).date;
  const end = Date.parse(`${latest}T00:00:00Z`);
  const week = (endMs: number) => {
    const from = isoDay(endMs - (WINDOW - 1) * DAY);
    const to = isoDay(endMs);
    return mine.filter(r => r.date >= from && r.date <= to);
  };

  const recent = week(end);
  const base = week(end - YEAR_AGO_DAYS * DAY);
  const dailyAvg = mean(recent.map(r => r.n_total));
  // A partial baseline week would skew the comparison, so it counts as none.
  const yearAgoAvg = base.length === WINDOW ? mean(base.map(r => r.n_total)) : null;

  return {
    id,
    name,
    latestDate: latest,
    dailyAvg: round1(dailyAvg),
    tankerAvg: round1(mean(recent.map(r => r.n_tanker || 0))),
    yearAgoAvg: yearAgoAvg === null ? null : round1(yearAgoAvg),
    changePercent: yearAgoAvg !== null && yearAgoAvg >= MIN_BASELINE
      ? Math.round(((dailyAvg - yearAgoAvg) / yearAgoAvg) * 100)
      : null,
  };
}
