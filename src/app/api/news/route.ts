import { NextResponse } from 'next/server';
import { fetchWithTimeout, parseXML, getTextContent } from '@/lib/fetcher';
import { isHebrew } from '@/lib/hebrew';
import { translate } from '@/lib/translate';
import { getConflictFromRequest } from '@/lib/conflicts';
import type { NewsItem } from '@/types';

export const dynamic = 'force-dynamic';

export const revalidate = 0;

async function fetchRSS(feedUrl: string, source: string): Promise<NewsItem[]> {
  try {
    const res = await fetchWithTimeout(feedUrl, {
      timeout: 8000,
      headers: {
        'User-Agent': 'IronSight/1.0 RSS Reader',
        'Accept': 'application/rss+xml, application/xml, text/xml, */*',
      },
      redirect: 'follow',
    });
    if (!res.ok) return [];
    const text = await res.text();

    // Skip if response is HTML (not RSS)
    if (text.trimStart().startsWith('<!DOCTYPE') || text.trimStart().startsWith('<html')) return [];

    const doc = parseXML(text);
    const items = doc.getElementsByTagName('item');

    // Also check for Atom feeds
    const entries = doc.getElementsByTagName('entry');
    const elements = items.length > 0 ? items : entries;

    const results: NewsItem[] = [];

    for (let i = 0; i < Math.min(elements.length, 15); i++) {
      const item = elements[i];

      let title = getTextContent(item, 'title');
      let link = getTextContent(item, 'link');
      const pubDate = getTextContent(item, 'pubDate') || getTextContent(item, 'published') || getTextContent(item, 'updated');

      // For Atom feeds, link is in href attribute
      if (!link) {
        const linkEl = item.getElementsByTagName('link')[0];
        if (linkEl) link = linkEl.getAttribute('href') || '';
      }

      if (!title) continue;

      // Dedupe Google News titles that include " - Source" suffix
      if (source === 'Google News') {
        const dashIdx = title.lastIndexOf(' - ');
        if (dashIdx > 0) {
          title = title.substring(0, dashIdx);
        }
      }

      results.push({
        title,
        link,
        source,
        pubDate,
        category: getTextContent(item, 'category') || undefined,
      });
    }
    return results;
  } catch {
    return [];
  }
}

export async function GET(req: Request) {
  const { server } = getConflictFromRequest(req);
  const feeds = server.newsFeeds;
  const relevanceKeywords = server.newsRelevanceKeywords;
  const unfilteredSources = new Set(feeds.filter(f => f.unfiltered).map(f => f.name));

  // Drop obvious sports/entertainment noise from broad wires (e.g. "IOC lifts
  // Russia suspension" mentions a belligerent but isn't conflict news).
  const NOISE = /world.?cup|\bfifa\b|\bioc\b|olympic|premier.?league|champions.?league|super.?bowl|\bnba\b|\bnfl\b|\bnhl\b|\bmlb\b|grammy|oscar|\bemmy|box.?office|celebrity|eurovision/i;

  const isRelevant = (item: NewsItem): boolean => {
    if (NOISE.test(item.title)) return false; // hard exclude — sports/entertainment is never conflict news
    if (unfilteredSources.has(item.source)) return true;
    return relevanceKeywords.test(item.title) || relevanceKeywords.test(item.category || '');
  };

  const results = await Promise.allSettled(
    feeds.map(feed => fetchRSS(feed.url, feed.name))
  );

  const allNews: NewsItem[] = results
    .filter((r): r is PromiseFulfilledResult<NewsItem[]> => r.status === 'fulfilled')
    .flatMap(r => r.value)
    .filter(isRelevant);

  // Translate Hebrew titles, and every title of a feed marked as foreign, to English
  const foreignSources = new Set(feeds.filter(f => f.lang).map(f => f.name));
  await Promise.all(allNews.filter(item => foreignSources.has(item.source) || isHebrew(item.title)).map(async item => {
    const { text, ok } = await translate(item.title, { foreign: foreignSources.has(item.source) });
    item.title = text;
    item.untranslated = !ok;
  }));

  // Deduplicate by title similarity (exact match after lowercasing)
  const seen = new Set<string>();
  const deduped = allNews.filter(item => {
    const key = item.title.toLowerCase().trim().substring(0, 60);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  // Sort by closest to now first (handles RSS feeds with future timestamps)
  const now = Date.now();
  deduped.sort((a, b) => {
    const distA = Math.abs(now - new Date(a.pubDate || 0).getTime());
    const distB = Math.abs(now - new Date(b.pubDate || 0).getTime());
    return distA - distB;
  });

  return NextResponse.json(deduped.slice(0, 100), {
    headers: { 'Cache-Control': 'no-cache, no-store, must-revalidate' },
  });
}
