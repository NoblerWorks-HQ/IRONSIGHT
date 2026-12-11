import { NextResponse } from 'next/server';

import { isoDay, summarizeChokepoint, YEAR_AGO_DAYS, type TransitRow } from '@/lib/chokepoints';
import { getConflictFromRequest } from '@/lib/conflicts';
import { fetchWithTimeout } from '@/lib/fetcher';
import type { ChokepointData, ChokepointTraffic } from '@/lib/types/api';

export const dynamic = 'force-dynamic';

// IMF PortWatch daily chokepoint transits (free, no key). Published with a lag
// of several days, so one upstream request an hour per theater is plenty.
const LAYER = 'https://services9.arcgis.com/weJ1QsnbMYJlCHdG/arcgis/rest/services/Daily_Chokepoints_Data/FeatureServer/0/query';
const CACHE_MS = 60 * 60_000;
const DAY = 86_400_000;
const LOOKBACK_DAYS = 30;

const cache = new Map<string, { at: number; data: ChokepointData }>();

export async function GET(req: Request) {
  const { key, server } = getConflictFromRequest(req);
  const now = Date.now();
  const hit = cache.get(key);
  if (hit && now - hit.at < CACHE_MS) return NextResponse.json(hit.data);

  try {
    const from = isoDay(now - LOOKBACK_DAYS * DAY);
    const baseFrom = isoDay(now - (LOOKBACK_DAYS + YEAR_AGO_DAYS + 7) * DAY);
    const baseTo = isoDay(now - YEAR_AGO_DAYS * DAY);
    const ids = server.chokepoints.map(c => `'${c.id}'`).join(',');
    const params = new URLSearchParams({
      where: `portid IN (${ids}) AND (date >= DATE '${from}' OR date BETWEEN DATE '${baseFrom}' AND DATE '${baseTo}')`,
      outFields: 'date,portid,n_total,n_tanker',
      f: 'json',
    });
    const res = await fetchWithTimeout(`${LAYER}?${params}`, { timeout: 15000 });
    if (!res.ok) throw new Error(`PortWatch HTTP ${res.status}`);
    // ArcGIS reports query errors with HTTP 200 and an `error` object.
    const body: { features?: { attributes: TransitRow }[]; error?: { message?: string } } = await res.json();
    if (!Array.isArray(body.features)) throw new Error(`PortWatch: ${body.error?.message || 'no features'}`);

    const rows = body.features.map(f => f.attributes);
    const chokepoints = server.chokepoints
      .map(c => summarizeChokepoint(c.id, c.name, rows))
      .filter((c): c is ChokepointTraffic => c !== null);
    if (chokepoints.length === 0) throw new Error('PortWatch returned no transit rows');

    const data: ChokepointData = { chokepoints, source: 'IMF PortWatch', updated: new Date(now).toISOString() };
    cache.set(key, { at: now, data });
    return NextResponse.json(data);
  } catch (err) {
    console.error('Chokepoint fetch error:', err);
    // Every row carries its own date, so the last good copy is still honest.
    if (hit) return NextResponse.json(hit.data);
    return NextResponse.json({ error: 'PortWatch unavailable' }, { status: 502 });
  }
}
