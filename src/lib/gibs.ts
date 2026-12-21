// NASA GIBS (Global Imagery Browse Services) daily true-colour imagery for the map.
// Free, no key, CORS open. Layer, URL template and zoom levels checked against the
// WMTS capabilities document on 2026-12-21:
// https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/1.0.0/WMTSCapabilities.xml
//
// VIIRS on NOAA-21 is used because the usual examples have stopped: Suomi-NPP true
// colour ends 2026-11-02 and MODIS Terra 2026-12-02 in that document. NOAA-20 was
// the first pick (the fires feed uses it), but on 2026-12-21 its 2026-12-20 tiles
// were all black while NOAA-21's were complete. A day appears the next day (UTC),
// so the map defaults to yesterday; a missing day comes back as black tiles, not
// an error, which `isBlankTile` catches.

export const GIBS_LAYER = 'VIIRS_NOAA21_CorrectedReflectance_TrueColor';
export const GIBS_LAYER_LABEL = 'NOAA-21 VIIRS true colour';
// GoogleMapsCompatible_Level9 = tile matrices 0-8; Leaflet upscales past that.
export const GIBS_MAX_NATIVE_ZOOM = 8;
// First day of the layer's record in the capabilities document.
export const GIBS_MIN_DATE = '2024-02-29';
export const GIBS_ATTRIBUTION =
  'Imagery: <a href="https://nasa-gibs.github.io/gibs-api-docs/" target="_blank" rel="noopener noreferrer">NASA EOSDIS GIBS</a>';
export const SATELLITE_STORAGE_KEY = 'ironsight-map-satellite';

const DAY_MS = 86_400_000;
const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

/** YYYY-MM-DD of a Date, in UTC. */
export function toUtcDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

/** The newest date to request: yesterday (UTC), since today's imagery is still arriving. */
export function latestGibsDate(now: Date = new Date()): string {
  return toUtcDate(new Date(now.getTime() - DAY_MS));
}

/** A valid YYYY-MM-DD clamped to [GIBS_MIN_DATE, yesterday]; anything else gives yesterday. */
export function clampGibsDate(value: string | null | undefined, now: Date = new Date()): string {
  const latest = latestGibsDate(now);
  const m = typeof value === 'string' ? DATE_RE.exec(value) : null;
  if (!m) return latest;
  const parsed = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  // Rejects 2026-02-30 and the like, which Date.UTC rolls over.
  if (toUtcDate(parsed) !== value) return latest;
  if (value < GIBS_MIN_DATE) return GIBS_MIN_DATE;
  if (value > latest) return latest;
  return value;
}

/** Move a date by whole days, then clamp it to the available range. */
export function shiftGibsDate(date: string, days: number, now: Date = new Date()): string {
  const base = clampGibsDate(date, now);
  const [y, mo, d] = base.split('-').map(Number);
  return clampGibsDate(toUtcDate(new Date(Date.UTC(y, mo - 1, d) + days * DAY_MS)), now);
}

/** Leaflet tile URL template ({z}/{y}/{x}) for one day of imagery. */
export function gibsTileUrl(date: string, layer: string = GIBS_LAYER): string {
  if (!DATE_RE.test(date)) throw new Error(`GIBS date must be YYYY-MM-DD, got ${JSON.stringify(date)}`);
  return `https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/${layer}/default/${date}/GoogleMapsCompatible_Level9/{z}/{y}/{x}.jpg`;
}

/** The saved on/off choice for the satellite layer; off unless explicitly saved on. */
export function readSatellitePref(storage: Pick<Storage, 'getItem'> | undefined): boolean {
  try {
    return storage?.getItem(SATELLITE_STORAGE_KEY) === 'on';
  } catch {
    return false;
  }
}

export function writeSatellitePref(storage: Pick<Storage, 'setItem'> | undefined, on: boolean): void {
  try {
    storage?.setItem(SATELLITE_STORAGE_KEY, on ? 'on' : 'off');
  } catch {
    // storage unavailable: the choice lasts this visit
  }
}

/**
 * True when a sampled tile (RGBA bytes, e.g. from a small canvas) is all but black:
 * GIBS serves a black 200 tile for a day or area with no imagery yet.
 */
export function isBlankTile(rgba: ArrayLike<number>, threshold = 8): boolean {
  for (let i = 0; i < rgba.length; i += 4) {
    if (rgba[i] > threshold || rgba[i + 1] > threshold || rgba[i + 2] > threshold) return false;
  }
  return true;
}
