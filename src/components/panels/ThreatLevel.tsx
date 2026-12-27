'use client';

import { useConflict } from '@/lib/conflicts/context';
import { useLatestFeed, useTick } from '@/lib/hooks';
import { assessThreat, type ThreatLevel as Level } from '@/lib/threat';
import type {
  AlertData, ChokepointData, ConnectivityData, DroneData, StrikeEvent,
} from '@/lib/types/api';

const LEVEL_CLASS: Record<Level, string> = {
  LOW: 'threat-low',
  GUARDED: 'threat-guarded',
  ELEVATED: 'threat-elevated',
  HIGH: 'threat-high',
  CRITICAL: 'threat-critical',
};

const MINUTE = 60_000;

// Reads what the panels have already fetched, so scoring adds no upstream calls.
// Max ages are a few polls of each feed; anything older counts as missing.
export default function ThreatLevel() {
  const { config } = useConflict();
  useTick(30000);
  const alerts = useLatestFeed<AlertData>('/api/alerts', 2 * MINUTE);
  const strikes = useLatestFeed<StrikeEvent[]>('/api/strikes', 10 * MINUTE);
  const drones = useLatestFeed<DroneData>('/api/drones', 2 * MINUTE);
  const chokepoints = useLatestFeed<ChokepointData>('/api/chokepoints', 180 * MINUTE);
  const connectivity = useLatestFeed<ConnectivityData>('/api/connectivity', 30 * MINUTE);

  const { level, score, partial, signals } = assessThreat({
    alerts, strikes, drones, chokepoints, connectivity,
    hasAlertFeed: config.client.hasAlertFeed,
    hasDroneTracker: config.client.hasDroneTracker,
  });

  return (
    <>
      <button
        type="button"
        popoverTarget="threat-breakdown"
        className="flex items-center gap-2 px-2 2xl:gap-3 2xl:px-4 py-2 whitespace-nowrap cursor-pointer hover:bg-[rgba(var(--accent-rgb),0.1)]"
        title="Show how this is scored"
      >
        <span className="text-[10px] text-(--text-secondary) tracking-wider">THREAT LEVEL</span>
        <span className={`text-sm font-bold ${level ? LEVEL_CLASS[level] : 'text-(--text-secondary)'}`}>
          {level ?? 'NO DATA'}
        </span>
        {config.status === 'watch' && <span className="text-[10px] text-(--amber)">WATCH</span>}
        {level && partial && <span className="text-[10px] text-(--amber)">PARTIAL</span>}
        {score !== null && <span className="hidden 2xl:inline text-[10px] text-(--text-secondary)">{score}/100</span>}
      </button>

      <div
        id="threat-breakdown"
        popover="auto"
        className="fixed inset-x-0 top-16 bottom-auto m-auto w-96 max-w-[95vw] border border-(--border-color) bg-(--bg-secondary) p-3 text-(--text-primary)"
      >
        <h2 className="mb-2 text-[11px] font-bold tracking-wider">
          THREAT LEVEL: {level ?? 'NO DATA'}{score !== null ? ` (${score}/100)` : ''}
        </h2>
        {config.status === 'watch' && (
          <p className="mb-2 text-[10px] leading-tight text-(--amber)">
            Watch theater: a build-up with no confirmed attack. The score counts attacks and disruption,
            not military build-up, so a low level here does not mean calm.
          </p>
        )}
        <ul className="space-y-1 text-[10px]">
          {signals.map(s => (
            <li key={s.label} className={`flex justify-between gap-3 ${s.available ? '' : 'text-(--text-secondary)'}`}>
              <span>{s.label}: {s.detail}</span>
              <span className="shrink-0 font-bold">{s.available ? `${s.points}/${s.max}` : 'not scored'}</span>
            </li>
          ))}
        </ul>
        <p className="mt-2 text-[9px] leading-tight text-(--text-secondary)">
          An automatic activity score from the feeds on this page, not an official assessment or a safety warning.
          Feeds with no data are left out of the score.
          {!config.client.hasAlertFeed && ' This theater has no public siren feed, so sirens are not scored.'}
        </p>
      </div>
    </>
  );
}
