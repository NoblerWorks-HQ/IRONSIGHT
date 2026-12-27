import { NextResponse } from 'next/server';
import { fetchWithTimeout } from '@/lib/fetcher';
import { translate } from '@/lib/translate';
import { getConflictFromRequest } from '@/lib/conflicts';
import { parseChannelPage, type ChannelPost } from '@/lib/telegramText';
import type { TelegramData, TelegramPost } from '@/lib/types/api';

export const dynamic = 'force-dynamic';

// Public Telegram channels, read from their preview pages (t.me/s/<channel>):
// one request returns the latest posts. No API key, no bot.
// Channel list is per-conflict (see src/lib/conflicts/*).

const POSTS_PER_CHANNEL = 3;
const MAX_AGE_MS = 7 * 24 * 3_600_000; // a channel that went quiet is not live intel
const SHARE_MS = 45_000; // the map, the panel and every open tab poll this route

interface ChannelFeed {
  ok: boolean;
  posts: ChannelPost[]; // after a failure, the last ones that loaded
}
const feeds = new Map<string, { at: number; feed: Promise<ChannelFeed> }>();

async function requestChannel(channel: string, previous?: Promise<ChannelFeed>): Promise<ChannelFeed> {
  try {
    const res = await fetchWithTimeout(`https://t.me/s/${channel}`, {
      timeout: 10000,
      headers: { 'User-Agent': 'IronSight/1.0' },
    });
    const posts = res.ok ? parseChannelPage(await res.text()) : null;
    if (posts) return { ok: true, posts: posts.slice(0, POSTS_PER_CHANNEL) };
  } catch {
    // reported as unreachable below
  }
  return { ok: false, posts: (await previous)?.posts ?? [] };
}

function getChannel(channel: string): Promise<ChannelFeed> {
  const known = feeds.get(channel);
  if (known && Date.now() - known.at < SHARE_MS) return known.feed;
  const feed = requestChannel(channel, known?.feed);
  feeds.set(channel, { at: Date.now(), feed });
  return feed;
}

export async function GET(req: Request) {
  const { server } = getConflictFromRequest(req);
  const channels = server.telegramChannels;
  const oldest = Date.now() - MAX_AGE_MS;
  const unreachable: string[] = [];

  const perChannel = await Promise.all(channels.map(async (channel): Promise<TelegramPost[]> => {
    const { ok, posts } = await getChannel(channel.name);
    if (!ok) unreachable.push(channel.label);
    return Promise.all(posts.filter(p => Date.parse(p.date) >= oldest).map(async post => {
      const { text, ok: translated } = await translate(post.text, { foreign: !!channel.lang });
      return {
        channel: channel.name,
        channelLabel: channel.label,
        color: channel.color,
        postId: post.id,
        text,
        untranslated: !translated,
        date: post.date,
        url: `https://t.me/${channel.name}/${post.id}`,
      };
    }));
  }));

  const body: TelegramData = {
    posts: perChannel.flat().sort((a, b) => Date.parse(b.date) - Date.parse(a.date)),
    channels: channels.map(c => c.label),
    unreachable,
    updated: new Date().toISOString(),
  };
  return NextResponse.json(body, {
    headers: { 'Cache-Control': 'no-cache, no-store, must-revalidate' },
  });
}
