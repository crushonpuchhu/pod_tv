import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Info, Radio, ShieldCheck, Zap } from "lucide-react";
import { Player } from "@/components/player";
import { Rail } from "@/components/rail";
import { getCatalog, getStreams, similarTo } from "@/lib/data";
import { artGradient, languageLabel } from "@/lib/types";

export const revalidate = 1800;

type Params = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { id } = await params;
  const catalog = await getCatalog();
  const title = catalog.byId.get(decodeURIComponent(id));
  if (!title) return { title: "Not found" };
  return {
    title: `Watch ${title.name}`,
    description: `Live ${title.kind} channel from ${title.countryName} streaming on StreamStar.`,
  };
}

export default async function WatchPage({ params }: Params) {
  const { id } = await params;
  const catalog = await getCatalog();
  const title = catalog.byId.get(decodeURIComponent(id));
  if (!title) notFound();

  const streams = await getStreams(title.id);
  const related = similarTo(catalog, title);
  const languages = title.languages.slice(0, 4).map(languageLabel).join(" · ");

  return (
    <div className="pb-8">
      <div className="mx-auto max-w-[1400px] px-0 sm:px-6 lg:px-10">
        <div className="flex items-center justify-between gap-3 px-4 pb-4 pt-5 sm:px-0">
          <Link
            href={title.kind === "movie" ? "/movies" : "/series"}
            className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-white/50 transition hover:text-white"
          >
            <ArrowLeft className="size-4" /> Back to {title.kind === "movie" ? "movies" : "series"}
          </Link>
          <span className="inline-flex items-center rounded-full border border-emerald-400/25 bg-emerald-400/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-emerald-300">
            <span className="mr-1.5 inline-block size-1.5 animate-pulse rounded-full bg-emerald-400" /> Live
          </span>
        </div>

        {streams.length > 0 ? (
          <Player sources={streams} poster={title.logo} title={title.name} />
        ) : (
          <div className="grid aspect-video w-full place-items-center bg-[#111318] px-6 text-center sm:rounded-xl">
            <div className="max-w-sm space-y-2">
              <p className="text-base font-bold text-white">No playable source right now</p>
              <p className="text-[13px] text-white/55">
                This broadcaster has removed its public stream. Browse another channel from the catalogue.
              </p>
            </div>
          </div>
        )}

        <div className="mt-6 flex flex-col gap-6 px-4 sm:px-0 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0 max-w-2xl">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#5cb3ff]">
              {title.kind === "movie" ? "Movie channel" : "Series channel"}
            </p>
            <h1 className="mt-2 text-2xl font-black leading-tight tracking-tight text-white sm:text-[32px]">
              {title.name}
            </h1>
            <div className="mt-3 flex flex-wrap items-center gap-2 text-[12px] text-white/50">
              <span className="text-white/70">
                {title.flag} {title.countryName}
              </span>
              <span className="size-1 rounded-full bg-white/20" />
              <span>{languages || "Multi-language"}</span>
              {title.quality && (
                <>
                  <span className="size-1 rounded-full bg-white/20" />
                  <span>{title.quality}</span>
                </>
              )}
              <span className="size-1 rounded-full bg-white/20" />
              <span>{streams.length} source{streams.length === 1 ? "" : "s"} available</span>
            </div>
            <p className="mt-4 text-[13.5px] leading-relaxed text-white/60">
              {title.name} is a live {title.kind} channel broadcasting from {title.countryName}. StreamStar plays the
              public HLS feed the broadcaster publishes, with automatic quality switching and a fallback source if the
              first one stalls.
            </p>

            <div className="mt-5 flex flex-wrap gap-2">
              {title.languages.slice(0, 4).map((code) => (
                <span
                  key={code}
                  className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[11px] font-medium text-white/60"
                >
                  {languageLabel(code)}
                </span>
              ))}
              {title.categories.slice(0, 3).map((cat) => (
                <span
                  key={cat}
                  className="rounded-full border border-white/[0.07] bg-white/[0.02] px-2.5 py-1 text-[11px] font-medium capitalize text-white/50"
                >
                  {cat}
                </span>
              ))}
            </div>
          </div>

          <div className="w-full shrink-0 rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4 lg:w-[320px]">
            <div
              className="mb-4 aspect-[16/9] w-full overflow-hidden rounded-xl"
              style={{ background: artGradient(title.name) }}
            >
              {title.logo && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={title.logo}
                  alt={title.name}
                  referrerPolicy="no-referrer"
                  className="size-full object-contain p-6 drop-shadow-[0_6px_18px_rgba(0,0,0,0.6)]"
                />
              )}
            </div>
            <ul className="space-y-2.5 text-[12px] text-white/55">
              <li className="flex items-start gap-2">
                <Zap className="mt-0.5 size-3.5 shrink-0 text-[#5cb3ff]" /> Fast ABR start, then climbs to the best
                quality in about a second.
              </li>
              <li className="flex items-start gap-2">
                <Radio className="mt-0.5 size-3.5 shrink-0 text-[#5cb3ff]" /> Live HLS with low-latency sync to the
                broadcast edge.
              </li>
              <li className="flex items-start gap-2">
                <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-[#5cb3ff]" /> Falls back to another public source
                automatically.
              </li>
              <li className="flex items-start gap-2">
                <Info className="mt-0.5 size-3.5 shrink-0 text-white/50" /> Streams are provided by third-party
                broadcasters.
              </li>
            </ul>
          </div>
        </div>
      </div>

      {related.length >= 6 && (
        <div className="mt-8">
          <Rail
            row={{
              id: `related-${title.id}`,
              title: `More ${title.kind === "movie" ? "movies" : "series"} you can play now`,
              subtitle: "Same region, same vibe",
              items: related,
            }}
            href={title.kind === "movie" ? "/movies" : "/series"}
          />
        </div>
      )}
    </div>
  );
}
