// Removes phrases that name an attack without reporting one, before a headline
// is classified by keyword. Only the phrase goes, never the headline, so
// "US strikes Havana as fears of an invasion grow" still counts as a strike.
export function stripPhrases(text: string, noise?: RegExp): string {
  return noise ? text.replace(noise, ' ') : text;
}

const ACT = String.raw`(?:(?:air\s?|drone\s|missile\s|military\s)?(?:strikes?|attacks?|action)|airstrikes?|bomb(?:s|ing|ings)?|missiles?|drones?|rockets?|invasions?|invad\w+|struck)`;
// Words between "could" and "strike". Clause words end the phrase, so that
// "warns of more after airstrike hits Havana" keeps its real airstrike.
const GAP = String.raw`(?:(?!(?:after|as|following|amid|and|but|says?|by|when|while|since)\b)[\w'’.-]+\s+){0,5}?`;

// For a theater where an attack is widely discussed but has not happened.
export const PRE_CONFLICT_NOISE = new RegExp([
  // History and set phrases
  String.raw`missile\s+crisis`,
  String.raw`crisis\s+de\s+los\s+misiles`,
  String.raw`\bstrike\s+(?:groups?|force)\b`,
  String.raw`(?:sept(?:ember|\.)?\s+11|9/11)(?:\s+terror\w*)?\s+attacks?`,
  String.raw`\buss\s+cole\s+(?:attacks?|bombing)`,
  String.raw`\bair[\s-]?raid\s+(?:sirens?\s+)?(?:and\s+)?(?:[\w-]+\s+)?drills?\b`,
  // Owning weapons is not using them
  String.raw`\b(?:acquir\w+|obtain\w*|b(?:uy|uys|ought)|purchas\w+)\s+${GAP}(?:attack\s+)?(?:drones?|missiles?|rockets?)\b`,
  String.raw`\b(?:drones?|missiles?|rockets?)\s+from\s+(?:iran|russia|china)\b`,
  // Weather and the power grid "hit" places too
  String.raw`\b(?:hurricane|storm|earthquake|quake|blackout|outage|collapse)s?(?:\s+[\w-]+)?\s+(?:hits?|strikes?|struck)\b`,
  String.raw`\blaunch\w*\s+(?:[\w-]+\s+){0,3}(?:training|drills?|exercises?|missions?|investigations?|probes?|campaigns?)\b`,
  // "may strike", "weighs an attack", "against taking military action", "rejects any US strike"
  String.raw`\b(?:may|might|could|would|potential|possible|imminent|looming|fear(?:s|ed)?|threat(?:s|en\w*)?|weigh\w*|consider\w*|plan(?:s|ned|ning)?|mull\w*|against|warn\w*|risks?|if|prepar\w+|rul(?:e|es|ing)\s+out|avert|avoid|prevent|oppos\w+|going\s+to|(?:event|case|possibility|prospect|scenario)\s+of|hypothetical|any)\s+${GAP}${ACT}\b`,
  // "strike may be imminent", "invasion fears"
  String.raw`\b${ACT}\s+(?:on\s+\w+\s+)?(?:(?:may|might|could|would)\s+(?:be\s+(?:imminent|near|coming|next|close)|come|happen)|(?:is|are|looks?|appears?)\s+imminent|looms?|fears?|threats?|plans?|warnings?|speculation|options?)\b`,
  String.raw`\battacking\s+[\w-]+\s+(?:becomes?|would|could|is)\b`,
].join('|'), 'gi');

// Whole words that report an attack, for the map pins of the same theater. The
// map's default list also matches "fire", "target" and the "hit" in "white".
export const ATTACK_WORDS = /\b(?:(?:air)?strikes?|struck|attack(?:s|ed)?|bomb(?:s|ed|ing|ings|ardment)?|explosions?|blasts?|shelling|shot\s+down|intercept(?:s|ed)?|(?:missiles?|rockets?|drones?)\s+(?:hits?|land(?:s|ed)?|fired|launched))\b/i;
