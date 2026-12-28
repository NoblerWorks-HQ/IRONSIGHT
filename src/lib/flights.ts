export type FlightSourceHealth = 'ok' | 'partial' | 'unavailable';

// adsb.lol answers with an `ac` array. A rejected request or any other body
// shape means that source did not answer.
export function hasAircraftList(value: unknown): boolean {
  return Array.isArray((value as { ac?: unknown } | null | undefined)?.ac);
}

// Both feeds failing is an outage, not an empty sky. One failing leaves a
// partial picture, which the UI labels as incomplete.
export function flightSourceHealth(milOk: boolean, regionOk: boolean): FlightSourceHealth {
  if (milOk && regionOk) return 'ok';
  return milOk || regionOk ? 'partial' : 'unavailable';
}

export const FLIGHT_SOURCE_UNAVAILABLE = { error: 'adsb.lol unavailable' } as const;