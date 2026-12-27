import type { AirspaceRestriction } from './types/api';

// FAA temporary flight restrictions (public list, no key). US airspace only:
// it says nothing about the airspace of Cuba itself.
export interface FaaTfr {
  notam_id: string;
  type: string;
  facility: string; // air traffic centre, e.g. ZMA = Miami
  state: string;
  description: string;
  creation_date: string; // MM/DD/YYYY
}

export function parseRestrictions(list: FaaTfr[], facilities: string[]): AirspaceRestriction[] {
  return list.filter(t => facilities.includes(t.facility)).flatMap(t => {
    const [, month, day, year] = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(t.creation_date) ?? [];
    if (!year) return [];
    return [{
      id: t.notam_id,
      kind: t.type,
      place: t.description.split(/,\s*(?:Mon|Tues|Wednes|Thurs|Fri|Satur|Sun)day/)[0].trim(),
      created: `${year}-${month}-${day}`,
      // Presidential travel (Palm Beach) and stadium events are everyday closures.
      routine: /^(?:VIP|UAS PUBLIC GATHERING|SPORTS)/i.test(t.type),
    }];
  }).sort((a, b) => b.created.localeCompare(a.created));
}

/** Issued within the last `days` days. The list gives a date, not a time. */
export function isNewRestriction(r: AirspaceRestriction, now: number, days = 3): boolean {
  return now - Date.parse(`${r.created}T00:00:00Z`) < days * 86_400_000;
}
