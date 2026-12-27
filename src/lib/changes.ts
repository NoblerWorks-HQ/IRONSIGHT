import { isNewRestriction } from './airspace.ts';
import type { AirspaceData, ConnectivityData, DiplomacyData, GridData, NavalData, StrikeEvent } from './types/api';

// The WHAT CHANGED strip: only movement, from feeds the page already loads.
// `waiting` names every source that has not answered, so a short list is never
// mistaken for a quiet day.

export interface Change {
  kind: 'attack' | 'ship' | 'embassy' | 'internet' | 'power' | 'airspace';
  text: string;
  when?: string; // date or time of the report, if it has one
  url?: string;
}
export interface ChangeInputs {
  watch: boolean; // attack headlines are news here; in a war they are constant
  strikes: StrikeEvent[] | null;
  naval: NavalData | null;
  diplomacy: DiplomacyData | null;
  connectivity: ConnectivityData | null;
  grid?: GridData | null; // undefined = the theater has no such feed
  airspace?: AirspaceData | null;
}

const HOUR = 3_600_000;
const within = (date: string, hours: number, now: number) => now - Date.parse(date) < hours * HOUR;
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;
const names = (list: string[]) => list.slice(0, 3).join(', ') + (list.length > 3 ? ` +${list.length - 3}` : '');

export function buildChanges(input: ChangeInputs, now: number = Date.now()): { changes: Change[]; waiting: string[] } {
  const changes: Change[] = [];
  const waiting: string[] = [];
  const { strikes, naval, diplomacy, connectivity, grid, airspace } = input;

  if (input.watch) {
    if (!strikes?.length) waiting.push('attack headlines');
    else {
      const hits = strikes.filter(s => (s.severity === 'critical' || s.severity === 'high') && within(s.date, 24, now));
      if (hits.length) changes.push({ kind: 'attack', text: `${plural(hits.length, 'attack headline')}: ${hits[0].title}`, when: hits[0].date, url: hits[0].url });
    }
  }

  if (!naval) waiting.push('ships');
  else {
    // A report is weekly, so its changes stay up until the next one is due.
    if (naval.tracker && within(naval.tracker.date, 8 * 24, now)) {
      const meta = { when: naval.tracker.date, url: naval.tracker.url };
      const arrived = naval.changes.filter(c => c.kind === 'arrived');
      const left = naval.changes.filter(c => c.kind === 'left');
      if (arrived.length) changes.push({ kind: 'ship', text: `Arrived: ${names(arrived.map(c => `${c.name} (${c.where})`))}`, ...meta });
      if (left.length) changes.push({ kind: 'ship', text: `No longer listed here: ${names(left.map(c => (c.where ? `${c.name} (now ${c.where})` : c.name)))}`, ...meta });
    }
    // Ships placed by a news report rather than the weekly tracker.
    const fresh = naval.ships.filter(s => s.lastReported && !s.sourceUrl?.includes('news.usni.org') && within(s.lastReported, 96, now));
    if (fresh.length) changes.push({ kind: 'ship', text: `Reported near: ${names(fresh.map(s => s.name))}`, when: fresh[0].lastReported!, url: fresh[0].sourceUrl });
    if (!naval.trackerOk) waiting.push('weekly fleet report');
  }

  if (!diplomacy) waiting.push('embassies');
  else {
    const recent = diplomacy.headlines.filter(h => within(h.time, 24, now));
    // A statement says more than "Why did ...?"
    const lead = recent.find(h => !h.title.includes('?')) ?? recent[0];
    if (lead) changes.push({ kind: 'embassy', text: lead.title + (recent.length > 1 ? ` (+${recent.length - 1} more headlines)` : ''), when: lead.time, url: lead.url });
  }

  if (!connectivity) waiting.push('internet');
  else for (const c of connectivity.countries) {
    if (c.change24h !== null && Math.abs(c.change24h) >= 5) {
      changes.push({ kind: 'internet', text: `${c.name} internet ${c.change24h > 0 ? 'up' : 'down'} ${Math.abs(Math.round(c.change24h))} points in 24h` });
    }
  }

  if (grid === null) waiting.push('power grid');
  else if (grid) {
    if (grid.collapse) changes.push({ kind: 'power', text: 'Grid collapse reported', when: grid.collapse.date, url: grid.collapse.url });
    const diff = grid.latest && grid.previousMw !== null ? grid.latest.forecastMw - grid.previousMw : 0;
    if (Math.abs(diff) >= 100) {
      changes.push({
        kind: 'power',
        text: `Power shortfall ${diff > 0 ? 'up' : 'down'} ${Math.abs(diff)} MW to ${grid.latest!.forecastMw.toLocaleString('en-US')} MW`,
        when: grid.latest!.date, url: grid.latest!.url,
      });
    }
    if (!grid.latest) waiting.push('power report');
  }

  if (airspace === null) waiting.push('US airspace');
  else if (airspace) {
    const fresh = airspace.restrictions.filter(r => !r.routine && isNewRestriction(r, now));
    if (fresh.length) changes.push({ kind: 'airspace', text: `New US airspace limit: ${names(fresh.map(r => r.place))}`, when: fresh[0].created, url: 'https://tfr.faa.gov/' });
  }
  return { changes, waiting };
}
