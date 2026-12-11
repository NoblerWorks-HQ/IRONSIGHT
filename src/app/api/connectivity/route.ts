import { NextResponse } from 'next/server';

import { getConflictFromRequest } from '@/lib/conflicts';
import { summarizeCountry, type IodaSeries } from '@/lib/connectivity';
import { fetchWithTimeout } from '@/lib/fetcher';
import type { ConnectivityData } from '@/lib/types/api';

export const dynamic = 'force-dynamic';

// IODA (Georgia Tech): active probing and BGP reachability per country (free, no key).
const IODA = 'https://api.ioda.inetintel.cc.gatech.edu/v2/signals/raw/country';
const CACHE_MS = 10 * 60_000;
const WEEK_SECONDS = 7 * 86_400;

const cache = new Map<string, { at: number; data: ConnectivityData }>();

async function fetchSignal(codes: string, datasource: string, now: number): Promise<IodaSeries[]> {
  const res = await fetchWithTimeout(
    `${IODA}/${codes}?from=${now - WEEK_SECONDS}&until=${now}&datasource=${datasource}`,
    { timeout: 20000, headers: { 'User-Agent': 'IronSight/1.0', 'Accept': 'application/json' } },
  );
  if (!res.ok) throw new Error(`IODA HTTP ${res.status}`);
  const body: { data?: IodaSeries[][] } = await res.json();
  if (!Array.isArray(body.data)) throw new Error('IODA returned no data');
  return body.data.flat();
}

export async function GET(req: Request) {
  const { key, server } = getConflictFromRequest(req);
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < CACHE_MS) return NextResponse.json(hit.data);

  const now = Math.floor(Date.now() / 1000);
  const codes = server.connectivityCountries.map(c => c.code).join(',');
  const results = await Promise.allSettled([
    fetchSignal(codes, 'ping-slash24', now),
    fetchSignal(codes, 'bgp', now),
  ]);
  const series = results.flatMap(r => (r.status === 'fulfilled' ? r.value : []));
  const countries = server.connectivityCountries.map(c => summarizeCountry(c, series, now));

  if (countries.every(c => c.status === 'UNKNOWN')) {
    console.error('IODA fetch error:', results.map(r => (r.status === 'rejected' ? String(r.reason) : 'no usable readings')));
    // No stale fallback: "reachable now" from an old reading would be wrong.
    return NextResponse.json({ error: 'IODA unavailable' }, { status: 502 });
  }

  const data: ConnectivityData = { countries, source: 'IODA, Georgia Tech', updated: new Date().toISOString() };
  // Do not pin a half answer for ten minutes.
  if (results.every(r => r.status === 'fulfilled')) cache.set(key, { at: Date.now(), data });
  return NextResponse.json(data);
}
