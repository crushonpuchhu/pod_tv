"use client";

import Link from "next/link";
import { Play } from "lucide-react";
import { artGradient, languageLabel, type Title } from "@/lib/types";

export function TitleCard({ title, priority = false }: { title: Title; priority?: boolean }) {
  const lang = title.languages[0] ? languageLabel(title.languages[0]) : title.countryName;

  return (
    <Link
      href={`/watch/${encodeURIComponent(title.id)}`}
      className="group/card block w-full select-none outline-none"
      aria-label={`Watch ${title.name}`}
    >
      <div
        className="relative aspect-[2/3] w-full overflow-hidden rounded-xl border border-white/[0.07] transition-all duration-300 group-hover/card:-translate-y-1 group-hover/card:border-white/25 group-hover/card:shadow-[0_18px_40px_-18px_rgba(31,128,224,0.55)] group-focus-visible/card:ring-2 group-focus-visible/card:ring-[#4fa3ff]"
        style={{ background: artGradient(title.name) }}
      >
        <div className="card-sheen pointer-events-none absolute inset-0" />

        {title.logo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={title.logo}
            alt=""
            loading={priority ? "eager" : "lazy"}
            decoding="async"
            referrerPolicy="no-referrer"
            onError={(e) => {
              e.currentTarget.style.display = "none";
            }}
            className="absolute inset-0 m-auto max-h-[62%] max-w-[82%] object-contain opacity-95 drop-shadow-[0_8px_20px_rgba(0,0,0,0.6)] transition-transform duration-500 group-hover/card:scale-105"
          />
        ) : (
          <span className="absolute inset-0 grid place-items-center px-3 text-center text-lg font-black tracking-tight text-white/80">
            {title.name}
          </span>
        )}

        <span className="absolute left-2 top-2 rounded-md bg-black/45 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white/85 backdrop-blur-sm">
          {title.kind}
        </span>

        <span className="absolute right-2 top-2 grid size-7 translate-y-1 place-items-center rounded-full bg-white/15 text-white opacity-0 backdrop-blur-sm transition-all duration-300 group-hover/card:translate-y-0 group-hover/card:opacity-100">
          <Play className="size-3.5 fill-white" strokeWidth={0} />
        </span>

        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/55 to-transparent px-2.5 pb-2 pt-8">
          <p className="line-clamp-2 text-[13px] font-semibold leading-snug text-white">{title.name}</p>
          <p className="mt-0.5 truncate text-[11px] text-white/65">
            {lang} · {title.quality ?? "Auto"}
          </p>
        </div>
      </div>
    </Link>
  );
}
