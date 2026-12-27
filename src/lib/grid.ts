import type { ChannelPost } from './telegramText';
import type { GridData } from './types/api';

// Cuba's daily power report (Unión Eléctrica), as posted by Cubadebate: how many
// megawatts will be missing at the evening peak. State media, in Spanish.

const NUM = String.raw`(\d{1,2}[\s.,]?\d{3}|\d{2,3})\s*MW`;
const PEAK = new RegExp(String.raw`m[aá]xima\s+afectaci[oó]n[^.]*?\bfue\s+de\s+${NUM}`, 'i');
const FORECAST = [
  new RegExp(String.raw`${NUM}\s+de\s+afectaci[oó]n`, 'i'),
  new RegExp(String.raw`afectaci[oó]n\s+de\s+${NUM}`, 'i'),
];
const DEMAND = new RegExp(String.raw`demanda\s+m[aá]xima\s+de\s+${NUM}`, 'i');
const COLLAPSE = /(?:desconexi[oó]n|colapso|ca[ií]da)\s+(?:total\s+|general\s+)?del\s+(?:SEN|sistema\s+(?:electro|el[eé]ctrico))/i;

const HOUR = 3_600_000;
const megawatts = (m: RegExpExecArray | null) => (m ? Number(m[1].replace(/\D/g, '')) : null);

export function parseGridPost(text: string): { forecastMw: number; lastPeakMw: number | null; demandMw: number | null } | null {
  if (!/\bUNE\b|Uni[oó]n\s+El[eé]ctrica|\bSEN\b/i.test(text)) return null;
  const lastPeakMw = megawatts(PEAK.exec(text));
  const rest = text.replace(PEAK, ' '); // yesterday's figure is not the forecast
  const forecastMw = FORECAST.map(re => megawatts(re.exec(rest))).find(v => v !== null) ?? null;
  return forecastMw === null ? null : { forecastMw, lastPeakMw, demandMw: megawatts(DEMAND.exec(rest)) };
}

export function summarizeGrid(posts: ChannelPost[], channel: string, now: number): Omit<GridData, 'updated'> {
  const newest = [...posts].sort((a, b) => Date.parse(b.date) - Date.parse(a.date));
  const reports = newest.flatMap(p => {
    const parsed = parseGridPost(p.text);
    return parsed ? [{ ...parsed, date: p.date, url: `https://t.me/${channel}/${p.id}` }] : [];
  });
  // Two posts on one day are one report.
  const previous = reports.find(r => r.date.slice(0, 10) !== reports[0].date.slice(0, 10)) ?? null;
  const collapse = newest.find(p => now - Date.parse(p.date) < 48 * HOUR && COLLAPSE.test(p.text));
  return {
    latest: reports[0] && now - Date.parse(reports[0].date) < 60 * HOUR ? reports[0] : null,
    previousMw: previous?.forecastMw ?? null,
    collapse: collapse ? { date: collapse.date, url: `https://t.me/${channel}/${collapse.id}` } : null,
    source: 'Unión Eléctrica via Cubadebate (state)',
  };
}
