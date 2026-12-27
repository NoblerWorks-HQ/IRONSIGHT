import { useEffect, useSyncExternalStore } from 'react';
import { countSupportAircraft, recordPeak, type DailyPeaks } from './buildup';
import type { FlightData } from './types/api';

// Daily peaks of support aircraft, kept in this browser: the app has no database.
// They are only counted while the dashboard is open.
const EMPTY = '{}';
const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
};

function read(key: string): string {
  try { return localStorage.getItem(key) ?? EMPTY; } catch { return EMPTY; }
}

function parse(raw: string): DailyPeaks {
  try {
    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== 'object') return {};
    return Object.fromEntries(Object.entries(value).filter(([, n]) => typeof n === 'number'));
  } catch { return {}; }
}

export function useAircraftPeaks(theater: string, flights: FlightData | null): DailyPeaks {
  const key = `ironsight-support-aircraft-${theater}`;
  const raw = useSyncExternalStore(subscribe, () => read(key), () => EMPTY);

  useEffect(() => {
    if (!flights?.sourceOk) return; // a partial answer would teach a false normal
    const next = JSON.stringify(recordPeak(parse(read(key)), countSupportAircraft(flights.flights), Date.now()));
    if (next === read(key)) return;
    try { localStorage.setItem(key, next); } catch { return; } // storage off: nothing is learned
    listeners.forEach(fn => fn());
  }, [key, flights]);

  return parse(raw);
}
