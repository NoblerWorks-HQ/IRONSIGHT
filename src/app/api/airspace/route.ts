import { NextResponse } from 'next/server';

import { parseRestrictions, type FaaTfr } from '@/lib/airspace';
import { getConflictFromRequest } from '@/lib/conflicts';
import { fetchWithTimeout } from '@/lib/fetcher';
import type { AirspaceData } from '@/lib/types/api';

export const dynamic = 'force-dynamic';

const LIST = 'https://tfr.faa.gov/tfrapi/exportTfrList';
const CACHE_MS = 10 * 60_000;
let cache: { at: number; list: FaaTfr[] } | null = null;

export async function GET(req: Request) {
  const { airspaceFacilities, airspaceAbout } = getConflictFromRequest(req).server;
  if (!airspaceFacilities) return NextResponse.json({ error: 'No airspace source for this theater' }, { status: 404 });
  try {
    if (!cache || Date.now() - cache.at > CACHE_MS) {
      const res = await fetchWithTimeout(LIST, { timeout: 15000, headers: { 'User-Agent': 'IronSight/1.0' } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const list: FaaTfr[] = await res.json();
      // The country always has standing restrictions, so an empty list is a fault.
      if (!Array.isArray(list) || list.length === 0) throw new Error('empty list');
      cache = { at: Date.now(), list };
    }
    const data: AirspaceData = {
      restrictions: parseRestrictions(cache.list, airspaceFacilities, airspaceAbout),
      source: 'FAA temporary flight restrictions',
      updated: new Date(cache.at).toISOString(),
    };
    return NextResponse.json(data);
  } catch (err) {
    console.error('FAA restrictions error:', err instanceof Error ? err.message : err);
    return NextResponse.json({ error: 'FAA list unavailable' }, { status: 502 });
  }
}
