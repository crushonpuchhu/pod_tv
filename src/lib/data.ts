/**
 * Catalog built from the free, keyless iptv-org public API.
 * https://github.com/iptv-org/api
 *
 * Only channels that carry a live http(s) HLS stream are kept, so everything
 * shown in the UI is actually playable.
 */

import type { Row, StreamSource, Title } from "./types";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

export type { Row, StreamSource, Title } from "./types";

const API = "https://iptv-org.github.io/api";

type RawChannel = {
  id: string;
  name: string;
  alt_names: string[];
  country: string;
  categories: string[];
  is_nsfw: boolean;
  website: string | null;
  network: string | null;
};
type RawStream = {
  channel: string | null;
  feed: string | null;
  title: string;
  url: string;
  quality: string | null;
  user_agent: string | null;
  referrer: string | null;
  labels: string[];
};
type RawLogo = { channel: string | null; feed: string | null; in_use: boolean; width: number; height: number; url: string };
type RawCountry = { name: string; code: string; languages: string[]; flag: string };
type RawFeed = { channel: string | null; id: string; is_main: boolean; languages: string[] };

type Catalog = {
  rows: Row[];
  featured: Title[];
  all: Title[];
  byId: Map<string, Title>;
  streamsByChannel: Map<string, RawStream[]>;
  builtAt: number;
};

const BRAND_PRIORITY = [
  "Sony Max",
  "Star Gold",
  "Zee Cinema",
  "Colors Cineplex",
  "Goldmines",
  "Star Maa",
  "Asianet Movies",
  "Jalsha Movies",
  "ETV Cinema",
  "Sony Entertainment Television",
  "Star Plus",
  "Colors",
  "Zee TV",
  "SAB",
  "Star Vijay",
  "Asianet",
  "Zee Telugu",
  "Zee Kannada",
  "Star Jalsha",
  "Sony SAB",
  "Sun TV",
];

const SOUTH_LANGS = new Set(["tam", "tel", "kan", "mal"]);

const qualityValue = (q: string | null) => {
  if (!q) return 0;
  const n = parseInt(q, 10);
  return Number.isFinite(n) ? n : 0;
};

const brandRank = (name: string) => {
  const i = BRAND_PRIORITY.findIndex((b) => name.toLowerCase().startsWith(b.toLowerCase()));
  return i === -1 ? BRAND_PRIORITY.length : i;
};

async function getJson<T>(file: string): Promise<T> {
  const res = await fetch(`${API}/${file}.json`, { next: { revalidate: 21600 } });
  if (!res.ok) throw new Error(`iptv-org ${file} responded ${res.status}`);
  return (await res.json()) as T;
}

let cache: { at: number; value: Promise<Catalog> } | null = null;
const TTL = 1000 * 60 * 30;

// The upstream JSON files are 5–11 MB each, above Next's data-cache limit.
// Keep one trimmed snapshot on disk so a cold server start does not refetch ~36 MB.
const SNAPSHOT = path.join(process.cwd(), ".cache", "iptv-catalog.json");
const SNAPSHOT_TTL = 1000 * 60 * 60 * 6;

type Snapshot = {
  builtAt: number;
  rows: Row[];
  featured: Title[];
  all: Title[];
  streams: [string, { url: string; quality: string | null }[]][];
};

async function readSnapshot(): Promise<Catalog | null> {
  try {
    const parsed = JSON.parse(await readFile(SNAPSHOT, "utf8")) as Snapshot;
    if (Date.now() - parsed.builtAt > SNAPSHOT_TTL) return null;
    const streamsByChannel = new Map(
      parsed.streams.map(([id, list]) => [
        id,
        list.map((s) => ({ ...s, channel: id, feed: null, title: "", user_agent: null, referrer: null, labels: [] })),
      ]),
    );
    return {
      rows: parsed.rows,
      featured: parsed.featured,
      all: parsed.all,
      byId: new Map(parsed.all.map((t) => [t.id, t])),
      streamsByChannel,
      builtAt: parsed.builtAt,
    };
  } catch {
    return null;
  }
}

async function persistSnapshot(catalog: Catalog) {
  try {
    await mkdir(path.dirname(SNAPSHOT), { recursive: true });
    const payload: Snapshot = {
      builtAt: catalog.builtAt,
      rows: catalog.rows,
      featured: catalog.featured,
      all: catalog.all,
      streams: [...catalog.streamsByChannel.entries()].map(([id, list]) => [
        id,
        list.slice(0, 6).map((s) => ({ url: s.url, quality: s.quality })),
      ]),
    };
    await writeFile(SNAPSHOT, JSON.stringify(payload));
  } catch {
    /* read-only filesystem: fall back to memory only */
  }
}

export function getCatalog(): Promise<Catalog> {
  if (cache && Date.now() - cache.at < TTL) return cache.value;
  const value = (async () => {
    const snap = await readSnapshot();
    if (snap) return snap;
    const built = await buildCatalog();
    await persistSnapshot(built);
    return built;
  })().catch((err) => {
    cache = null;
    throw err;
  });
  cache = { at: Date.now(), value };
  return value;
}

async function buildCatalog(): Promise<Catalog> {
  const [channels, streams, logos, countries, feeds] = await Promise.all([
    getJson<RawChannel[]>("channels"),
    getJson<RawStream[]>("streams"),
    getJson<RawLogo[]>("logos"),
    getJson<RawCountry[]>("countries"),
    getJson<RawFeed[]>("feeds"),
  ]);

  const countryBy = new Map(countries.map((c) => [c.code, c]));

  const logoBy = new Map<string, RawLogo>();
  for (const l of logos) {
    if (!l.channel || !l.in_use) continue;
    const prev = logoBy.get(l.channel);
    if (!prev || l.width * l.height > prev.width * prev.height) logoBy.set(l.channel, l);
  }

  const langByChannel = new Map<string, string[]>();
  for (const f of feeds) {
    if (!f.channel || !f.languages?.length) continue;
    const prev = langByChannel.get(f.channel) ?? [];
    langByChannel.set(f.channel, f.is_main ? f.languages : [...new Set([...prev, ...f.languages])]);
  }

  const streamsByChannel = new Map<string, RawStream[]>();
  for (const s of streams) {
    if (!s.channel) continue;
    if (!/^https:\/\//i.test(s.url)) continue;
    // Browser players cannot set custom referrer / user-agent headers.
    if (s.referrer || s.user_agent) continue;
    const list = streamsByChannel.get(s.channel) ?? [];
    list.push(s);
    streamsByChannel.set(s.channel, list);
  }

  const items: Title[] = [];
  for (const ch of channels) {
    if (ch.is_nsfw) continue;
    const list = streamsByChannel.get(ch.id);
    if (!list?.length) continue;

    const cats = ch.categories ?? [];
    const isMovieChannel = cats.includes("movies");
    const isSeriesChannel = cats.includes("series");
    const isIndianGeneral =
      ch.country === "IN" &&
      cats.some((c) => c === "entertainment" || c === "general") &&
      !/^dd\b/i.test(ch.name) &&
      !/news/i.test(ch.name);

    if (!isMovieChannel && !isSeriesChannel && !isIndianGeneral) continue;

    const country = countryBy.get(ch.country);
    const best = list.reduce((acc, s) => Math.max(acc, qualityValue(s.quality)), 0);
    const langs = langByChannel.get(ch.id) ?? country?.languages ?? [];

    items.push({
      id: ch.id,
      name: ch.name,
      logo: logoBy.get(ch.id)?.url ?? null,
      kind: isMovieChannel ? "movie" : "series",
      country: ch.country,
      countryName: country?.name ?? ch.country,
      flag: country?.flag ?? "",
      languages: langs,
      quality: best ? `${best}p` : null,
      categories: cats,
      score: (BRAND_PRIORITY.length - brandRank(ch.name)) * 1000 + best,
    });
  }

  items.sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
  const byId = new Map(items.map((i) => [i.id, i]));

  const inMovies = items.filter((i) => i.kind === "movie" && i.country === "IN");
  const inSeries = items.filter((i) => i.kind === "series" && i.country === "IN");
  const hindi = items.filter((i) => i.languages.includes("hin") && i.country === "IN");
  const south = items.filter((i) => i.country === "IN" && i.languages.some((l) => SOUTH_LANGS.has(l)));
  const hollywood = items.filter((i) => i.kind === "movie" && i.country === "US");
  const worldSeries = items.filter((i) => i.kind === "series" && i.country !== "IN" && i.country !== "US");
  const worldCinema = items.filter((i) => i.kind === "movie" && i.country !== "IN" && i.country !== "US");
  const englishSeries = items.filter((i) => i.kind === "series" && i.languages.includes("eng"));

  const make = (id: string, title: string, subtitle: string, list: Title[], limit = 20): Row | null => {
    const seen = new Set<string>();
    const picked: Title[] = [];
    for (const t of list) {
      if (seen.has(t.id)) continue;
      seen.add(t.id);
      picked.push(t);
      if (picked.length >= limit) break;
    }
    return picked.length >= 6 ? { id, title, subtitle, items: picked } : null;
  };

  // Top 10 mixes movies and series so it does not duplicate the movie rail below it.
  const top10: Title[] = [];
  for (let i = 0; i < 6 && top10.length < 10; i++) {
    if (inMovies[i]) top10.push(inMovies[i]);
    if (inSeries[i] && top10.length < 10) top10.push(inSeries[i]);
  }
  const topIds = new Set(top10.map((t) => t.id));
  const fresh = (list: Title[]) => list.filter((t) => !topIds.has(t.id));

  const rows = [
    make("top10", "Top 10 in India Today", "Trending movies & shows right now", top10, 10),
    make("movies-in", "Movies in India", "Non-stop blockbuster channels", fresh(inMovies)),
    make("series-in", "Indian Series", "Drama, comedy and family favourites", fresh(inSeries)),
    make("hindi", "Hindi Entertainment", "Bollywood, drama and more", fresh(hindi)),
    make("south", "South Indian Cinema", "Tamil, Telugu, Kannada and Malayalam", fresh(south)),
    make("hollywood", "Hollywood & English Movies", "Big-screen picks from the US", hollywood),
    make("english-series", "English Series", "Binge-worthy shows from around the world", englishSeries),
    make("world-series", "World Series", "Shows from Europe, Asia and beyond", worldSeries),
    make("world-cinema", "World Cinema", "Movies from every corner of the globe", worldCinema),
  ].filter((r): r is Row => r !== null);

  const heroSeeds = ["sony-max", "colors-cineplex", "goldmines", "star-maa", "jalsha-movies", "star-plus"];
  const featured: Title[] = [];
  for (const seed of heroSeeds) {
    const hit = items.find((i) => i.id.toLowerCase().startsWith(seed));
    if (hit && !featured.some((f) => f.id === hit.id)) featured.push(hit);
  }
  for (const t of inMovies) {
    if (featured.length >= 5) break;
    if (!featured.some((f) => f.id === t.id)) featured.push(t);
  }

  return { rows, featured, all: items, byId, streamsByChannel, builtAt: Date.now() };
}

export async function getStreams(id: string): Promise<StreamSource[]> {
  const { streamsByChannel } = await getCatalog();
  const list = streamsByChannel.get(id) ?? [];
  const seen = new Set<string>();
  return list
    .filter((s) => {
      if (seen.has(s.url)) return false;
      seen.add(s.url);
      return true;
    })
    .sort((a, b) => qualityValue(b.quality) - qualityValue(a.quality))
    .slice(0, 6)
    .map((s, i) => ({
      url: s.url,
      quality: s.quality,
      label: `Source ${i + 1}${s.quality ? ` · ${s.quality}` : ""}`,
    }));
}

export function similarTo(catalog: Catalog, title: Title, limit = 14): Title[] {
  const sameKind = catalog.all.filter(
    (t) => t.id !== title.id && t.kind === title.kind && t.country === title.country,
  );
  const pool = sameKind.length >= limit ? sameKind : catalog.all.filter((t) => t.id !== title.id && t.kind === title.kind);
  return pool.slice(0, limit);
}
