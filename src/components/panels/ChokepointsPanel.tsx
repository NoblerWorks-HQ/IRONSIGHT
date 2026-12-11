'use client';

import { useConflictFeed } from '@/lib/hooks';
import type { ChokepointData } from '@/lib/types/api';

function changeColor(change: number | null): string {
  if (change === null) return 'var(--text-secondary)';
  if (change <= -50) return 'var(--red)';
  if (change <= -15) return 'var(--amber)';
  return 'var(--green)';
}

const shortDate = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });

export default function ChokepointsPanel() {
  const { data, loading, error } = useConflictFeed<ChokepointData>('/api/chokepoints', 3600000);

  return (
    <div className="panel h-full flex flex-col">
      <div className="panel-header">
        <span className="status-dot" style={{ background: 'var(--blue)' }} />
        SHIPPING LANES
        <span className="ml-auto text-[9px] text-(--text-secondary) font-normal normal-case tracking-normal">
          IMF PortWatch
        </span>
      </div>
      <div className="flex-1 overflow-y-auto">
        {loading ? (
          <div className="space-y-2 p-3">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="loading-shimmer h-10 rounded-sm" />
            ))}
          </div>
        ) : !data?.chokepoints ? (
          <div className="p-4 text-center text-(--text-secondary) text-xs">
            {error ? 'PortWatch unavailable' : 'No data'}
          </div>
        ) : (
          <>
            {data.chokepoints.map(c => (
              <div key={c.id} className="data-row">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-medium">{c.name}</span>
                  <span className="text-sm font-bold" style={{ color: changeColor(c.changePercent) }}>
                    {c.changePercent === null ? 'n/a' : `${c.changePercent > 0 ? '+' : ''}${c.changePercent}%`}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[9px] text-(--text-secondary)">
                  <span>
                    {c.dailyAvg}/day{c.yearAgoAvg !== null ? `, was ${c.yearAgoAvg}` : ''}
                  </span>
                  <span>to {shortDate(c.latestDate)}</span>
                </div>
              </div>
            ))}
            <p className="px-3 py-1.5 text-[8px] leading-tight text-(--text-secondary)">
              7-day average vs the same week last year. AIS only: ships running dark are not counted.
            </p>
          </>
        )}
      </div>
    </div>
  );
}
