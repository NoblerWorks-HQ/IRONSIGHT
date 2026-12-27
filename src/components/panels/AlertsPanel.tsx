'use client';

import { useEffect, useRef, useState } from 'react';
import { useConflictFeed, useLatestFeed } from '@/lib/hooks';
import { isNewRestriction } from '@/lib/airspace';
import { useConflict } from '@/lib/conflicts/context';
import { playAlertSound } from '@/lib/generateAlert';
import type { AirspaceData, AlertData, DroneData } from '@/lib/types/api';

const TYPE_ICONS: Record<string, string> = {
  MISSILE: '🚀',
  ROCKET: '🎯',
  DRONE: '✈',
  MORTAR: '💣',
  INFILTRATION: '⚠',
  ALERT: '🔴',
};

function AirspaceList() {
  const data = useLatestFeed<AirspaceData>('/api/airspace', 30 * 60_000);
  return (
    <div className="border-t border-(--border-color)">
      <div className="px-3 py-1 text-[9px] tracking-widest text-(--text-secondary) bg-(--bg-panel-header)">US AIRSPACE LIMITS // FAA</div>
      {!data ? (
        <div className="px-3 py-1.5 text-[9px] text-(--amber)">No data from the FAA list</div>
      ) : data.restrictions.length === 0 ? (
        <div className="px-3 py-1.5 text-[9px] text-(--text-secondary)">None listed for Miami or San Juan</div>
      ) : data.restrictions.map(r => (
        <a key={r.id} href="https://tfr.faa.gov/" target="_blank" rel="noopener noreferrer" className="data-row block hover:bg-[rgba(var(--accent-rgb),0.1)]!">
          <div className="flex items-center justify-between gap-2 text-[10px]">
            <span>{r.place}</span>
            {/* The list only gives a date. */}
            {/* eslint-disable-next-line react-hooks/purity */}
            {!r.routine && isNewRestriction(r, Date.now()) && <span className="font-bold text-(--amber)">NEW</span>}
          </div>
          <div className="text-[8px] text-(--text-secondary)">{r.kind}{r.routine ? ' (routine)' : ''} · issued {r.created}</div>
        </a>
      ))}
      <p className="px-3 py-1 text-[8px] leading-tight text-(--text-secondary)">Florida Straits side and Puerto Rico only. No free source covers Cuba&apos;s own airspace.</p>
    </div>
  );
}

export default function AlertsPanel() {
  const { config } = useConflict();
  const noFeed = !config.client.hasAlertFeed;
  const alertSystemName = config.client.alertSystemName;
  const { data, loading, error } = useConflictFeed<AlertData>('/api/alerts', 15000);
  const { data: droneData } = useConflictFeed<DroneData>('/api/drones', 20000);
  const drones = droneData?.drones || [];
  const prevStatus = useRef<string>('CLEAR');
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [hasInteracted, setHasInteracted] = useState(false);

  // Enable audio context after first user interaction (browser requirement)
  useEffect(() => {
    const handleInteraction = () => {
      setHasInteracted(true);
      window.removeEventListener('click', handleInteraction);
      window.removeEventListener('keydown', handleInteraction);
    };
    window.addEventListener('click', handleInteraction);
    window.addEventListener('keydown', handleInteraction);
    return () => {
      window.removeEventListener('click', handleInteraction);
      window.removeEventListener('keydown', handleInteraction);
    };
  }, []);

  // Play sound when status changes to ACTIVE
  useEffect(() => {
    if (!data) return;

    if (data.status === 'ACTIVE' && prevStatus.current === 'CLEAR' && soundEnabled && hasInteracted) {
      // Play urgent sound for new alerts
      playAlertSound('urgent');

      // Also send browser notification if permitted
      if (Notification.permission === 'granted') {
        new Notification('IRONSIGHT ALERT', {
          body: `${data.activeCount} active alert(s) - ${data.alerts[0]?.type}: ${data.alerts[0]?.threat}`,
          icon: '/favicon.ico',
          tag: 'ironsight-alert',
        });
      }
    }

    prevStatus.current = data.status;
  }, [data, soundEnabled, hasInteracted]);

  // Request notification permission
  useEffect(() => {
    if (typeof Notification !== 'undefined' && Notification.permission === 'default') {
      Notification.requestPermission();
    }
  }, []);

  const isActive = data?.status === 'ACTIVE';
  const hasThreat = isActive || drones.length > 0;
  // "All clear" is only true if the provider actually answered.
  const feedDown = !isActive && (!!error || data?.sourceOk === false);
  const calmColor = noFeed ? 'var(--text-secondary)' : feedDown ? 'var(--amber)' : loading ? 'var(--text-secondary)' : 'var(--green)';

  return (
    <div
      className="panel h-full flex flex-col"
      style={hasThreat ? { borderColor: 'var(--red)', boxShadow: '0 0 20px rgba(255, 51, 102, 0.3)' } : {}}
    >
      <div className="panel-header">
        <span
          className="status-dot"
          style={{
            background: hasThreat ? 'var(--red)' : calmColor,
            animation: hasThreat ? 'pulse-dot 0.5s ease-in-out infinite' : undefined,
          }}
        />
        {config.client.alertStatusTitle}
        <div className="ml-auto flex items-center gap-2">
          {/* Sound toggle: nothing can sound without a feed */}
          {!noFeed && <button
            onClick={() => {
              setSoundEnabled(!soundEnabled);
              if (!soundEnabled && hasInteracted) {
                playAlertSound('ping'); // Preview sound when enabling
              }
            }}
            className="text-[9px] px-1.5 py-0.5 rounded-sm border transition-colors"
            style={{
              color: soundEnabled ? 'var(--accent)' : 'var(--text-secondary)',
              borderColor: soundEnabled ? 'var(--accent)' : 'var(--border-color)',
              background: soundEnabled ? 'rgba(var(--accent-rgb), 0.1)' : 'transparent',
            }}
            title={soundEnabled ? 'Sound alerts ON' : 'Sound alerts OFF'}
          >
            {soundEnabled ? '🔔' : '🔕'}
          </button>}
          <span className="text-[9px] font-normal normal-case tracking-normal"
            style={{ color: hasThreat ? 'var(--red)' : calmColor }}
          >
            {hasThreat
              ? `${data?.activeCount || 0} ALERT${drones.length ? ` · ${drones.length} TRK` : ''}`
              : noFeed ? 'NO FEED' : feedDown ? 'NO DATA' : loading ? 'CHECKING' : 'ALL CLEAR'}
          </span>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        {drones.length > 0 && (
          <div className="border-b border-(--border-color)">
            <div className="px-3 py-1 text-[9px] tracking-widest text-(--text-secondary) bg-(--bg-panel-header)">
              LIVE TRACKS // {drones.length} INBOUND
            </div>
            {drones.slice(0, 12).map(d => (
              <div key={d.id} className="data-row flex items-center gap-2">
                <span className="text-sm" style={{ color: d.color, transform: `rotate(${d.heading}deg)` }}>▲</span>
                <div className="flex-1 min-w-0">
                  <div className="text-[10px] font-bold" style={{ color: d.color }}>
                    {d.label}{d.count > 1 ? ` ×${d.count}` : ''}
                    {d.place ? <span className="text-(--text-primary) font-normal"> → {d.place}</span> : null}
                  </div>
                  <div className="text-[8px] text-(--text-secondary)">
                    hdg {d.heading}° · {new Date(d.time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
        {noFeed ? (
          <>
          <div className="flex flex-col items-center p-4 text-center">
            <div className="text-sm font-bold text-(--text-secondary) mb-1">NO SIREN FEED</div>
            <div className="text-[9px] text-(--text-secondary)">
              There is no public air-raid alert feed for this theater, so none is shown here.
              This is not an all clear: watch the news, Telegram and strike panels.
            </div>
          </div>
          {config.client.hasAirspaceFeed && <AirspaceList />}
          </>
        ) : loading ? (
          <div className="p-3">
            <div className="loading-shimmer h-20 rounded-sm" />
          </div>
        ) : isActive ? (
          <>
            {/* Active alert banner */}
            <div className="px-3 py-2 bg-red-900/30 border-b border-red-800/50 alert-flash">
              <div className="flex items-center gap-2">
                <span className="text-lg">🚨</span>
                <div>
                  <div className="text-xs font-bold text-(--red)">
                    INCOMING THREAT DETECTED
                  </div>
                  <div className="text-[9px] text-(--text-secondary)">
                    {alertSystemName} sirens activated
                  </div>
                </div>
              </div>
            </div>

            {data?.alerts.map((alert, i) => (
              <div key={i} className="data-row">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-sm">{TYPE_ICONS[alert.type] || '🔴'}</span>
                  <span className="text-[10px] font-bold text-(--red)">
                    {alert.type}
                  </span>
                  <span className="text-[9px] text-(--text-secondary)">
                    {new Date(alert.time).toLocaleTimeString()}
                  </span>
                </div>
                <div className="text-[11px] text-(--text-primary)">
                  {alert.threat}
                </div>
                <div className="text-[9px] text-(--text-secondary) mt-0.5">
                  {alert.locations.join(', ')}
                </div>
                {alert.untranslated && (
                  <div className="text-[9px] text-(--amber) mt-0.5">Translation unavailable: showing the original text</div>
                )}
              </div>
            ))}
          </>
        ) : drones.length > 0 ? (
          // Drones inbound but no oblast siren active — the LIVE TRACKS section above covers it
          <div className="px-3 py-2 text-[9px] text-(--text-secondary)">
            {feedDown ? 'Siren feed unavailable' : 'No oblast air-raid sirens active'} · tracking {drones.length} inbound threat{drones.length > 1 ? 's' : ''} above
          </div>
        ) : feedDown ? (
          <div className="flex flex-col items-center justify-center h-full p-4 text-center">
            <div className="text-sm font-bold text-(--amber) mb-1">SIREN FEED UNAVAILABLE</div>
            <div className="text-[9px] text-(--text-secondary)">
              {alertSystemName} is not returning current data. This is not an all clear.
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center h-full p-4">
            <div className="relative w-16 h-16 mb-3">
              <svg viewBox="0 0 24 24" fill="none" className="w-full h-full" stroke="var(--green)" strokeWidth="1.5">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" fill="rgba(0,255,136,0.1)" />
                <path d="M9 12l2 2 4-4" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <div className="text-sm font-bold text-(--green) mb-1">ALL CLEAR</div>
            <div className="text-[9px] text-(--text-secondary) text-center">
              No active alerts from {alertSystemName}
            </div>
            <div className="text-[8px] text-(--text-secondary) mt-2">
              Polling every 15s • Last: {data?.lastChecked ? new Date(data.lastChecked).toLocaleTimeString() : '...'}
            </div>
            <div className="text-[8px] mt-1" style={{ color: soundEnabled ? 'var(--accent)' : 'var(--text-secondary)' }}>
              Sound: {soundEnabled ? 'ON' : 'OFF'} {!hasInteracted && soundEnabled ? '(click anywhere to enable)' : ''}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
