'use client';

import { useConflictFeed, timeAgo } from '@/lib/hooks';
import type { TelegramData } from '@/lib/types/api';
import { withAlpha } from '@/lib/color';

export default function TelegramPanel() {
  const { data, loading, lastUpdated } = useConflictFeed<TelegramData>('/api/telegram', 60000);
  const active = new Set(data?.posts.map(p => p.channel)).size;
  const unreachable = data?.unreachable ?? [];
  const untranslated = data?.posts.filter(p => p.untranslated).length ?? 0;

  return (
    <div className="panel h-full flex flex-col">
      <div className="panel-header">
        <span className="status-dot" style={{ background: 'var(--accent)' }} />
        TELEGRAM OSINT (UNVERIFIED)
        <span className="ml-auto text-[9px] text-(--text-secondary) font-normal normal-case tracking-normal">
          {untranslated > 0 && (
            <span className="text-(--amber)" title="The translation service is off, refusing requests or not answering. These items show their original text.">
              {untranslated} not translated ·{' '}
            </span>
          )}
          {unreachable.length > 0 && (
            <span className="text-(--amber)" title={unreachable.join(', ')}>
              {unreachable.length} unreachable ·{' '}
            </span>
          )}
          {data?.posts.length || 0} posts // <span title="Channels with a post in the last 7 days">{active} of {data?.channels.length || 0} channels</span>{lastUpdated ? ` // ${new Date(lastUpdated).toLocaleTimeString()}` : ''}
        </span>
      </div>
      <div className="flex-1 overflow-y-auto">
        {loading ? (
          <div className="space-y-2 p-3">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="loading-shimmer h-16 rounded-sm" />
            ))}
          </div>
        ) : data?.posts.length === 0 ? (
          <div className="p-4 text-center text-(--text-secondary) text-xs">
            {unreachable.length > 0 ? 'Telegram is not answering' : 'No Telegram posts in the last 7 days'}
          </div>
        ) : (
          data?.posts.map((post) => (
            <a
              key={`${post.channel}-${post.postId}`}
              href={post.url}
              target="_blank"
              rel="noopener noreferrer"
              className="block data-row hover:bg-[rgba(var(--accent-rgb),0.05)]! cursor-pointer"
            >
              <div className="flex items-center gap-2 mb-0.5">
                <span
                  className="text-[9px] font-bold px-1.5 py-0.5 rounded-sm shrink-0"
                  style={{
                    color: post.color,
                    backgroundColor: withAlpha(post.color, '15'),
                    border: `1px solid ${withAlpha(post.color, '30')}`,
                  }}
                >
                  {post.channelLabel}
                </span>
                <span className="text-[9px] text-(--text-secondary) ml-auto shrink-0">
                  {timeAgo(post.date)}
                </span>
              </div>
              <p className="text-[11px] leading-snug text-(--text-primary) line-clamp-3">
                {post.text}
              </p>
            </a>
          ))
        )}
      </div>
    </div>
  );
}
