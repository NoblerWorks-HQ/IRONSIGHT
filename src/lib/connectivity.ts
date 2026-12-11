import type { ConnectivityStatus, CountryConnectivity } from './types/api';

// IODA signals -> "how much of this country's usual internet is reachable now".
// The baseline is the trailing 7-day median, so a blackout that has lasted most
// of the window becomes the new normal. The panel says so.

export interface IodaSeries {
  entityCode: string;
  datasource: string;
  from: number; // unix seconds
  step: number; // seconds
  values: (number | null)[];
}

const STALE_SECONDS = 6 * 3600;

function median(values: number[]): number {
  const s = [...values].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

// Latest reading as a percentage of the median, or null if there is no usable one.
export function percentOfNormal(series: IodaSeries | undefined, nowSeconds: number): number | null {
  if (!series || !Array.isArray(series.values)) return null;
  const known: { at: number; v: number }[] = [];
  series.values.forEach((v, i) => {
    if (typeof v === 'number') known.push({ at: series.from + i * series.step, v });
  });
  if (known.length < 12) return null;
  if (nowSeconds - known[known.length - 1].at > STALE_SECONDS) return null;
  const base = median(known.map(k => k.v));
  if (base <= 0) return null;
  // Median of the last three readings, so one bad probe round is not an outage.
  return Math.round((median(known.slice(-3).map(k => k.v)) / base) * 1000) / 10;
}

export function connectivityStatus(percent: number | null): ConnectivityStatus {
  if (percent === null) return 'UNKNOWN';
  if (percent < 50) return 'BLACKOUT';
  if (percent < 80) return 'OUTAGE';
  if (percent < 95) return 'DEGRADED';
  return 'NORMAL';
}

export function summarizeCountry(
  country: { code: string; name: string; flag: string },
  series: IodaSeries[],
  nowSeconds: number,
): CountryConnectivity {
  const find = (ds: string) => series.find(s => s.entityCode === country.code && s.datasource === ds);
  const probing = percentOfNormal(find('ping-slash24'), nowSeconds);
  const routing = percentOfNormal(find('bgp'), nowSeconds);
  const known = [probing, routing].filter((v): v is number => v !== null);
  // Either signal dropping is an outage: routes can stay announced while hosts go dark.
  return { ...country, probing, routing, status: connectivityStatus(known.length ? Math.min(...known) : null) };
}
