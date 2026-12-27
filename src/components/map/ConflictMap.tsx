'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { useConflictFeed } from '@/lib/hooks';
import { useConflict } from '@/lib/conflicts/context';
import type { ColorMatchRule } from '@/lib/conflicts';
import { esc } from '@/lib/escapeHtml';
import { stripPhrases } from '@/lib/headlines';
import { shipReportAge } from '@/lib/ships';
import { addStrikeMarker, geocodeStrike } from './strike-position';
import { GIBS_ATTRIBUTION, GIBS_LAYER_LABEL, GIBS_MAX_NATIVE_ZOOM, GIBS_MIN_DATE, clampGibsDate, gibsTileUrl, isBlankTile, latestGibsDate, readSatellitePref, shiftGibsDate, writeSatellitePref } from '@/lib/gibs';
import type { FlightData, NavalData, AlertData, StrikeEvent as StrikeData, TelegramData, DroneData } from '@/lib/types/api';
import type { ConflictEvent } from '@/types';
import type { GeometryCollection, Topology } from 'topojson-specification';

let L: typeof import('leaflet') | null = null;

interface MapProps {
  className?: string;
}

// === HELPERS (conflict data comes from config via useConflict) ===

function getFlightColor(origin: string, rules: ColorMatchRule[]): string {
  for (const rule of rules) {
    if (origin.includes(rule.match)) return rule.color;
  }
  return '#ffaa00';
}

function animateMarker(marker: L.Marker, targetLat: number, targetLon: number, duration: number) {
  const start = marker.getLatLng();
  const startTime = performance.now();
  const dlat = targetLat - start.lat;
  const dlon = targetLon - start.lng;
  if (Math.abs(dlat) < 0.001 && Math.abs(dlon) < 0.001) return;
  function step(now: number) {
    const t = Math.min((now - startTime) / duration, 1);
    const ease = 1 - Math.pow(1 - t, 3);
    marker.setLatLng([start.lat + dlat * ease, start.lng + dlon * ease]);
    if (t < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

// Draw an animated arc between two points (missile trajectory) — loops until cancelled
function drawMissileArc(map: L.Map, from: [number, number], to: [number, number], color: string, layerGroup: L.LayerGroup): () => void {
  if (!L) return () => {};
  const points: [number, number][] = [];
  const steps = 40;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const lat = from[0] + (to[0] - from[0]) * t;
    const lon = from[1] + (to[1] - from[1]) * t;
    const arcHeight = Math.sin(t * Math.PI) * 3;
    points.push([lat + arcHeight, lon]);
  }

  let cancelled = false;

  const polyline = L.polyline([], {
    color,
    weight: 2,
    opacity: 0.8,
    dashArray: '6, 4',
    className: 'missile-arc',
  }).addTo(layerGroup);

  const warhead = L.circleMarker(from, {
    radius: 4, color, fillColor: color, fillOpacity: 1, weight: 0,
  }).addTo(layerGroup);

  function animateLoop() {
    if (cancelled) return;
    let currentStep = 0;

    function step() {
      if (cancelled) return;
      if (currentStep >= points.length) {
        // Impact flash
        const impact = L!.circleMarker(to, {
          radius: 15, color: '#ff3366', fillColor: '#ff3366', fillOpacity: 0.6, weight: 2,
          className: 'alert-flash',
        }).addTo(layerGroup);
        setTimeout(() => { try { layerGroup.removeLayer(impact); } catch {} }, 2000);

        // Reset and loop after a pause
        setTimeout(() => {
          if (cancelled) return;
          polyline.setLatLngs([]);
          warhead.setLatLng(from);
          animateLoop();
        }, 3000);
        return;
      }
      polyline.setLatLngs(points.slice(0, currentStep + 1));
      warhead.setLatLng(points[currentStep]);
      currentStep++;
      setTimeout(step, 50);
    }
    step();
  }
  animateLoop();

  // Return cancel function
  return () => {
    cancelled = true;
    try {
      layerGroup.removeLayer(polyline);
      layerGroup.removeLayer(warhead);
    } catch {}
  };
}

export default function ConflictMap({ className }: MapProps) {
  const { config } = useConflict();
  const cfg = config.client;
  const [mounted, setMounted] = useState(false);
  const mapRef = useRef<L.Map | null>(null);

  // Layer groups
  const cityLayerRef = useRef<L.LayerGroup | null>(null);
  const airLayerRef = useRef<L.LayerGroup | null>(null);
  const navalLayerRef = useRef<L.LayerGroup | null>(null);
  const alertLayerRef = useRef<L.LayerGroup | null>(null);
  const strikeLayerRef = useRef<L.LayerGroup | null>(null);
  const rangeLayerRef = useRef<L.LayerGroup | null>(null);
  const toolLayerRef = useRef<L.LayerGroup | null>(null);
  const droneLayerRef = useRef<L.LayerGroup | null>(null);

  // Marker tracking
  const airMarkersRef = useRef<Map<string, L.Marker>>(new Map());
  const navalMarkersRef = useRef<Map<string, L.Marker>>(new Map());
  const droneMarkersRef = useRef<Map<string, L.Marker>>(new Map());
  const droneTrailsRef = useRef<Map<string, L.Polyline>>(new Map());
  const citiesDrawnRef = useRef(false);
  const highlightRef = useRef<L.CircleMarker | null>(null);

  // Flight trail tracking: icao24 -> array of past positions
  const flightTrailsRef = useRef<Map<string, [number, number][]>>(new Map());
  const activeTrailRef = useRef<{ id: string; polyline: L.Polyline } | null>(null);

  // Distance measurement
  const [measureMode, setMeasureMode] = useState(false);
  const measurePointsRef = useRef<L.LatLng[]>([]);
  const measureLayerRef = useRef<L.LayerGroup | null>(null);

  // Range rings toggle
  const [showRangeRings, setShowRangeRings] = useState(false);

  // Previous alert status for detecting new alerts
  const prevAlertStatusRef = useRef<string>('CLEAR');
  const alertMarkersRef = useRef<{ signature: string; group: L.LayerGroup } | null>(null);
  const arcCancellersRef = useRef<(() => void)[]>([]);

  // Data feeds (conflict-aware — append ?conflict= automatically)
  const { data: flights } = useConflictFeed<FlightData>('/api/flights', 180000);
  const { data: naval } = useConflictFeed<NavalData>('/api/ships', 300000);
  const { data: alerts } = useConflictFeed<AlertData>('/api/alerts', 15000);
  const { data: conflicts } = useConflictFeed<ConflictEvent[]>('/api/conflicts', 180000);
  const { data: strikes } = useConflictFeed<StrikeData[]>('/api/strikes', 120000);
  const { data: telegram } = useConflictFeed<TelegramData>('/api/telegram', 60000);
  const { data: droneData } = useConflictFeed<DroneData>('/api/drones', 20000);

  const [showMilAir, setShowMilAir] = useState(true);
  const [showNaval, setShowNaval] = useState(true);
  const [showCities, setShowCities] = useState(true);
  const [showStrikes, setShowStrikes] = useState(true);

  // NASA GIBS daily satellite imagery: off unless the user turned it on. The choice
  // is saved, so it survives the theater switch (which remounts this map) and reloads.
  // This component is client-only (dynamic, ssr: false), so storage is readable here.
  const [showSatellite, setShowSatellite] = useState(() => readSatellitePref(typeof window === 'undefined' ? undefined : window.localStorage));
  const [satDate, setSatDate] = useState(() => latestGibsDate());
  const [satMissing, setSatMissing] = useState(false);
  const toggleSatellite = () => {
    const next = !showSatellite;
    setShowSatellite(next);
    writeSatellitePref(window.localStorage, next);
  };

  useEffect(() => {
    import('leaflet').then(leaflet => { L = leaflet; setMounted(true); });
  }, []);

  // Initialize map
  useEffect(() => {
    if (!mounted || !L) return;
    const container = document.getElementById('conflict-map');
    if (!container || mapRef.current) return;

    const map = L.map('conflict-map', {
      center: cfg.mapCenter, zoom: cfg.mapZoom, zoomControl: false, attributionControl: false,
      // Land is bundled Natural Earth 1:50m geometry (see COUNTRY LAND layer below);
      // past zoom 8 its coastlines get visibly coarse.
      maxZoom: 8,
    });

    // No basemap tiles: CARTO's free dark tiles now need an API key and watermark
    // every tile. The land, coastlines and borders are drawn from bundled Natural
    // Earth data below, and the map container's background is the ocean.
    L.control.attribution({ position: 'bottomright', prefix: false })
      .addAttribution('<a href="https://www.naturalearthdata.com/" target="_blank" rel="noopener noreferrer">Natural Earth</a>')
      .addTo(map);
    L.control.zoom({ position: 'bottomright' }).addTo(map);

    cityLayerRef.current = L.layerGroup().addTo(map);
    airLayerRef.current = L.layerGroup().addTo(map);
    navalLayerRef.current = L.layerGroup().addTo(map);
    alertLayerRef.current = L.layerGroup().addTo(map);
    strikeLayerRef.current = L.layerGroup().addTo(map);
    rangeLayerRef.current = L.layerGroup().addTo(map);
    toolLayerRef.current = L.layerGroup().addTo(map);
    droneLayerRef.current = L.layerGroup().addTo(map);
    measureLayerRef.current = L.layerGroup().addTo(map);

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      cityLayerRef.current = null;
      airLayerRef.current = null;
      navalLayerRef.current = null;
      alertLayerRef.current = null;
      strikeLayerRef.current = null;
      rangeLayerRef.current = null;
      toolLayerRef.current = null;
      droneLayerRef.current = null;
      measureLayerRef.current = null;
      airMarkersRef.current.clear();
      navalMarkersRef.current.clear();
      droneMarkersRef.current.clear();
      droneTrailsRef.current.clear();
      citiesDrawnRef.current = false;
      flightTrailsRef.current.clear();
    };
  }, [mounted]);

  // Every layer effect below lists `mounted`: a feed can answer before Leaflet
  // has loaded, and would otherwise stay undrawn until its next poll.

  // === COUNTRY LAND, COASTLINES AND BORDERS ===
  // Natural Earth 1:50m countries (world-atlas TopoJSON), lazy-loaded with the map and
  // drawn as SVG in their own pane under every overlay. Colours come from CSS
  // (.map-land / .map-coast / .map-border -> --map-* variables), so light / dark mode
  // and the accent presets restyle the map without a redraw. No third-party requests.
  useEffect(() => {
    if (!L || !mapRef.current) return;
    const map = mapRef.current;
    let layers: L.Layer[] = [];
    let cancelled = false;
    if (!map.getPane('land')) {
      const pane = map.createPane('land');
      pane.style.zIndex = '200'; // below overlayPane (400), where every marker and line lives
      pane.style.pointerEvents = 'none';
    }
    // Coastlines and borders sit above the satellite imagery (250), land fill below it.
    if (!map.getPane('landlines')) {
      const pane = map.createPane('landlines');
      pane.style.zIndex = '260';
      pane.style.pointerEvents = 'none';
    }
    Promise.all([import('world-atlas/countries-50m.json'), import('topojson-client')])
      .then(([atlasModule, topo]) => {
        if (cancelled || !L || !mapRef.current) return;
        const atlas = (atlasModule.default ?? atlasModule) as unknown as Topology<{ countries: GeometryCollection }>;
        const countries = atlas.objects.countries;
        const opts = { pane: 'land', interactive: false } as const;
        const lines = { pane: 'landlines', interactive: false } as const;
        layers = [
          L.geoJSON(topo.feature(atlas, countries), { ...opts, style: { className: 'map-land', stroke: false } }),
          L.geoJSON(topo.mesh(atlas, countries, (a, b) => a === b), { ...lines, style: { className: 'map-coast', fill: false } }),
          L.geoJSON(topo.mesh(atlas, countries, (a, b) => a !== b), { ...lines, style: { className: 'map-border', fill: false } }),
        ];
        layers.forEach(l => l.addTo(mapRef.current!));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
      layers.forEach(l => { try { map.removeLayer(l); } catch {} });
    };
  }, [mounted]);

  // === DISTANCE MEASUREMENT TOOL ===
  useEffect(() => {
    if (!L || !mapRef.current || !measureLayerRef.current) return;
    const map = mapRef.current;

    if (!measureMode) {
      measurePointsRef.current = [];
      measureLayerRef.current.clearLayers();
      map.getContainer().style.cursor = '';
      return;
    }

    map.getContainer().style.cursor = 'crosshair';

    const onClick = (e: L.LeafletMouseEvent) => {
      if (!measureMode || !L || !measureLayerRef.current) return;

      measurePointsRef.current.push(e.latlng);
      const pts = measurePointsRef.current;

      // Add point marker
      L.circleMarker(e.latlng, {
        radius: 5, color: '#ffaa00', fillColor: '#ffaa00', fillOpacity: 1, weight: 0,
      }).addTo(measureLayerRef.current);

      if (pts.length === 2) {
        const dist = pts[0].distanceTo(pts[1]);
        const distKm = (dist / 1000).toFixed(1);
        const distMi = (dist / 1609.34).toFixed(1);
        const distNm = (dist / 1852).toFixed(1);

        // Draw line
        L.polyline([pts[0], pts[1]], {
          color: '#ffaa00', weight: 2, dashArray: '8, 6', opacity: 0.8,
        }).addTo(measureLayerRef.current);

        // Distance label at midpoint
        const midLat = (pts[0].lat + pts[1].lat) / 2;
        const midLng = (pts[0].lng + pts[1].lng) / 2;
        L.marker([midLat, midLng], {
          icon: L.divIcon({
            className: 'measure-label',
            html: `<div style="background:rgba(var(--bg-primary-rgb), 0.9);border:1px solid var(--amber);padding:3px 6px;border-radius:3px;color:var(--amber);font-family:monospace;font-size:10px;white-space:nowrap;">
              ${distKm} km | ${distMi} mi | ${distNm} nm
            </div>`,
            iconAnchor: [60, 12],
          }),
        }).addTo(measureLayerRef.current);

        // Reset for next measurement
        measurePointsRef.current = [];
      }
    };

    map.on('click', onClick);
    return () => { map.off('click', onClick); };
  }, [measureMode]);

  // === FOCUS events from panels ===
  useEffect(() => {
    if (!L || !mapRef.current) return;
    const handleFocus = (e: Event) => {
      const { id, lat, lon, type } = (e as CustomEvent).detail;
      const map = mapRef.current;
      if (!map || !L) return;

      map.flyTo([lat, lon], 8, { duration: 1.2 });

      if (highlightRef.current) { map.removeLayer(highlightRef.current); highlightRef.current = null; }

      const color = type === 'ship' ? '#00d4ff' : '#00aaff';
      const highlight = L.circleMarker([lat, lon], {
        radius: 20, color, fillColor: color, fillOpacity: 0.15, weight: 2, dashArray: '4, 4', className: 'highlight-pulse',
      });
      highlight.addTo(map);
      highlightRef.current = highlight;

      const markersMap = type === 'aircraft' ? airMarkersRef.current : navalMarkersRef.current;
      const marker = markersMap.get(id);
      if (marker) marker.openPopup();

      setTimeout(() => {
        if (highlightRef.current === highlight && map) { map.removeLayer(highlight); highlightRef.current = null; }
      }, 8000);
    };

    window.addEventListener('map-focus', handleFocus);
    return () => window.removeEventListener('map-focus', handleFocus);
  }, [mounted]);

  // === CITIES — track markers for dynamic popups ===
  const cityMarkersRef = useRef<Map<string, L.CircleMarker>>(new Map());

  useEffect(() => {
    if (!L || !cityLayerRef.current || citiesDrawnRef.current) return;
    cfg.cities.forEach(city => {
      const size = city.capital ? 5 : 3;
      const color = cfg.cityColors[city.country] || cfg.cityColors.default || '#999999';
      const marker = L!.circleMarker([city.lat, city.lon], { radius: size, color, fillColor: color, fillOpacity: 0.6, weight: 1 });
      marker.bindTooltip(esc(city.name), { permanent: city.capital, direction: 'right', offset: [8, 0], className: 'city-label' });
      marker.bindPopup(''); // Will be set dynamically on click
      cityLayerRef.current!.addLayer(marker);
      cityMarkersRef.current.set(city.name, marker);
    });
    citiesDrawnRef.current = true;
  }, [mounted]);

  // Update city popups when conflict/alert data changes
  useEffect(() => {
    if (!cityMarkersRef.current.size) return;

    cfg.cities.forEach(city => {
      const marker = cityMarkersRef.current.get(city.name);
      if (!marker) return;

      // Find recent strikes mentioning this city/country
      const cityKey = city.name.toLowerCase();
      const countryKey = city.country.toLowerCase();
      const recentStrikes = (conflicts || [])
        .filter(e => {
          const text = `${e.description} ${e.location}`.toLowerCase();
          return text.includes(cityKey) || text.includes(countryKey);
        })
        .slice(0, 3);

      // Find active alerts for this city (Israeli cities only)
      const activeAlerts: string[] = [];
      if (alerts?.status === 'ACTIVE') {
        alerts.alerts.forEach(a => {
          a.locations.forEach(loc => {
            if (loc.toLowerCase().trim() === cityKey) {
              activeAlerts.push(`${esc(a.type)}: ${esc(a.threat)}`);
            }
          });
        });
      }

      // Build popup HTML
      let html = `<div style="font-family:monospace;font-size:11px;color:#000;min-width:220px;max-width:300px;max-height:250px;overflow-y:auto;">`;
      html += `<strong style="font-size:13px;">${esc(city.name)}</strong><br/>`;
      html += `<span style="color:#666;">${esc(city.country)}${city.capital ? ' (Capital)' : ''}</span>`;

      if (activeAlerts.length > 0) {
        html += `<div style="margin-top:6px;padding:4px 6px;background:#fff0f0;border:1px solid #ff3366;border-radius:3px;">`;
        html += `<strong style="color:#ff3366;">ACTIVE ALERTS</strong><br/>`;
        activeAlerts.forEach(a => { html += `<span style="color:#cc0000;font-size:10px;">${a}</span><br/>`; });
        html += `</div>`;
      }

      if (recentStrikes.length > 0) {
        html += `<div style="margin-top:6px;border-top:1px solid #ddd;padding-top:4px;">`;
        html += `<strong style="color:#ff6600;font-size:10px;">RECENT EVENTS</strong><br/>`;
        recentStrikes.forEach(s => {
          const timeStr = new Date(s.date).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
          html += `<div style="margin:2px 0;font-size:10px;">`;
          html += `<span style="color:${s.type === 'STRIKE' ? '#ff3300' : s.type === 'DRONE' ? '#ff6600' : '#666'};font-weight:bold;">${esc(s.type)}</span> `;
          html += `${esc(s.description.substring(0, 80))}${s.description.length > 80 ? '...' : ''}`;
          html += `<br/><span style="color:#999;font-size:9px;">${esc(s.source)} • ${timeStr}</span>`;
          html += `</div>`;
        });
        html += `</div>`;
      }

      if (recentStrikes.length === 0 && activeAlerts.length === 0) {
        html += `<div style="margin-top:4px;color:#999;font-size:10px;">No recent events reported</div>`;
      }

      html += `</div>`;
      marker.setPopupContent(html);
    });
  }, [mounted, conflicts, alerts]);

  // City/air/naval visibility toggles
  useEffect(() => { if (mapRef.current && cityLayerRef.current) { showCities ? mapRef.current.addLayer(cityLayerRef.current) : mapRef.current.removeLayer(cityLayerRef.current); } }, [showCities]);
  useEffect(() => { if (mapRef.current && airLayerRef.current) { showMilAir ? mapRef.current.addLayer(airLayerRef.current) : mapRef.current.removeLayer(airLayerRef.current); } }, [showMilAir]);
  useEffect(() => { if (mapRef.current && navalLayerRef.current) { showNaval ? mapRef.current.addLayer(navalLayerRef.current) : mapRef.current.removeLayer(navalLayerRef.current); } }, [showNaval]);
  useEffect(() => { if (mapRef.current && strikeLayerRef.current) { showStrikes ? mapRef.current.addLayer(strikeLayerRef.current) : mapRef.current.removeLayer(strikeLayerRef.current); } }, [showStrikes]);

  // === AIRCRAFT with trail tracking ===
  const showTrailForAircraft = useCallback((icao24: string) => {
    if (!L || !mapRef.current || !toolLayerRef.current) return;

    // Remove existing trail
    if (activeTrailRef.current) {
      try { toolLayerRef.current.removeLayer(activeTrailRef.current.polyline); } catch {}
      activeTrailRef.current = null;
    }

    const trail = flightTrailsRef.current.get(icao24);
    if (!trail || trail.length < 2) return;

    const color = '#00aaff';
    const polyline = L.polyline(trail, {
      color, weight: 1.5, opacity: 0.6, dashArray: '4, 4',
    }).addTo(toolLayerRef.current);

    activeTrailRef.current = { id: icao24, polyline };
  }, []);

  const hideTrail = useCallback(() => {
    if (activeTrailRef.current && toolLayerRef.current) {
      try { toolLayerRef.current.removeLayer(activeTrailRef.current.polyline); } catch {}
      activeTrailRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (!L || !airLayerRef.current || !flights?.flights) return;

    const currentIds = new Set<string>();

    flights.flights.forEach(f => {
      const id = f.icao24;
      currentIds.add(id);
      const color = getFlightColor(f.origin, cfg.flightColors);

      // Record position for trail
      if (!flightTrailsRef.current.has(id)) flightTrailsRef.current.set(id, []);
      const trail = flightTrailsRef.current.get(id)!;
      const lastPos = trail[trail.length - 1];
      if (!lastPos || Math.abs(lastPos[0] - f.lat) > 0.001 || Math.abs(lastPos[1] - f.lon) > 0.001) {
        trail.push([f.lat, f.lon]);
        if (trail.length > 100) trail.shift(); // Keep last 100 positions
      }

      // Update active trail polyline if this aircraft is selected
      if (activeTrailRef.current?.id === id) {
        showTrailForAircraft(id);
      }

      const existing = airMarkersRef.current.get(id);
      const popupContent = `
        <div style="font-family:monospace;font-size:11px;color:#000;min-width:180px;">
          <strong style="color:${esc(color)}">${esc(f.callsign || f.icao24)}</strong><br/>
          <strong>${esc(f.type)}</strong><br/>
          ${f.aircraftType ? `Platform: ${esc(f.aircraftType)}${f.registration ? ` (${esc(f.registration)})` : ''}<br/>` : ''}
          Origin: ${esc(f.origin)}<br/>
          Alt: ${esc(f.altitude?.toLocaleString())} ft<br/>
          Speed: ${esc(f.speed)} kts | Hdg: ${esc(f.heading)}°
          ${f.squawk ? `<br/>Squawk: ${esc(f.squawk)}` : ''}
          <br/><em style="color:#666;font-size:9px;">Click to show flight trail</em>
        </div>
      `;

      if (existing) {
        animateMarker(existing, f.lat, f.lon, 2000);
        existing.setIcon(L!.divIcon({
          className: 'mil-aircraft-marker',
          html: `<div style="font-size:14px;transform:rotate(${Number(f.heading) || 0}deg);filter:drop-shadow(0 0 4px ${esc(color)});color:${esc(color)};line-height:1;transition:transform 2s ease-out;">✈</div>`,
          iconSize: [18, 18], iconAnchor: [9, 9],
        }));
        existing.setPopupContent(popupContent);
      } else {
        const marker = L!.marker([f.lat, f.lon], {
          icon: L!.divIcon({
            className: 'mil-aircraft-marker',
            html: `<div style="font-size:14px;transform:rotate(${Number(f.heading) || 0}deg);filter:drop-shadow(0 0 4px ${esc(color)});color:${esc(color)};line-height:1;transition:transform 2s ease-out;">✈</div>`,
            iconSize: [18, 18], iconAnchor: [9, 9],
          }),
        });
        marker.bindPopup(popupContent);
        marker.bindTooltip(esc(f.callsign || f.icao24), { direction: 'top', offset: [0, -10], className: 'aircraft-label' });

        // Click to show trail, close to hide
        marker.on('click', () => showTrailForAircraft(id));
        marker.on('popupclose', () => hideTrail());

        airLayerRef.current!.addLayer(marker);
        airMarkersRef.current.set(id, marker);
      }
    });

    // Remove gone aircraft
    airMarkersRef.current.forEach((marker, id) => {
      if (!currentIds.has(id)) {
        airLayerRef.current!.removeLayer(marker);
        airMarkersRef.current.delete(id);
        flightTrailsRef.current.delete(id);
      }
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mounted, flights, showTrailForAircraft, hideTrail]);

  // === NAVAL ===
  useEffect(() => {
    if (!L || !navalLayerRef.current || !naval?.ships) return;
    const currentNames = new Set<string>();
    naval.ships.forEach(ship => {
      const id = ship.name;
      currentNames.add(id);
      const color = cfg.navyColors[ship.navy] || '#888888';
      const isSub = ship.type.toLowerCase().includes('submarine');
      const existing = navalMarkersRef.current.get(id);
      if (existing) {
        animateMarker(existing, ship.lat, ship.lon, 3000);
      } else {
        const age = shipReportAge(ship.lastReported);
        const marker = L!.marker([ship.lat, ship.lon], {
          opacity: age.stale ? 0.5 : 1,
          icon: L!.divIcon({
            className: 'naval-marker',
            html: `<div style="font-size:${isSub ? '10px' : '13px'};filter:drop-shadow(0 0 4px ${esc(color)});color:${esc(color)};line-height:1;">${isSub ? '▼' : '⛴'}</div>`,
            iconSize: [16, 16], iconAnchor: [8, 8],
          }),
        });
        marker.bindPopup(`
          <div style="font-family:monospace;font-size:11px;color:#000;min-width:180px;">
            <strong style="color:${esc(color)}">${esc(ship.name)}</strong><br/>
            ${esc(ship.hull)} &bull; ${esc(ship.class)}<br/>Type: ${esc(ship.type)}<br/>Navy: ${esc(ship.navy)}<br/>
            Status: ${esc(ship.status)}<br/>Region: ${esc(ship.region)}${ship.group ? `<br/>Group: ${esc(ship.group)}` : ''}<br/>
            Position ${esc(age.label)}, approximate${ship.sourceUrl ? ` (<a href="${esc(ship.sourceUrl)}" target="_blank" rel="noopener noreferrer">report</a>)` : ''}
          </div>
        `);
        marker.bindTooltip(esc(ship.name), { direction: 'top', offset: [0, -8], className: 'naval-label' });
        navalLayerRef.current!.addLayer(marker);
        navalMarkersRef.current.set(id, marker);
      }
    });
    navalMarkersRef.current.forEach((marker, id) => {
      if (!currentNames.has(id)) { navalLayerRef.current!.removeLayer(marker); navalMarkersRef.current.delete(id); }
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mounted, naval]);

  // === LIVE DRONE / MISSILE TRACKS (Neptun) — always on, drones + missiles together ===
  useEffect(() => {
    if (!L || !droneLayerRef.current) return;
    const drones = droneData?.drones || [];
    const currentIds = new Set<string>();

    drones.forEach(d => {
      currentIds.add(d.id);
      const timeStr = new Date(d.time).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
      const popupHtml = `
        <div style="font-family:monospace;font-size:11px;color:#000;min-width:200px;max-width:280px;">
          <strong style="color:${esc(d.color)};font-size:12px;">${esc(d.label)}${d.count > 1 ? ` ×${esc(d.count)}` : ''}</strong><br/>
          ${d.place ? `<span style="color:#333;">→ ${esc(d.place)}</span><br/>` : ''}
          <span style="color:#555;">Heading ${esc(d.heading)}° • Confidence ${esc(d.confidence)}%</span>
          ${d.text ? `<div style="margin:4px 0;line-height:1.35;">${esc(d.text)}</div>` : ''}
          <em style="color:#888;font-size:9px;">Neptun • ${timeStr}</em>
        </div>`;
      const iconHtml = `<div style="width:20px;height:20px;position:relative;">
        <div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;transform:rotate(${Number(d.heading) || 0}deg);color:${esc(d.color)};font-size:15px;line-height:1;filter:drop-shadow(0 0 5px ${esc(d.color)});">▲</div>
      </div>`;

      // Movement trail
      if (d.trail.length >= 2) {
        const existingTrail = droneTrailsRef.current.get(d.id);
        if (existingTrail) {
          existingTrail.setLatLngs(d.trail);
        } else {
          const pl = L!.polyline(d.trail, { color: d.color, weight: 1.5, opacity: 0.5, dashArray: '3, 4' }).addTo(droneLayerRef.current!);
          droneTrailsRef.current.set(d.id, pl);
        }
      }

      const existing = droneMarkersRef.current.get(d.id);
      if (existing) {
        animateMarker(existing, d.lat, d.lng, 2000);
        existing.setIcon(L!.divIcon({ className: 'drone-marker', html: iconHtml, iconSize: [20, 20], iconAnchor: [10, 10] }));
        existing.setPopupContent(popupHtml);
      } else {
        const marker = L!.marker([d.lat, d.lng], {
          icon: L!.divIcon({ className: 'drone-marker', html: iconHtml, iconSize: [20, 20], iconAnchor: [10, 10] }),
        });
        marker.bindPopup(popupHtml);
        marker.bindTooltip(`${esc(d.label)}${d.place ? ` → ${esc(d.place)}` : ''}`, { direction: 'top', offset: [0, -8], className: 'drone-label' });
        droneLayerRef.current!.addLayer(marker);
        droneMarkersRef.current.set(d.id, marker);
      }
    });

    // Remove tracks that are no longer active
    droneMarkersRef.current.forEach((marker, id) => {
      if (!currentIds.has(id)) {
        droneLayerRef.current!.removeLayer(marker);
        droneMarkersRef.current.delete(id);
      }
    });
    droneTrailsRef.current.forEach((pl, id) => {
      if (!currentIds.has(id)) {
        droneLayerRef.current!.removeLayer(pl);
        droneTrailsRef.current.delete(id);
      }
    });
  }, [mounted, droneData]);

  // === ALERTS with missile arcs ===
  useEffect(() => {
    if (!L || !alertLayerRef.current || !mapRef.current) return;

    // Only clear layers when transitioning states, not on every poll
    // This prevents missile arcs from being wiped after 5 seconds
    const isActive = alerts?.status === 'ACTIVE' && alerts.alerts.length > 0;

    if (!isActive) {
      // Cancel all looping arcs
      arcCancellersRef.current.forEach(cancel => cancel());
      arcCancellersRef.current = [];
      alertLayerRef.current.clearLayers();
    }

    if (isActive) {
      // Markers sit in their own group (arcs persist from the initial draw), and
      // are replaced only when the set of alerts changes: an open popup survives
      // the poll, and a region that has cleared leaves the map.
      const signature = alerts.alerts.map(a => `${a.type}|${a.threat}|${a.locations.join()}`).sort().join('\n');
      const drawn = alertMarkersRef.current;
      if (!drawn || drawn.signature !== signature || !alertLayerRef.current.hasLayer(drawn.group)) {
        if (drawn) alertLayerRef.current.removeLayer(drawn.group);
        const group = L.layerGroup();
        alerts.alerts.forEach(alert => {
          alert.locations.forEach(loc => {
            const coords = cfg.alertCities[loc.toLowerCase().trim()];
            if (!coords) return;
            L!.circleMarker(coords, {
              radius: 12, color: '#ff3366', fillColor: '#ff3366', fillOpacity: 0.4, weight: 2, className: 'alert-flash',
            })
              .bindPopup(`<div style="font-family:monospace;font-size:11px;color:#000;"><strong style="color:red">${esc(alert.type)}</strong><br/>${esc(loc)}<br/>${esc(alert.threat)}</div>`)
              .addTo(group);
          });
        });
        // No known location: a wide circle over the theater says only "somewhere here".
        if (group.getLayers().length === 0) {
          L.circle(cfg.alertFallbackCenter, {
            radius: 150000, color: '#ff3366', fillColor: '#ff3366', fillOpacity: 0.15,
            weight: 2, dashArray: '5, 10', className: 'alert-flash',
          })
            .bindPopup(`
              <div style="font-family:monospace;font-size:11px;color:#000;">
                <strong style="color:red">ACTIVE ALERTS</strong><br/>
                ${alerts.alerts.map(a => `${esc(a.type)}: ${esc(a.threat)}`).join('<br/>')}
              </div>
            `)
            .addTo(group);
        }
        alertLayerRef.current.addLayer(group);
        alertMarkersRef.current = { signature, group };
      }

      // Draw missile arcs on NEW alerts — only to specific alert cities. Not where
      // live tracks exist: a siren does not say what was launched or from where.
      if (prevAlertStatusRef.current !== 'ACTIVE' && !cfg.hasDroneTracker) {
        // Determine launch origin: match a threat keyword to a named origin,
        // else use the conflict's default origin.
        const threatText = alerts.alerts.map(a => a.threat.toLowerCase()).join(' ');
        const namedOrigin = cfg.missileOrigins.find(o => threatText.includes(o.match));
        const origin: [number, number] = namedOrigin ? namedOrigin.coords : cfg.defaultMissileOrigin;

        // Collect all unique alert city coordinates
        const targetCoords: [number, number][] = [];
        const seenCoords = new Set<string>();
        alerts.alerts.forEach(alert => {
          alert.locations.forEach(loc => {
            const coords = cfg.alertCities[loc.toLowerCase().trim()];
            if (coords) {
              const key = `${coords[0]},${coords[1]}`;
              if (!seenCoords.has(key)) {
                seenCoords.add(key);
                targetCoords.push(coords);
              }
            }
          });
        });

        // If no specific cities found, fall back to the theater center
        if (targetCoords.length === 0) {
          targetCoords.push(cfg.alertFallbackCenter);
        }

        // Draw one arc per target city
        targetCoords.forEach((coords, i) => {
          setTimeout(() => {
            if (alertLayerRef.current) {
              const c = drawMissileArc(mapRef.current!, origin, coords, '#ff3366', alertLayerRef.current);
              arcCancellersRef.current.push(c);
            }
          }, i * 500);
        });
      }
    }
    prevAlertStatusRef.current = alerts?.status || 'CLEAR';
  }, [mounted, alerts]);

  // === STRIKE MARKERS from conflict feed, strikes API, AND Telegram ===
  useEffect(() => {
    if (!L || !strikeLayerRef.current || !mapRef.current) return;

    strikeLayerRef.current.clearLayers();

    const cutoff = Date.now() - 24 * 60 * 60 * 1000;
    const plotted = new Set<string>(); // Dedup by title prefix
    const plottedLocations = new Set<string>(); // Dedup Telegram by location

    // Merge news data sources into a common format
    const allStrikes: { title: string; date: string; source: string; type: string; fromTelegram?: boolean }[] = [];

    // From conflicts API (priority — plotted first)
    if (conflicts) {
      conflicts.forEach(e => {
        if (e.type === 'STRIKE' || e.type === 'DRONE') {
          allStrikes.push({ title: e.description, date: e.date, source: e.source, type: e.type });
        }
      });
    }

    // From strikes API (priority — plotted first)
    if (strikes) {
      strikes.forEach(s => {
        if (s.category === 'MISSILE' || s.category === 'STRIKE' || s.category === 'DRONE') {
          allStrikes.push({ title: s.title, date: s.date, source: s.source, type: s.category });
        }
      });
    }

    // From Telegram posts (added last so they only fill gaps)
    if (telegram?.posts) {
      telegram.posts.forEach(post => {
        const t = post.text.toLowerCase();
        // Only include posts that mention strike-related keywords
        const strikeWords = ['strike', 'struck', 'hit', 'attack', 'bomb', 'missile', 'rocket',
          'drone', 'target', 'destroy', 'intercept', 'fire', 'launch', 'blast', 'explosion',
          'airstrike', 'killed', 'impact', 'barrage'];
        if (!strikeWords.some(w => t.includes(w))) return;

        let type = 'STRIKE';
        if (t.match(/missile|ballistic/)) type = 'MISSILE';
        else if (t.match(/drone|uav|shahed/)) type = 'DRONE';
        else if (t.match(/rocket/)) type = 'ROCKET';
        else if (t.match(/airstrike|air strike/)) type = 'AIRSTRIKE';

        allStrikes.push({
          title: post.text.length > 200 ? post.text.substring(0, 200) + '...' : post.text,
          date: post.date,
          source: `Telegram: ${post.channelLabel}`,
          type,
          fromTelegram: true,
        });
      });
    }

    allStrikes.forEach(event => {
      const t = new Date(event.date).getTime();
      if (isNaN(t) || t < cutoff) return;

      // Dedup by title
      const key = event.title.toLowerCase().substring(0, 40);
      if (plotted.has(key)) return;

      const geo = geocodeStrike(stripPhrases(event.title, cfg.headlineNoise), '', cfg.strikeTargets, cfg.strikeLocations, cfg.attackWords);
      if (!geo) return;

      // If this is from Telegram, skip if a news source already has a marker at this location
      if (event.fromTelegram && plottedLocations.has(geo.place.toLowerCase())) return;

      plotted.add(key);
      plottedLocations.add(geo.place.toLowerCase());

      const timeStr = new Date(event.date).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
      const typeColor = event.type === 'MISSILE' ? '#ff0044' : event.type === 'DRONE' ? '#ff6600' : '#ff3300';
      const sourceTag = event.fromTelegram ? '📡 ' : '';
      const popupHtml = `
        <div style="font-family:monospace;font-size:11px;color:#000;min-width:220px;max-width:300px;">
          <strong style="color:${typeColor};font-size:12px;">${esc(event.type)} — ${esc(geo.place)}</strong><br/>
          <span style="color:#666;font-size:9px;">Approximate place reference — not the exact incident location</span><br/>
          <div style="margin:4px 0;line-height:1.4;">${esc(event.title)}</div>
          <em style="color:#666;font-size:9px;">${sourceTag}${esc(event.source)} • ${timeStr}</em>
        </div>
      `;

      addStrikeMarker(
        L!,
        strikeLayerRef.current!,
        geo,
        L!.divIcon({
          className: 'strike-marker',
          html: `<div style="width:22px;height:22px;position:relative;cursor:pointer;">
            <div style="position:absolute;inset:0;background:radial-gradient(circle,${typeColor} 25%,${typeColor}44 55%,transparent 70%);border-radius:50%;animation:alert-flash 1.5s ease-in-out infinite;"></div>
            <div style="position:absolute;inset:2px;display:flex;align-items:center;justify-content:center;color:#fff;font-size:12px;font-weight:bold;text-shadow:0 0 4px ${typeColor};">✦</div>
          </div>`,
          iconSize: [22, 22], iconAnchor: [11, 11],
        }),
        popupHtml,
      );
    });

    console.log(`[MAP] Plotted ${plotted.size} strike markers`);
  }, [mounted, conflicts, strikes, telegram]);

  // === SATELLITE IMAGERY (NASA GIBS, daily) ===
  // The one map layer the browser fetches from a third party: tiles come straight
  // from gibs.earthdata.nasa.gov (free, no key, CORS open), only while it is on.
  // A date with no imagery yet (or a gap in the record) says so instead of
  // leaving a blank map that reads as "nothing there": GIBS answers 404 for a day
  // past its record and a black tile for a day not processed yet, so each tile is
  // sampled at 8x8 (CORS is open, so the canvas is readable).
  useEffect(() => {
    if (!L || !mapRef.current || !showSatellite) return;
    const map = mapRef.current;
    if (!map.getPane('satellite')) {
      const pane = map.createPane('satellite');
      pane.style.zIndex = '250'; // above land fill (200), below coast / borders (260) and every overlay (400)
      pane.style.pointerEvents = 'none';
    }
    let withImagery = 0;
    let seen = 0;
    const sampler = document.createElement('canvas');
    sampler.width = 8;
    sampler.height = 8;
    const ctx = sampler.getContext('2d', { willReadFrequently: true });
    const layer = L.tileLayer(gibsTileUrl(satDate), {
      pane: 'satellite',
      maxNativeZoom: GIBS_MAX_NATIVE_ZOOM,
      maxZoom: map.getMaxZoom(),
      attribution: GIBS_ATTRIBUTION,
      className: 'map-satellite',
      crossOrigin: 'anonymous',
    });
    layer.on('tileload', (e: L.TileEvent) => {
      seen += 1;
      try {
        if (!ctx) { withImagery += 1; return; }
        ctx.drawImage(e.tile, 0, 0, 8, 8);
        if (!isBlankTile(ctx.getImageData(0, 0, 8, 8).data)) withImagery += 1;
      } catch {
        withImagery += 1; // unreadable: assume it has imagery rather than cry wolf
      }
    });
    layer.on('tileerror', () => { seen += 1; });
    layer.on('load', () => setSatMissing(seen > 0 && withImagery === 0));
    layer.addTo(map);
    return () => {
      setSatMissing(false);
      try { map.removeLayer(layer); } catch {}
    };
  }, [mounted, showSatellite, satDate]);

  // === MISSILE RANGE RINGS ===
  useEffect(() => {
    if (!L || !rangeLayerRef.current || !mapRef.current) return;
    rangeLayerRef.current.clearLayers();

    if (!showRangeRings) return;

    cfg.launchSites.forEach(site => {
      // Range circle
      const circle = L!.circle([site.lat, site.lon], {
        radius: site.range * 1000,
        color: '#ff336644',
        fillColor: '#ff336611',
        fillOpacity: 0.1,
        weight: 1,
        dashArray: '10, 8',
      });
      circle.bindTooltip(`${esc(site.name)}<br/>${esc(site.range)}km range`, { className: 'city-label' });
      rangeLayerRef.current!.addLayer(circle);

      // Launch site marker
      const marker = L!.circleMarker([site.lat, site.lon], {
        radius: 4, color: '#ff3366', fillColor: '#ff3366', fillOpacity: 0.8, weight: 1,
      });
      marker.bindTooltip(esc(site.name), { className: 'city-label', direction: 'right', offset: [6, 0] });
      rangeLayerRef.current!.addLayer(marker);
    });
  }, [showRangeRings]);

  return (
    <div className={`panel ${className || ''} flex flex-col`}>
      <div className="panel-header shrink-0 flex-wrap-reverse">
        <span className="status-dot" />
        <span className="shrink-0">THEATER MAP</span>
        <div className="ml-auto flex items-center gap-1 flex-wrap justify-end">
          <button onClick={() => setShowMilAir(!showMilAir)} className="text-[8px] px-1.5 py-0.5 rounded-sm border transition-colors"
            style={{ color: showMilAir ? 'var(--blue)' : 'var(--text-secondary)', borderColor: showMilAir ? 'var(--blue)' : 'var(--border-color)', background: showMilAir ? 'rgba(0,170,255,0.1)' : 'transparent' }}>
            ✈ AIR {flights?.military || 0}
          </button>
          <button onClick={() => setShowNaval(!showNaval)} className="text-[8px] px-1.5 py-0.5 rounded-sm border transition-colors"
            style={{ color: showNaval ? 'var(--cyan)' : 'var(--text-secondary)', borderColor: showNaval ? 'var(--cyan)' : 'var(--border-color)', background: showNaval ? 'rgba(0,212,255,0.1)' : 'transparent' }}>
            ⛴ NAV {naval?.ships?.length || 0}
          </button>
          <button onClick={() => setShowStrikes(!showStrikes)} className="text-[8px] px-1.5 py-0.5 rounded-sm border transition-colors"
            style={{ color: showStrikes ? 'var(--orange)' : 'var(--text-secondary)', borderColor: showStrikes ? 'var(--orange)' : 'var(--border-color)', background: showStrikes ? 'rgba(255,102,0,0.1)' : 'transparent' }}>
            💥 STRIKES
          </button>
          <button onClick={() => setShowRangeRings(!showRangeRings)} className="text-[8px] px-1.5 py-0.5 rounded-sm border transition-colors"
            style={{ color: showRangeRings ? 'var(--red)' : 'var(--text-secondary)', borderColor: showRangeRings ? 'var(--red)' : 'var(--border-color)', background: showRangeRings ? 'rgba(255,51,102,0.1)' : 'transparent' }}>
            ◎ RANGE
          </button>
          <button onClick={toggleSatellite} aria-pressed={showSatellite} title="Satellite (NASA, daily): true-colour imagery from NASA GIBS"
            className="text-[8px] px-1.5 py-0.5 rounded-sm border transition-colors"
            style={{ color: showSatellite ? 'var(--purple)' : 'var(--text-secondary)', borderColor: showSatellite ? 'var(--purple)' : 'var(--border-color)', background: showSatellite ? 'rgba(170,102,255,0.1)' : 'transparent' }}>
            🛰 SAT
          </button>
          <button onClick={() => setShowCities(!showCities)} className="text-[8px] px-1.5 py-0.5 rounded-sm border transition-colors"
            style={{ color: showCities ? 'var(--neutral-on)' : 'var(--text-secondary)', borderColor: showCities ? 'var(--neutral-on-border)' : 'var(--border-color)', background: showCities ? 'rgba(150,150,150,0.1)' : 'transparent' }}>
            CITIES
          </button>
          <button onClick={() => { setMeasureMode(!measureMode); if (measureMode && measureLayerRef.current) measureLayerRef.current.clearLayers(); }}
            className="text-[8px] px-1.5 py-0.5 rounded-sm border transition-colors"
            style={{ color: measureMode ? 'var(--amber)' : 'var(--text-secondary)', borderColor: measureMode ? 'var(--amber)' : 'var(--border-color)', background: measureMode ? 'rgba(255,170,0,0.15)' : 'transparent' }}>
            📏 DIST
          </button>
        </div>
      </div>
      <div className="relative flex-1 min-h-0">
        {!mounted ? <div className="loading-shimmer w-full h-full" /> : <div id="conflict-map" className="w-full h-full" />}
        {showStrikes && (
          <div className="absolute bottom-2 left-2 z-1000 text-[9px] px-2 py-1 rounded-sm" style={{ background: 'rgba(var(--bg-primary-rgb), 0.9)', color: 'var(--orange-soft)' }}>
            💥 Strike pins show approximate places, not exact incident sites.
          </div>
        )}
        {showSatellite && (
          <div className="absolute top-2 right-2 z-1000 flex items-center gap-1 text-[9px] px-2 py-1 rounded-sm" style={{ background: 'rgba(var(--bg-primary-rgb), 0.9)', border: '1px solid var(--border-color)', color: 'var(--text-secondary)' }}>
            <span title={`${GIBS_LAYER_LABEL}, NASA GIBS. One image per day; gaps between satellite passes and cloud are normal.`}>🛰 NASA {GIBS_LAYER_LABEL}</span>
            <button onClick={() => setSatDate(d => shiftGibsDate(d, -7))} className="px-1 border rounded-sm" style={{ borderColor: 'var(--border-color)' }} aria-label="Seven days earlier">-7d</button>
            <button onClick={() => setSatDate(d => shiftGibsDate(d, -1))} className="px-1 border rounded-sm" style={{ borderColor: 'var(--border-color)' }} aria-label="One day earlier">◀</button>
            <input type="date" aria-label="Imagery date (UTC)" value={satDate} min={GIBS_MIN_DATE} max={latestGibsDate()}
              onChange={e => { if (e.target.value) setSatDate(clampGibsDate(e.target.value)); }}
              className="bg-transparent text-[9px] px-0.5" style={{ color: 'var(--text-primary)', colorScheme: 'inherit' }} />
            <button onClick={() => setSatDate(d => shiftGibsDate(d, 1))} disabled={satDate >= latestGibsDate()} className="px-1 border rounded-sm disabled:opacity-40" style={{ borderColor: 'var(--border-color)' }} aria-label="One day later">▶</button>
            {satMissing && <span style={{ color: 'var(--amber)' }}>no imagery for this date</span>}
          </div>
        )}
        {measureMode && (
          <div className="absolute top-2 left-2 z-1000 text-[9px] px-2 py-1 rounded-sm" style={{ background: 'rgba(var(--bg-primary-rgb), 0.9)', border: '1px solid var(--amber)', color: 'var(--amber)' }}>
            MEASURE MODE — Click two points to measure distance. Click DIST again to exit.
          </div>
        )}
      </div>

      <style jsx global>{`
        .city-label, .aircraft-label, .naval-label, .drone-label {
          background: rgba(var(--bg-primary-rgb), 0.9) !important;
          border: 1px solid rgba(var(--border-rgb), 0.5) !important;
          color: var(--text-secondary) !important;
          font-family: 'JetBrains Mono', monospace !important;
          font-size: 9px !important;
          padding: 1px 4px !important;
          border-radius: 2px !important;
          box-shadow: none !important;
        }
        .city-label::before, .aircraft-label::before, .naval-label::before, .drone-label::before {
          border-right-color: rgba(var(--border-rgb), 0.5) !important;
        }
        .aircraft-label { color: var(--blue) !important; }
        .naval-label { color: var(--cyan) !important; }
        .drone-label { color: #ff5588 !important; }
        [data-mode="light"] .drone-label { color: var(--red) !important; }
        .mil-aircraft-marker, .naval-marker, .strike-marker, .measure-label, .drone-marker { background: none !important; border: none !important; }
        .missile-arc { filter: drop-shadow(0 0 4px #ff3366); }
      `}</style>
    </div>
  );
}
