import type { BBox } from './conflicts/types';

// NASA FIRMS rows, and the "new heat" flag.
//
// Brightness cannot single out a strike: the VIIRS sensor tops out at 367 K and
// Gulf gas flares sit at that ceiling every night. What does stand out is heat
// in a place that had none all week. That still only means a new fire: it can be
// an accident or farm burning, and clouds hide many. The satellite passes about
// twice a day, so it sees what keeps burning, never the blast.

export interface Detection {
  lat: number;
  lon: number;
  brightness: number;
  frp: number; // fire radiative power, MW
  confidence: string;
  datetime: string; // ISO, UTC
  daynight: string;
}

export function parseFirms(csv: string, bbox: BBox): Detection[] {
  const lines = csv.split('\n');
  const header = lines[0].trim().split(',');
  const col = (name: string) => header.indexOf(name);
  const [lat, lon, bright, date, time, conf, frp, day] =
    ['latitude', 'longitude', 'bright_ti4', 'acq_date', 'acq_time', 'confidence', 'frp', 'daynight'].map(col);

  const out: Detection[] = [];
  for (let i = 1; i < lines.length; i++) {
    const c = lines[i].split(',');
    if (c.length < header.length) continue;
    const la = parseFloat(c[lat]);
    const lo = parseFloat(c[lon]);
    if (!(la >= bbox.latMin && la <= bbox.latMax && lo >= bbox.lonMin && lo <= bbox.lonMax)) continue;
    const t = c[time].padStart(4, '0');
    out.push({
      lat: la,
      lon: lo,
      brightness: Math.round(parseFloat(c[bright]) * 10) / 10,
      frp: Math.round(parseFloat(c[frp]) * 10) / 10,
      confidence: c[conf],
      datetime: `${c[date]}T${t.slice(0, 2)}:${t.slice(2, 4)}:00Z`,
      daynight: c[day].trim(),
    });
  }
  return out;
}

const CELL = 0.02; // degrees, about 2 km; neighbours are checked too
const MIN_FRP = 5; // MW; below this, flares that flicker on and off dominate
const cellOf = (d: Detection) => [Math.round(d.lat / CELL), Math.round(d.lon / CELL)] as const;

/**
 * Which of `recent` are new heat: at night, 5 MW or more, not low confidence,
 * and nothing within about 3 km earlier in the week. Daytime is left out
 * because farm burning swamps it.
 */
export function newHeat(recent: Detection[], week: Detection[]): Set<Detection> {
  if (recent.length === 0) return new Set();
  const cutoff = recent.reduce((min, d) => (d.datetime < min ? d.datetime : min), recent[0].datetime);
  const known = new Set<string>();
  for (const d of week) {
    if (d.datetime >= cutoff) continue;
    const [y, x] = cellOf(d);
    known.add(`${y},${x}`);
  }
  return new Set(recent.filter(d => {
    if (d.daynight !== 'N' || d.frp < MIN_FRP || d.confidence === 'low') return false;
    const [y, x] = cellOf(d);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) if (known.has(`${y + i},${x + j}`)) return false;
    return true;
  }));
}
