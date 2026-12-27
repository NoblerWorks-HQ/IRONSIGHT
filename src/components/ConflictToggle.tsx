'use client';

import { useConflict } from '@/lib/conflicts/context';
import { CONFLICT_KEYS, CONFLICTS } from '@/lib/conflicts';

// Segmented control that flips the whole dashboard between conflicts.
export default function ConflictToggle() {
  const { key, setConflict } = useConflict();

  return (
    <div className="flex items-center gap-1">
      <span className="text-[8px] text-(--text-secondary) tracking-[2px] hidden md:inline">
        THEATER
      </span>
      <div className="flex items-center rounded-sm border border-(--border-color) overflow-hidden">
        {CONFLICT_KEYS.map(k => {
          const active = k === key;
          const watch = CONFLICTS[k].status === 'watch';
          return (
            <button
              key={k}
              onClick={() => setConflict(k)}
              className={`text-[9px] font-bold tracking-[1px] px-2 py-1 transition-colors ${watch ? 'border-l border-dashed border-(--amber)' : ''}`}
              style={{
                color: active ? 'var(--on-accent)' : 'var(--text-secondary)',
                background: active ? 'var(--accent)' : 'transparent',
              }}
              title={`Switch dashboard to ${CONFLICTS[k].label}${watch ? ' (watch: build-up, no confirmed attack)' : ''}`}
            >
              {CONFLICTS[k].label}
              {watch && (
                <span className="ml-1 px-1 rounded-sm text-[8px] text-(--amber) bg-(--bg-primary)">WATCH</span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
