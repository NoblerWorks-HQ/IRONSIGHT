// Does a headline report an embassy or its staff leaving or closing?
const MISSION = /\b(?:embass(?:y|ies)|consulates?|diplomats?|diplomatic\s+(?:staff|mission|personnel))\b/i;
const PULL_OUT = /\b(?:evacuat\w*|clos(?:es?|ed|ing|ure)|shut(?:s|ting)?|suspend\w*|withdr[ae]w\w*|pull(?:s|ed|ing)?|leav(?:es?|ing)|left|depart\w*|recall\w*)\b/i;
// "left behind", "reopens", "denies closing": not a pull-out
const NOT = /\bleft\s+behind\b|\breopen|\b(?:denies|no\s+plans?|not)\b.{0,30}\b(?:clos|evacuat|leav|suspend)/i;

export function isPullOut(title: string, about: RegExp): boolean {
  return about.test(title) && MISSION.test(title) && PULL_OUT.test(title) && !NOT.test(title);
}

const COUNTRIES = [
  'Argentina', 'Australia', 'Austria', 'Bahamas', 'Barbados', 'Belgium', 'Bolivia', 'Brazil', 'Canada', 'Chile', 'China',
  'Colombia', 'Costa Rica', 'Czech Republic', 'Denmark', 'Dominican Republic', 'Ecuador', 'El Salvador', 'Finland', 'France',
  'Germany', 'Guatemala', 'Guyana', 'Honduras', 'India', 'Ireland', 'Italy', 'Jamaica', 'Japan', 'Mexico', 'Netherlands',
  'Norway', 'Panama', 'Paraguay', 'Peru', 'Poland', 'Portugal', 'Russia', 'South Korea', 'Spain', 'Sweden', 'Switzerland',
  'Trinidad', 'Turkey', 'United Kingdom', 'Uruguay', 'Venezuela', 'Vietnam',
];
const US_MISSION = /\b(?:US|U\.S\.|American)\s+(?:embassy|consulate|diplomats?)/i;

/**
 * Countries named in pull-out headlines. One withdrawal makes dozens of headlines,
 * so headlines alone would count the same event many times. The US is in nearly
 * every headline, so it counts only when its own mission is named.
 */
export function countriesNamed(titles: string[]): string[] {
  const named = COUNTRIES.filter(c => titles.some(t => new RegExp(`\\b${c}\\b`, 'i').test(t)));
  return titles.some(t => US_MISSION.test(t)) ? ['US', ...named] : named;
}
