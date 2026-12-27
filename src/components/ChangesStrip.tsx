'use client';

import { useConflict } from '@/lib/conflicts/context';
import { useConflictFeed, useLatestFeed, useTick } from '@/lib/hooks';
import { buildChanges, type Change } from '@/lib/changes';
import type { AirspaceData, ConnectivityData, DiplomacyData, GridData, NavalData, StrikeEvent } from '@/lib/types/api';

const MINUTE = 60_000;
const ICONS: Record<Change['kind'], string> = {
  attack: '💥', ship: '⛴', embassy: '🏛', internet: '🌐', power: '⚡', airspace: '✈',
};

// Keeps a feed polled; everything reads it back through useLatestFeed.
function Poll({ path, interval }: { path: string; interval: number }) {
  useConflictFeed(path, interval);
  return null;
}

const day = (when: string) => new Date(when).toLocaleDateString('en-US', {
  month: 'short', day: 'numeric', ...(when.length === 10 ? { timeZone: 'UTC' } : {}),
});

export default function ChangesStrip() {
  const { config } = useConflict();
  const { hasGridFeed, hasAirspaceFeed } = config.client;
  useTick(MINUTE);
  const strikes = useLatestFeed<StrikeEvent[]>('/api/strikes', 10 * MINUTE);
  const naval = useLatestFeed<NavalData>('/api/ships', 20 * MINUTE);
  const connectivity = useLatestFeed<ConnectivityData>('/api/connectivity', 30 * MINUTE);
  const diplomacy = useLatestFeed<DiplomacyData>('/api/diplomacy', 30 * MINUTE);
  const grid = useLatestFeed<GridData>('/api/grid', 45 * MINUTE);
  const airspace = useLatestFeed<AirspaceData>('/api/airspace', 30 * MINUTE);

  const { changes, waiting } = buildChanges({
    watch: config.status === 'watch',
    strikes, naval, connectivity, diplomacy,
    grid: hasGridFeed ? grid : undefined,
    airspace: hasAirspaceFeed ? airspace : undefined,
  });

  return (
    <div className="flex items-center gap-4 border-t border-(--border-color) px-4 py-1 text-[10px] whitespace-nowrap overflow-x-auto">
      <Poll path="/api/diplomacy" interval={10 * MINUTE} />
      {hasGridFeed && <Poll path="/api/grid" interval={15 * MINUTE} />}
      {hasAirspaceFeed && <Poll path="/api/airspace" interval={10 * MINUTE} />}
      <span className="shrink-0 text-[9px] tracking-widest text-(--accent)">WHAT CHANGED</span>
      {waiting.length > 0 && <span className="shrink-0 text-(--amber)">No data yet: {waiting.join(', ')}</span>}
      {changes.map(c => {
        const body = (
          <>
            {ICONS[c.kind]} {c.text}
            {c.when && <span className="text-(--text-secondary)"> · {day(c.when)}</span>}
          </>
        );
        return c.url
          ? <a key={c.text} href={c.url} target="_blank" rel="noopener noreferrer" className="shrink-0 hover:text-(--accent)">{body}</a>
          : <span key={c.text} className="shrink-0">{body}</span>;
      })}
      {changes.length === 0 && waiting.length === 0 && (
        <span className="text-(--text-secondary)">No change found in ships, embassies or internet status</span>
      )}
    </div>
  );
}
