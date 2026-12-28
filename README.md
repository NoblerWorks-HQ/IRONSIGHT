<div align="center">

<a href="https://noblerworks.com/"><img src="https://raw.githubusercontent.com/NoblerWorks-HQ/IRONSIGHT/main/nobler-works-banner.JPG" alt="Nobler Works" width="400"></a>

### Built by [Nobler Works](https://noblerworks.com/)

We build OSINT tools, real-time dashboards, and custom software for clients who need to move fast and see clearly.<br>
If you want something like IRONSIGHT built for your domain, [get in touch](https://noblerworks.com/).

[![Website](https://img.shields.io/badge/Website-000000?style=for-the-badge&logo=googlechrome&logoColor=white)](https://noblerworks.com/)
[![X](https://img.shields.io/badge/X-000000?style=for-the-badge&logo=x&logoColor=white)](https://x.com/Nobler_Works)
[![YouTube](https://img.shields.io/badge/YouTube-FF0000?style=for-the-badge&logo=youtube&logoColor=white)](https://www.youtube.com/@NoblerWorks)
[![TikTok](https://img.shields.io/badge/TikTok-000000?style=for-the-badge&logo=tiktok&logoColor=white)](https://www.tiktok.com/@noblerworks)
[![Threads](https://img.shields.io/badge/Threads-000000?style=for-the-badge&logo=threads&logoColor=white)](https://www.threads.com/@noblerworks)

</div>

---

# IRONSIGHT

<div align="center">

[![Visit the website](https://img.shields.io/badge/Visit_the_website-ironsight.noblerworks.com-ff4d3d?style=for-the-badge&logo=googlechrome&logoColor=white)](https://ironsight.noblerworks.com/)

**[→ ironsight.noblerworks.com](https://ironsight.noblerworks.com/)**

</div>

![IRONSIGHT Dashboard](https://raw.githubusercontent.com/NoblerWorks-HQ/IRONSIGHT/main/ironsight2.png)

Real-time OSINT command center for monitoring active conflicts. A single dashboard that aggregates open-source intelligence from news, Telegram, military tracking, financial markets, satellite thermal data, and live air-threat feeds.

**Two wars, a ceasefire and a watch, one dashboard.** A toggle in the header flips the entire dashboard between:

- **Iran / Israel** *(ceasefire)* — the Middle East theater (default). Marked CEASEFIRE after the US-Iran ceasefire; strikes in the wider region continue
- **Russia / Ukraine** — the Eastern Europe theater
- **Cuba** — the Caribbean theater: the US military build-up around the island and, since the US strikes on Havana on 2026-12-28, the conflict. It keeps its build-up score, as further strikes were threatened
- **Mexico** *(watch)* — possible US military action against the cartels (added 2026-12-28). Marked WATCH: threatened, not reported. Strike pins are for US or joint strikes only, not the cartels' own violence

Every panel, map layer, and data feed re-points to the selected conflict. Your choice is remembered across reloads.

Built with Next.js, TypeScript, Tailwind CSS, and Leaflet. **No API keys required. Completely free to run.**

> IRONSIGHT does not own, generate, or claim credit for any of the underlying data. It is a viewer that surfaces publicly available, third-party, open-source feeds — all of which belong to and are credited to their respective providers (see [Data Sources](#data-sources) and [Credits & Attribution](#credits--attribution)).

## Features

- **Conflict Toggle** — Switch the whole dashboard between the Iran/Israel, Russia/Ukraine, Cuba and Mexico theaters; selection persists in the browser
- **Themes** - Seven accent presets (Mono default, Cyan, Amber, NVG, Red, Violet, Ice) and a light / dark mode on neutral black / white surfaces, from the header beside the theater toggle; alert red, ok green and warning amber keep their meaning in every theme
- **Live Intel Feed** — Per-theater RSS news aggregation with relevance filtering and sports/entertainment noise removal
- **Telegram OSINT** — Public Telegram channels scraped in real time with auto-translation (Hebrew/Arabic/Farsi, Ukrainian/Russian Cyrillic and Spanish)
- **Theater Map** — Interactive Leaflet map with military aircraft, naval vessels, strike markers from news and Telegram, missile trajectory arcs, range rings and a distance-measurement tool, over land and borders drawn from bundled Natural Earth data (no tile server), with optional NASA daily satellite imagery
- **Live Drone / Missile Tracker** *(Russia/Ukraine)* — Real-time Shahed drone, cruise/ballistic missile, and glide-bomb (KAB) tracks with heading, movement trails, and confidence, rendered on the map and listed in the alert panel
- **Air-Raid Alert Status** — Israeli Home Front Command (Pikud HaOref) sirens for the Middle East, and Ukrainian oblast air-raid alerts for Eastern Europe, with audio notifications and on-map sirens/arcs. Cuba and Mexico have no public siren feed, and the panel says so instead of "all clear"
- **Conflict Monitor** - Categorized events (strike, defense, military, diplomatic, nuclear, drone, report) with per-theater location tagging
- **Missile / Strike Tracker** — Weapon-type classification and severity scoring
- **Regional Threat Monitor** — Per-country threat levels across the theater's neighbors
- **Military Airspace** — Live military aircraft tracking via adsb.lol, region-filtered per theater
- **Naval Tracker** - US Navy ships kept current from the weekly USNI fleet report, plus a curated list of other vessels. Not a live AIS feed; each shows the date of its report, or says the date is unknown
- **Shipping Lanes** - Daily ship counts through Hormuz, Bab el-Mandeb and Suez, Bosporus and Kerch, or the Yucatan Channel and Windward Passage (Mexico: Yucatan Channel), against the same week last year
- **Internet Status** - Country-level internet outages, from active probing and BGP routing
- **What Changed** - One line under the header: ships arriving or leaving, embassy pull-outs, internet changes, new US airspace limits (Cuba, Mexico), Cuba's power shortfall and, for a watch theater (Mexico), attack headlines
- **Build-Up Score** *(Cuba, Mexico)* - Kept for Cuba after the first strikes. LOW to VERY HIGH, from US ships reported near, embassy pull-outs, new US airspace limits, and support aircraft against their usual number (learned in your browser over about a week)
- **Power Grid** *(Cuba)* - The daily power shortfall forecast, in the Internet + Power panel
- **Threat Level** - A 0-100 activity score built from the live feeds, with a click-through breakdown; feeds that are down are left out, not counted as calm
- **Defense & Markets** — Defense-contractor stocks, indices, VIX, gold, USD via Yahoo Finance
- **Crypto Markets** — Bitcoin, Ethereum, Solana, BNB with 24h price changes
- **Prediction Markets** — Live Polymarket odds relevant to the selected conflict
- **Energy Markets** — WTI, Brent, natural gas, heating oil, gasoline via Yahoo Finance
- **Satellite Thermal Detect** — NASA FIRMS fire/explosion detection, region-filtered per theater
- **Satellite imagery (NASA, daily)** — 🛰 SAT on the map: NASA GIBS true-colour imagery (VIIRS, NOAA-21) under every overlay, defaulting to yesterday (UTC) with a date picker to look at any day back to 2024-02-29; says so when a day has no imagery. Off by default; your choice is remembered
- **Theater Clocks & Metrics Bar** - Zulu time plus per-theater city clocks; header WTI / Brent / natural-gas prices

Full feature list and the API route table: [docs/FEATURES.md](docs/FEATURES.md).

## Docs

- [docs/FEATURES.md](docs/FEATURES.md) - feature catalogue and API routes
- [CONTRIBUTING.md](CONTRIBUTING.md) - how to contribute
- [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md)

## Data Sources

**All data comes from free, publicly accessible endpoints and requires no API keys.** None of it is owned by this project — see [Credits & Attribution](#credits--attribution).

### Live APIs & Feeds

| Service | Data | Provider | Cost |
|---------|------|----------|------|
| Yahoo Finance | Stocks, indices, commodities, oil futures | Yahoo | Free, no key |
| CoinGecko | Cryptocurrency prices (BTC, ETH, SOL, BNB) | CoinGecko | Free, no key |
| Polymarket | Prediction-market odds | Polymarket (Gamma API) | Free, no key |
| NASA FIRMS | Fire / thermal-anomaly satellite data | NASA | Free, no key |
| IMF PortWatch | Daily chokepoint ship transits | International Monetary Fund | Free, no key |
| IODA | Country internet outages | Georgia Tech | Free, no key |
| USNI News | Weekly US Navy fleet report (public RSS feed) | U.S. Naval Institute | Free, no key |
| FAA | US temporary flight restrictions near Cuba and along the Mexican border | Federal Aviation Administration | Free, no key |
| Cubadebate | Cuba's daily power shortfall forecast (state source) | Unión Eléctrica via Telegram | Free, no key |
| adsb.lol | Military aircraft ADS-B tracking | Community ADS-B network | Free, no key |
| Tzeva Adom | Israeli missile/rocket/drone alerts | Community mirror of Pikud HaOref | Free, no key |
| Ubilling | Ukrainian oblast air-raid alerts | ubilling.net.ua | Free, no key |
| Neptun | Ukraine real-time drone/missile/KAB tracks | neptun.in.ua | Free, no key |
| Google News RSS | Keyword/location-scoped news aggregation | Google | Free, no key |
| Google Translate | Hebrew/Arabic/Farsi, Ukrainian/Russian and Spanish translation ([replaceable](#translation)) | Google (unofficial) | Free, no key |
| Telegram | Public channel posts via preview pages | Telegram | Free, no key |

### Map

| Layer | Provider | License |
|-------|----------|---------|
| Land, coastlines and country borders | [Natural Earth](https://www.naturalearthdata.com/) 1:50m countries, bundled via [world-atlas](https://github.com/topojson/world-atlas) + [topojson-client](https://github.com/topojson/topojson-client) (no tile server, no key) | Public domain (data), ISC (packages) |
| Satellite imagery (optional, off by default) | [NASA GIBS](https://nasa-gibs.github.io/gibs-api-docs/) daily true colour, VIIRS NOAA-21 (`VIIRS_NOAA21_CorrectedReflectance_TrueColor`, no key); tiles load straight from `gibs.earthdata.nasa.gov` only while the layer is on | NASA open data, no restrictions; credited "Imagery: NASA EOSDIS GIBS" |
| Map engine | [Leaflet](https://leafletjs.com/) | BSD-2-Clause |

### News RSS Feeds

<details>
<summary><strong>Iran / Israel theater</strong></summary>

BBC Middle East, New York Times Middle East, Al Jazeera, Reuters World, CNN Middle East, Fox News World, Wall Street Journal, Times of Israel, Jerusalem Post, Ynet News, N12 (Mako), Walla News, Haaretz, PressTV (Iran), The National (UAE/GCC), Drop Site News, Breaking Defense, Long War Journal, Military Times, War on the Rocks, CENTCOM, U.S. DoD, and conflict-scoped Google News searches.
</details>

<details>
<summary><strong>Russia / Ukraine theater</strong></summary>

BBC Europe, New York Times Europe, Al Jazeera, Reuters World, Fox News World, Wall Street Journal, Kyiv Independent, Ukrainska Pravda (EN), Kyiv Post, The New Voice of Ukraine (NV), Ukrinform, TASS, RT, The Moscow Times, Meduza (EN), Breaking Defense, Military Times, War on the Rocks, U.S. DoD, and war-scoped Google News searches.
</details>

<details>
<summary><strong>Cuba theater</strong></summary>

BBC Latin America, New York Times Americas, Al Jazeera, The Guardian (Cuba), Fox News World, Wall Street Journal, Havana Times, 14ymedio, CubaNet, Diario de Cuba, OnCuba, Cuban News Agency (state), USNI News, Breaking Defense, Military Times, War on the Rocks, U.S. DoD, and Cuba-scoped Google News searches.
</details>

<details>
<summary><strong>Mexico theater</strong></summary>

BBC Latin America, New York Times Americas, The Guardian (Mexico), Fox News World, Wall Street Journal, Mexico News Daily, Borderland Beat, Border Report, InSight Crime, El Universal, La Jornada, Infobae (Mexico), USNI News, Breaking Defense, Military Times, War on the Rocks, U.S. DoD, and Mexico-scoped Google News searches.
</details>

### Telegram Channels

Public channels only, read from Telegram's public preview pages (`t.me/s/<channel>`). Posts older than 7 days are left out, and the panel shows how many channels are active or unreachable. All four sets were last checked in December 2026.

<details>
<summary><strong>Iran / Israel theater</strong></summary>

IDF Official, Rocket Alert, Abu Ali Express, OSINT Defender, Warfare Analysis, RN Intel, GeoPol Watch, ME Spectator, PressTV, Iran International, Fars News, Saberin (IRGC), DefaPress (Iran MOD), IRGC Official, Fotros Resistance, Quds News, Al-Saa EN, The Cradle, France 24, WAM (UAE), Gulf News (UAE), Ali Bk, Bint Jbeil, Al Jazeera (Arabic).
</details>

<details>
<summary><strong>Russia / Ukraine theater</strong></summary>

**Ukrainian official / military:** UA General Staff, UA Air Force (kpszsu), Zelensky Official, Operatyvno ZSU, Ukraine NOW.

**Ukrainian outlets:** Kyiv Independent, Ukrainska Pravda, UNIAN, Suspilne, Trukha UA, NEXTA, Insider UA, LIGA-adjacent aggregators, BBC Ukraine, Radio Svoboda.

**Ukrainian journalists / independents:** Yuriy Butusov, Serhii Sternenko, Serhii Flash, Lachen, Anton Gerashchenko (EN), Tsaplienko.

**Russian state / war correspondents:** RIA Novosti, Russian MoD, Readovka, WarGonzo, RV Voenkor, Poddubny, Colonel Cassad, Two Majors, Kots, Kotenok.

**Independent Russian journalists / outlets:** Meduza, Astra, Mediazona, Agentstvo, Holod, Maxim Katz.

**OSINT aggregators:** OSINT Defender, War Monitor, DeepState UA, Rybar.
</details>

<details>
<summary><strong>Cuba theater</strong></summary>

**State:** Cuban Presidency, Cubadebate, Granma. **Other outlets:** CiberCuba, Directorio Cubano, Cuba Bajo Lupa, Periódico Cubano, OnCuba, Cuba Noticias 360, Martí Noticias (US-funded). **OSINT:** OSINT Defender.
</details>

<details>
<summary><strong>Mexico theater</strong></summary>

**Mexican outlets:** El Universal, Animal Político, SinEmbargo, La Razón, Latinus. **OSINT:** OSINT Defender.
</details>

### Polling Intervals

| Feed | Interval |
|------|----------|
| Air-raid alerts (Pikud HaOref / Ubilling) | 15 seconds |
| Drone / missile tracker (Neptun) | 20 seconds |
| Telegram channels | 60 seconds |
| Regional threat monitor | 60 seconds |
| News RSS | 90 seconds |
| Strikes | 2 minutes |
| Conflicts / Flights | 3 minutes |
| Naval | 5 minutes |
| Markets, Oil, Crypto & Polymarket | 10 minutes |
| Fires (NASA FIRMS), internet status (IODA) | 10 minutes |
| Embassy headlines, US airspace limits | 10 minutes |
| Cuba power status | 15 minutes |
| Shipping lanes (IMF PortWatch), USNI fleet report | 1 hour |

## Getting Started

**Prerequisite:** Node.js 24 (see [`.nvmrc`](.nvmrc); run `nvm use` if you use nvm). No API keys or environment variables required.

```bash
npm install   # or: npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) and use the **THEATER** toggle in the header to switch conflicts.

To build for production:

```bash
npm run build
npm start
```

## Run with Docker

Prefer to run it isolated from your host (no local Node install, sandboxed dependencies and network)? A multi-stage `Dockerfile` produces a slim (~215 MB) standalone image that runs as a non-root user. No API keys or environment variables are needed.

```bash
docker compose up --build
```

Then open [http://localhost:3000](http://localhost:3000). Stop with `Ctrl+C` (or `docker compose down`).

Or without Compose:

```bash
docker build -t ironsight .
docker run --rm -p 3000:3000 ironsight
```

### Translation

By default, foreign-language text goes to Google's free endpoint, which is undocumented and refuses callers that ask too often. Each text is sent once, a refusal pauses requests for at least 10 minutes, and the panels say how many items are not translated.

| Variable | Effect |
|---|---|
| `LIBRETRANSLATE_URL` | Use a [LibreTranslate](https://docs.libretranslate.com/) server instead, for example `http://localhost:5000`. It is free to self-host and has a documented API |
| `LIBRETRANSLATE_API_KEY` | Only if that server requires a key |
| `TRANSLATE=off` | Never translate; show the original text |

With Docker, `localhost` is the container itself, so use an address the container can reach.

To use a different host port, map it (e.g. `-p 8080:3000`) or edit the `ports` mapping in `docker-compose.yml`.

## Tech Stack

- **Framework:** Next.js 16 (App Router)
- **Language:** TypeScript
- **Styling:** Tailwind CSS
- **Maps:** Leaflet / React-Leaflet
- **XML Parsing:** @xmldom/xmldom

## Architecture

Each conflict is a config object under `src/lib/conflicts/` describing everything theater-specific (map center/cities, keywords, RSS feeds, Telegram channels, alert provider, bounding boxes, etc.). A React context (`useConflict`) exposes the active conflict to the UI, and a `useConflictFeed` hook appends the selected conflict to every API request so the routes serve the right theater. Adding a new conflict is mostly a matter of adding a config file and registering it.

## Credits & Attribution

IRONSIGHT is a **viewer**, not a data owner. Every feed, dataset, headline, alert, track, tile, and post surfaced by this dashboard is the property of its respective provider and is used here, unmodified in substance, purely to point back to the original source. We claim **no ownership or credit** for any third-party data or open-source project listed below, and we are grateful to the people and communities who make them freely available:

- **News:** the news organizations and wire services listed above, via their public RSS feeds
- **Air-raid alerts:** [Pikud HaOref](https://www.oref.org.il/) via the community Tzeva Adom mirror; Ukrainian oblast alerts via the [Ubilling air-raid API](https://wiki.ubilling.net.ua/doku.php?id=aerialalertsapi)
- **Drone / missile tracking:** [Neptun](https://neptun.in.ua/) (neptun.in.ua)
- **Aircraft:** [adsb.lol](https://www.adsb.lol) community ADS-B network
- **Satellite thermal:** [NASA FIRMS](https://firms.modaps.eosdis.nasa.gov/)
- **Satellite imagery:** [NASA EOSDIS GIBS](https://nasa-gibs.github.io/gibs-api-docs/) (Global Imagery Browse Services), VIIRS on NOAA-21
- **Shipping:** [IMF PortWatch](https://portwatch.imf.org/); **US Navy positions:** [USNI News Fleet Tracker](https://news.usni.org/category/fleet-tracker)
- **US airspace limits:** [FAA](https://tfr.faa.gov/); **Cuba power status:** Unión Eléctrica via [Cubadebate](http://www.cubadebate.cu/)
- **Internet outages:** [IODA](https://ioda.inetintel.cc.gatech.edu/), Georgia Institute of Technology
- **Markets / energy:** Yahoo Finance; **crypto:** [CoinGecko](https://www.coingecko.com/); **prediction markets:** [Polymarket](https://polymarket.com/)
- **Maps:** [Leaflet](https://leafletjs.com/); land, coastlines and borders from [Natural Earth](https://www.naturalearthdata.com/) via [world-atlas](https://github.com/topojson/world-atlas)
- **Translation:** Google Translate (unofficial endpoint), or your own [LibreTranslate](https://libretranslate.com/) server
- **Social OSINT:** public Telegram channels, owned by their respective operators

If you are a provider listed here and would like your source removed or its attribution changed, please [contact us](https://noblerworks.com/).

## Legal Disclaimer

### Purpose and Scope

This project is provided strictly for **educational and research purposes**. It demonstrates techniques for aggregating publicly available open-source intelligence (OSINT) using modern web technologies. It is not intended for commercial use, resale of data, or any activity that violates applicable laws or third-party terms of service.

### Data Sources

All data is sourced from publicly accessible endpoints. No paywalls are bypassed, no authentication is circumvented, and no copyrighted content is reproduced in full — only headlines, links, and publicly available metadata are displayed.

### Unofficial Endpoints

Some data sources rely on **unofficial or undocumented public endpoints**, including but not limited to: Yahoo Finance chart data, Google Translate, Telegram channel previews, Google News RSS, and community alert/tracking feeds. These endpoints:

- Are not officially supported APIs and may violate the respective provider's Terms of Service
- May stop working, change, or be blocked without notice
- Are used here solely for non-commercial educational demonstration
- Should be replaced with official APIs if you intend to use this project commercially or in production

### Third-Party Content

News content, Telegram posts, financial data, alert data, drone/missile tracks, map tiles, and all other third-party content belong to their respective publishers, organizations, and data providers. This project does not claim ownership of, or credit for, any third-party content. Market data may be subject to additional redistribution restrictions from upstream data licensors.

### User Responsibility

By using this software, you agree that:

- **You are solely responsible** for ensuring your use complies with all applicable laws and third-party terms of service in your jurisdiction
- The authors and contributors of this project are **not liable** for any misuse, TOS violations, legal claims, or damages arising from use of this software
- You will **not use this software** for commercial data redistribution, automated trading, or any purpose that violates the terms of the underlying data providers
- This software is provided **"as is"** without warranty of any kind

### ADS-B Data Attribution

Military aircraft tracking data is provided by [adsb.lol](https://www.adsb.lol) under the [Open Database License (ODbL 1.0)](https://opendatacommons.org/licenses/odbl/1-0/).

### Map Data Attribution

Map land, coastlines and country borders from [Natural Earth](https://www.naturalearthdata.com/) (public domain).

### No Endorsement

This project is not affiliated with, endorsed by, or sponsored by any of the data providers, news organizations, governments, or military entities whose data it aggregates.

## License

[MIT](LICENSE)

<!-- nobler-footer:start - shared block, kept in sync across Nobler Works public repos -->

---

<div align="center" markdown="1">

## More from Nobler Works

### Our products

<a href="https://gitgood.dev/?utm_source=github&utm_medium=readme&utm_campaign=nobler-footer&utm_content=IRONSIGHT"><img src="https://gitgood.dev/og-image.png" alt="gitGood.dev - train for the tech role, not just the interview" width="260"></a>
<a href="https://semantix.chat/?utm_source=github&utm_medium=readme&utm_campaign=nobler-footer&utm_content=IRONSIGHT"><img src="https://semantix.chat/og/home.png" alt="Semantix.chat - talk your way to fluency with an AI language tutor" width="260"></a>
<a href="https://achilles.fit/?utm_source=github&utm_medium=readme&utm_campaign=nobler-footer&utm_content=IRONSIGHT"><img src="https://achilles.fit/og/home.png" alt="Achilles.fit - adaptive training plans with an AI coach" width="260"></a>

**[gitGood.dev](https://gitgood.dev/?utm_source=github&utm_medium=readme&utm_campaign=nobler-footer&utm_content=IRONSIGHT)** - train for the tech role, not just the interview · **[Semantix.chat](https://semantix.chat/?utm_source=github&utm_medium=readme&utm_campaign=nobler-footer&utm_content=IRONSIGHT)** - talk your way to fluency with an AI language tutor · **[Achilles.fit](https://achilles.fit/?utm_source=github&utm_medium=readme&utm_campaign=nobler-footer&utm_content=IRONSIGHT)** - adaptive training plans with an AI coach

### Free and open source

Free, open-source projects from the [Nobler Works](https://noblerworks.com/) team. If one helps you, a ⭐ helps the next person find it.

</div>

| Project | What it is | |
|---|---|---|
| 🌍 **[War Games](https://github.com/NoblerWorks-HQ/WarGames)** | NATO, Russia, and China on one map, each commanded by an LLM - watch a recorded game in your browser | **[Watch a replay →](https://wargames.noblerworks.com/play/)** |
| 🔮 **[Forbidden Knowledge](https://github.com/NoblerWorks-HQ/forbidden-knowledge)** | Lost civilizations, secret societies, banned books and Bible codes - every claim checked against the sources | **[Website →](https://forbidden.noblerworks.com/)** |
| ⛏️ **[Minecraft Agentic Builder](https://github.com/NoblerWorks-HQ/minecraft-agentic)** | A crew of AI agents builds Minecraft worlds live in your browser | [Repo →](https://github.com/NoblerWorks-HQ/minecraft-agentic) |
| 📚 **[AI Zero to Hero](https://github.com/PatrickWiloak/ai-zero-to-hero)** | Everything AI in one place: learn, use at work, build, govern, get hired - plus 156 landmark papers in plain language | **[Website →](https://ai.noblerworks.com/)** |
| ☁️ **[Cloud Zero to Hero](https://github.com/PatrickWiloak/cloud-zero-to-hero)** | AWS, Azure, GCP, Kubernetes, DevOps and FinOps: 79 cert guides, concepts and labs | **[Website →](https://cloud.noblerworks.com/)** |
| 🗄️ **[Data Zero to Hero](https://github.com/PatrickWiloak/data-zero-to-hero)** | Data engineering, databases, Snowflake, Databricks, Kafka: cert guides and paths | **[Website →](https://data.noblerworks.com/)** |
| 🔐 **[Security Zero to Hero](https://github.com/PatrickWiloak/security-zero-to-hero)** | CISSP, Security+, cloud security, compliance and zero trust | **[Website →](https://security.noblerworks.com/)** |
| 🧠 **[Bedrock RAG with S3 Vectors](https://github.com/PatrickWiloak/bedrock-rag-s3-vectors-tutorial)** | Deploy document Q&A on AWS Bedrock in under 10 minutes (CDK or Terraform) | [Repo →](https://github.com/PatrickWiloak/bedrock-rag-s3-vectors-tutorial) |
| 🏃 **[Proper Training for Distance Running](https://github.com/PatrickWiloak/proper-distance-running-training-guidance)** | Evidence-based running guide with twelve 5K-to-marathon plans | **[Read online →](https://achilles.fit/guides)** |

<div align="center" markdown="1">

**Follow Nobler Works**

[![Website](https://img.shields.io/badge/Website-000000?style=for-the-badge&logo=googlechrome&logoColor=white)](https://noblerworks.com/) [![X](https://img.shields.io/badge/X-000000?style=for-the-badge&logo=x&logoColor=white)](https://x.com/Nobler_Works) [![YouTube](https://img.shields.io/badge/YouTube-FF0000?style=for-the-badge&logo=youtube&logoColor=white)](https://www.youtube.com/@NoblerWorks) [![TikTok](https://img.shields.io/badge/TikTok-000000?style=for-the-badge&logo=tiktok&logoColor=white)](https://www.tiktok.com/@noblerworks) [![Threads](https://img.shields.io/badge/Threads-000000?style=for-the-badge&logo=threads&logoColor=white)](https://www.threads.com/@noblerworks)

**Follow Patrick Wiloak**, founder

[![LinkedIn](https://img.shields.io/badge/LinkedIn-0A66C2?style=for-the-badge&logo=linkedin&logoColor=white)](https://www.linkedin.com/in/patricklukewilson) [![X](https://img.shields.io/badge/X-000000?style=for-the-badge&logo=x&logoColor=white)](https://x.com/PatrickWiloak) [![YouTube](https://img.shields.io/badge/YouTube-FF0000?style=for-the-badge&logo=youtube&logoColor=white)](https://youtube.com/@patrickwiloak) [![Instagram](https://img.shields.io/badge/Instagram-E4405F?style=for-the-badge&logo=instagram&logoColor=white)](https://instagram.com/patrickwiloak) [![Portfolio](https://img.shields.io/badge/Portfolio-000000?style=for-the-badge&logo=googlechrome&logoColor=white)](https://patrickwiloak.com)

**Need something like this built for your domain? [Get in touch →](https://noblerworks.com/)**

</div>

<!-- nobler-footer:end -->
