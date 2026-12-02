/** Client-safe catalog types and helpers (no network code). */

export type Kind = "movie" | "series";

export type Title = {
  id: string;
  name: string;
  logo: string | null;
  kind: Kind;
  country: string;
  countryName: string;
  flag: string;
  languages: string[];
  quality: string | null;
  categories: string[];
  score: number;
};

export type StreamSource = {
  url: string;
  quality: string | null;
  label: string;
};

export type TvChannel = Title & { sources: StreamSource[] };

export type Row = {
  id: string;
  title: string;
  subtitle: string;
  items: Title[];
};

const LANG_LABEL: Record<string, string> = {
  hin: "Hindi",
  tam: "Tamil",
  tel: "Telugu",
  kan: "Kannada",
  mal: "Malayalam",
  mar: "Marathi",
  ben: "Bengali",
  pan: "Punjabi",
  guj: "Gujarati",
  urd: "Urdu",
  eng: "English",
  spa: "Spanish",
  por: "Portuguese",
  rus: "Russian",
  ara: "Arabic",
  deu: "German",
  fra: "French",
  ita: "Italian",
  tur: "Turkish",
  kor: "Korean",
  jpn: "Japanese",
  zho: "Chinese",
};

export const languageLabel = (code: string) => LANG_LABEL[code] ?? code.toUpperCase();

export const kindLabel = (kind: Kind) => (kind === "movie" ? "Movie" : "Series");

/** Deterministic gradient per title so logo-only channels still read as artwork. */
export function artGradient(name: string): string {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) % 360;
  const pairs = [
    ["#1f80e0", "#0b1f3a"],
    ["#7b2ff7", "#1a0b2e"],
    ["#0aa5a0", "#08222b"],
    ["#e0385f", "#2a0a13"],
    ["#f2a900", "#2a1d05"],
    ["#3b5bdb", "#0c1230"],
    ["#00897b", "#0b1f1c"],
    ["#c2185b", "#26060f"],
  ];
  const [a, b] = pairs[h % pairs.length];
  return `linear-gradient(155deg, ${a}66 0%, ${b} 58%, #0f1014 100%)`;
}
