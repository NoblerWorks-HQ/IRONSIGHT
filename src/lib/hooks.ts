import { useState, useEffect, useCallback, useSyncExternalStore } from 'react';
import { useConflict } from './conflicts/context';

// Latest good response per feed URL, so a component can read what another has
// already fetched without polling the upstream a second time.
const latest = new Map<string, { at: number; data: unknown }>();
const listeners = new Set<() => void>();
function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
}

interface FeedState<T> {
  url: string;
  data: T | null;
  error: string | null;
  lastUpdated: Date | null;
}

// An empty list usually means the upstream rate-limited us.
function isEmptyResponse(json: unknown): boolean {
  if (Array.isArray(json)) return json.length === 0;
  const posts = (json as { posts?: unknown[] } | null)?.posts;
  return Array.isArray(posts) && posts.length === 0;
}

const RETRY_MS = 30_000;

export function useDataFeed<T>(url: string, interval: number = 60000) {
  const [state, setState] = useState<FeedState<T> | null>(null);

  const fetchData = useCallback(async (isCurrent: () => boolean = () => true): Promise<boolean> => {
    try {
      // Cache-bust to ensure fresh data on each poll
      const bustUrl = `${url}${url.includes('?') ? '&' : '?'}_t=${Date.now()}`;
      const res = await fetch(bustUrl, { cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json: T = await res.json();
      latest.set(url, { at: Date.now(), data: json });
      listeners.forEach(fn => fn());
      if (!isCurrent()) return true;
      setState(prev => {
        // Keep previous data if new response is empty (likely rate limited)
        const kept = prev?.url === url ? prev.data : null;
        return {
          url,
          data: kept !== null && isEmptyResponse(json) ? kept : json,
          error: null,
          lastUpdated: new Date(),
        };
      });
      return true;
    } catch (err) {
      if (!isCurrent()) return false;
      const error = err instanceof Error ? err.message : 'Failed to fetch';
      setState(prev => (prev?.url === url ? { ...prev, error } : { url, data: null, error, lastUpdated: null }));
      return false;
    }
  }, [url]);

  useEffect(() => {
    // A response that lands after the URL changed belongs to the theater the
    // user just left, so it is dropped.
    let active = true;
    let id: ReturnType<typeof setTimeout>;
    const poll = async () => {
      const ok = await fetchData(() => active);
      // After a failure do not sit out the full interval, which is an hour for
      // the slowest feed.
      if (active) id = setTimeout(poll, ok ? interval : Math.min(interval, RETRY_MS));
    };
    poll();
    return () => {
      active = false;
      clearTimeout(id);
    };
  }, [fetchData, interval]);

  // State from another URL counts as "still loading", never as this feed's data.
  const current = state?.url === url ? state : null;
  return {
    data: current?.data ?? null,
    loading: current === null,
    error: current?.error ?? null,
    lastUpdated: current?.lastUpdated ?? null,
    refetch: fetchData,
  };
}

/**
 * Like useDataFeed, but automatically appends the active conflict as a
 * `?conflict=<key>` query param. When the user toggles conflicts the URL
 * changes, so the feed re-fetches for the newly selected theater.
 */
export function useConflictFeed<T>(path: string, interval: number = 60000) {
  const { key } = useConflict();
  const url = `${path}${path.includes('?') ? '&' : '?'}conflict=${key}`;
  return useDataFeed<T>(url, interval);
}

/**
 * The last response another component fetched from `path` for the active
 * conflict, or null if there is none newer than `maxAge`. Never fetches.
 * Pair with useTick so an ageing response expires.
 */
export function useLatestFeed<T>(path: string, maxAge: number): T | null {
  const { key } = useConflict();
  const url = `${path}${path.includes('?') ? '&' : '?'}conflict=${key}`;
  const entry = useSyncExternalStore(subscribe, () => latest.get(url), () => undefined);
  // Expiry has to be judged at render time; useTick drives the re-render.
  // eslint-disable-next-line react-hooks/purity
  return entry && Date.now() - entry.at <= maxAge ? (entry.data as T) : null;
}

/** Forces a re-render every `ms` milliseconds so relative timestamps stay fresh. */
export function useTick(ms: number = 15000) {
  const [, setTick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setTick(t => t + 1), ms);
    return () => clearInterval(id);
  }, [ms]);
}

export function timeAgo(date: string | Date): string {
  if (!date) return '';
  const now = new Date();
  const then = new Date(date);

  // Invalid date
  if (isNaN(then.getTime())) return '';

  const seconds = Math.floor((now.getTime() - then.getTime()) / 1000);
  const abs = Math.abs(seconds);

  if (abs < 60) return 'just now';
  if (abs < 3600) return `${Math.floor(abs / 60)}m ago`;
  if (abs < 86400) return `${Math.floor(abs / 3600)}h ago`;
  return `${Math.floor(abs / 86400)}d ago`;
}

export function formatPrice(price: number, decimals: number = 2): string {
  return price.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export function formatChange(change: number, percent: number): string {
  const c = change ?? 0;
  const p = percent ?? 0;
  const sign = c >= 0 ? '+' : '';
  return `${sign}${c.toFixed(2)} (${sign}${p.toFixed(2)}%)`;
}
