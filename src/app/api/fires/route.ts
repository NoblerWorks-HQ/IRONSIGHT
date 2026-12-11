import { NextResponse } from 'next/server';

import { getConflictFromRequest, type BBox } from '@/lib/conflicts';
import { fetchWithTimeout } from '@/lib/fetcher';
import { newHeat, parseFirms, type Detection } from '@/lib/fires';

export const dynamic = 'force-dynamic';

// NASA FIRMS (Fire Information for Resource Management System), free, no key.
// One satellite at a time: the same fire seen by two would be counted twice.
// Suomi-NPP was the source until its file went header-only (seen 2026-12-10),
// which the panel showed as "no anomalies". The planet always has fires, so a
// file with no rows is an outage and moves on to the next satellite.
const BASE = 'https://firms.modaps.eosdis.nasa.gov/data/active_fire';
const SATELLITES = [
  'noaa-20-viirs-c2/csv/J1_VIIRS_C2_Global',
  'noaa-21-viirs-c2/csv/J2_VIIRS_C2_Global',
];
const MAX_EVENTS = 100;
// The week file is about 30 MB and only its older days matter, so refresh it rarely.
const WEEK_CACHE_MS = 6 * 3_600_000;
const WEEK_RETRY_MS = 10 * 60_000;

async function fetchCsv(path: string, timeout: number): Promise<string> {
  const res = await fetchWithTimeout(`${BASE}/${path}`, { timeout });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const text = await res.text();
  if (text.trim().split('\n', 2).length < 2) throw new Error('no rows');
  return text;
}

async function fetchDay(bbox: BBox): Promise<{ satellite: string; recent: Detection[] }> {
  for (const satellite of SATELLITES) {
    try {
      return { satellite, recent: parseFirms(await fetchCsv(`${satellite}_24h.csv`, 30000), bbox) };
    } catch (err) {
      console.error(`FIRMS ${satellite} failed:`, err);
    }
  }
  throw new Error('No FIRMS satellite file available');
}

// Keyed by satellite and theater. Holds the promise, so requests that arrive
// together share one download. Resolves to null when the file is unavailable.
const weekCache = new Map<string, { expires: number; rows: Promise<Detection[] | null> }>();

function fetchWeek(satellite: string, theater: string, bbox: BBox): Promise<Detection[] | null> {
  const key = `${satellite}|${theater}`;
  const hit = weekCache.get(key);
  if (hit && Date.now() < hit.expires) return hit.rows;
  const entry = {
    expires: Date.now() + WEEK_CACHE_MS,
    rows: fetchCsv(`${satellite}_7d.csv`, 60000).then(
      text => parseFirms(text, bbox),
      (err): null => {
        console.error(`FIRMS ${satellite} week file failed:`, err);
        entry.expires = Date.now() + WEEK_RETRY_MS;
        return null;
      },
    ),
  };
  weekCache.set(key, entry);
  return entry.rows;
}

function intensityOf({ frp, brightness }: Detection): 'low' | 'medium' | 'high' | 'extreme' {
  if (frp > 100) return 'extreme';
  if (frp > 50 || brightness > 350) return 'high';
  if (frp > 20 || brightness > 320) return 'medium';
  return 'low';
}

export async function GET(req: Request) {
  const { key, server } = getConflictFromRequest(req);
  const bbox = server.firesBBox;
  try {
    const { satellite, recent } = await fetchDay(bbox);
    const week = await fetchWeek(satellite, key, bbox);
    const fresh = week ? newHeat(recent, week) : null;

    const all = recent.map(d => ({ ...d, intensity: intensityOf(d), newHeat: fresh?.has(d) ?? false }));
    // New heat first: it is rarely among the strongest, so it would fall off the list.
    all.sort((a, b) => Number(b.newHeat) - Number(a.newHeat) || b.frp - a.frp);

    return NextResponse.json({
      total: all.length,
      highIntensity: all.filter(e => e.intensity === 'high' || e.intensity === 'extreme').length,
      newHeat: fresh ? fresh.size : null, // null = no week of history to compare with
      events: all.slice(0, MAX_EVENTS),
      source: 'NASA FIRMS VIIRS',
      updated: new Date().toISOString(),
    }, {
      headers: { 'Cache-Control': 'public, s-maxage=600, stale-while-revalidate=300' },
    });
  } catch (err) {
    console.error('FIRMS fetch error:', err);
    return NextResponse.json({
      total: 0,
      highIntensity: 0,
      newHeat: null,
      events: [],
      source: 'NASA FIRMS VIIRS',
      error: 'Failed to fetch satellite data',
    }, { status: 200 });
  }
}
