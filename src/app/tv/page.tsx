import type { Metadata } from "next";
import { Keyboard, Radio, Tv } from "lucide-react";
import { TvMode } from "@/components/tv-mode";
import { getCatalog, getStreams } from "@/lib/data";
import type { TvChannel } from "@/lib/types";

export const revalidate = 1800;

export const metadata: Metadata = {
  title: "Live TV",
  description: "Full-screen live TV with a remote. Zap through 120 Indian and international movie and series channels.",
};

export default async function TvPage() {
  const catalog = await getCatalog();

  // Indian channels first so the remote starts on desi TV, then the rest of the world.
  const indian = catalog.all.filter((t) => t.country === "IN");
  const world = catalog.all.filter((t) => t.country !== "IN");
  const lineup = [...indian.slice(0, 70), ...world.slice(0, 50)];

  const channels: TvChannel[] = (
    await Promise.all(
      lineup.map(async (title) => ({ ...title, sources: await getStreams(title.id) })),
    )
  ).filter((c) => c.sources.length > 0);

  return (
    <div className="mx-auto max-w-[1500px] px-3 pb-10 pt-6 sm:px-6 lg:px-10">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.25em] text-[#5cb3ff]">
            <Radio className="size-3.5" /> StreamStar TV
          </p>
          <h1 className="mt-1.5 text-2xl font-black tracking-tight text-white sm:text-3xl">
            Live TV with a real remote
          </h1>
          <p className="mt-1 max-w-xl text-[13px] leading-relaxed text-white/50">
            Press start, go full screen, then zap: the on-screen remote, the channel guide, or your keyboard.{" "}
            {channels.length} channels, Indian first.
          </p>
        </div>
        <div className="hidden items-center gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5 text-[11px] text-white/45 md:flex">
          <Keyboard className="size-4 text-white/60" />
          <span>
            <b className="text-white/75">↑ ↓</b> channel · <b className="text-white/75">0-9</b> jump ·{" "}
            <b className="text-white/75">M</b> mute · <b className="text-white/75">F</b> full screen ·{" "}
            <b className="text-white/75">G</b> guide
          </span>
        </div>
      </div>

      <div className="mx-auto w-full" style={{ maxWidth: "min(1400px, calc((100dvh - 250px) * 16 / 9))" }}>
        <TvMode channels={channels} />
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-[11.5px] text-white/40">
        <span className="flex items-center gap-1.5">
          <Tv className="size-3.5" /> Channel names and numbers update on every zap, like a set-top box.
        </span>
        <span>Broadcaster feeds may be geo-restricted; the player rotates sources automatically.</span>
      </div>
    </div>
  );
}
