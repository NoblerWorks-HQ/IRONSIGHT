// Per-conflict configuration types.
//
// A ConflictConfig holds EVERY value the dashboard currently hardcodes for the
// Iran/Israel theater, so the same UI + API routes can be repointed at a
// different conflict by swapping the config object.
//
// This module is plain TS (no React, no browser APIs) so it can be imported by
// BOTH client components (via the conflict context) and server API routes
// (via the ?conflict= query param). Keep it free of client-only imports.

import type { FleetArea } from '../fleet';

export type ConflictKey = 'iran-israel' | 'russia-ukraine' | 'cuba' | 'mexico';

export interface MapCity {
  name: string;
  lat: number;
  lon: number;
  country: string;
  capital: boolean;
}

export interface LaunchSite {
  name: string;
  lat: number;
  lon: number;
  range: number; // km
}

export interface BBox {
  latMin: number;
  latMax: number;
  lonMin: number;
  lonMax: number;
}

export interface RegionBox extends BBox {
  name: string;
}

export interface TimeZoneEntry {
  label: string;
  zone: string;
  flag: string;
}

export interface TelegramChannel {
  name: string;
  label: string;
  color: string;
  // Set for a foreign language in Latin script, which cannot be detected from the text.
  lang?: 'es';
}

export interface NewsFeedSource {
  url: string;
  name: string;
  section?: string;
  // If true, items from this source bypass the relevance keyword filter
  // (used for outlets that are inherently on-topic for this conflict).
  unfiltered?: boolean;
  // Same meaning as TelegramChannel.lang.
  lang?: 'es';
}

export interface CountryQuery {
  country: string;
  flag: string;
  query: string;
}

export interface StaticShip {
  name: string;
  hull: string;
  type: string;
  class: string;
  navy: string;
  lat: number;
  lon: number;
  status: string;
  region: string;
  group?: string;
  // Date (YYYY-MM-DD) and link of the public report that placed the vessel.
  // Leave both out when unknown: the UI then says so instead of implying "now".
  reportedAt?: string;
  sourceUrl?: string;
}

export interface ColorMatchRule {
  // Substring matched against a flight "origin" string; first match wins.
  match: string;
  color: string;
}

export interface MissileOrigin {
  // Keyword found in an alert threat string that identifies the launch origin.
  match: string;
  coords: [number, number];
}

// ---- Client-facing config (read via the conflict context in the browser) ----
export interface ClientConfig {
  // Map
  mapCenter: [number, number];
  mapZoom: number;
  cities: MapCity[];
  // country -> city-dot color; `default` used for non-belligerent countries
  cityColors: Record<string, string>;
  launchSites: LaunchSite[];
  // geocode table: lowercased key -> coordinates
  strikeLocations: Record<string, [number, number]>;
  // ordered [key, DisplayName] pairs for strike geocoding (specific places only)
  strikeTargets: [string, string][];
  // lowercased alert-city name -> coordinates (for siren markers / arcs)
  alertCities: Record<string, [number, number]>;
  // fallback center used when an alert has no resolvable city
  alertFallbackCenter: [number, number];
  // default launch origin for missile arcs + named origins by threat keyword
  defaultMissileOrigin: [number, number];
  missileOrigins: MissileOrigin[];
  // flight marker colors by origin substring
  flightColors: ColorMatchRule[];
  // navy -> color (map markers)
  navyColors: Record<string, string>;

  // ThreatClock
  timeZones: TimeZoneEntry[];

  // NewsFeed presentational source colors (falls back to a neutral gray)
  sourceColors: Record<string, string>;

  // NavalPanel
  navyOrder: string[];
  maritimeRegions: string[];

  // RegionalAlertsPanel
  countryColors: Record<string, string>;

  // SatellitePanel reverse-geocode boxes + default label
  regionBoxes: RegionBox[];
  defaultRegion: string;

  // AlertsPanel branding
  alertSystemName: string;   // e.g. "Pikud HaOref"
  alertStatusTitle: string;  // e.g. "ISRAEL ALERT STATUS"

  // false = no public siren feed exists for this theater. The UI must say so
  // and never show "all clear".
  hasAlertFeed: boolean;

  // Phrases to ignore when classifying headlines by keyword (lib/headlines.ts)
  headlineNoise?: RegExp;
  // Words that mark a headline as a strike, and that a report must contain to be
  // pinned on the map (default: a loose list)
  attackWords?: RegExp;

  // Real-time drone/threat tracker layer on the map (only some theaters have a source)
  hasDroneTracker: boolean;

  // Daily power-grid report and FAA airspace list (only some theaters have them)
  hasGridFeed?: boolean;
  hasAirspaceFeed?: boolean;
}

// ---- Server-facing config (read in API routes by ?conflict= param) ----
export interface ServerConfig {
  // strikes route
  strikeQueries: string[];
  // A strike headline must match this to count (Google News search is loose and
  // returns strikes elsewhere). Unset = every result counts.
  strikeAbout?: RegExp;
  countryAttribution: { match: string[]; country: string }[];
  defaultCountry: string;

  // conflicts route (location string only — the map geocodes coords separately)
  conflictQueries: string[];
  conflictLocations: { match: string[]; location: string }[];

  // regional-alerts route
  countryQueries: CountryQuery[];

  // polymarket route
  polymarketKeywords: RegExp;
  polymarketExclude: RegExp;

  // fires route bounding box
  firesBBox: BBox;

  // flights route
  flightsCenter: { lat: number; lon: number; dist: number };
  flightsBBox: BBox;

  // news route
  newsFeeds: NewsFeedSource[];
  newsRelevanceKeywords: RegExp;

  // telegram route
  telegramChannels: TelegramChannel[];

  // ships route
  ships: StaticShip[];
  shipRegions: string[];
  // Sections of the weekly USNI fleet report that belong to this theater
  fleetAreas: FleetArea[];

  // diplomacy route: Google News query, and what a headline must be about
  diplomacyQuery: string;
  diplomacyAbout: RegExp;

  // grid route: Telegram channel that posts the daily power report
  gridChannel?: string;
  // airspace route: FAA air traffic centres to list (ZMA = Miami, ZSU = San Juan)
  airspaceFacilities?: string[];
  // Only restrictions whose type or place matches (unset = all in those centres)
  airspaceAbout?: RegExp;

  // chokepoints route: IMF PortWatch ids to compare with last year
  chokepoints: { id: string; name: string }[];

  // connectivity route: ISO country codes to check on IODA
  connectivityCountries: { code: string; name: string; flag: string }[];

  // alerts route: which provider drives the air-raid feed
  alertProvider: 'tzevaadom' | 'ubilling' | 'none';

  // drones route: real-time drone/missile track provider (undefined = none)
  droneProvider?: 'neptun';
}

export interface ConflictConfig {
  key: ConflictKey;
  // Short label for the toggle, e.g. "IRAN / ISRAEL"
  label: string;
  // 'war' = active fighting. 'watch' = tension or build-up with no confirmed
  // attack: the UI marks it, so it is not read as a war (or a low score as calm).
  // 'ceasefire' = the fighting has stopped by agreement but could resume.
  status: 'war' | 'ceasefire' | 'watch';
  // Show the BUILD-UP tile even when status is not 'watch': for a war that began
  // with limited strikes, where a further build-up is still the signal to follow.
  buildUp?: boolean;
  // Longer theater description shown in the header subtitle
  theater: string;
  client: ClientConfig;
  server: ServerConfig;
}
