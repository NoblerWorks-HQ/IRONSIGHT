import type {
  AlertData, ChokepointData, ConnectivityData, DroneData, StrikeEvent,
} from './types/api';

// Header THREAT LEVEL: a transparent activity score over feeds the dashboard
// already shows. It is a heuristic, not an assessment or a forecast.
// Each signal earns 0..max points. A feed that is missing or failed is left out
// of the total instead of scoring 0, so an outage never reads as calm.

export interface ThreatSignal {
  label: string;
  detail: string;
  points: number;
  max: number;
  available: boolean;
}

export type ThreatLevel = 'LOW' | 'GUARDED' | 'ELEVATED' | 'HIGH' | 'CRITICAL';

export interface ThreatAssessment {
  level: ThreatLevel | null; // null = not enough live data to score
  score: number | null; // 0-100
  partial: boolean; // at least one signal had no data
  signals: ThreatSignal[];
}

export interface ThreatInputs {
  alerts?: AlertData | null;
  strikes?: StrikeEvent[] | null;
  drones?: DroneData | null;
  chokepoints?: ChokepointData | null;
  connectivity?: ConnectivityData | null;
  hasAlertFeed: boolean;
  hasDroneTracker: boolean;
}

const HOUR = 3_600_000;
// Share of the total weight that must be live before a level is shown.
const MIN_COVERAGE = 0.5;

const clamp01 = (n: number) => Math.max(0, Math.min(1, n));

export function levelFor(score: number): ThreatLevel {
  if (score >= 80) return 'CRITICAL';
  if (score >= 60) return 'HIGH';
  if (score >= 40) return 'ELEVATED';
  if (score >= 20) return 'GUARDED';
  return 'LOW';
}

export function assessThreat(input: ThreatInputs, now: number = Date.now()): ThreatAssessment {
  const signals: ThreatSignal[] = [];
  const add = (label: string, max: number, value: { ratio: number; detail: string } | null) => {
    signals.push({
      label,
      max,
      available: value !== null,
      points: value ? Math.round(clamp01(value.ratio) * max) : 0,
      detail: value ? value.detail : 'no data',
    });
  };

  // Sirens. Square root, because the first siren matters more than the tenth.
  // An alert open for over a day is a standing or stuck entry, not new activity.
  // A theater without a siren feed has no such signal, rather than a permanent gap.
  const { alerts } = input;
  if (input.hasAlertFeed) add('Air-raid alerts', 30, alerts && alerts.sourceOk ? (() => {
    const current = alerts.alerts.filter(a => {
      const t = Date.parse(a.time);
      return Number.isNaN(t) || now - t < 24 * HOUR;
    });
    const areas = new Set(current.flatMap(a => a.locations)).size;
    return { ratio: Math.sqrt(areas / 15), detail: `${areas} area${areas === 1 ? '' : 's'} under alert` };
  })() : null);

  // Headlines, not confirmed strikes. An empty list means the search failed.
  const { strikes } = input;
  add('Strike reports', 25, strikes && strikes.length > 0 ? (() => {
    const n = strikes.filter(s =>
      (s.severity === 'critical' || s.severity === 'high') && now - Date.parse(s.date) < 24 * HOUR).length;
    return { ratio: n / 10, detail: `${n} headline${n === 1 ? '' : 's'} in 24h` };
  })() : null);

  if (input.hasDroneTracker) {
    const { drones } = input;
    add('Drone / missile tracks', 15, drones && !drones.error ? {
      ratio: drones.ballisticThreat ? 1 : drones.count / 20,
      detail: `${drones.count} tracked${drones.ballisticThreat ? ', ballistic threat' : ''}`,
    } : null);
  }

  // Satellite heat is left out on purpose: even the "new heat" flag (lib/fires.ts)
  // only means a new fire, and cloud hides most of them in a Ukrainian winter.

  // Worst chokepoint against the same week last year. The first 15% is normal variation.
  const worstLane = (input.chokepoints?.chokepoints ?? [])
    .filter(c => c.changePercent !== null)
    .sort((a, b) => (a.changePercent as number) - (b.changePercent as number))[0];
  add('Shipping disruption', 15, worstLane ? {
    ratio: (-(worstLane.changePercent as number) - 15) / 65,
    detail: `${worstLane.name} ${(worstLane.changePercent as number) > 0 ? '+' : ''}${worstLane.changePercent}% vs last year`,
  } : null);

  // Worst country. The first 5% is normal variation.
  const worstNet = (input.connectivity?.countries ?? [])
    .map(c => ({ name: c.name, pct: Math.min(c.probing ?? Infinity, c.routing ?? Infinity) }))
    .filter(c => Number.isFinite(c.pct))
    .sort((a, b) => a.pct - b.pct)[0];
  add('Internet outages', 15, worstNet ? {
    ratio: (95 - worstNet.pct) / 45,
    detail: `${worstNet.name} at ${Math.round(worstNet.pct)}% of normal`,
  } : null);

  const total = signals.reduce((n, s) => n + s.max, 0);
  const live = signals.filter(s => s.available);
  const liveMax = live.reduce((n, s) => n + s.max, 0);
  const partial = live.length < signals.length;
  if (liveMax < total * MIN_COVERAGE) return { level: null, score: null, partial, signals };

  const score = Math.round((live.reduce((n, s) => n + s.points, 0) / liveMax) * 100);
  return { level: levelFor(score), score, partial, signals };
}
