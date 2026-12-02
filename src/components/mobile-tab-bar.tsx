"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Compass, Film, Home, Tv, ListVideo } from "lucide-react";

const ITEMS = [
  { href: "/", label: "Home", icon: Home },
  { href: "/tv", label: "TV", icon: Tv },
  { href: "/explore", label: "Explore", icon: Compass },
  { href: "/movies", label: "Movies", icon: Film },
  { href: "/series", label: "Series", icon: ListVideo },
];

export function MobileTabBar() {
  const pathname = usePathname();
  if (pathname.startsWith("/watch")) return null;

  return (
    <nav
      aria-label="Mobile"
      className="fixed inset-x-0 bottom-0 z-50 border-t border-white/[0.08] bg-[#0f1014]/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden"
    >
      <div className="flex items-stretch justify-around">
        {ITEMS.map(({ href, label, icon: Icon }) => {
          const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
          return (
            <Link
              key={label}
              href={href}
              className={`flex flex-1 flex-col items-center gap-1 py-2.5 text-[10px] font-semibold transition ${
                active ? "text-white" : "text-white/50"
              }`}
            >
              <Icon className={`size-[18px] ${active ? "text-[#5cb3ff]" : ""}`} strokeWidth={active ? 2.4 : 1.9} />
              {label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
