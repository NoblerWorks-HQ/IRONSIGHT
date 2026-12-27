import { NextResponse } from 'next/server';

import { fetchWithTimeout } from '@/lib/fetcher';
import { translateHebrew, translateCities, CITY_TRANSLATIONS } from '@/lib/hebrew';
import { translate } from '@/lib/translate';
import { getConflictFromRequest } from '@/lib/conflicts';
import { parseUkraineAlerts } from '@/lib/ukraineAlerts';
import type { AlertData, AlertEvent } from '@/lib/types/api';

export const dynamic = 'force-dynamic';

// Sticky alert cache — keep alerts visible for 90 seconds after they clear from the API.
// Cached per conflict so switching theaters doesn't leak stale alerts.
const STICKY_DURATION = 90_000; // 90 seconds
const stickyByConflict: Record<string, (AlertEvent & { lastSeen: number })[]> = {};

// Air-raid alerts. Provider depends on the active conflict:
//  - tzevaadom: Israeli Home Front Command (Pikud HaOref) real-time alerts
//  - ubilling:  Ukrainian oblast air-raid alerts via the free Ubilling API
//  - none:      no public siren feed exists; answers noFeed, never a confirmed CLEAR
// Empty array = no active alerts (which is good)
export async function GET(req: Request) {
  const { key, client, server } = getConflictFromRequest(req);
  const sourceLabel = client.alertSystemName;

  if (server.alertProvider === 'none') {
    const body: AlertData = {
      status: 'CLEAR', activeCount: 0, alerts: [],
      lastChecked: new Date().toISOString(), sourceOk: false, noFeed: true,
    };
    return NextResponse.json(body);
  }

  let stickyAlerts = stickyByConflict[key] || [];

  const { alerts, ok: sourceOk } =
    server.alertProvider === 'ubilling'
      ? await fetchUkraineAlerts(sourceLabel)
      : await fetchTzevaAdomAlerts(sourceLabel);

  // Add new alerts to sticky cache
  const now = Date.now();
  for (const alert of alerts) {
    const exists = stickyAlerts.find(s => s.threatOriginal === alert.threatOriginal && s.locationsOriginal.join() === alert.locationsOriginal.join());
    if (exists) exists.lastSeen = now;
    else stickyAlerts.push({ ...alert, lastSeen: now });
  }

  // Remove alerts 90 seconds after they were last live. Counting from the first
  // sighting made a long alert blink to CLEAR and sound the alarm again.
  stickyAlerts = stickyAlerts.filter(s => now - s.lastSeen < STICKY_DURATION);
  stickyByConflict[key] = stickyAlerts;

  // Mark alerts that are no longer live from the API as clearing
  const allAlerts = stickyAlerts.map(s => ({
    ...s,
    active: alerts.some(a => a.threatOriginal === s.threatOriginal && a.locationsOriginal.join() === s.locationsOriginal.join()),
  }));

  const status = allAlerts.length > 0 ? 'ACTIVE' : 'CLEAR';

  return NextResponse.json({
    status,
    activeCount: allAlerts.length,
    alerts: allAlerts,
    lastChecked: new Date().toISOString(),
    sourceOk,
    source: sourceLabel,
  }, {
    headers: { 'Cache-Control': 'public, s-maxage=5, stale-while-revalidate=3' }, // Check every 5 seconds
  });
}

// ok=false means the provider failed, which must not be shown as "all clear".
interface ProviderResult {
  alerts: AlertEvent[];
  ok: boolean;
}

// --- Provider: Israeli Home Front Command via Tzeva Adom (Hebrew) ---
async function fetchTzevaAdomAlerts(sourceLabel: string): Promise<ProviderResult> {
  const alerts: AlertEvent[] = [];
  let ok = false;
  try {
    const res = await fetchWithTimeout('https://api.tzevaadom.co.il/notifications', {
      timeout: 12000,
      headers: { 'User-Agent': 'IronSight/1.0', 'Accept': 'application/json' },
    });

    if (res.ok) {
      const data = await res.json();
      ok = Array.isArray(data);
      if (Array.isArray(data) && data.length > 0) {
        data.forEach((alert: TzevaAdomAlert, i: number) => {
          const rawThreat = alert.threat || alert.title || 'Alert';
          const rawCities = Array.isArray(alert.cities) ? alert.cities : [alert.data || 'Unknown'];

          let translatedThreat = translateHebrew(rawThreat);
          const translatedLocations = translateCities(rawCities);

          // If the "threat" field is actually a city name (API sometimes puts city in wrong field),
          // move it to locations and use a generic threat label
          if (CITY_TRANSLATIONS[rawThreat]) {
            if (!rawCities.includes(rawThreat)) {
              translatedLocations.push(CITY_TRANSLATIONS[rawThreat]);
            }
            translatedThreat = 'Rocket/Missile Alert';
          }

          alerts.push({
            id: `tzeva-${i}-${Date.now()}`,
            time: alert.date || new Date().toISOString(),
            type: categorizeAlert(rawThreat),
            threat: translatedThreat,
            threatOriginal: rawThreat,
            locations: translatedLocations,
            locationsOriginal: rawCities,
            source: sourceLabel,
            active: true,
          });
        });
      }
    }
  } catch (err) {
    const isTimeout = err instanceof Error && (err.message.includes('Timeout') || (err as NodeJS.ErrnoException).code === 'UND_ERR_CONNECT_TIMEOUT');
    if (!isTimeout) console.error('Tzeva Adom fetch error:', err);
  }

  // Fallback for any Hebrew the dictionary missed
  await Promise.all(alerts.map(async (alert) => {
    const [threat, ...locations] = await Promise.all(
      [alert.threat, ...alert.locations].map(text => translate(text, { urgent: true }))
    );
    alert.threat = threat.text;
    alert.locations = locations.map(l => l.text);
    alert.untranslated = !threat.ok || locations.some(l => !l.ok);
  }));

  return { alerts, ok };
}

// --- Provider: Ukrainian oblast air-raid alerts via the Ubilling API (free, no key) ---
// The API allows 2 requests a second per host, and the map, the panel and every
// open tab poll this route, so they share one answer for a few seconds.
const UA_SHARE_MS = 5_000;
let uaShared: { at: number; result: Promise<ProviderResult> } | null = null;

function fetchUkraineAlerts(sourceLabel: string): Promise<ProviderResult> {
  if (!uaShared || Date.now() - uaShared.at > UA_SHARE_MS) {
    uaShared = { at: Date.now(), result: requestUkraineAlerts(sourceLabel) };
  }
  return uaShared.result;
}

async function requestUkraineAlerts(sourceLabel: string): Promise<ProviderResult> {
  try {
    const res = await fetchWithTimeout('https://ubilling.net.ua/aerialalerts/', {
      timeout: 12000,
      headers: { 'User-Agent': 'IronSight/1.0', 'Accept': 'application/json' },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const regions = parseUkraineAlerts(await res.json());
    if (!regions) throw new Error('data is stale or has an unexpected shape');
    return {
      ok: true,
      alerts: regions.map(r => ({
        id: `ua-${r.name}-${r.since}`,
        time: r.since,
        type: 'ALERT',
        threat: 'Air Raid Alert',
        threatOriginal: `ua-${r.nameOriginal}`,
        locations: [r.name],
        locationsOriginal: [r.nameOriginal],
        source: sourceLabel,
        active: true,
      })),
    };
  } catch (err) {
    console.error('Ukraine alert feed error:', err);
    return { alerts: [], ok: false };
  }
}

interface TzevaAdomAlert {
  date?: string;
  title?: string;
  data?: string;
  threat?: string;
  cities?: string[];
}

function categorizeAlert(threat: string): string {
  const t = threat.toLowerCase();
  if (t.includes('missile') || t.includes('טיל') || t.includes('ballistic')) return 'MISSILE';
  if (t.includes('rocket') || t.includes('רקט')) return 'ROCKET';
  if (t.includes('drone') || t.includes('uav') || t.includes('כטב') || t.includes('hostile aircraft')) return 'DRONE';
  if (t.includes('mortar')) return 'MORTAR';
  if (t.includes('infiltration') || t.includes('חדיר')) return 'INFILTRATION';
  if (t.includes('earthquake') || t.includes('רעידת')) return 'EARTHQUAKE';
  if (t.includes('tsunami')) return 'TSUNAMI';
  if (t.includes('chemical') || t.includes('hazmat')) return 'HAZMAT';
  return 'ALERT';
}
