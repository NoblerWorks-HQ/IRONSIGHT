# TODO

Working task list for **IRONSIGHT**. Read this at the start of a work session and keep it current as work completes - check items off with a date, add follow-ups as they surface. Stale TODOs are worse than none. Security debt (if any) is tracked separately in `SECURITY-DEBT.md`.

---

## World Monitor review (2026-12-10)

Ideas and public sources only: koala73/worldmonitor is AGPL-3.0 and this repo is MIT, so never copy its code.

- [x] 2026-12-10 Naval report dates, computed threat level, shipping lanes, internet status, dead-feed handling, theater-switch race.
- [x] 2026-12-10 Siren feed moved from the frozen alerts.com.ua to Ubilling (docs allow free keyless use, max 2 requests a second, informational only).
- [x] 2026-12-10 "Possible explosion" flag replaced by NEW HEAT (`src/lib/fires.ts`).
- [ ] low - The non-US vessels (8 Iran / Israel, 11 Russia / Ukraine) still have no report date; add `reportedAt` + `sourceUrl` when a source is found.
- [ ] low - GPS jamming layer (gpsjam.org) and Ukraine front line (DeepState): ask about reuse terms before building.

## Cuba theater (2026-12-27)

- [x] 2026-12-27 Third theater: config, no-siren-feed state, Spanish translation, speculative headlines ignored.
- [x] 2026-12-27 Telegram channels, Google News queries, PortWatch, IODA and adsb.lol checked live. Canal Caribe dropped (silent since 2024).
- [ ] high - Check the direct RSS feeds in `src/lib/conflicts/cuba.ts` (Havana Times, 14ymedio, CubaNet, Diario de Cuba, OnCuba, ACN, Guardian, BBC, NYT) on a normal connection; they were blocked where this was built. Spanish translation of Telegram posts was checked live 2026-12-27.
- [x] 2026-12-27 Ships: weekly USNI report read automatically for all theaters. Its Dec 21 issue has no Caribbean section, so Cuba stays at 3 ships from news reports until one appears.
- [x] 2026-12-27 Build-up score, what-changed line, power status, FAA limits, embassy headlines.
- [ ] 2027-01-10 - Check the build-up score against what happened. Its points and limits (`src/lib/buildup.ts`) are judgment calls.
- [x] 2026-12-27 Patrick: Iran / Israel set to `ceasefire`. Set it back to `'war'` if US-Iran strikes resume.
- [ ] Weekly theater review (is a war over? is a feed dead?): a loop in the nobler-os loop system, not a cloud routine. It reports; a person changes `status`.
- [x] 2026-12-28 Patrick: Cuba set to `'war'` after the US strikes on Havana; build-up score kept (`buildUp: true`); `PRE_CONFLICT_NOISE` kept (strip-phrase only).
- [ ] 2027-01-04 Read a week of Cuba strike pins and headlines: does `PRE_CONFLICT_NOISE` drop real follow-up strikes? Loosen it in `src/lib/headlines.ts` if so.
- [x] 2026-12-27 `site/cuba/` page, sitemap, llms.txt.

## Mexico theater (2026-12-28)

- [x] 2026-12-28 Fourth theater, WATCH: config, `strikeAbout` (strikes elsewhere left out), `airspaceAbout` (border limits only), site page `site/mexico/`; every route checked live (PortWatch was down for all theaters).
- [ ] 2027-01-11 Read two weeks of Mexico news, Telegram and strike pins: are the filters (`newsRelevanceKeywords`, `strikeAbout`) too tight or too loose?
- [ ] No US ship is reported near Mexico; add any a report places in the Gulf or Eastern Pacific to `ships` in `src/lib/conflicts/mexico.ts`, with date and link.
- [ ] If a US strike in Mexico is confirmed, set its `status` to `'war'` (with `buildUp: true` if more are threatened), as done for Cuba.

## Satellite imagery layer (2026-12-21)

- [x] 2026-12-21 🛰 SAT map layer: NASA GIBS daily true colour (VIIRS NOAA-21), off by default, saved choice, date control, black/404 days flagged (`src/lib/gibs.ts`).
- [ ] 2027-03-21 recheck NOAA-21 is still the freshest GIBS true-colour layer (capabilities `<Default>` date for VIIRS_NOAA21 / NOAA20 / MODIS_Aqua); swap `GIBS_LAYER` if it went stale.

## Translation (2026-12-10, issue #5)

- [x] 2026-12-10 Shared translator with cache, back-off and a visible "not translated" state; LibreTranslate or off by env var.
- [x] 2026-12-11 Patrick: Google stays the default, LibreTranslate is opt-in.
- [ ] LibreTranslate is tested against a stub only; try it once against a real server.
- [x] 2026-12-11 Telegram reads `t.me/s/<channel>`: current posts, one request per channel.
- [x] 2026-12-13 Channel refresh: Iran Intl -> iranintltv, Fars -> farsna, Al Jazeera -> ajanews (Arabic); 6 dead channels removed. Rocket Alert kept (posts only during sirens).
- [ ] low - Tasnim: no official channel has a public preview (the active English `tasnimnews_en` has 245 subscribers, unofficial). Recheck now and then.

## Security audit 2026-12-06

- [x] ✅ 2026-12-06 Security audit 2026-12-06: `next.config.ts` security headers (CSP with inline scripts allowed for Next hydration, nosniff, X-Frame-Options DENY + frame-ancestors, Referrer-Policy) and `poweredByHeader: false`.
- [x] ✅ 2026-12-06 Security audit 2026-12-06: link-check `issues: write` moved to the job; lychee-action and create-issue-from-file pinned to commit SHAs.
- [ ] Nonce-based CSP (drop `'unsafe-inline'` from script-src) needs middleware + dynamic rendering; only worth it if the app is ever hosted.

## Community backlog (2026-10-27)

- [x] 2026-10-31 Patrick ordered every open PR cleared: #32 #41 #43 landed on main, #1 #2 #20 #42 closed with reasons.

- [x] 2026-10-31 posted: #7 #25 #26 closed with notes (#25/#26 fixed by #43, a6764b0); triage replies on #5 #6 #9 #23 #24 (#24 reworded: #42 closed unmerged).
- [x] 2026-10-31 Dependabot #44-#51 #54 cleared: in-range + xmldom 0.9, ESLint 10, TS 7 (tsc via @typescript/native), Tailwind 4 landed; @types/node held at 22 to match the Node 22 runtime (moved to 24 with the runtime the same day).
- [ ] 2026-12-30: re-check typescript-eslint TS 7 support (typescript-eslint#10940); when released, drop the `typescript` -> @typescript/typescript6 alias. ✏️ 2026-11-06: rechecked early: typescript-eslint 8.72.1 still needs TS <6.1.0.
- [x] 2026-10-31 Node 24: `.nvmrc`, Dockerfile (`node:24-alpine`), CI and `@types/node` ^24 moved together. Node 26 is planned for ~spring 2027, once native modules support it.
- [x] 2026-10-31 Map basemap: CARTO tiles dropped; land/borders drawn from bundled Natural Earth 1:50m (world-atlas), themed via `--map-*`, no third-party map requests.
- [x] 2026-10-31 App favicon (`src/app/icon.svg`, `apple-icon.png`, `favicon.ico`) and colour themes (6 accents x light/dark) landed; AA pinned by `tests/theme-contrast.test.mjs`.
- [ ] low - Dark alert banner: `--red` on the flashing `alert-flash` peak is 3.67:1 (below AA, pre-existing; kept for the pixel-identical default). Lighter peak or brighter text.
- [ ] low - Header overflows below ~1440 px wide (THREAT LEVEL runs into THEATER): let MetricsBar shrink or drop tiles. 2026-12-10: 1440 fits again (tighter tiles, session timer hidden under 1536 px).
- [x] 2026-11-06 README alerts link now the live API; `site/404.html` excluded from lychee (root-relative false positive); #52 closed as superseded.


## Domain (2026-10-21)

- [x] 2026-10-21 Site moved to `ironsight.noblerworks.com` (Route 53 CNAME, NW); `/IRONSIGHT/` base paths removed from `site/`.
- [x] ✅ 2026-10-31 submitted via API (read, 5 URLs, 0 errors); 2026-11-01 (moved from 10-28 by Pat) Patrick: Search Console `sc-domain:noblerworks.com` -> submit `https://ironsight.noblerworks.com/sitemap.xml`.

## Audit findings (2026-10-02)

Fleet audit follow-up. Fixed items landed on main 2026-10-02 (local only - this repo has no hosted deploy; push to publish).

- [x] 2026-10-02 high - Stored XSS from Telegram/RSS text in map popups (`src/components/map/ConflictMap.tsx`) - `esc()` at every bindPopup/bindTooltip/divIcon sink; regression tests in `tests/escape.test.mjs` (`npm test`).
- [x] 2026-10-02 high - README Docker quickstart failed on COPY of nonexistent `public/` (`Dockerfile:34`) - added `public/.gitkeep`; `docker build` verified.
- [x] 2026-10-02 low - `isConflictKey` accepted prototype keys (`src/lib/conflicts/index.ts:20`) - now `Object.hasOwn`.
- [x] 2026-10-02 low - Unbounded in-memory caches (`src/app/api/telegram/route.ts:28`, `src/app/api/drones/route.ts:45`) - capped at 5000 / 2000 entries, oldest evicted.
- [x] 2026-12-11 medium - Telegram scraper request volume: one request per channel, shared for 45 s.
- [ ] low - Add `docker build` to CI (`.github/workflows/ci.yml` already runs lint, typecheck, `npm test`, `next build` on every push/PR), so the README Docker quickstart stays proven.

## Dependencies (2026-10-04)

- [x] 2026-10-04 Dependabot alerts 3 critical / 29 high / 14 medium / 2 low -> 0 open (`npm audit fix`, non-force, lockfile only: next 16.2.9 -> 16.3.8, sharp 0.35.5, postcss 8.5.23, xmldom, js-yaml, nanoid, ...). Build, tsc, `npm test`, `docker build` all pass. Pushed c22cbd4.
- [x] 2026-10-28 triage the 2 Dependabot alerts from the 10-15 push ✅ 2026-10-28 0 open: #64 source-map-js fixed 10-22, #63 postcss-selector-parser withdrawn by GitHub.
- [x] 2026-10-11 check that Dependabot auto-closed its superseded PRs (#28, #30, #34-#40); close any that remain only if their bump is already in the lockfile. ✅ 2026-10-15: none had auto-closed; all 9 closed by hand after checking main's `package-lock.json` holds each target or newer (next 16.3.8, postcss 8.5.23, sharp 0.35.5, nanoid 3.3.19, browserslist 4.29.3, baseline-browser-mapping 2.11.27, js-yaml 4.3.2, xmldom 0.8.15, humanfs 0.16.8, postcss-selector-parser 6.1.4). Non-Dependabot PRs #1, #2, #20, #32, #41, #42 untouched.
- [x] 2026-10-31 Tailwind 4 landed; braces gone. Left: minimatch <11.0.1 moderate via eslint-config-next's plugins (upstream). 2026-11-01: minimatch 10 overridden to 11.0.3 (eslint, typescript-eslint); 3.1.5 in eslint-plugin-import/jsx-a11y/react cannot take 11 (not callable), Dependabot #66 dismissed. Was: `npm audit` still shows 7 high, all build-time: braces <=3.0.3 (GHSA-vfj7-8cjw-p6xm, no patched release) via tailwindcss 3 + eslint-config-next. GitHub auto-dismissed it as dev-only. Only fix is tailwindcss 4 (major, styling pipeline change) - do it with the lint/flat-config work below.

## Refactor audit (2026-10-01) - found, not started

Read-only fleet audit (9 agents, nothing changed). Each line: effort S (<half day) / M (1-3 days) / L, and the risk of making the fix. 🔴 = a live bug or safety hole.

- [x] 2026-10-16 API response types defined once in `src/lib/types/api.ts` (type-only; routes, panels and the map import it; `tsc`, lint (18 warnings, unchanged) and `npm test` clean).
- [ ] Split `src/components/map/ConflictMap.tsx` (~900 lines, 18 `useEffect`) into one hook per feed layer. Deliberately NOT done 2026-10-16: no browser/map test exists, so identical behaviour cannot be proven. Needs a Leaflet smoke test (Playwright: markers per layer render from mocked `/api/*`) first. M, low-med.

## Open

_None tracked yet - add items as `- [ ] task`, grouped by priority or theme. Mark done inline: `- [x] ~~task~~ ✅ done YYYY-MM-DD`._

- [x] ✅ 2026-10-16 removed the leftover graphify tooling (`.claude/skills/graphify/`, the two PreToolUse hooks; `.claude/settings.json` held nothing else). `graphify-out/` stays in .gitignore as harmless.
- [x] ✅ 2026-10-14 removed unused devDependencies `@tailwindcss/postcss` (v4 plugin; `postcss.config.mjs` uses the v3 `tailwindcss` one) and `@tailwindcss/forms` (`tailwind.config.ts` has `plugins: []`); `next build` green.
- [x] ✅ 2026-10-10 `eslint .` + `eslint.config.mjs` (flat, eslint-config-next presets); lint now runs: 0 errors, 18 warnings (react-hooks, unused vars) left. Was: `npm run lint` is `next lint`, which Next 16 removed - switch to `eslint .` with a flat config.

## Relock loop (Dependabot alerts the loop cannot relock)

- [x] ~~2026-10-20 relock: source-map-js 1.2.1 -> 1.2.2 (Dependabot #64)~~ ✅ 2026-10-22 relocked; test + lint (0 errors) + build pass <!-- relock:#64 -->
- [x] 2026-10-20 relock (loop): postcss-selector-parser 6.1.4 -> 7.1.6 (#63) ✅ 2026-10-28 held, no override: tailwind 3 + postcss-nested need ^6; advisory withdrawn (410). <!-- relock:#63 -->

## Code mismatches found by the docs pass (2026-10-30) - [FEATURES.md](docs/FEATURES.md)
- [x] 2026-11-06 footer lists only real feeds and real polling (15 s / 90 s / 10 min); alerts panel text too.
- [x] 2026-11-06 Iran/Israel clock relabelled BJS (zone and flag were already China).
- [x] 2026-12-10 Header THREAT LEVEL is computed (`src/lib/threat.ts`).

## Public API ideas (2026-11-01) - from github.com/public-apis/public-apis; check license + commercial terms before use
- [ ] GDELT, USGS earthquake feed, NASA FIRMS fires: free, no key, fit the OSINT terminal.
