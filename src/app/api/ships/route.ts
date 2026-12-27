import { NextResponse } from 'next/server';

import { getConflictFromRequest } from '@/lib/conflicts';
import { fleetChanges, mergeFleet } from '@/lib/fleet';
import { toNavalVessel } from '@/lib/ships';
import { getFleetReports } from '@/lib/usni';
import type { NavalData } from '@/lib/types/api';

export const dynamic = 'force-dynamic';

// Public reports only, never live AIS: warships switch it off in conflict zones.
// The list in the theater config is laid under the newest weekly USNI report.
export async function GET(req: Request) {
  const { server } = getConflictFromRequest(req);
  const { ok, reports: [current, previous] } = await getFleetReports();
  const ships = mergeFleet(server.ships, current ?? null, server.fleetAreas).map(toNavalVessel);

  const body: NavalData = {
    totalTracked: ships.length,
    ships,
    tracker: current ? { date: current.date, url: current.url } : null,
    trackerOk: ok && !!current,
    changes: current && previous ? fleetChanges(current, previous, server.fleetAreas) : [],
    updated: new Date().toISOString(),
    note: 'Positions approximate - see lastReported on each vessel (null = date unknown)',
  };
  return NextResponse.json(body, {
    headers: { 'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=120' },
  });
}
