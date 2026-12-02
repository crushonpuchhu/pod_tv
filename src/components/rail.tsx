"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { TitleCard } from "@/components/title-card";
import type { Row } from "@/lib/types";

export function Rail({ row, href }: { row: Row; href?: string }) {
  const root = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: true, end: false });

  const measure = useCallback(() => {
    const el = track.current;
    if (!el) return;
    setEdges({
      start: el.scrollLeft <= 8,
      end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 8,
    });
  }, []);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const ctx = gsap.context(() => {
      const cards = root.current?.querySelectorAll(".rail-card");
      if (!cards?.length) return;
      gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", () => {
        gsap.from(cards, {
          y: 26,
          opacity: 0,
          duration: 0.5,
          stagger: 0.035,
          ease: "power2.out",
          scrollTrigger: { trigger: root.current, start: "top 94%", once: true },
        });
      });
    }, root);
    return () => ctx.revert();
  }, [row.id]);

  useEffect(() => {
    measure();
    const el = track.current;
    if (!el) return;
    el.addEventListener("scroll", measure, { passive: true });
    window.addEventListener("resize", measure);
    return () => {
      el.removeEventListener("scroll", measure);
      window.removeEventListener("resize", measure);
    };
  }, [measure]);

  const nudge = (dir: 1 | -1) => {
    const el = track.current;
    if (!el) return;
    el.scrollBy({ left: dir * Math.round(el.clientWidth * 0.82), behavior: "smooth" });
  };

  return (
    <section ref={root} className="group/rail relative py-3">
      <div className="mb-2 flex items-end justify-between gap-4 px-4 sm:px-6 lg:px-10">
        <div className="min-w-0">
          <h2 className="truncate text-[17px] font-bold tracking-tight text-white sm:text-[19px]">{row.title}</h2>
          <p className="truncate text-[12px] text-white/50">{row.subtitle}</p>
        </div>
        {href && (
          <Link
            href={href}
            className="shrink-0 text-[12px] font-semibold text-white/55 transition hover:text-[#5cb3ff]"
          >
            See all
          </Link>
        )}
      </div>

      <div className="relative">
        <div
          ref={track}
          className="no-scrollbar flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-smooth px-4 pb-2 sm:px-6 lg:px-10"
        >
          {row.items.map((item, i) => (
            <div
              key={item.id}
              className="rail-card w-[134px] shrink-0 snap-start sm:w-[152px] lg:w-[170px] xl:w-[182px]"
            >
              <TitleCard title={item} priority={i < 3} />
            </div>
          ))}
        </div>

        <button
          type="button"
          aria-label="Scroll left"
          onClick={() => nudge(-1)}
          disabled={edges.start}
          className="absolute left-1 top-1/2 z-10 hidden size-10 -translate-y-1/2 place-items-center rounded-full border border-white/10 bg-black/70 text-white opacity-0 backdrop-blur-md transition-opacity hover:bg-black/90 disabled:pointer-events-none disabled:opacity-0 group-hover/rail:opacity-100 sm:grid"
        >
          <ChevronLeft className="size-5" />
        </button>
        <button
          type="button"
          aria-label="Scroll right"
          onClick={() => nudge(1)}
          disabled={edges.end}
          className="absolute right-1 top-1/2 z-10 hidden size-10 -translate-y-1/2 place-items-center rounded-full border border-white/10 bg-black/70 text-white opacity-0 backdrop-blur-md transition-opacity hover:bg-black/90 disabled:pointer-events-none disabled:opacity-0 group-hover/rail:opacity-100 sm:grid"
        >
          <ChevronRight className="size-5" />
        </button>
      </div>
    </section>
  );
}
