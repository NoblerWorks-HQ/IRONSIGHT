import { NextResponse } from 'next/server';

import { getConflictFromRequest } from '@/lib/conflicts';
import { isPullOut } from '@/lib/diplomacy';
import { fetchWithTimeout, getTextContent, parseXML } from '@/lib/fetcher';
import type { DiplomacyData } from '@/lib/types/api';

export const dynamic = 'force-dynamic';

const CACHE_MS = 10 * 60_000;
const WEEK_MS = 7 * 86_400_000;
const cache = new Map<string, { at: number; data: DiplomacyData }>();

// Headlines that say an embassy is closing or its staff is leaving.
export async function GET(req: Request) {
  const { key, server } = getConflictFromRequest(req);
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < CACHE_MS) return NextResponse.json(hit.data);
  try {
    const res = await fetchWithTimeout(
      `https://news.google.com/rss/search?q=${server.diplomacyQuery}&hl=en-US&gl=US&ceid=US:en`, { timeout: 10000 });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const doc = parseXML(await res.text());
    if (doc.getElementsByTagName('channel').length === 0) throw new Error('not an RSS feed');
    const seen = new Set<string>();
    const headlines: DiplomacyData['headlines'] = [];
    for (const item of Array.from(doc.getElementsByTagName('item'))) {
      const full = getTextContent(item, 'title');
      const dash = full.lastIndexOf(' - ');
      const title = dash > 0 ? full.slice(0, dash) : full;
      const at = Date.parse(getTextContent(item, 'pubDate'));
      const id = title.toLowerCase().slice(0, 50);
      if (!isPullOut(title, server.diplomacyAbout) || !(Date.now() - at < WEEK_MS) || seen.has(id)) continue;
      seen.add(id);
      headlines.push({ title, source: dash > 0 ? full.slice(dash + 3) : '', url: getTextContent(item, 'link'), time: new Date(at).toISOString() });
    }
    headlines.sort((a, b) => b.time.localeCompare(a.time));
    const data: DiplomacyData = { headlines, updated: new Date().toISOString() };
    cache.set(key, { at: Date.now(), data });
    return NextResponse.json(data);
  } catch (err) {
    console.error('Diplomacy news error:', err instanceof Error ? err.message : err);
    return NextResponse.json({ error: 'News search unavailable' }, { status: 502 });
  }
}
