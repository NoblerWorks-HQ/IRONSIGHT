import { NextResponse } from 'next/server';

import { getConflictFromRequest } from '@/lib/conflicts';
import { toNavalVessel } from '@/lib/ships';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const { server } = getConflictFromRequest(req);
  try {
    // Curated known naval positions from public OSINT / Navy reports.
    // No live AIS feed — warships routinely disable AIS in conflict zones.
    const ships = server.ships.map(toNavalVessel);
    const regions = server.shipRegions.map(name => ({ name }));

    return NextResponse.json({
      regions,
      totalTracked: ships.length,
      ships,
      source: 'OSINT / Public Naval Reports',
      updated: new Date().toISOString(),
      note: 'Positions approximate - see lastReported on each vessel (null = date unknown)',
    }, {
      headers: { 'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=120' },
    });
  } catch (err) {
    console.error('Naval tracking error:', err);
    return NextResponse.json({ totalTracked: 0, ships: [], updated: new Date().toISOString() }, { status: 200 });
  }
}

