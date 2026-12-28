import { NextResponse } from 'next/server';
import { fetchWithTimeout, parseXML, getTextContent } from '@/lib/fetcher';
import { getConflictFromRequest } from '@/lib/conflicts';
import { stripPhrases } from '@/lib/headlines';
import type { StrikeEvent } from '@/lib/types/api';

export const dynamic = 'force-dynamic';

// Strike tracker using Google News RSS
export async function GET(req: Request) {
  const { client, server } = getConflictFromRequest(req);
  const strikes: StrikeEvent[] = [];

  const queries = server.strikeQueries;

  for (const q of queries) {
    try {
      const url = `https://news.google.com/rss/search?q=${q}&hl=en-US&gl=US&ceid=US:en`;
      const res = await fetchWithTimeout(url, { timeout: 8000 });
      if (!res.ok) continue;

      const text = await res.text();
      const doc = parseXML(text);
      const items = doc.getElementsByTagName('item');

      for (let i = 0; i < Math.min(items.length, 15); i++) {
        const item = items[i];
        let title = getTextContent(item, 'title');
        const pubDate = getTextContent(item, 'pubDate');
        const link = getTextContent(item, 'link');

        const dashIdx = title.lastIndexOf(' - ');
        const source = dashIdx > 0 ? title.substring(dashIdx + 3) : '';
        if (dashIdx > 0) title = title.substring(0, dashIdx);

        const t = title.toLowerCase();
        if (server.strikeAbout && !server.strikeAbout.test(t)) continue;
        const claim = stripPhrases(t, client.headlineNoise);
        let category = 'REPORT';
        let severity: 'low' | 'medium' | 'high' | 'critical' = 'low';

        // With attackWords set, naming a weapon is not enough: "rocket launchers
        // seen near Havana" stays a plain report.
        if (client.attackWords && !client.attackWords.test(claim)) {
          category = 'REPORT';
        } else if (claim.match(/intercept|iron dome|shoot down|arrow|david.s sling/)) {
          category = 'INTERCEPTION'; severity = 'high';
        } else if (claim.match(/missile|ballistic/)) {
          category = 'MISSILE'; severity = 'critical';
        } else if (claim.match(/drone|uav|shahed/)) {
          category = 'DRONE'; severity = 'high';
        } else if (claim.match(/airstrike|air strike|bombing|bomb/)) {
          category = 'AIRSTRIKE'; severity = 'critical';
        } else if (claim.match(/rocket/)) {
          category = 'ROCKET'; severity = 'high';
        } else if (claim.match(/strike|attack/) || client.attackWords) {
          category = 'STRIKE'; severity = 'medium';
        }

        let country = server.defaultCountry;
        for (const rule of server.countryAttribution) {
          if (rule.match.some(m => t.includes(m))) { country = rule.country; break; }
        }

        strikes.push({
          id: `strike-${strikes.length}-${Date.now()}`,
          date: pubDate || new Date().toISOString(),
          category, severity, title, source, url: link, country,
        });
      }
    } catch { continue; }
  }

  // Deduplicate
  const seen = new Set<string>();
  const deduped = strikes.filter(s => {
    const key = s.title.toLowerCase().substring(0, 50);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  deduped.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  return NextResponse.json(deduped.slice(0, 25), {
    headers: { 'Cache-Control': 'no-cache, no-store, must-revalidate' },
  });
}

