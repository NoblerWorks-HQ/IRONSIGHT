import { ATTACK_WORDS, PRE_CONFLICT_NOISE } from '../headlines.ts';
import type { ConflictConfig } from './types';

// Mexico theater: possible US military action against the cartels (December 2026).
// Added as a WATCH theater on 2026-12-28, the day Trump said the US would "start
// working on land" against the cartels; Mexico's president rejects any unilateral
// US action. Built like Cuba before its strikes:
//  - no public siren feed exists: the alert panel says so and never "all clear";
//  - talk of a strike must not count as a strike (headlineNoise);
//  - most local sources are in Spanish (lang: 'es');
//  - strike and conflict searches look for US or joint action, not the cartels'
//    own violence, which is constant and would hide any change.

export const mexico: ConflictConfig = {
  key: 'mexico',
  label: 'MEXICO',
  status: 'watch',
  theater: 'OSINT COMMAND CENTER // UNCLASSIFIED',

  client: {
    mapCenter: [25.5, -103.0],
    mapZoom: 5,

    cities: [
      { name: 'Mexico City', lat: 19.4326, lon: -99.1332, country: 'Mexico', capital: true },
      { name: 'Culiacán', lat: 24.8091, lon: -107.3940, country: 'Mexico', capital: false },
      { name: 'Mazatlán', lat: 23.2494, lon: -106.4111, country: 'Mexico', capital: false },
      { name: 'Tijuana', lat: 32.5149, lon: -117.0382, country: 'Mexico', capital: false },
      { name: 'Mexicali', lat: 32.6245, lon: -115.4523, country: 'Mexico', capital: false },
      { name: 'Hermosillo', lat: 29.0729, lon: -110.9559, country: 'Mexico', capital: false },
      { name: 'Ciudad Juárez', lat: 31.6904, lon: -106.4245, country: 'Mexico', capital: false },
      { name: 'Chihuahua', lat: 28.6330, lon: -106.0691, country: 'Mexico', capital: false },
      { name: 'Monterrey', lat: 25.6866, lon: -100.3161, country: 'Mexico', capital: false },
      { name: 'Nuevo Laredo', lat: 27.4763, lon: -99.5164, country: 'Mexico', capital: false },
      { name: 'Reynosa', lat: 26.0508, lon: -98.2979, country: 'Mexico', capital: false },
      { name: 'Matamoros', lat: 25.8690, lon: -97.5027, country: 'Mexico', capital: false },
      { name: 'Guadalajara', lat: 20.6597, lon: -103.3496, country: 'Mexico', capital: false },
      { name: 'Morelia', lat: 19.7060, lon: -101.1950, country: 'Mexico', capital: false },
      { name: 'Acapulco', lat: 16.8531, lon: -99.8237, country: 'Mexico', capital: false },
      { name: 'Veracruz', lat: 19.1738, lon: -96.1342, country: 'Mexico', capital: false },
      { name: 'Cancún', lat: 21.1619, lon: -86.8515, country: 'Mexico', capital: false },
      { name: 'San Diego', lat: 32.7157, lon: -117.1611, country: 'United States', capital: false },
      { name: 'Tucson', lat: 32.2226, lon: -110.9747, country: 'United States', capital: false },
      { name: 'El Paso', lat: 31.7619, lon: -106.4850, country: 'United States', capital: false },
      { name: 'Laredo', lat: 27.5306, lon: -99.4803, country: 'United States', capital: false },
      { name: 'McAllen', lat: 26.2034, lon: -98.2300, country: 'United States', capital: false },
      { name: 'San Antonio', lat: 29.4241, lon: -98.4936, country: 'United States', capital: false },
      { name: 'Guatemala City', lat: 14.6349, lon: -90.5069, country: 'Guatemala', capital: true },
    ],

    cityColors: { Mexico: '#33cc88', 'United States': '#66ccff', default: '#999999' },

    // No range rings: no strike platform has been reported for this theater.
    launchSites: [],

    // Accented and plain spellings, because English and Spanish sources differ.
    strikeLocations: {
      'mexico city': [19.43, -99.13], 'ciudad de méxico': [19.43, -99.13], 'ciudad de mexico': [19.43, -99.13], 'cdmx': [19.43, -99.13],
      'culiacán': [24.81, -107.39], 'culiacan': [24.81, -107.39], 'sinaloa': [25.0, -107.5], 'mazatlán': [23.25, -106.41], 'mazatlan': [23.25, -106.41],
      'badiraguato': [25.36, -107.55], 'tijuana': [32.51, -117.04], 'mexicali': [32.62, -115.45], 'baja california': [30.8, -115.3],
      'sonora': [29.3, -110.7], 'hermosillo': [29.07, -110.96], 'ciudad juárez': [31.69, -106.42], 'ciudad juarez': [31.69, -106.42],
      'chihuahua': [28.63, -106.07], 'durango': [24.03, -104.65], 'zacatecas': [22.77, -102.58],
      'monterrey': [25.69, -100.32], 'nuevo león': [25.6, -99.9], 'nuevo leon': [25.6, -99.9],
      'nuevo laredo': [27.48, -99.52], 'reynosa': [26.05, -98.30], 'matamoros': [25.87, -97.50], 'tamaulipas': [24.3, -98.8],
      'guadalajara': [20.66, -103.35], 'jalisco': [20.6, -103.7], 'michoacán': [19.2, -101.9], 'michoacan': [19.2, -101.9],
      'morelia': [19.71, -101.19], 'guerrero': [17.6, -99.9], 'acapulco': [16.85, -99.82], 'guanajuato': [21.0, -101.3],
      'veracruz': [19.17, -96.13], 'cancún': [21.16, -86.85], 'cancun': [21.16, -86.85],
      'el paso': [31.76, -106.49], 'laredo': [27.53, -99.48], 'san diego': [32.72, -117.16],
      'mexico': [23.6, -102.5], 'méxico': [23.6, -102.5],
    },

    // A city comes before its state, and "Nuevo Laredo" before "Laredo".
    strikeTargets: [
      ['mexico city', 'Mexico City'], ['ciudad de méxico', 'Mexico City'], ['ciudad de mexico', 'Mexico City'], ['cdmx', 'Mexico City'],
      ['culiacán', 'Culiacán'], ['culiacan', 'Culiacán'], ['mazatlán', 'Mazatlán'], ['mazatlan', 'Mazatlán'],
      ['badiraguato', 'Badiraguato'], ['sinaloa', 'Sinaloa'],
      ['tijuana', 'Tijuana'], ['mexicali', 'Mexicali'], ['baja california', 'Baja California'],
      ['hermosillo', 'Hermosillo'], ['sonora', 'Sonora'],
      ['ciudad juárez', 'Ciudad Juárez'], ['ciudad juarez', 'Ciudad Juárez'], ['chihuahua', 'Chihuahua'],
      ['durango', 'Durango'], ['zacatecas', 'Zacatecas'],
      ['monterrey', 'Monterrey'], ['nuevo león', 'Nuevo León'], ['nuevo leon', 'Nuevo León'],
      ['nuevo laredo', 'Nuevo Laredo'], ['reynosa', 'Reynosa'], ['matamoros', 'Matamoros'], ['tamaulipas', 'Tamaulipas'],
      ['guadalajara', 'Guadalajara'], ['jalisco', 'Jalisco'], ['morelia', 'Morelia'], ['michoacán', 'Michoacán'], ['michoacan', 'Michoacán'],
      ['acapulco', 'Acapulco'], ['guerrero', 'Guerrero'], ['guanajuato', 'Guanajuato'], ['veracruz', 'Veracruz'],
      ['cancún', 'Cancún'], ['cancun', 'Cancún'],
      ['el paso', 'El Paso'], ['laredo', 'Laredo'], ['san diego', 'San Diego'],
    ],

    // No siren feed, so there are no alert areas or missile arcs to place.
    alertCities: {},
    alertFallbackCenter: [23.6, -102.5],
    defaultMissileOrigin: [23.6, -102.5],
    missileOrigins: [],

    flightColors: [
      { match: 'United States', color: '#00aaff' },
      { match: 'US', color: '#00aaff' },
      { match: 'Mexico', color: '#00ff88' },
      { match: 'Guatemala', color: '#ffaa44' },
    ],

    navyColors: {
      'US Navy': '#00aaff', 'US Coast Guard': '#ff8844', 'Mexican Navy': '#00ff88',
    },

    timeZones: [
      { label: 'DC', zone: 'America/New_York', flag: '🇺🇸' },
      { label: 'MEX', zone: 'America/Mexico_City', flag: '🇲🇽' },
      { label: 'CUL', zone: 'America/Mazatlan', flag: '🇲🇽' },
      { label: 'TIJ', zone: 'America/Tijuana', flag: '🇲🇽' },
      { label: 'LON', zone: 'Europe/London', flag: '🇬🇧' },
    ],

    sourceColors: {
      'BBC': '#bb1919', 'NYT': '#333', 'Guardian': '#0084c6', 'Fox News': '#003366', 'WSJ': '#0274b6',
      'Mexico News Daily': '#1f8a4c', 'InSight Crime': '#c0392b', 'Borderland Beat': '#7f8c8d', 'Border Report': '#2e86c1',
      'El Universal': '#1a5276', 'La Jornada': '#922b21', 'Infobae': '#e67e22',
      'USNI News': '#1b3a6b', 'Breaking Def': '#cc0000', 'Mil Times': '#8b0000', 'War on Rocks': '#2e4057',
      'DoD': '#003366', 'Google News': '#4285f4',
    },

    navyOrder: ['US Navy', 'US Coast Guard', 'Mexican Navy'],
    maritimeRegions: ['Gulf of Mexico', 'Eastern Pacific', 'Caribbean'],

    countryColors: {
      'Mexico': '#33aa77', 'United States': '#4488cc', 'Guatemala': '#cc8833', 'Colombia': '#ddaa33',
      'Canada': '#cc3355', 'Cuba': '#7744aa',
    },

    regionBoxes: [
      { name: 'Sinaloa', latMin: 22.5, latMax: 27.0, lonMin: -109.5, lonMax: -105.4 },
      { name: 'Baja California', latMin: 22.8, latMax: 32.7, lonMin: -117.2, lonMax: -109.4 },
      { name: 'Northwest Mexico', latMin: 26.0, latMax: 32.5, lonMin: -115.0, lonMax: -103.3 },
      { name: 'Northeast Mexico', latMin: 22.2, latMax: 29.9, lonMin: -103.3, lonMax: -97.1 },
      { name: 'Western Mexico', latMin: 17.9, latMax: 22.8, lonMin: -105.7, lonMax: -100.0 },
      { name: 'Central Mexico', latMin: 16.0, latMax: 22.2, lonMin: -100.0, lonMax: -96.0 },
      { name: 'Southern Mexico', latMin: 14.5, latMax: 21.7, lonMin: -96.0, lonMax: -86.7 },
    ],
    defaultRegion: 'Mexico area',

    alertSystemName: 'No public siren feed',
    alertStatusTitle: 'MEXICO ALERT STATUS',
    hasAlertFeed: false,
    hasDroneTracker: false,
    hasAirspaceFeed: true,
    headlineNoise: PRE_CONFLICT_NOISE,
    attackWords: ATTACK_WORDS,
  },

  server: {
    strikeQueries: [
      'Mexico+cartel+("US+strike"+OR+"U.S.+strike"+OR+"drone+strike"+OR+airstrike+OR+"US+military")+when:7d',
      'México+cárteles+("ataque+de+Estados+Unidos"+OR+"bombardeo"+OR+"dron+estadounidense")+when:7d',
    ],
    // Strikes elsewhere (Iraq, Cuba) come back from these searches too.
    strikeAbout: /\bmexic\w*|m[eé]xico|\bcartels?\b|c[aá]rtel(?:es)?|sinaloa|culiac[aá]n|tijuana|ju[aá]rez|tamaulipas|jalisco|michoac[aá]n|cjng|narco/i,
    countryAttribution: [
      { match: ['el paso', 'laredo', 'san diego', 'texas', 'arizona', 'california'], country: 'United States' },
      { match: ['guatemala'], country: 'Guatemala' },
      { match: ['mexic', 'méxic', 'sinaloa', 'culiac', 'tijuana', 'jalisco', 'tamaulipas', 'michoac'], country: 'Mexico' },
    ],
    defaultCountry: 'Mexico',

    conflictQueries: [
      'Mexico cartels US military OR troops OR "special forces" OR drones OR "Northern Command" when:7d',
      'Sheinbaum Trump cartels intervention OR sovereignty OR "military action" when:7d',
    ],
    conflictLocations: [
      { match: ['mexico city', 'ciudad de méxico', 'cdmx'], location: 'Mexico City, Mexico' },
      { match: ['culiac'], location: 'Culiacán, Sinaloa' },
      { match: ['sinaloa'], location: 'Sinaloa, Mexico' },
      { match: ['tijuana'], location: 'Tijuana, Baja California' },
      { match: ['juárez', 'juarez'], location: 'Ciudad Juárez, Chihuahua' },
      { match: ['nuevo laredo'], location: 'Nuevo Laredo, Tamaulipas' },
      { match: ['reynosa'], location: 'Reynosa, Tamaulipas' },
      { match: ['tamaulipas'], location: 'Tamaulipas, Mexico' },
      { match: ['jalisco', 'guadalajara'], location: 'Jalisco, Mexico' },
      { match: ['michoac'], location: 'Michoacán, Mexico' },
      { match: ['el paso'], location: 'El Paso, Texas' },
      { match: ['texas', 'arizona', 'border'], location: 'US-Mexico border' },
      { match: ['mexic', 'méxic'], location: 'Mexico' },
    ],

    // Each query is tied to Mexico and the past week, so unrelated local news or an
    // old story does not raise a country.
    countryQueries: [
      { country: 'Mexico', flag: '🇲🇽', query: 'Mexico+(cartel+OR+Sedena+OR+army+OR+navy+OR+"National+Guard")+(operation+OR+clash+OR+troops)+when:7d' },
      { country: 'United States', flag: '🇺🇸', query: 'Mexico+cartels+(Pentagon+OR+"Northern+Command"+OR+drones+OR+troops+OR+"special+forces")+when:7d' },
      { country: 'Guatemala', flag: '🇬🇹', query: 'Guatemala+Mexico+(border+OR+cartel+OR+military+OR+troops)+when:7d' },
      { country: 'Colombia', flag: '🇨🇴', query: 'Colombia+Mexico+cartels+(military+OR+cocaine+OR+strike)+when:7d' },
      { country: 'Canada', flag: '🇨🇦', query: 'Canada+Mexico+(cartels+OR+fentanyl+OR+border)+when:7d' },
    ],

    polymarketKeywords: /\bmexic\w*|m[eé]xico|sheinbaum|\bcartels?\b|sinaloa|cjng/i,
    polymarketExclude: /nba|nfl|mlb|nhl|fifa|world.?cup|baseball|boxing|super.?bowl|oscar|grammy|emmy|grand.?prix|\bf1\b|formula|crypto|bitcoin|ethereum|solana/i,

    // Fields are burned in the dry season (about January to May), so heat is often farming.
    firesBBox: { latMin: 14.5, latMax: 32.7, lonMin: -117.2, lonMax: -86.7 },

    // adsb.lol takes nautical miles, up to 250: centred on Sinaloa and Durango.
    flightsCenter: { lat: 25.5, lon: -106.0, dist: 250 },
    flightsBBox: { latMin: 14, latMax: 34, lonMin: -118, lonMax: -86 },

    newsFeeds: [
      { url: 'https://feeds.bbci.co.uk/news/world/latin_america/rss.xml', name: 'BBC' },
      { url: 'https://rss.nytimes.com/services/xml/rss/nyt/Americas.xml', name: 'NYT' },
      { url: 'https://www.theguardian.com/world/mexico/rss', name: 'Guardian', unfiltered: true },
      { url: 'https://moxie.foxnews.com/google-publisher/world.xml', name: 'Fox News' },
      { url: 'https://feeds.content.dowjones.io/public/rss/RSSWorldNews', name: 'WSJ' },
      // Mexico and border outlets: on-topic, bypass the filter
      { url: 'https://mexiconewsdaily.com/feed/', name: 'Mexico News Daily', unfiltered: true },
      { url: 'https://www.borderlandbeat.com/feeds/posts/default', name: 'Borderland Beat', unfiltered: true },
      { url: 'https://www.borderreport.com/feed/', name: 'Border Report' },
      // InSight Crime covers all of Latin America; general Spanish outlets carry everything
      { url: 'https://insightcrime.org/feed/', name: 'InSight Crime' },
      { url: 'https://www.eluniversal.com.mx/arc/outboundfeeds/rss/?outputType=xml', name: 'El Universal', lang: 'es' },
      { url: 'https://www.jornada.com.mx/rss/edicion.xml', name: 'La Jornada', lang: 'es' },
      { url: 'https://www.infobae.com/arc/outboundfeeds/rss/category/mexico/', name: 'Infobae', lang: 'es' },
      // Google News searches are theater-scoped: bypass the filter
      { url: 'https://news.google.com/rss/search?q=Mexico+cartels+US+military&hl=en-US&gl=US&ceid=US:en', name: 'Google News', unfiltered: true },
      { url: 'https://news.google.com/rss/search?q=Sheinbaum+Trump+cartels&hl=en-US&gl=US&ceid=US:en', name: 'Google News', unfiltered: true },
      { url: 'https://news.usni.org/feed', name: 'USNI News' },
      { url: 'https://breakingdefense.com/feed/', name: 'Breaking Def' },
      { url: 'https://www.militarytimes.com/arc/outboundfeeds/rss/?outputType=xml', name: 'Mil Times' },
      { url: 'https://warontherocks.com/feed/', name: 'War on Rocks' },
      { url: 'https://www.defense.gov/DesktopModules/ArticleCS/RSS.ashx?ContentType=1&Site=945&max=10', name: 'DoD' },
    ],
    // English and Spanish (filtered Spanish feeds are matched before translation).
    // Security words only: every story in a Mexican outlet says "México", so the
    // country name alone would let in the weather.
    newsRelevanceKeywords: /\bcartels?\b|c[aá]rtel(?:es)?|sinaloa|culiac[aá]n|cjng|fentanyl|northern command|northcom|sedena|narco\w*|ej[eé]rcito|guardia nacional|intervenci[oó]n|intervention|soberan[ií]a|sovereignty|tropas/i,

    // Checked live 2026-12-28: every channel posted that day.
    telegramChannels: [
      { name: 'ElUniversalOnline', label: 'El Universal', color: '#1a5276', lang: 'es' },
      { name: 'animalpolitico', label: 'Animal Político', color: '#16a085', lang: 'es' },
      { name: 'SinEmbargoMx', label: 'SinEmbargo', color: '#c0392b', lang: 'es' },
      { name: 'larazondemexico', label: 'La Razón', color: '#8e44ad', lang: 'es' },
      { name: 'Latinus_us', label: 'Latinus', color: '#e67e22', lang: 'es' },
      { name: 'OSINTdefender', label: 'OSINT Defender', color: '#00aaff' },
    ],

    // No vessel has been reported near Mexico for this; the weekly USNI report
    // adds any it places in the Gulf or the Eastern Pacific.
    ships: [],
    shipRegions: ['Gulf of Mexico', 'Eastern Pacific', 'Caribbean'],
    fleetAreas: [
      { match: /gulf of (?:mexico|america)/i, region: 'Gulf of Mexico', lat: 25.5, lon: -91.0, spread: 1.5 },
      { match: /eastern pacific|third fleet/i, region: 'Eastern Pacific', lat: 20.0, lon: -110.0, spread: 2.0 },
    ],

    diplomacyQuery: 'Mexico+(embassy+OR+consulate+OR+diplomats)+(evacuate+OR+closes+OR+suspends+OR+leave+OR+withdraw+OR+"ordered+departure")+when:7d',
    diplomacyAbout: /\bmexic\w*|m[eé]xico/i,

    // FAA centres along the border: Los Angeles, Albuquerque, Houston.
    airspaceFacilities: ['ZLA', 'ZAB', 'ZHU'],
    // These centres reach Pasadena and New Orleans: keep the border and defense areas.
    airspaceAbout: /national defense|border|san diego|chula vista|calexico|yuma|nogales|tucson|douglas|sierra vista|el paso|santa teresa|columbus|presidio|del rio|eagle pass|laredo|mcallen|harlingen|brownsville/i,

    chokepoints: [
      { id: 'chokepoint22', name: 'Yucatan Channel' },
    ],

    connectivityCountries: [
      { code: 'MX', name: 'Mexico', flag: '🇲🇽' },
      { code: 'GT', name: 'Guatemala', flag: '🇬🇹' },
    ],

    alertProvider: 'none',
  },
};
