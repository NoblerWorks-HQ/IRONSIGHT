// Parses the Ubilling air-raid API (ubilling.net.ua/aerialalerts): free, no key,
// limited to 2 requests a second, meant for information only. It serves whichever
// of several upstream siren services is most current. Times are Kyiv local.

// Ukrainian name -> the name used in the map's alertCities table.
export const REGIONS: Record<string, string> = {
  'Вінницька область': 'Vinnytsia oblast',
  'Волинська область': 'Volyn oblast',
  'Дніпропетровська область': 'Dnipropetrovsk oblast',
  'Донецька область': 'Donetsk oblast',
  'Житомирська область': 'Zhytomyr oblast',
  'Закарпатська область': 'Zakarpattia oblast',
  'Запорізька область': 'Zaporizhzhia oblast',
  'Івано-Франківська область': 'Ivano-Frankivsk oblast',
  'Київська область': 'Kyiv oblast',
  'Кіровоградська область': 'Kirovohrad oblast',
  'Львівська область': 'Lviv oblast',
  'Миколаївська область': 'Mykolaiv oblast',
  'Одеська область': 'Odesa oblast',
  'Полтавська область': 'Poltava oblast',
  'Рівненська область': 'Rivne oblast',
  'Сумська область': 'Sumy oblast',
  'Тернопільська область': 'Ternopil oblast',
  'Харківська область': 'Kharkiv oblast',
  'Херсонська область': 'Kherson oblast',
  'Хмельницька область': 'Khmelnytskyi oblast',
  'Черкаська область': 'Cherkasy oblast',
  'Чернівецька область': 'Chernivtsi oblast',
  'Чернігівська область': 'Chernihiv oblast',
  'м. Київ': 'Kyiv',
};

// Under a continuous alert since 2022. Listing them would keep the panel red
// forever and tell the reader nothing.
const STANDING = new Set(['Луганська область', 'Севастополь', 'Автономна Республіка Крим']);

// The feed restamps itself every few seconds.
const MAX_FEED_AGE = 10 * 60_000;
// An upstream can freeze while the proxy keeps restamping. Alerts start many
// times a day, so if even the newest active one is this old, nothing is moving.
const MAX_NEWEST_ALERT_AGE = 24 * 3_600_000;

export interface RegionAlert {
  name: string;
  nameOriginal: string;
  since: string; // ISO
}

// "2026-12-11 05:15:13" in Kyiv -> epoch ms, or NaN.
export function parseKyivTime(text: unknown): number {
  const m = typeof text === 'string' ? /^(\d{4})-(\d\d)-(\d\d) (\d\d):(\d\d):(\d\d)$/.exec(text) : null;
  if (!m) return NaN;
  const wall = Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6]);
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Europe/Kyiv', hourCycle: 'h23',
    year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric',
  }).formatToParts(new Date(wall));
  const p = (type: string) => Number(parts.find(x => x.type === type)?.value);
  const offset = Date.UTC(p('year'), p('month') - 1, p('day'), p('hour'), p('minute'), p('second')) - wall;
  return wall - offset;
}

// Returns null when the data cannot be trusted as current.
export function parseUkraineAlerts(body: unknown, now: number = Date.now()): RegionAlert[] | null {
  const { cachedat, states } = (body ?? {}) as {
    cachedat?: unknown; states?: Record<string, { alertnow?: boolean; changed?: string }>;
  };
  if (!states || typeof states !== 'object') return null;
  // A renamed or half-empty list would silently drop regions.
  if (Object.keys(REGIONS).some(name => typeof states[name]?.alertnow !== 'boolean')) return null;
  if (!(now - parseKyivTime(cachedat) < MAX_FEED_AGE)) return null;

  const active = Object.entries(states).filter(([name, s]) => s.alertnow && !STANDING.has(name));
  const starts = active.map(([, s]) => parseKyivTime(s.changed)).filter(t => !Number.isNaN(t));
  if (active.length > 0 && !(now - Math.max(...starts) < MAX_NEWEST_ALERT_AGE)) return null;

  return active.map(([name, s]) => {
    const t = parseKyivTime(s.changed);
    return { name: REGIONS[name] ?? name, nameOriginal: name, since: new Date(Number.isNaN(t) ? now : t).toISOString() };
  });
}
