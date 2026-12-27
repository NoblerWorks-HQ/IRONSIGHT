import type { StaticShip } from './conflicts/types';
import type { FleetChange } from './types/api';

// Reads the USNI News Fleet and Marine Tracker (weekly) from the site's RSS feed
// and lays it over the ship list kept in the theater config. The report names a
// sea area only, so exact points are placed by us inside that area.

export interface TrackerVessel {
  name: string;
  hull: string;
  area: string; // section heading, e.g. "Arabian Sea"
}
export interface FleetReport {
  date: string; // YYYY-MM-DD
  url: string;
  vessels: TrackerVessel[];
}
// A sea area of the report that belongs to a theater. First match wins.
export interface FleetArea {
  match: RegExp;
  region: string;
  lat: number;
  lon: number;
  spread: number; // degrees; keeps the points off the coast
}

// Fewer than this means the page layout changed, not that the Navy went home.
const MIN_VESSELS = 8;
const VESSEL = /\b(USS|USNS|USCGC)\s+([A-Z][^()]{1,40}?)\s*\((T-[A-Z]+|[A-Z]{2,5})[-\s](\d{1,4})\)/g;

function decode(html: string): string {
  return html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&#8217;|&rsquo;|&#039;/g, "'").replace(/&#8220;|&#8221;|&quot;/g, '"')
    .replace(/&nbsp;|&#160;/g, ' ').replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ');
}

export function parseFleetReport(title: string, url: string, html: string): FleetReport | null {
  const when = /Fleet and Marine Tracker:\s*(.+)$/i.exec(title)?.[1];
  const time = when ? Date.parse(`${when.replace('.', '')} UTC`) : NaN;
  if (Number.isNaN(time) || !/^https:\/\/news\.usni\.org\//.test(url)) return null;

  const vessels = new Map<string, TrackerVessel>();
  // Photo captions name ships that are often somewhere else.
  const body = html.replace(/<figure[\s\S]*?<\/figure>/g, ' ').replace(/<p class="wp-caption-text"[\s\S]*?<\/p>/g, ' ');
  for (const section of body.split(/<h2[^>]*>/i).slice(1)) {
    const [heading, rest = ''] = section.split(/<\/h2>/i);
    const area = decode(heading).trim().replace(/^In (?:the )?/i, '');
    for (const block of rest.split(/<\/(?:p|li|h3|h4)>/i)) {
      const text = decode(block)
        // Membership of a group, not a position: its ships can be oceans apart.
        .replace(/[^.]*\bReady Group includes\b.*/i, ' ');
      for (const [, prefix, name, type, number] of text.matchAll(VESSEL)) {
        const hull = `${type}-${number}`;
        if (!vessels.has(hull)) vessels.set(hull, { name: `${prefix} ${name.trim()}`, hull, area });
      }
    }
  }
  if (vessels.size < MIN_VESSELS) return null;
  return { date: new Date(time).toISOString().slice(0, 10), url, vessels: [...vessels.values()] };
}

function describe(hull: string): { type: string; class: string } {
  const [, code, digits] = /^(.*)-(\d+)$/.exec(hull) ?? ['', '', '0'];
  const n = Number(digits);
  switch (code) {
    case 'CVN': return { type: 'Aircraft Carrier', class: n >= 78 ? 'Ford-class' : 'Nimitz-class' };
    case 'CG': return { type: 'Cruiser', class: 'Ticonderoga-class' };
    case 'DDG': return { type: 'Destroyer', class: n >= 1000 ? 'Zumwalt-class' : 'Arleigh Burke-class' };
    case 'LCS': return { type: 'Littoral Combat Ship', class: n % 2 ? 'Freedom-class' : 'Independence-class' };
    case 'LHD': return { type: 'Amphibious Assault Ship', class: 'Wasp-class' };
    case 'LHA': return { type: 'Amphibious Assault Ship', class: 'America-class' };
    case 'LPD': return { type: 'Amphibious Transport Dock', class: 'San Antonio-class' };
    case 'LSD': return { type: 'Dock Landing Ship', class: n >= 49 ? 'Harpers Ferry-class' : 'Whidbey Island-class' };
    case 'ESB': return { type: 'Forward Base Ship', class: 'Lewis B. Puller-class' };
    case 'SSN': return { type: 'Submarine', class: 'Attack submarine' };
    case 'SSGN': return { type: 'Guided Missile Submarine', class: 'Ohio-class' };
    case 'T-AH': return { type: 'Hospital Ship', class: 'Mercy-class' };
    default: return { type: 'Support Ship', class: code };
  }
}

const areaOf = (v: TrackerVessel, areas: FleetArea[]) => areas.find(a => a.match.test(v.area));

/** The theater's ship list, with US ships placed by the newest report. */
export function mergeFleet(ships: StaticShip[], report: FleetReport | null, areas: FleetArea[]): StaticShip[] {
  if (!report) return ships;
  const listed = new Map(report.vessels.map(v => [v.hull, v]));
  const known = new Set(ships.map(s => s.hull));

  const kept = ships.flatMap((ship): StaticShip[] => {
    // Undated ships are foreign navies, which the report does not cover. A list
    // entry at least as new as the report stays as it is.
    if (!ship.reportedAt || ship.reportedAt >= report.date) return [ship];
    const vessel = listed.get(ship.hull);
    const area = vessel && areaOf(vessel, areas);
    if (vessel && !area) return []; // now somewhere else
    if (!vessel) return ship.sourceUrl?.includes('news.usni.org') ? [] : [ship];
    const moved = area!.region !== ship.region;
    return [{
      ...ship,
      ...(moved ? { region: area!.region, lat: area!.lat, lon: area!.lon } : {}),
      reportedAt: report.date,
      sourceUrl: report.url,
    }];
  });

  const added = report.vessels.flatMap((vessel): StaticShip[] => {
    const area = areaOf(vessel, areas);
    if (!area || known.has(vessel.hull)) return [];
    // Golden-angle spiral, seeded by hull number so a ship keeps its point.
    const n = Number(/\d+$/.exec(vessel.hull)?.[0]);
    const angle = n * 2.4;
    const radius = area.spread * Math.sqrt(((n * 7) % 20 + 1) / 20);
    return [{
      name: vessel.name,
      hull: vessel.hull,
      ...describe(vessel.hull),
      navy: vessel.name.startsWith('USCGC') ? 'US Coast Guard' : 'US Navy',
      lat: Math.round((area.lat + radius * Math.sin(angle)) * 100) / 100,
      lon: Math.round((area.lon + radius * Math.cos(angle)) * 100) / 100,
      status: 'Deployed',
      region: area.region,
      reportedAt: report.date,
      sourceUrl: report.url,
    }];
  });
  return [...kept, ...added];
}

/** Ships that entered or left the theater between two weekly reports. */
export function fleetChanges(current: FleetReport, previous: FleetReport, areas: FleetArea[]): FleetChange[] {
  const inside = (r: FleetReport) => new Map(r.vessels.flatMap(v => {
    const area = areaOf(v, areas);
    return area ? [[v.hull, { ...v, region: area.region }] as const] : [];
  }));
  const now = inside(current);
  const before = inside(previous);
  const changes: FleetChange[] = [];
  for (const [hull, v] of now) if (!before.has(hull)) changes.push({ name: v.name, hull, kind: 'arrived', where: v.region });
  for (const [hull, v] of before) {
    if (!now.has(hull)) changes.push({ name: v.name, hull, kind: 'left', where: current.vessels.find(c => c.hull === hull)?.area ?? null });
  }
  return changes;
}
