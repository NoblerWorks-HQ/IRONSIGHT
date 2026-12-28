# Changelog

Notable user-visible changes. Newest first.

## 2026-12-28

- **New theater: Mexico, marked WATCH**, for possible US military action against the cartels. A fourth THEATER button covers it: US military aircraft over northern Mexico and the border, US airspace limits along the border, embassy headlines, internet status, satellite heat, prediction markets, and news and Telegram from Mexican outlets (Spanish translated). Strike pins are for US or joint strikes only, not the cartels' own violence. Mexico has no public siren feed, and its alert panel says so.
- **"Rejects any US strike" is no longer read as a strike**, in Mexico and Cuba alike.
- **Cuba is now an active theater, not WATCH**, after the US strikes on Havana overnight. Its build-up score stays beside the threat level, since further strikes were threatened. Attack headlines leave the What Changed line, as in the other wars; talk of a strike ("may strike again") still does not count as a strike.

## 2026-12-27

- **New theater: Cuba, marked WATCH.** It is a build-up, not an active war, so it carries an amber WATCH tag and its threat breakdown says a low score does not mean calm. A third THEATER button covers the US military build-up around Cuba: news and Telegram (Spanish translated), military aircraft from Florida to Puerto Rico, ships that reports place near the island, traffic through the Yucatan Channel and Windward Passage, Cuba's internet status, satellite heat and prediction markets.
- **Cuba has no public siren feed**, so its alert panel says NO SIREN FEED instead of "all clear", and sirens are not part of its threat score.
- **Talk of a strike is not shown as a strike.** In the Cuba theater, wording such as "may strike", "weighs an attack" or "missile crisis" does not create strike entries or map pins, and neither does naming a weapon, such as "rocket launchers reported".
- **US Navy ships now update themselves, in every theater.** The app reads the weekly USNI fleet report and adds, moves or drops ships. If the report cannot be read, the panel says so and shows the saved list.
- **What changed.** A new line under the header lists movement: ships arriving or leaving, embassy pull-outs and internet drops, plus power, airspace and attack headlines for Cuba. It names any feed that has not answered.
- **Build-up score for Cuba**, beside the threat level: US ships reported near, embassy pull-outs, new US airspace limits, and tankers and surveillance aircraft against their usual number, which your browser learns over about a week.
- **Cuba power status.** The forecast power shortfall for the evening peak is shown with internet status.
- **US airspace limits near Cuba**, from the FAA, are listed in the alert panel.
- **Iran / Israel is marked CEASEFIRE**, not war, after the US-Iran ceasefire. Strikes in the wider region continue, so its alerts, strike tracker and threat level work as before.
- **Regional threat monitor no longer shows CLEAR when its news feed is down.** A country whose search failed says NO DATA, and the panel says when the news is unavailable. This affected every theater.

## 2026-12-21

- **Satellite imagery on the map.** The new 🛰 SAT toggle lays NASA's daily true-colour imagery (VIIRS, NOAA-21, via NASA GIBS) under the map's markers, for both theaters. It shows yesterday by default; step back a day or a week, or pick any date since 2024-02-29 to see what a place looked like that day. A day NASA has not processed yet says "no imagery for this date" rather than showing an empty map. Off by default, and remembered once turned on. Imagery: NASA EOSDIS GIBS.

## 2026-12-19

- [internal] Security: Next.js 16.5.3 (Dec 15 security release), cross-spawn and minimatch patched; npm audit clean.

## 2026-12-13

- **Telegram channel list refreshed.** Iran International and Fars now use their main channels (the English ones stopped in 2023 and February 2026), and Al Jazeera's Arabic channel is added. Six channels that stopped posting are removed: Times of Israel and Drop Site (their RSS news stays), Hamas-Israel War, Kian Meli, Grey Zone and Motolko.

## 2026-12-11

- **Telegram shows current posts.** About half the channels were stuck on old posts, some from 2017, because the search for the newest one failed wherever post numbers had gaps. Each channel now takes one request to its preview page. Posts over 7 days old are left out, and the panel shows how many channels are active or unreachable.
- **Four Telegram channels removed:** "Al Jazeera" no longer exists, "Alert Israel" and "Tasnim News" have no public preview, and "ME Spectator 2" was a duplicate.
- **Very long posts are translated too.**

## 2026-12-10

- **Translation stops getting itself blocked.** Telegram posts are translated only when shown, not while searching for the newest one, and no text is sent twice: 226 requests where the old code sent 1,000 in the same test. A refusal pauses requests for at least 10 minutes, and a failed translation is retried later instead of being kept.
- **Untranslated text is labelled.** The news, Telegram and alert panels say when text is still in its original language.
- **Translation can use your own LibreTranslate server**, or be turned off (README, "Translation"). Requests no longer pretend to be a desktop browser.
- **Ukrainian drone tracks need no translation service.** Place names and the usual wording are put into English locally.
- **Naval positions show their real date.** Every vessel used to be stamped with the current time. Each now shows the date of the report that placed it, or "date unknown". The US Navy list was years out of date and is replaced from the USNI Fleet Tracker of 2026-12-07.
- **Threat level is computed.** The header tile was a fixed "ELEVATED"; it is now a 0-100 score from the live feeds, with a breakdown on click.
- **New panels:** Shipping Lanes (IMF PortWatch) and Internet Status (IODA). Energy and Crypto now share a column.
- **A dead feed no longer reads as calm.** The alert panel says the siren feed is unavailable instead of "ALL CLEAR". alerts.com.ua has been frozen since 2026-11-07 and was showing Kyiv under a month-old alert. NASA's Suomi-NPP fire file is empty, so thermal data now comes from NOAA-20.
- **Ukrainian sirens are back**, from the Ubilling API, which checks itself for stale data. The map no longer animates missile arcs there: a siren does not say what was launched or from where.
- **Long alerts no longer blink.** An alert vanished 90 seconds after it was first seen, even while still active, then sounded the alarm again. On the map, regions that cleared stayed red until every alert ended.
- **Failed feeds retry after 30 seconds** instead of waiting for the next scheduled poll.
- **"Possible explosion" became NEW HEAT.** The old flag could never fire. The new one marks night-time heat where nothing burned in the past week, and the panel now counts every detection instead of stopping at 100.
- **Theater switching:** a slow response for the previous theater can no longer replace the new one's data, and map markers draw on first load instead of waiting for the next poll.

## 2026-10-31

- **Map: no more basemap tiles.** CARTO's free dark tiles now need an API key and stamp "API KEY REQUIRED" on every tile, so the tile layer is gone. Land, coastlines and country borders are drawn from bundled Natural Earth 1:50m data (`world-atlas` + `topojson-client`), lazy-loaded with the map; the runtime fetch of Natural Earth border lines from GitHub is gone too. The map makes no third-party requests, is credited "Natural Earth", and is capped at zoom 8 (where 1:50m coastlines still hold up).
- **Colour themes.** Seven accent presets (Mono default, Cyan, Amber, NVG, Red, Violet, Ice) and a light / dark mode, switched from the header beside THEATER and remembered in the browser. The accent is chrome only; threat red, ok green and warning amber keep their meaning in every theme. Dark mode is pure black and light mode pure white, with neutral grey panels, borders and map in every preset (no navy tint); with nothing saved the accent is Mono (white on black). Cyan, the old look's accent, is one click away.
- **App icon.** The landing site's red crosshair mark is now the app's favicon (SVG, ICO and Apple touch icon).
