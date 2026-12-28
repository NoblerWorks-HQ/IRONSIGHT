# IRONSIGHT

## Overview
Real-time OSINT command center for monitoring active conflicts - four theaters, Iran/Israel (Middle East), Russia/Ukraine, Cuba and Mexico (`src/lib/conflicts/`). Aggregates open-source intelligence from 50+ sources across news, Telegram, military tracking, financial markets, and more into a single dashboard.

## Environment
- **Status**: Open Source / Development
- **Live URL**: App is local only (`npm run dev` or `docker compose up --build`); the static project page `site/` is on GitHub Pages at ironsight.noblerworks.com
- **Cloud**: None

## Tech Stack
- Next.js + TypeScript + Tailwind CSS; maps: Leaflet over bundled Natural Earth land (`world-atlas`, no tile server); optional NASA GIBS daily satellite tiles (`src/lib/gibs.ts`), off by default
- Themes: accent presets + light/dark are `[data-theme]` / `[data-mode]` blocks in `src/app/globals.css` (ids in `src/lib/theme.ts`); use `var(--accent)` for chrome, never for status/data colours
- Data: RSS feeds, Telegram scraping, Yahoo Finance, NASA FIRMS, IMF PortWatch, IODA, USNI fleet report, FAA
- Theater `status` is `war`, `ceasefire` or `watch`; a person changes it, never a feed. Watch theaters, and any with `buildUp: true`, get a build-up score (`src/lib/buildup.ts`)
- US Navy ships come from the weekly USNI report (`src/lib/usni.ts`, `src/lib/fleet.ts`) merged over each config's saved list
- A failed or frozen feed must say so, never read as calm: routes return an error or `sourceOk: false`, and `src/lib/threat.ts` leaves that signal out
- No database and no separate backend - upstream calls are proxied by Next API routes (`src/app/api/*/route.ts`)

## Common Commands
```bash
npm install
npm run dev      # development
npm run build    # build
npm run typecheck # tsc 7 (@typescript/native); `typescript` is aliased to @typescript/typescript6 for the JS API (typescript-eslint, next build)
npm start        # start production
```

## Project Structure
```
src/
├── app/           # Next.js app router; api/ = one route per upstream feed
├── components/    # React components (map/, panels/)
├── lib/           # data fetching utilities; conflicts/ = one config per theater; types/api.ts = /api/* response shapes (defined once)
├── data/          # static data (city-data.json)
└── types/
```

## Notes
- No API keys required - all free data sources
- Open source under MIT license
- Features, data sources and polling intervals: `README.md`; full feature list + API route table: `docs/FEATURES.md`

## Docs stay current
- Update README, `docs/`, this CLAUDE.md and TODO.md **in the same commit** as the change that makes them wrong, never in a later cleanup. A stale doc is a bug.
- **Analytics + cookie banner**: `site/site-analytics.js` is a byte-identical copy of `engineering-standards/scripts/templates/site-analytics.js` (edit there, copy to all seven content sites). Nothing loads from Google before Accept; it does nothing off our own domain. New `site/` pages need its `<script>` tag.
