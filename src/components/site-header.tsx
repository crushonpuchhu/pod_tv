"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Clapperboard, Search, Star, UserRound } from "lucide-react";

const NAV = [
  { href: "/", label: "Home" },
  { href: "/tv", label: "Live TV" },
  { href: "/explore", label: "Explore" },
  { href: "/movies", label: "Movies" },
  { href: "/series", label: "Series" },
];

export function SiteHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const [solid, setSolid] = useState(false);

  useEffect(() => {
    const onScroll = () => setSolid(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.isContentEditable)) return;
      if (e.key === "/") {
        e.preventDefault();
        router.push("/explore");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [router]);

  return (
    <header
      className={`sticky top-0 z-50 transition-colors duration-300 ${
        solid ? "border-b border-white/[0.06] bg-[#0f1014]/92 backdrop-blur-xl" : "bg-gradient-to-b from-[#0f1014]/90 to-transparent"
      }`}
    >
      <div className="mx-auto flex h-16 max-w-[1600px] items-center gap-3 px-4 sm:h-[72px] sm:px-6 lg:px-10">
        <Link href="/" aria-label="StreamStar home" className="flex shrink-0 items-center gap-2">
          <span className="grid size-8 place-items-center rounded-[10px] bg-gradient-to-br from-[#3fa0ff] to-[#1a5fd0] shadow-[0_0_20px_-4px_#1f80e0]">
            <Star className="size-4 fill-white text-white" strokeWidth={0} />
          </span>
          <span className="text-[19px] font-extrabold tracking-tight sm:text-[21px]">
            Stream<span className="bg-gradient-to-r from-[#5cb3ff] to-[#1f80e0] bg-clip-text text-transparent">Star</span>
          </span>
        </Link>

        <nav aria-label="Primary" className="no-scrollbar ml-2 hidden min-w-0 flex-1 items-center gap-1 sm:ml-4 sm:gap-1.5 md:flex lg:ml-6 lg:gap-2">
          {NAV.map((item) => {
            const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`relative shrink-0 rounded-full px-3 py-2 text-[13.5px] font-medium transition-colors sm:text-sm ${
                  active ? "text-white" : "text-white/60 hover:text-white"
                }`}
              >
                {item.label}
                {active && <span className="absolute inset-x-3 -bottom-0.5 h-0.5 rounded-full bg-[#1f80e0]" />}
              </Link>
            );
          })}
        </nav>

        <Link
          href="/explore"
          className="hidden items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-2 text-[13px] text-white/60 transition hover:border-white/20 hover:text-white lg:flex"
        >
          <Search className="size-4" />
          <span className="w-24">Search titles</span>
          <kbd className="rounded border border-white/10 px-1 text-[10px] text-white/50">/</kbd>
        </Link>

        <Link
          href="/explore"
          aria-label="Search"
          className="grid size-9 place-items-center rounded-full border border-white/10 bg-white/[0.04] text-white/70 lg:hidden"
        >
          <Search className="size-4" />
        </Link>

        <button
          type="button"
          className="hidden items-center gap-2 rounded-full bg-gradient-to-r from-[#2a8bf2] to-[#1766cf] px-4 py-2 text-[13px] font-semibold text-white shadow-[0_8px_24px_-10px_#1f80e0] transition hover:brightness-110 sm:flex"
        >
          <Clapperboard className="size-4" />
          Start watching
        </button>

        <button
          type="button"
          aria-label="Profile"
          className="grid size-9 place-items-center rounded-full border border-white/15 bg-gradient-to-br from-[#2a2f3c] to-[#151821] text-white/80"
        >
          <UserRound className="size-4" />
        </button>
      </div>
    </header>
  );
}
