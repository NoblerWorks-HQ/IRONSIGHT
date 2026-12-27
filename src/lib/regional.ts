import type { RegionalLevel } from './types/api';

// Level of one country from its headlines. null = the news search did not answer,
// which is "NO DATA" and must never read as CLEAR.
export function regionalLevel(events: { severity: string; hoursAgo: number }[] | null): RegionalLevel {
  if (events === null) return 'NO DATA';
  // Only the last 12 hours raise the level; older headlines still count as monitoring.
  const recent = events.filter(e => e.hoursAgo < 12);
  if (recent.some(e => e.severity === 'critical')) return 'CRITICAL';
  if (recent.some(e => e.severity === 'high')) return 'ALERT';
  return events.length > 0 ? 'MONITORING' : 'CLEAR';
}

// Most active first. NO DATA goes above CLEAR so that a gap is not overlooked.
const ORDER: RegionalLevel[] = ['CRITICAL', 'ALERT', 'MONITORING', 'NO DATA', 'CLEAR'];
export const byLevel = (a: { level: RegionalLevel }, b: { level: RegionalLevel }): number =>
  ORDER.indexOf(a.level) - ORDER.indexOf(b.level);
