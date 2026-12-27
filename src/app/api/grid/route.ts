import { NextResponse } from 'next/server';

import { getConflictFromRequest } from '@/lib/conflicts';
import { fetchWithTimeout } from '@/lib/fetcher';
import { summarizeGrid } from '@/lib/grid';
import { parseChannelPage } from '@/lib/telegramText';
import type { GridData } from '@/lib/types/api';

export const dynamic = 'force-dynamic';

const CACHE_MS = 15 * 60_000;
const cache = new Map<string, { at: number; data: GridData }>();

// "MW" finds the daily report, "SEN" (the national grid) finds news of a collapse.
async function search(channel: string, term: string) {
  const res = await fetchWithTimeout(`https://t.me/s/${channel}?q=${term}`, {
    timeout: 10000, headers: { 'User-Agent': 'IronSight/1.0' },
  });
  const posts = res.ok ? parseChannelPage(await res.text()) : null;
  if (!posts) throw new Error(`t.me/${channel}?q=${term}: HTTP ${res.status}, no posts`);
  return posts;
}

export async function GET(req: Request) {
  const { gridChannel } = getConflictFromRequest(req).server;
  if (!gridChannel) return NextResponse.json({ error: 'No grid source for this theater' }, { status: 404 });
  const hit = cache.get(gridChannel);
  if (hit && Date.now() - hit.at < CACHE_MS) return NextResponse.json(hit.data);
  try {
    const posts = (await Promise.all(['MW', 'SEN'].map(t => search(gridChannel, t)))).flat();
    const data: GridData = { ...summarizeGrid(posts, gridChannel, Date.now()), updated: new Date().toISOString() };
    cache.set(gridChannel, { at: Date.now(), data });
    return NextResponse.json(data);
  } catch (err) {
    console.error('Grid report error:', err instanceof Error ? err.message : err);
    return NextResponse.json({ error: 'Grid report unavailable' }, { status: 502 });
  }
}
