import Link from "next/link";
import { Globe, Star } from "lucide-react";

export function SiteFooter() {
  return (
    <footer className="mt-16 border-t border-white/[0.06] bg-[#0c0d11]">
      <div className="mx-auto flex max-w-[1600px] flex-col gap-8 px-4 py-10 sm:px-6 lg:px-10">
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-start">
          <div className="max-w-md space-y-3">
            <div className="flex items-center gap-2">
              <span className="grid size-7 place-items-center rounded-lg bg-gradient-to-br from-[#3fa0ff] to-[#1a5fd0]">
                <Star className="size-3.5 fill-white text-white" strokeWidth={0} />
              </span>
              <span className="text-lg font-extrabold tracking-tight">
                Stream<span className="bg-gradient-to-r from-[#5cb3ff] to-[#1f80e0] bg-clip-text text-transparent">Star</span>
              </span>
            </div>
            <p className="text-sm leading-relaxed text-white/55">
              A demo streaming front-end for live movie and series channels from India and abroad. Catalogue and
              streams come from the open{" "}
              <a
                className="text-[#5cb3ff] hover:underline"
                href="https://github.com/iptv-org/api"
                target="_blank"
                rel="noreferrer"
              >
                iptv-org API
              </a>
              . Streams are owned and operated by their broadcasters.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-x-14 gap-y-2 text-sm">
            <span className="mb-1 block text-xs font-semibold uppercase tracking-wider text-white/55">Browse</span>
            <span className="mb-1 block text-xs font-semibold uppercase tracking-wider text-white/55">Info</span>
            <Link className="text-white/60 hover:text-white" href="/movies">
              Movies
            </Link>
            <a className="text-white/60 hover:text-white" href="https://github.com/iptv-org/api" target="_blank" rel="noreferrer">
              Public API
            </a>
            <Link className="text-white/60 hover:text-white" href="/series">
              Series
            </Link>
            <a className="text-white/60 hover:text-white" href="https://github.com/iptv-org/iptv" target="_blank" rel="noreferrer">
              Playlist source
            </a>
            <Link className="text-white/60 hover:text-white" href="/explore">
              Explore
            </Link>
            <span className="text-white/50">No account needed</span>
          </div>
        </div>

        <div className="flex flex-col items-start justify-between gap-3 border-t border-white/[0.06] pt-6 text-xs text-white/50 sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} StreamStar. Built with Next.js, HeroUI and GSAP.</p>
          <p className="flex items-center gap-1.5">
            <Globe className="size-3.5" /> Data refreshed every 6 hours
          </p>
        </div>
      </div>
    </footer>
  );
}
