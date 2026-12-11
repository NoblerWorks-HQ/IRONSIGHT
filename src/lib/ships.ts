import type { StaticShip } from './conflicts/types';
import type { NavalVessel } from './types/api';

// The fleet list is static, so its age is the one thing the reader must see.
// A vessel carries the date of the public report that placed it, or null when
// nobody recorded one. Never substitute the request time.
export function toNavalVessel(ship: StaticShip): NavalVessel {
  const { reportedAt, ...rest } = ship;
  return { ...rest, lastReported: reportedAt ?? null };
}

export const SHIP_STALE_DAYS = 30;

export function shipReportAge(lastReported: string | null, now: Date = new Date()): { label: string; stale: boolean } {
  if (!lastReported) return { label: 'date unknown', stale: true };
  const then = Date.parse(`${lastReported}T00:00:00Z`);
  if (Number.isNaN(then)) return { label: 'date unknown', stale: true };
  const label = new Date(then).toLocaleDateString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC',
  });
  return { label: `as of ${label}`, stale: now.getTime() - then > SHIP_STALE_DAYS * 86_400_000 };
}
