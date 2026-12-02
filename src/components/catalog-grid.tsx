"use client";

import { useMemo, useState } from "react";
import { SearchField, Button } from "@heroui/react";
import { SlidersHorizontal } from "lucide-react";
import { TitleCard } from "@/components/title-card";
import { languageLabel, type Kind, type Title } from "@/lib/types";

const KIND_FILTERS = [
  { id: "all", label: "All" },
  { id: "movie", label: "Movies" },
  { id: "series", label: "Series" },
] as const;

const REGIONS = [
  { id: "all", label: "Worldwide" },
  { id: "IN", label: "India" },
  { id: "US", label: "US" },
] as const;

const PAGE = 42;

const LANG_PRIORITY = ["hin", "eng", "tam", "tel", "kan", "mal", "ben", "mar", "pan", "guj", "urd"];

export function CatalogGrid({
  items,
  initialKind = "all",
  showKindFilter = true,
}: {
  items: Title[];
  initialKind?: Kind | "all";
  showKindFilter?: boolean;
}) {
  const [q, setQ] = useState("");
  const [kind, setKind] = useState<Kind | "all">(initialKind);
  const [region, setRegion] = useState<string>("all");
  const [lang, setLang] = useState<string | null>(null);
  const [limit, setLimit] = useState(PAGE);

  const langs = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of items) {
      for (const l of item.languages.slice(0, 2)) counts.set(l, (counts.get(l) ?? 0) + 1);
    }
    return [...counts.entries()]
      .sort((a, b) => {
        const pa = LANG_PRIORITY.indexOf(a[0]);
        const pb = LANG_PRIORITY.indexOf(b[0]);
        if ((pa === -1) !== (pb === -1)) return pa === -1 ? 1 : -1;
        if (pa !== -1 && pb !== -1 && pa !== pb) return pa - pb;
        return b[1] - a[1];
      })
      .slice(0, 7)
      .map(([code]) => code);
  }, [items]);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return items.filter((item) => {
      if (kind !== "all" && item.kind !== kind) return false;
      if (region !== "all" && item.country !== region) return false;
      if (lang && !item.languages.includes(lang)) return false;
      if (needle && !item.name.toLowerCase().includes(needle) && !item.countryName.toLowerCase().includes(needle))
        return false;
      return true;
    });
  }, [items, kind, region, lang, q]);

  const visible = filtered.slice(0, limit);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <SearchField
          value={q}
          onChange={(value) => {
            setQ(value);
            setLimit(PAGE);
          }}
          aria-label="Search titles"
          className="w-full lg:max-w-md"
        >
          <SearchField.Group>
            <SearchField.SearchIcon />
            <SearchField.Input placeholder="Search a channel, movie or series…" />
            <SearchField.ClearButton />
          </SearchField.Group>
        </SearchField>

        <div className="flex flex-wrap items-center gap-1.5">
          {showKindFilter && (
            <>
              {KIND_FILTERS.map((f) => (
                <Button
                  key={f.id}
                  size="sm"
                  variant={kind === f.id ? "primary" : "ghost"}
                  onPress={() => {
                    setKind(f.id);
                    setLimit(PAGE);
                  }}
                  className={
                    kind === f.id
                      ? "h-8 rounded-full bg-white px-3 text-[12px] font-bold text-[#0f1014]"
                      : "h-8 rounded-full px-3 text-[12px] font-semibold text-white/55 hover:text-white"
                  }
                >
                  {f.label}
                </Button>
              ))}
              <span className="mx-1 h-4 w-px bg-white/10" />
            </>
          )}
          {REGIONS.map((r) => (
            <Button
              key={r.id}
              size="sm"
              variant={region === r.id ? "primary" : "ghost"}
              onPress={() => {
                setRegion(r.id);
                setLimit(PAGE);
              }}
              className={
                region === r.id
                  ? "h-8 rounded-full border border-[#1f80e0]/40 bg-[#1f80e0]/20 px-3 text-[12px] font-semibold text-[#8cc7ff]"
                  : "h-8 rounded-full px-3 text-[12px] font-semibold text-white/55 hover:text-white"
              }
            >
              {r.label}
            </Button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        <span className="mr-1 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-white/55">
          <SlidersHorizontal className="size-3.5" /> Language
        </span>
        {langs.map((code) => (
          <button
            key={code}
            type="button"
            aria-pressed={lang === code}
            onClick={() => {
              setLang((current) => (current === code ? null : code));
              setLimit(PAGE);
            }}
            className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold transition ${
              lang === code
                ? "border-[#5cb3ff]/50 bg-[#1f80e0]/20 text-[#a9d6ff]"
                : "border-white/10 bg-white/[0.03] text-white/55 hover:text-white"
            }`}
          >
            {languageLabel(code)}
          </button>
        ))}
        {lang && (
          <button
            type="button"
            onClick={() => setLang(null)}
            className="text-[11px] font-semibold text-white/50 underline-offset-4 hover:text-white hover:underline"
          >
            clear
          </button>
        )}
      </div>

      <p className="text-[12px] text-white/50">
        {filtered.length.toLocaleString()} title{filtered.length === 1 ? "" : "s"}
      </p>

      {visible.length === 0 ? (
        <div className="rounded-2xl border border-white/10 bg-white/[0.02] px-6 py-16 text-center">
          <p className="text-base font-semibold text-white">Nothing matches that yet</p>
          <p className="mt-1 text-sm text-white/55">Try a shorter search, or clear the filters.</p>
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:gap-4 lg:grid-cols-6 xl:grid-cols-7">
          {visible.map((item) => (
            <TitleCard key={item.id} title={item} />
          ))}
        </div>
      )}

      {visible.length < filtered.length && (
        <div className="flex justify-center pt-2">
          <Button
            variant="secondary"
            onPress={() => setLimit((l) => l + PAGE)}
            className="rounded-full border border-white/15 bg-white/[0.06] px-6 font-semibold text-white"
          >
            Load more
          </Button>
        </div>
      )}
    </div>
  );
}
