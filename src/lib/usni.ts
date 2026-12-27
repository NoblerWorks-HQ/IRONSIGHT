import { fetchWithTimeout, getTextContent, parseXML } from './fetcher';
import { parseFleetReport, type FleetReport } from './fleet';

const FEED = 'https://news.usni.org/feed';
const CACHE_MS = 60 * 60_000;
const RETRY_MS = 5 * 60_000;

export interface FleetReports {
  ok: boolean; // false = the last request failed; `reports` may still hold older ones
  reports: FleetReport[]; // newest first
}
let cache: { at: number; result: Promise<FleetReports> } | null = null;

async function request(previous: FleetReport[]): Promise<FleetReports> {
  try {
    const res = await fetchWithTimeout(FEED, { timeout: 15000, headers: { 'User-Agent': 'IronSight/1.0' } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const items = parseXML(await res.text()).getElementsByTagName('item');
    const found: FleetReport[] = [];
    let titles = 0;
    for (let i = 0; i < items.length; i++) {
      const title = getTextContent(items[i], 'title');
      if (!title.includes('Fleet and Marine Tracker')) continue;
      titles++;
      const report = parseFleetReport(title, getTextContent(items[i], 'link').trim(), getTextContent(items[i], 'content:encoded'));
      if (report) found.push(report);
    }
    if (titles > 0 && found.length === 0) throw new Error('tracker layout not recognised');
    // The feed only goes back about two weeks: keep a report that has left it.
    const all = new Map([...previous, ...found].map(r => [r.date, r]));
    return { ok: true, reports: [...all.values()].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 4) };
  } catch (err) {
    console.error('USNI fleet tracker error:', err instanceof Error ? err.message : err);
    return { ok: false, reports: previous };
  }
}

export async function getFleetReports(): Promise<FleetReports> {
  const last = await cache?.result;
  if (cache && last && Date.now() - cache.at < (last.ok ? CACHE_MS : RETRY_MS)) return last;
  const result = request(last?.reports ?? []);
  cache = { at: Date.now(), result };
  return result;
}
