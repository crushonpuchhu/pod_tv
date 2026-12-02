# StreamStar

A JioHotstar-style streaming front-end for **live movie and series channels**, built with Next.js 15 (App Router), HeroUI v3, Tailwind CSS v4 and GSAP.

No API keys, no database, no signup. Everything is rendered from the open [iptv-org](https://github.com/iptv-org/api) dataset.

```bash
npm install
npm run dev      # http://localhost:3000
npm run build && npm run start
```

## The public API

`iptv-org` publishes static JSON snapshots (no auth, CORS-enabled) at `https://iptv-org.github.io/api/`:

| File | What we use it for |
| --- | --- |
| `channels.json` | Catalogue entries: id, name, country, categories, NSFW flag |
| `streams.json` | Playable HLS URLs per channel, quality label, labels |
| `logos.json` | Channel artwork for poster tiles |
| `countries.json` | Country name + flag |
| `feeds.json` | Language codes per channel feed |

`src/lib/data.ts` joins those five files once, then:

- keeps only channels with a real `https://` stream (no custom referrer/UA, which a browser can't set),
- classifies `movies` → **movie**, `series` → **series**, plus Indian general-entertainment channels as series,
- scores channels by known Indian brands (Sony Max, Star Gold, Colors Cineplex, Star Maa, Asianet…) so rails and the hero start with recognisable names,
- builds rows: Top 10 in India, Movies in India, Indian Series, Hindi, South Indian Cinema, Hollywood, English Series, World Series, World Cinema.

Because the raw files are 5–11 MB each and above Next's data-cache limit, the built catalogue is trimmed and snapshotted to `.cache/iptv-catalog.json` for 6 hours. Cold start reads that file instead of re-downloading ~36 MB.

### Streams and buffering

Playback uses `hls.js` with a fast-start ABR profile: modest initial bandwidth estimate, fragment pre-fetch, size-capped levels, short live sync, 15 s back buffer. If the first source throws a fatal error it retries once, then rotates through up to 6 alternate public sources for the same channel. Quality is selectable; everything else is automatic.

## Structure

```
src/app
  page.tsx               home: hero + nine rails
  movies/ series/        filtered catalogues
  explore/               full catalogue with search + filters
  watch/[id]/            server-rendered player page + related rail
  api                      (none: data is read server-side only)
src/components
  site-header.tsx        sticky nav, "/" focuses search
  mobile-tab-bar.tsx     bottom tabs under md
  hero.tsx               billboard, GSAP intro + mouse parallax
  rail.tsx               horizontal rail, GSAP scroll reveal
  title-card.tsx         poster tile with deterministic gradient art
  catalog-grid.tsx       search, kind/region/language filters
  player.tsx             hls.js player, controls, source fallback
src/lib
  data.ts                iptv-org fetch, join, score, cache
  types.ts               client-safe types + helpers
```

## Notes

- This is live linear TV, not on-demand playback. Broadcasters control the feeds, so a channel can be offline or geo-blocked at any time.
- Some streams do not send permissive CORS headers; the player detects the failure and moves to the next source.
- All content rights belong to the respective broadcasters. The app links to publicly published feeds only.
