import { ATTACK_WORDS, PRE_CONFLICT_NOISE } from '../headlines.ts';
import type { ConflictConfig } from './types';

// Cuba / Caribbean theater: the US military build-up around Cuba (December 2026).
// Added before any confirmed attack; set to 'war' after the US strikes on Havana
// on the night of 2026-12-27/28. The build-up score stays (buildUp), as further
// strikes were threatened. Three things differ from the other theaters:
//  - no public siren feed exists for Cuba: the alert panel says so and never "all clear";
//  - headlines about a possible strike must not count as strikes (headlineNoise);
//    kept after the first strikes: talk of more ("may strike again") is common,
//    and only the phrase is removed, so a reported strike still counts;
//  - most local sources are in Spanish (lang: 'es'), which needs an explicit flag
//    because the translator only recognises non-Latin scripts by itself.

export const cuba: ConflictConfig = {
  key: 'cuba',
  label: 'CUBA',
  status: 'war',
  buildUp: true,
  theater: 'OSINT COMMAND CENTER // UNCLASSIFIED',

  client: {
    mapCenter: [22.0, -79.0],
    mapZoom: 6,

    cities: [
      { name: 'Havana', lat: 23.1136, lon: -82.3666, country: 'Cuba', capital: true },
      { name: 'Pinar del Río', lat: 22.4175, lon: -83.6981, country: 'Cuba', capital: false },
      { name: 'Mariel', lat: 22.9936, lon: -82.7539, country: 'Cuba', capital: false },
      { name: 'Matanzas', lat: 23.0411, lon: -81.5775, country: 'Cuba', capital: false },
      { name: 'Cienfuegos', lat: 22.1461, lon: -80.4356, country: 'Cuba', capital: false },
      { name: 'Santa Clara', lat: 22.4069, lon: -79.9649, country: 'Cuba', capital: false },
      { name: 'Camagüey', lat: 21.3808, lon: -77.9169, country: 'Cuba', capital: false },
      { name: 'Las Tunas', lat: 20.9617, lon: -76.9511, country: 'Cuba', capital: false },
      { name: 'Holguín', lat: 20.8872, lon: -76.2631, country: 'Cuba', capital: false },
      { name: 'Santiago de Cuba', lat: 20.0247, lon: -75.8219, country: 'Cuba', capital: false },
      { name: 'Guantánamo', lat: 20.1444, lon: -75.2092, country: 'Cuba', capital: false },
      { name: 'Guantanamo Bay (US base)', lat: 19.9060, lon: -75.1340, country: 'United States', capital: false },
      { name: 'Miami', lat: 25.7617, lon: -80.1918, country: 'United States', capital: false },
      { name: 'Key West', lat: 24.5551, lon: -81.7800, country: 'United States', capital: false },
      { name: 'Tampa', lat: 27.9506, lon: -82.4572, country: 'United States', capital: false },
      { name: 'San Juan', lat: 18.4655, lon: -66.1057, country: 'United States', capital: false },
      { name: 'Nassau', lat: 25.0443, lon: -77.3504, country: 'Bahamas', capital: true },
      { name: 'Kingston', lat: 17.9712, lon: -76.7936, country: 'Jamaica', capital: true },
      { name: 'Port-au-Prince', lat: 18.5944, lon: -72.3074, country: 'Haiti', capital: true },
      { name: 'Santo Domingo', lat: 18.4861, lon: -69.9312, country: 'Dominican Republic', capital: true },
      { name: 'Cancún', lat: 21.1619, lon: -86.8515, country: 'Mexico', capital: false },
    ],

    cityColors: { Cuba: '#ff6666', 'United States': '#66ccff', default: '#999999' },

    // Range rings: nominal combat radius of the fighter type based there.
    // Nothing here says how many aircraft can fly.
    launchSites: [
      { name: 'San Antonio de los Baños Air Base (MiG-29, nominal)', lat: 22.8715, lon: -82.5093, range: 700 },
      { name: 'Homestead Air Reserve Base (F-16, nominal)', lat: 25.4886, lon: -80.3836, range: 550 },
    ],

    // Accented and plain spellings, because English and Spanish sources differ.
    strikeLocations: {
      'havana': [23.11, -82.37], 'la habana': [23.11, -82.37],
      'san antonio de los ba': [22.87, -82.51], 'mariel': [22.99, -82.75], 'bejucal': [22.93, -82.39],
      'pinar del r': [22.42, -83.70], 'artemisa': [22.81, -82.76], 'matanzas': [23.04, -81.58], 'varadero': [23.16, -81.25],
      'cienfuegos': [22.15, -80.44], 'santa clara': [22.41, -79.96], 'villa clara': [22.41, -79.96],
      'sancti sp': [21.93, -79.44], 'ciego de': [21.84, -78.76],
      'camagüey': [21.38, -77.92], 'camaguey': [21.38, -77.92], 'las tunas': [20.96, -76.95],
      'holguín': [20.89, -76.26], 'holguin': [20.89, -76.26], 'bayamo': [20.38, -76.64],
      'santiago de cuba': [20.02, -75.82], 'isla de la juventud': [21.75, -82.85], 'isle of youth': [21.75, -82.85],
      'guantanamo bay': [19.91, -75.13], 'guantánamo bay': [19.91, -75.13], 'guantanamo naval': [19.91, -75.13],
      'guantánamo': [20.14, -75.21], 'guantanamo': [20.14, -75.21],
      'key west': [24.56, -81.78], 'florida straits': [24.0, -81.0], 'windward passage': [20.0, -73.8],
      'cuba': [21.9, -78.9],
    },

    // The US base comes before the Cuban city that shares its name.
    strikeTargets: [
      ['havana', 'Havana'], ['la habana', 'Havana'],
      ['san antonio de los ba', 'San Antonio de los Baños'], ['mariel', 'Mariel'], ['bejucal', 'Bejucal'],
      ['pinar del r', 'Pinar del Río'], ['artemisa', 'Artemisa'], ['matanzas', 'Matanzas'], ['varadero', 'Varadero'],
      ['cienfuegos', 'Cienfuegos'], ['santa clara', 'Santa Clara'], ['villa clara', 'Villa Clara'],
      ['sancti sp', 'Sancti Spíritus'], ['ciego de', 'Ciego de Ávila'],
      ['camagüey', 'Camagüey'], ['camaguey', 'Camagüey'], ['las tunas', 'Las Tunas'],
      ['holguín', 'Holguín'], ['holguin', 'Holguín'], ['bayamo', 'Bayamo'],
      ['santiago de cuba', 'Santiago de Cuba'], ['isla de la juventud', 'Isle of Youth'], ['isle of youth', 'Isle of Youth'],
      ['guantanamo bay', 'Guantanamo Bay (US base)'], ['guantánamo bay', 'Guantanamo Bay (US base)'],
      ['guantanamo naval', 'Guantanamo Bay (US base)'],
      ['guantánamo', 'Guantánamo'], ['guantanamo', 'Guantánamo'],
      ['key west', 'Key West'], ['florida straits', 'Florida Straits'], ['windward passage', 'Windward Passage'],
    ],

    // No siren feed, so there are no alert areas or missile arcs to place.
    alertCities: {},
    alertFallbackCenter: [21.9, -78.9],
    defaultMissileOrigin: [21.9, -78.9],
    missileOrigins: [],

    flightColors: [
      { match: 'United States', color: '#00aaff' },
      { match: 'US', color: '#00aaff' },
      { match: 'Cuba', color: '#ff3366' },
      { match: 'Venezuela', color: '#ffaa44' },
      { match: 'Russia', color: '#ff3366' },
      { match: 'Mexico', color: '#00ff88' },
    ],

    navyColors: {
      'US Navy': '#00aaff', 'US Coast Guard': '#ff8844', 'Cuban Navy': '#ff3366', 'Russian Navy': '#cc3355',
    },

    timeZones: [
      { label: 'DC', zone: 'America/New_York', flag: '🇺🇸' },
      { label: 'HAV', zone: 'America/Havana', flag: '🇨🇺' },
      { label: 'MEX', zone: 'America/Mexico_City', flag: '🇲🇽' },
      { label: 'CCS', zone: 'America/Caracas', flag: '🇻🇪' },
      { label: 'LON', zone: 'Europe/London', flag: '🇬🇧' },
      { label: 'MSK', zone: 'Europe/Moscow', flag: '🇷🇺' },
    ],

    sourceColors: {
      'BBC': '#bb1919', 'NYT': '#333', 'Al Jazeera': '#d4a843', 'Guardian': '#0084c6', 'Fox News': '#003366',
      'WSJ': '#0274b6', 'Havana Times': '#c0392b', '14ymedio': '#e67e22', 'CubaNet': '#1f6fb2',
      'Diario de Cuba': '#2e8bc0', 'OnCuba': '#16a085', 'ACN (state)': '#c8102e',
      'USNI News': '#1b3a6b', 'Breaking Def': '#cc0000', 'Mil Times': '#8b0000', 'War on Rocks': '#2e4057',
      'DoD': '#003366', 'Google News': '#4285f4',
    },

    navyOrder: ['US Navy', 'US Coast Guard', 'Cuban Navy', 'Russian Navy'],
    maritimeRegions: ['Florida Straits', 'North Coast', 'Windward Passage', 'Yucatan Channel', 'Caribbean', 'Gulf of Mexico'],

    countryColors: {
      'Cuba': '#cc3355', 'United States': '#4488cc', 'Venezuela': '#cc8833', 'Mexico': '#33aa77',
      'Bahamas': '#44bbaa', 'Jamaica': '#55aa55', 'Haiti': '#7744aa', 'Dominican Republic': '#8866cc',
      'Trinidad and Tobago': '#dd6699', 'Russia': '#e06030',
    },

    regionBoxes: [
      { name: 'Guantánamo', latMin: 19.8, latMax: 20.6, lonMin: -75.6, lonMax: -74.1 },
      { name: 'Isle of Youth', latMin: 21.4, latMax: 22.0, lonMin: -83.2, lonMax: -82.5 },
      { name: 'Western Cuba', latMin: 21.7, latMax: 23.4, lonMin: -85.1, lonMax: -81.0 },
      { name: 'Central Cuba', latMin: 20.6, latMax: 23.3, lonMin: -81.0, lonMax: -77.6 },
      { name: 'Eastern Cuba', latMin: 19.7, latMax: 21.8, lonMin: -77.8, lonMax: -74.0 },
    ],
    defaultRegion: 'Cuba area',

    alertSystemName: 'No public siren feed',
    alertStatusTitle: 'CUBA ALERT STATUS',
    hasAlertFeed: false,
    hasDroneTracker: false,
    hasGridFeed: true,
    hasAirspaceFeed: true,
    headlineNoise: PRE_CONFLICT_NOISE,
    attackWords: ATTACK_WORDS,
  },

  server: {
    strikeQueries: [
      'Cuba+airstrike+OR+"military+strike"+OR+missile+OR+drone+-"missile+crisis"+when:7d',
      'Havana+OR+Guantanamo+attack+OR+explosion+OR+strike+OR+intercept+military+when:7d',
    ],
    countryAttribution: [
      { match: ['guantanamo bay', 'guantánamo bay', 'florida', 'miami', 'key west'], country: 'United States' },
      { match: ['venezuela', 'caracas'], country: 'Venezuela' },
      { match: ['cuba', 'havana', 'guant'], country: 'Cuba' },
    ],
    defaultCountry: 'Caribbean',

    conflictQueries: [
      'Cuba United States military tension warship OR troops OR strike OR blockade when:7d',
      'Cuba Havana OR Guantanamo OR "Southern Command" OR "Key West" military OR evacuation OR airspace OR explosion when:7d',
    ],
    conflictLocations: [
      { match: ['guantanamo bay', 'guantánamo bay', 'guantanamo naval'], location: 'Guantanamo Bay (US base)' },
      { match: ['guantánamo', 'guantanamo'], location: 'Guantánamo, Cuba' },
      { match: ['havana'], location: 'Havana, Cuba' },
      { match: ['mariel'], location: 'Mariel, Cuba' },
      { match: ['matanzas'], location: 'Matanzas, Cuba' },
      { match: ['cienfuegos'], location: 'Cienfuegos, Cuba' },
      { match: ['las tunas', 'covarrubias'], location: 'Las Tunas, Cuba' },
      { match: ['holguín', 'holguin'], location: 'Holguín, Cuba' },
      { match: ['santiago de cuba'], location: 'Santiago de Cuba, Cuba' },
      { match: ['key west'], location: 'Key West, Florida' },
      { match: ['florida', 'miami'], location: 'Florida, United States' },
      { match: ['venezuela'], location: 'Venezuela' },
      { match: ['cuba'], location: 'Cuba' },
      { match: ['caribbean'], location: 'Caribbean' },
    ],

    // Each query is tied to Cuba and the past week, so unrelated local news or an
    // old story does not raise a country.
    countryQueries: [
      { country: 'Cuba', flag: '🇨🇺', query: 'Cuba+(military+OR+defenses+OR+mobilization+OR+blackout+OR+explosion)+when:7d' },
      { country: 'United States', flag: '🇺🇸', query: 'Cuba+(Pentagon+OR+"Southern+Command"+OR+Florida+OR+warship+OR+tanker+aircraft)+when:7d' },
      { country: 'Venezuela', flag: '🇻🇪', query: 'Venezuela+Cuba+(military+OR+oil+OR+troops)+when:7d' },
      { country: 'Mexico', flag: '🇲🇽', query: 'Mexico+Cuba+(oil+OR+military+OR+embassy+OR+evacuation)+when:7d' },
      { country: 'Bahamas', flag: '🇧🇸', query: 'Bahamas+Cuba+(military+OR+airspace+OR+migrants+OR+warship)+when:7d' },
      { country: 'Jamaica', flag: '🇯🇲', query: 'Jamaica+Cuba+(military+OR+airspace+OR+evacuation+OR+embassy)+when:7d' },
      { country: 'Haiti', flag: '🇭🇹', query: 'Haiti+Cuba+(military+OR+migrants+OR+"Windward+Passage")+when:7d' },
      { country: 'Dominican Republic', flag: '🇩🇴', query: '"Dominican+Republic"+Cuba+(military+OR+airspace+OR+evacuation+OR+embassy)+when:7d' },
      { country: 'Trinidad and Tobago', flag: '🇹🇹', query: 'Trinidad+Cuba+(embassy+OR+diplomats+OR+military+OR+evacuation)+when:7d' },
      { country: 'Russia', flag: '🇷🇺', query: 'Russia+Cuba+(warship+OR+drones+OR+military+OR+submarine)+when:7d' },
    ],

    // "Cuban" alone also finds Mark Cuban.
    polymarketKeywords: /\bcuba\b|(?<!mark )\bcubans?\b|havana|d[ií]az-?canel|ra[uú]l castro|guant[aá]namo/i,
    polymarketExclude: /nba|nfl|mlb|nhl|fifa|world.?cup|baseball|boxing|super.?bowl|oscar|grammy|emmy|mavericks|crypto|bitcoin|ethereum|solana/i,

    // Cane fields are burned from about December to April, so heat inland is often farming.
    firesBBox: { latMin: 19.7, latMax: 23.4, lonMin: -85.1, lonMax: -74.0 },

    // adsb.lol takes nautical miles, up to 250.
    flightsCenter: { lat: 22.5, lon: -79.5, dist: 250 },
    flightsBBox: { latMin: 16, latMax: 31, lonMin: -90, lonMax: -64 },

    newsFeeds: [
      { url: 'https://feeds.bbci.co.uk/news/world/latin_america/rss.xml', name: 'BBC' },
      { url: 'https://rss.nytimes.com/services/xml/rss/nyt/Americas.xml', name: 'NYT' },
      { url: 'https://www.aljazeera.com/xml/rss/all.xml', name: 'Al Jazeera' },
      { url: 'https://www.theguardian.com/world/cuba/rss', name: 'Guardian', unfiltered: true },
      { url: 'https://moxie.foxnews.com/google-publisher/world.xml', name: 'Fox News' },
      { url: 'https://feeds.content.dowjones.io/public/rss/RSSWorldNews', name: 'WSJ' },
      // Cuban outlets: inherently on-topic, bypass the filter
      { url: 'https://havanatimes.org/feed/', name: 'Havana Times', unfiltered: true },
      { url: 'https://www.14ymedio.com/rss/', name: '14ymedio', unfiltered: true, lang: 'es' },
      { url: 'https://www.cubanet.org/feed/', name: 'CubaNet', unfiltered: true, lang: 'es' },
      { url: 'https://www.diariodecuba.com/rss.xml', name: 'Diario de Cuba', unfiltered: true, lang: 'es' },
      { url: 'https://oncubanews.com/feed/', name: 'OnCuba', unfiltered: true, lang: 'es' },
      { url: 'https://www.cubanews.acn.cu/?format=feed', name: 'ACN (state)', unfiltered: true },
      // Google News searches are theater-scoped: bypass the filter
      { url: 'https://news.google.com/rss/search?q=Cuba+US+military&hl=en-US&gl=US&ceid=US:en', name: 'Google News', unfiltered: true },
      { url: 'https://news.google.com/rss/search?q=Cuba+warship+OR+strike+OR+blockade+-%22missile+crisis%22&hl=en-US&gl=US&ceid=US:en', name: 'Google News', unfiltered: true },
      { url: 'https://news.google.com/rss/search?q=Guantanamo+Bay+OR+%22Southern+Command%22+Cuba&hl=en-US&gl=US&ceid=US:en', name: 'Google News', unfiltered: true },
      { url: 'https://news.usni.org/feed', name: 'USNI News' },
      { url: 'https://breakingdefense.com/feed/', name: 'Breaking Def' },
      { url: 'https://www.militarytimes.com/arc/outboundfeeds/rss/?outputType=xml', name: 'Mil Times' },
      { url: 'https://warontherocks.com/feed/', name: 'War on Rocks' },
      { url: 'https://www.defense.gov/DesktopModules/ArticleCS/RSS.ashx?ContentType=1&Site=945&max=10', name: 'DoD' },
    ],
    newsRelevanceKeywords: /\bcuba\b|(?<!mark )\bcubans?\b|havana|guant[aá]namo|d[ií]az-?canel|southern command|southcom|caribbean|florida straits|windward passage/i,

    // Checked live 2026-12-27: every channel posted within the past 4 days.
    telegramChannels: [
      { name: 'cibercuba', label: 'CiberCuba', color: '#0077cc', lang: 'es' },
      { name: 'DirectorioCubano', label: 'Directorio Cubano', color: '#e67e22', lang: 'es' },
      { name: 'cubacute', label: 'Cuba Bajo Lupa', color: '#8e44ad', lang: 'es' },
      { name: 'periodicocubano', label: 'Periódico Cubano', color: '#2a7fff', lang: 'es' },
      { name: 'oncubanews', label: 'OnCuba', color: '#16a085', lang: 'es' },
      { name: 'CubaNoticias_360', label: 'Cuba Noticias 360', color: '#2e8bc0', lang: 'es' },
      { name: 'MartiNoticiasOficial', label: 'Martí Noticias (US-funded)', color: '#44aacc', lang: 'es' },
      { name: 'PresidenciaCuba', label: 'Cuban Presidency (state)', color: '#c8102e', lang: 'es' },
      { name: 'cubadebate', label: 'Cubadebate (state)', color: '#cc5544', lang: 'es' },
      { name: 'PeriodicoGranma', label: 'Granma (state)', color: '#aa4444', lang: 'es' },
      { name: 'OSINTdefender', label: 'OSINT Defender', color: '#00aaff' },
    ],

    // Only vessels that a report names near Cuba. The reports give an area, so the
    // exact points are placed by hand inside it.
    ships: [
      { name: 'USS Hershel "Woody" Williams', hull: 'ESB-4', type: 'Forward Base Ship', class: 'Lewis B. Puller-class', navy: 'US Navy', lat: 21.42, lon: -76.55, status: 'Training (SOUTHCOM)', region: 'North Coast', reportedAt: '2026-12-24', sourceUrl: 'https://militarytimes.com/news/your-military/2026/12/26/us-navy-ship-spotted-off-cuba-as-fears-of-military-strike-mount' },
      { name: 'USS Minneapolis-Saint Paul', hull: 'LCS-21', type: 'Littoral Combat Ship', class: 'Freedom-class', navy: 'US Navy', lat: 21.50, lon: -76.80, status: 'One report', region: 'North Coast', reportedAt: '2026-12-24', sourceUrl: 'https://www.yahoo.com/news/politics/articles/u-military-buildup-near-cuba-133842037.html' },
      { name: 'USNS Comfort', hull: 'T-AH-20', type: 'Hospital Ship', class: 'Mercy-class', navy: 'US Navy', lat: 23.90, lon: -80.60, status: 'Transit to Panama', region: 'Florida Straits', reportedAt: '2026-12-26', sourceUrl: 'https://en.cibercuba.com/noticias/2026-12-26-u1-e207888-s27061-nid349225-reportan-paso-buque-hospital-usns-comfort-frente' },
    ],
    shipRegions: ['Florida Straits', 'North Coast', 'Windward Passage', 'Yucatan Channel', 'Caribbean', 'Gulf of Mexico'],
    fleetAreas: [
      { match: /florida strait/i, region: 'Florida Straits', lat: 24.0, lon: -81.0, spread: 0.3 },
      { match: /caribbean|southern command/i, region: 'Caribbean', lat: 16.5, lon: -73.0, spread: 1.5 },
      { match: /gulf of (?:mexico|america)/i, region: 'Gulf of Mexico', lat: 25.5, lon: -87.0, spread: 1.5 },
    ],

    diplomacyQuery: 'Cuba+(embassy+OR+diplomats+OR+consulate)+(evacuate+OR+closes+OR+suspends+OR+leave+OR+withdraw+OR+pull)+when:7d',
    diplomacyAbout: /\bcuba\b|havana/i,

    gridChannel: 'cubadebate',
    airspaceFacilities: ['ZMA', 'ZSU'],

    // PortWatch has no Florida Straits entry; these are the two passages beside Cuba.
    chokepoints: [
      { id: 'chokepoint22', name: 'Yucatan Channel' },
      { id: 'chokepoint23', name: 'Windward Passage' },
    ],

    connectivityCountries: [
      { code: 'CU', name: 'Cuba', flag: '🇨🇺' },
      { code: 'VE', name: 'Venezuela', flag: '🇻🇪' },
      { code: 'JM', name: 'Jamaica', flag: '🇯🇲' },
      { code: 'DO', name: 'Dominican Rep.', flag: '🇩🇴' },
    ],

    alertProvider: 'none',
  },
};
