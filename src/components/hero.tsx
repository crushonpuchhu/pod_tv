"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import gsap from "gsap";
import { Play, Plus } from "lucide-react";
import { Button, Chip } from "@heroui/react";
import { artGradient, languageLabel, type Title } from "@/lib/types";

function blurb(title: Title) {
  const lang = title.languages[0] ? languageLabel(title.languages[0]) : "multi-language";
  if (title.kind === "movie") {
    return `A 24×7 movie channel from ${title.countryName} playing ${lang} cinema all day. Tap play to drop straight into the stream.`;
  }
  return `Non-stop ${lang} series, drama and family entertainment from ${title.countryName}. No signup, no schedule — just press play.`;
}

export function Hero({ items }: { items: Title[] }) {
  const [index, setIndex] = useState(0);
  const router = useRouter();
  const copyRef = useRef<HTMLDivElement>(null);
  const artRef = useRef<HTMLImageElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const paused = useRef(false);

  const active = items[index] ?? items[0];

  useEffect(() => {
    if (items.length < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => {
      if (!paused.current) setIndex((i) => (i + 1) % items.length);
    }, 8000);
    return () => window.clearInterval(id);
  }, [items.length]);

  useEffect(() => {
    if (!active) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        ".hero-line",
        { y: 26, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.6, ease: "power3.out", stagger: 0.07, overwrite: true },
      );
      gsap.fromTo(
        ".hero-art",
        { opacity: 0, scale: 1.04 },
        { opacity: 1, scale: 1, duration: 0.9, ease: "power2.out", overwrite: true },
      );
    }, copyRef);
    return () => ctx.revert();
  }, [active]);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const art = artRef.current;
    const card = cardRef.current;
    if (!art || !card) return;

    const xTo = gsap.quickTo(art, "x", { duration: 0.9, ease: "power3.out" });
    const yTo = gsap.quickTo(art, "y", { duration: 0.9, ease: "power3.out" });
    const cardX = gsap.quickTo(card, "x", { duration: 1.1, ease: "power3.out" });
    const cardY = gsap.quickTo(card, "y", { duration: 1.1, ease: "power3.out" });

    const onMove = (e: MouseEvent) => {
      const nx = e.clientX / window.innerWidth - 0.5;
      const ny = e.clientY / window.innerHeight - 0.5;
      xTo(nx * -28);
      yTo(ny * -18);
      cardX(nx * 22);
      cardY(ny * 16);
    };
    window.addEventListener("mousemove", onMove);
    return () => window.removeEventListener("mousemove", onMove);
  }, []);

  if (!active) return null;

  return (
    <section
      className="relative isolate overflow-hidden"
      onMouseEnter={() => (paused.current = true)}
      onMouseLeave={() => (paused.current = false)}
    >
      <div aria-hidden className="absolute inset-0 -z-10" style={{ background: artGradient(active.name) }}>
        <div className="absolute inset-0 hero-grain opacity-[0.18]" />
        <div className="absolute -left-40 top-[-20%] size-[640px] rounded-full bg-[#1f80e0]/25 blur-[130px]" />
        <div className="absolute right-[-10%] top-[-10%] size-[560px] rounded-full bg-[#7b2ff7]/20 blur-[140px]" />
        {active.logo && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            ref={artRef}
            src={active.logo}
            alt=""
            referrerPolicy="no-referrer"
            onError={(e) => {
              e.currentTarget.style.display = "none";
            }}
            className="hero-art absolute right-[6%] top-1/2 h-[74%] w-[52%] -translate-y-1/2 object-contain opacity-[0.22] blur-[3px] saturate-150"
          />
        )}
      </div>

      <div className="billboard-mask absolute inset-0 -z-10" />

      <div className="mx-auto flex min-h-[430px] max-w-[1600px] flex-col justify-center gap-10 px-4 pb-10 pt-6 sm:min-h-[520px] sm:px-6 lg:min-h-[560px] lg:flex-row lg:items-center lg:justify-between lg:px-10 lg:pb-14 lg:pt-4">
        <div ref={copyRef} className="max-w-[620px] lg:pb-8">
          <div className="hero-line mb-4 flex flex-wrap items-center gap-2">
            <Chip color="accent" variant="soft" size="sm" className="font-semibold uppercase tracking-wide">
              {active.kind === "movie" ? "Movie channel" : "Series channel"}
            </Chip>
            <Chip variant="soft" size="sm" className="border border-white/10 bg-white/5 text-white/80">
              {active.flag} {active.countryName}
            </Chip>
            {active.quality && (
              <Chip variant="soft" size="sm" className="border border-white/10 bg-white/5 text-white/80">
                {active.quality}
              </Chip>
            )}
          </div>

          <h1 className="hero-line text-balance text-4xl font-black leading-[1.03] tracking-tight text-white sm:text-5xl lg:text-[56px]">
            {active.name}
          </h1>

          <p className="hero-line mt-4 max-w-[540px] text-[13.5px] leading-relaxed text-white/65 sm:text-[15px]">
            {blurb(active)}
          </p>

          <div className="hero-line mt-5 flex flex-wrap items-center gap-2 text-[12px] text-white/55">
            <span className="font-semibold text-white/70">{active.languages.slice(0, 3).map(languageLabel).join(" · ") || "Multi-language"}</span>
            <span className="size-1 rounded-full bg-white/25" />
            <span className="inline-flex items-center gap-1.5">
              <span className="relative flex size-1.5">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex size-1.5 rounded-full bg-emerald-400" />
              </span>
              Live now
            </span>
          </div>

          <div className="hero-line mt-7 flex flex-wrap items-center gap-3">
            <Button
              size="lg"
              onPress={() => router.push(`/watch/${encodeURIComponent(active.id)}`)}
              className="h-12 gap-2 rounded-xl bg-white px-7 text-[15px] font-bold text-[#0f1014] shadow-[0_14px_40px_-14px_rgba(255,255,255,0.6)] hover:bg-white/90"
            >
              <Play className="size-4 fill-[#0f1014]" strokeWidth={0} />
              Play now
            </Button>
            <Button
              size="lg"
              variant="secondary"
              onPress={() => router.push(active.kind === "movie" ? "/movies" : "/series")}
              className="h-12 gap-2 rounded-xl border border-white/15 bg-white/10 px-5 text-[15px] font-semibold text-white backdrop-blur-md hover:bg-white/15"
            >
              <Plus className="size-4" />
              More {active.kind === "movie" ? "movies" : "series"}
            </Button>
          </div>

          <div className="hero-line mt-8 flex items-center gap-2">
            {items.map((item, i) => (
              <button
                key={item.id}
                type="button"
                aria-label={`Show ${item.name}`}
                aria-current={i === index}
                onClick={() => setIndex(i)}
                className="group/dot -my-2 p-2"
              >
                <span
                  className={`block h-1 rounded-full transition-all duration-300 ${
                    i === index ? "w-8 bg-white" : "w-4 bg-white/25 group-hover/dot:bg-white/50"
                  }`}
                />
              </button>
            ))}
          </div>
        </div>

        <div className="hidden shrink-0 lg:block">
          <div
            ref={cardRef}
            className="relative w-[268px] rotate-[3deg] rounded-2xl border border-white/10 p-2 shadow-[0_40px_90px_-30px_rgba(0,0,0,0.9)]"
            style={{ background: artGradient(active.name + index) }}
          >
            <div className="relative aspect-[2/3] overflow-hidden rounded-xl bg-black/20">
              {active.logo && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={active.logo}
                  alt={active.name}
                  referrerPolicy="no-referrer"
                  onError={(e) => {
                    e.currentTarget.style.display = "none";
                  }}
                  className="absolute inset-0 m-auto max-h-[52%] max-w-[80%] object-contain drop-shadow-[0_10px_30px_rgba(0,0,0,0.7)]"
                />
              )}
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 to-transparent p-3">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#5cb3ff]">Now streaming</p>
                <p className="mt-1 line-clamp-2 text-[13px] font-semibold text-white">{active.name}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
