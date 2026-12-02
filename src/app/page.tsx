import { Hero } from "@/components/hero";
import { Rail } from "@/components/rail";
import { getCatalog } from "@/lib/data";
import Link from "next/link";
import { Tv } from "lucide-react";

export const revalidate = 1800;

const SERIES_ROWS = new Set(["series-in", "english-series", "world-series"]);

export default async function Home() {
  const catalog = await getCatalog();

  return (
    <div className="-mt-16 sm:-mt-[72px]">
      <Hero items={catalog.featured} />

      <div className="relative z-10 -mt-10 space-y-1 pb-6 sm:-mt-14">
        <Link
          href="/tv"
          className="mx-3 mb-2 flex items-center justify-between gap-3 rounded-2xl border border-[#1f80e0]/25 bg-gradient-to-r from-[#0c2038] via-[#111826] to-[#0f1014] px-3 py-3 transition hover:border-[#1f80e0]/50 sm:mx-6 sm:px-4 lg:mx-10"
        >
          <div className="flex min-w-0 items-center gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-[#2a8bf2] to-[#1150a8] text-white shadow-[0_8px_20px_-8px_#1f80e0]">
              <Tv className="size-5" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-[13.5px] font-bold text-white">
                StreamStar TV <span className="ml-1 rounded bg-white/10 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-white/60">New</span>
              </p>
              <p className="truncate text-[11.5px] text-white/45">
                Full-screen live TV · on-screen remote · channel guide · 120 channels
              </p>
            </div>
          </div>
          <span className="shrink-0 rounded-full bg-white px-3.5 py-1.5 text-[11.5px] font-bold text-[#0f1014]">
            Start TV
          </span>
        </Link>

        {catalog.rows.map((row) => (
          <Rail
            key={row.id}
            row={row}
            href={
              row.id === "top10" ? "/explore" : SERIES_ROWS.has(row.id) ? "/series" : "/movies"
            }
          />
        ))}
      </div>

      <section className="mx-auto mt-6 max-w-[1600px] px-4 sm:px-6 lg:px-10">
        <div className="rounded-2xl border border-white/[0.07] bg-gradient-to-r from-[#141a26] via-[#12151d] to-[#171226] p-5 sm:p-7">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-lg font-bold tracking-tight text-white">Everything here plays for free</h2>
              <p className="mt-1 max-w-xl text-[13px] leading-relaxed text-white/50">
                {catalog.all.length.toLocaleString()} live movie and series channels from{" "}
                {new Set(catalog.all.map((t) => t.country)).size} countries, streamed straight from the broadcaster.
                Catalogue from the open iptv-org API — no account, no paywall.
              </p>
            </div>
            <div className="flex gap-6 text-center">
              <div>
                <p className="text-2xl font-black text-white">{catalog.all.filter((t) => t.kind === "movie").length}</p>
                <p className="text-[11px] uppercase tracking-wider text-white/50">Movies</p>
              </div>
              <div>
                <p className="text-2xl font-black text-white">{catalog.all.filter((t) => t.kind === "series").length}</p>
                <p className="text-[11px] uppercase tracking-wider text-white/50">Series</p>
              </div>
              <div>
                <p className="text-2xl font-black text-white">{catalog.all.filter((t) => t.country === "IN").length}</p>
                <p className="text-[11px] uppercase tracking-wider text-white/50">Indian</p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
