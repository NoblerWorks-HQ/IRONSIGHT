'use client';

import { useConflictFeed } from '@/lib/hooks';
import type { ConnectivityData, ConnectivityStatus } from '@/lib/types/api';

const STATUS_COLORS: Record<ConnectivityStatus, string> = {
  NORMAL: 'var(--green)',
  DEGRADED: 'var(--amber)',
  OUTAGE: 'var(--orange)',
  BLACKOUT: 'var(--red)',
  UNKNOWN: 'var(--text-secondary)',
};

const pct = (v: number | null) => (v === null ? '--' : `${Math.round(v)}%`);

export default function ConnectivityPanel() {
  const { data, loading, error } = useConflictFeed<ConnectivityData>('/api/connectivity', 600000);
  // The last good reading stays in `data` after a failed poll; say it is old.
  const stale = !!error && !!data?.countries;

  return (
    <div className="panel h-full flex flex-col">
      <div className="panel-header">
        <span className="status-dot" style={{ background: 'var(--blue)' }} />
        INTERNET STATUS
        <span
          className="ml-auto text-[9px] font-normal normal-case tracking-normal"
          style={{ color: stale ? 'var(--amber)' : 'var(--text-secondary)' }}
        >
          {stale ? 'feed down, last known' : 'IODA'}
        </span>
      </div>
      <div className="flex-1 overflow-y-auto">
        {loading ? (
          <div className="space-y-2 p-3">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="loading-shimmer h-8 rounded-sm" />
            ))}
          </div>
        ) : !data?.countries ? (
          <div className="p-4 text-center text-(--text-secondary) text-xs">
            {error ? 'IODA unavailable' : 'No data'}
          </div>
        ) : (
          <>
            {data.countries.map(c => (
              <div key={c.code} className="data-row">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-medium">{c.flag} {c.name}</span>
                  <span className="text-[9px] font-bold" style={{ color: STATUS_COLORS[c.status] }}>{c.status}</span>
                </div>
                <div className="text-[9px] text-(--text-secondary)">
                  hosts {pct(c.probing)} | routes {pct(c.routing)}
                </div>
              </div>
            ))}
            <p className="px-3 py-1.5 text-[8px] leading-tight text-(--text-secondary)">
              Share of the 7-day median. A shutdown longer than a few days becomes the baseline.
            </p>
          </>
        )}
      </div>
    </div>
  );
}
