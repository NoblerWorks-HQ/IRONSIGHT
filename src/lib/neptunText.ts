// Neptun's track text follows a few fixed Ukrainian patterns, so it is put into
// English here and needs no translation service.
import { REGIONS } from './ukraineAlerts.ts';

// Official Ukrainian romanization (Cabinet resolution 55, 2010).
const LETTERS: Record<string, string> = {
  а: 'a', б: 'b', в: 'v', г: 'h', ґ: 'g', д: 'd', е: 'e', є: 'ie', ж: 'zh', з: 'z', и: 'y', і: 'i', ї: 'i', й: 'i',
  к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'kh', ц: 'ts', ч: 'ch',
  ш: 'sh', щ: 'shch', ь: '', ю: 'iu', я: 'ia',
  ё: 'io', ъ: '', ы: 'y', э: 'e', // Russian only
};
const WORD_START: Record<string, string> = { є: 'ye', ї: 'yi', й: 'y', ю: 'yu', я: 'ya' };

export function romanize(text: string): string {
  return text.replace(/[Ѐ-ӿ'’ʼ]+/g, word => {
    const letters = word.replace(/['’ʼ]/g, '');
    let out = '';
    for (let i = 0; i < letters.length; i++) {
      const ch = letters[i];
      const low = ch.toLowerCase();
      const latin = low === 'г' && letters[i - 1]?.toLowerCase() === 'з' ? 'gh'
        : (i === 0 && WORD_START[low]) || (LETTERS[low] ?? ch);
      out += ch === low ? latin : latin.charAt(0).toUpperCase() + latin.slice(1);
    }
    return out;
  });
}

export function placeName(place: string): string {
  return REGIONS[place.trim()] ?? romanize(place);
}

const KINDS: Record<string, string> = {
  'бпла': 'UAV',
  'керована авіабомба': 'Guided aerial bomb',
  'ракета': 'Missile',
};

// Returns null for wording it does not know.
export function neptunText(text: string): string | null {
  const m = /^(.+?)(?: курсом на (.+?)| — (.+?))?\.?(?: Підтверджень: (\d+)\.?)?$/.exec(text.trim());
  const kind = m && KINDS[m[1].toLowerCase()];
  if (!m || !kind) return null;
  const where = m[2] ? ` heading for ${placeName(m[2])}`
    : m[3] ? `: ${m[3].split(', ').map(placeName).join(', ')}` : '';
  return `${kind}${where}.${m[4] ? ` Confirmations: ${m[4]}.` : ''}`;
}
