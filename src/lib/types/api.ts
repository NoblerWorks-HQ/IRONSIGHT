// Shapes of the /api/* JSON responses, defined once. The route handlers build
// these; the panels and ConflictMap read them. Type-only: nothing here exists
// at runtime, so moving a definition here cannot change behaviour.

// --- /api/telegram ---
export interface TelegramPost {
  channel: string;
  channelLabel: string;
  color: string;
  postId: number;
  text: string;
  untranslated: boolean; // text is still in its original language
  date: string;
  url: string;
}
export interface TelegramData {
  posts: TelegramPost[];
  channels: string[];
  unreachable: string[]; // labels of channels whose page did not load
  updated: string;
}

// --- /api/regional-alerts ---
export interface CountryEvent {
  title: string;
  source: string;
  time: string;
  url: string;
  severity: 'critical' | 'high' | 'medium' | 'low';
  hoursAgo: number;
}
// NO DATA = the news search for that country failed; it must not read as CLEAR.
export type RegionalLevel = 'CRITICAL' | 'ALERT' | 'MONITORING' | 'NO DATA' | 'CLEAR';
export interface CountryAlert {
  name: string;
  flag: string;
  events: CountryEvent[];
  level: RegionalLevel;
}
export interface RegionalData {
  alerts: CountryAlert[];
  updated: string;
}

// --- /api/ships ---
export interface NavalVessel {
  name: string;
  hull: string;
  type: string;
  class: string;
  navy: string;
  lat: number;
  lon: number;
  status: string;
  region: string;
  lastReported: string | null; // YYYY-MM-DD of the public report; null = not recorded
  sourceUrl?: string;
  group?: string;
}
export interface NavalData {
  totalTracked: number;
  ships: NavalVessel[];
  updated: string;
  note: string;
}

// --- /api/strikes (the response is a bare array) ---
export interface StrikeEvent {
  id: string;
  date: string;
  category: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  title: string;
  source: string;
  url: string;
  country: string;
}

// --- /api/drones ---
export interface Drone {
  id: string;
  type: string; // raw threat_type
  label: string; // display label, e.g. "Shahed Drone"
  color: string;
  lat: number;
  lng: number;
  heading: number; // degrees
  count: number;
  place: string; // destination/place in Latin letters
  text: string; // translated description
  time: string;
  confidence: number; // 0-100
  trail: [number, number][];
}
export interface DroneData {
  drones: Drone[];
  count: number;
  ballisticThreat: boolean;
  source: string | null;
  error?: string;
}

// --- /api/alerts ---
export interface AlertEvent {
  id: string;
  time: string;
  type: string;
  threat: string;
  threatOriginal: string;
  untranslated?: boolean; // some of the text is still in its original language
  locations: string[];
  locationsOriginal: string[];
  source: string;
  active: boolean;
}
export interface AlertData {
  status: 'ACTIVE' | 'CLEAR';
  activeCount: number;
  alerts: AlertEvent[];
  lastChecked: string;
  sourceOk: boolean; // false = the provider did not answer, so CLEAR is not confirmed
  noFeed?: boolean; // the theater has no siren feed at all
}

// --- /api/flights ---
export interface MilFlight {
  icao24: string;
  callsign: string;
  origin: string;
  lat: number;
  lon: number;
  altitude: number;
  heading: number;
  speed: number;
  type: string;
  aircraftType: string;
  registration: string;
  description: string;
  squawk: string;
  isMilitary: boolean;
  isInteresting: boolean;
}
export interface FlightData {
  total: number;
  military: number;
  flights: MilFlight[];
  source: string;
  updated: string;
}

// --- /api/chokepoints ---
export interface ChokepointTraffic {
  id: string;
  name: string;
  latestDate: string; // YYYY-MM-DD, the newest day PortWatch has published
  dailyAvg: number; // ships per day over the 7 days ending latestDate
  tankerAvg: number;
  yearAgoAvg: number | null;
  changePercent: number | null; // null = baseline missing or too small to compare
}
export interface ChokepointData {
  chokepoints: ChokepointTraffic[];
  source: string;
  updated: string;
}

// --- /api/connectivity ---
export type ConnectivityStatus = 'NORMAL' | 'DEGRADED' | 'OUTAGE' | 'BLACKOUT' | 'UNKNOWN';
export interface CountryConnectivity {
  code: string;
  name: string;
  flag: string;
  probing: number | null; // responding networks, % of the 7-day median
  routing: number | null; // announced networks (BGP), % of the 7-day median
  status: ConnectivityStatus;
}
export interface ConnectivityData {
  countries: CountryConnectivity[];
  source: string;
  updated: string;
}

// --- /api/oil ---
export interface OilData {
  type: string;
  name: string;
  price: number;
  change: number;
  changePercent: number;
  error?: boolean;
}
