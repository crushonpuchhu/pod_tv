"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type Hls from "hls.js";
import gsap from "gsap";
import { Button, Spinner } from "@heroui/react";
import {
  ChevronDown,
  ChevronUp,
  ListVideo,
  Maximize,
  Minimize,
  Power,
  Radio,
  RotateCcw,
  SlidersHorizontal,
  Smartphone,
  Volume1,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { hlsConfig } from "@/lib/hls-config";
import { languageLabel, type TvChannel } from "@/lib/types";

const pad = (n: number) => String(n).padStart(3, "0");
const KEY_RE = /^(ArrowUp|ArrowDown|ArrowLeft|ArrowRight|PageUp|PageDown|Enter|Escape|[0-9]|m|g|f)$/;
const clockText = () =>
  new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date());

export function TvMode({ channels }: { channels: TvChannel[] }) {
  const stageRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const hlsRef = useRef<Hls | null>(null);
  const zapRef = useRef<HTMLDivElement>(null);
  const osdTimer = useRef<number | null>(null);
  const retries = useRef(0);

  const [index, setIndex] = useState(0);
  const [sourceIdx, setSourceIdx] = useState(0);
  const [status, setStatus] = useState<"loading" | "playing" | "error">("loading");
  const [started, setStarted] = useState(false);
  const [immersive, setImmersive] = useState(false);
  const [muted, setMuted] = useState(true);
  const [volume, setVolume] = useState(0.8);
  const [osd, setOsd] = useState(true);
  const [guide, setGuide] = useState(false);
  const [remote, setRemote] = useState(false);
  const [digits, setDigits] = useState("");
  const [clock, setClock] = useState("");
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [pairCode, setPairCode] = useState("");
  const [pairOpen, setPairOpen] = useState(false);
  const sinceRef = useRef(0);
  const digitsRef = useRef("");

  // Generated after mount so SSR and client markup match.
  useEffect(() => setPairCode(String(Math.floor(1000 + Math.random() * 9000))), []);

  const channel = channels[index];
  const source = channel?.sources[sourceIdx];

  const showOsd = useCallback(() => {
    setOsd(true);
    if (osdTimer.current) window.clearTimeout(osdTimer.current);
    osdTimer.current = window.setTimeout(() => setOsd(false), 3400);
  }, []);

  const tune = useCallback(
    (next: number) => {
      if (next < 0 || next >= channels.length) return;
      setIndex(next);
      setSourceIdx(0);
      retries.current = 0;
      setStatus("loading");
      digitsRef.current = "";
      setDigits("");
      showOsd();
    },
    [channels.length, showOsd],
  );

  const zap = useCallback(
    (dir: number) => {
      const next = (index + dir + channels.length) % channels.length;
      tune(next);
    },
    [index, channels.length, tune],
  );

  const tapDigit = useCallback(
    (d: string) => {
      digitsRef.current = (digitsRef.current + d).slice(-3);
      setDigits(digitsRef.current);
      showOsd();
    },
    [showOsd],
  );

  // Channel number entry: 1–999, commits after a short pause or Enter.
  useEffect(() => {
    if (!digits) return;
    const id = window.setTimeout(() => {
      const n = Number(digits);
      if (n >= 1 && n <= channels.length) tune(n - 1);
      digitsRef.current = "";
      setDigits("");
    }, 1100);
    return () => window.clearTimeout(id);
  }, [digits, channels.length, tune]);

  // Load the tuned channel (and rotate sources if it dies).
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (!source) {
      setStatus("error");
      return;
    }
    let cancelled = false;
    let hls: Hls | null = null;
    setStatus("loading");

    const nextSource = (current: number) => {
      if (current + 1 < channel.sources.length) return current + 1;
      setStatus("error");
      return current;
    };

    (async () => {
      const mod = await import("hls.js");
      if (cancelled) return;
      const HlsLib = mod.default;

      if (!HlsLib.isSupported()) {
        if (video.canPlayType("application/vnd.apple.mpegurl")) {
          video.src = source.url;
          void video.play().catch(() => {});
          setStatus("playing");
        } else setStatus("error");
        return;
      }

      hls = new HlsLib(hlsConfig);
      hlsRef.current = hls;

      hls.on(HlsLib.Events.MANIFEST_PARSED, () => {
        if (cancelled) return;
        void video.play().catch(() => {});
      });
      hls.on(HlsLib.Events.ERROR, (_e, data) => {
        if (!data.fatal || !hls) return;
        if (retries.current < 1) {
          retries.current += 1;
          if (data.type === HlsLib.ErrorTypes.NETWORK_ERROR) hls.startLoad();
          else if (data.type === HlsLib.ErrorTypes.MEDIA_ERROR) hls.recoverMediaError();
          else setSourceIdx((i) => nextSource(i));
          return;
        }
        setSourceIdx((i) => nextSource(i));
      });

      hls.attachMedia(video);
      hls.loadSource(source.url);
    })();

    return () => {
      cancelled = true;
      hls?.destroy();
      hlsRef.current = null;
    };
  }, [source, channel.sources.length]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const onPlaying = () => setStatus("playing");
    const onWaiting = () => setStatus((s) => (s === "playing" ? "loading" : s));
    video.addEventListener("playing", onPlaying);
    video.addEventListener("waiting", onWaiting);
    return () => {
      video.removeEventListener("playing", onPlaying);
      video.removeEventListener("waiting", onWaiting);
    };
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = muted;
    video.volume = volume;
  }, [muted, volume, source]);

  useEffect(() => {
    setClock(clockText());
    const id = window.setInterval(() => setClock(clockText()), 15000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    const onFs = () => {
      const active = Boolean(document.fullscreenElement);
      setIsFullscreen(active);
      if (!active && immersive) setImmersive(false);
    };
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, [immersive]);

  useEffect(() => {
    document.body.style.overflow = immersive ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [immersive]);

  useEffect(() => {
    if (!osd || !zapRef.current) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        zapRef.current,
        { y: 16, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.35, ease: "power2.out", overwrite: true },
      );
    });
    return () => ctx.revert();
  }, [index, osd]);

  const enterTv = useCallback(async () => {
    setStarted(true);
    setImmersive(true);
    setMuted(false);
    showOsd();
    try {
      await stageRef.current?.requestFullscreen();
    } catch {
      /* iOS blocks element fullscreen; the fixed stage still fills the screen */
    }
    void videoRef.current?.play().catch(() => {});
  }, [showOsd]);

  const exitTv = useCallback(async () => {
    setImmersive(false);
    if (document.fullscreenElement) await document.exitFullscreen().catch(() => {});
  }, []);

  const toggleFullscreen = useCallback(async () => {
    setImmersive(true);
    try {
      await stageRef.current?.requestFullscreen();
    } catch {
      /* CSS full-viewport fallback already applied */
    }
  }, []);

  const dispatchKey = useCallback(
    (key: string) => {
      if (/^[0-9]$/.test(key)) {
        tapDigit(key);
        return;
      }
      switch (key) {
        case "ArrowUp":
        case "PageUp":
          zap(-1);
          break;
        case "ArrowDown":
        case "PageDown":
          zap(1);
          break;
        case "ArrowLeft":
          setVolume((v) => Math.max(0, Number((v - 0.1).toFixed(2))));
          setMuted(false);
          showOsd();
          break;
        case "ArrowRight":
          setVolume((v) => Math.min(1, Number((v + 0.1).toFixed(2))));
          setMuted(false);
          showOsd();
          break;
        case "m":
          setMuted((m) => !m);
          showOsd();
          break;
        case "g":
          setGuide((g) => !g);
          break;
        case "f":
          void toggleFullscreen();
          break;
        case "Enter":
          if (digitsRef.current) {
            const n = Number(digitsRef.current);
            if (n >= 1 && n <= channels.length) tune(n - 1);
            digitsRef.current = "";
            setDigits("");
          }
          break;
        case "Escape":
          setGuide(false);
          setRemote(false);
          setPairOpen(false);
          if (immersive) void exitTv();
          break;
      }
    },
    [zap, tapDigit, tune, channels.length, immersive, exitTv, toggleFullscreen, showOsd],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA")) return;
      if (KEY_RE.test(e.key)) e.preventDefault();
      dispatchKey(e.key);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [dispatchKey]);

  // Phone remote (/remote) posts keys to /api/remote; poll for them here.
  useEffect(() => {
    if (!pairCode || !started) return;
    let inFlight = false;
    const tick = async () => {
      if (inFlight || document.hidden) return;
      inFlight = true;
      try {
        const res = await fetch(`/api/remote?code=${pairCode}&since=${sinceRef.current}`, { cache: "no-store" });
        if (res.ok) {
          const data = (await res.json()) as { seq: number; keys: { seq: number; key: string }[] };
          for (const entry of data.keys) dispatchKey(entry.key);
          if (data.seq > sinceRef.current) sinceRef.current = data.seq;
        }
      } catch {
        /* phone polling is best effort */
      }
      inFlight = false;
    };
    void tick();
    const id = window.setInterval(tick, 900);
    return () => window.clearInterval(id);
  }, [pairCode, started, dispatchKey]);

  if (!channel) return null;

  const number = pad(index + 1);
  const lang = channel.languages[0] ? languageLabel(channel.languages[0]) : "Multi-language";

  return (
    <div
      ref={stageRef}
      className={
        immersive
          ? "fixed inset-0 z-[100] flex flex-col overflow-hidden bg-black"
          : "relative w-full overflow-hidden rounded-2xl border border-white/10 bg-black"
      }
    >
      <video
        ref={videoRef}
        playsInline
        muted={muted}
        poster={channel.logo ?? undefined}
        onClick={showOsd}
        onDoubleClick={() => void toggleFullscreen()}
        className={`w-full bg-black object-contain ${immersive ? "h-full flex-1" : "aspect-video"}`}
        aria-label={`${channel.name} live`}
      />

      {status === "loading" && (
        <div className="pointer-events-none absolute inset-0 grid place-items-center bg-black/30">
          <div className="flex flex-col items-center gap-3">
            <Spinner size="lg" className="text-white" />
            <p className="text-[12px] font-medium tracking-wide text-white/70">Tuning CH {number}…</p>
          </div>
        </div>
      )}

      {status === "error" && (
        <div className="absolute inset-0 grid place-items-center bg-[#0a0b0f]/94 px-6 text-center">
          <div className="max-w-sm space-y-3">
            <p className="text-lg font-black tracking-tight text-white">
              CH {number} · {channel.name}
            </p>
            <p className="text-[13px] leading-relaxed text-white/60">
              No feed from this broadcaster right now. Zap to the next channel.
            </p>
            <div className="flex justify-center gap-2">
              <Button className="bg-white text-[#0f1014]" onPress={() => zap(1)}>
                Next channel
              </Button>
              <Button
                variant="secondary"
                className="border border-white/15 bg-white/10 text-white"
                onPress={() => {
                  retries.current = 0;
                  setSourceIdx(0);
                  setStatus("loading");
                }}
              >
                <RotateCcw className="size-4" /> Retry
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Top channel bar: stays visible like a TV channel bug, stronger on zap */}
      <div
        className={`pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-3 bg-gradient-to-b from-black/80 to-transparent p-3 transition-opacity duration-300 sm:p-5 ${
          osd ? "opacity-100" : "opacity-60"
        }`}
      >
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="rounded-md bg-white px-2 py-0.5 text-[11px] font-black tracking-wider text-[#0f1014]">
              CH {number}
            </span>
            <span className="truncate text-[13px] font-bold text-white sm:text-sm">{channel.name}</span>
            <span className="hidden text-[11px] text-white/45 sm:inline">
              {channel.flag} {channel.countryName}
            </span>
          </div>
          <p className="mt-1 truncate text-[11px] text-white/45">
            {lang} · {channel.quality ?? "Auto"} · {channel.sources.length}{" "}
            {channel.sources.length === 1 ? "source" : "sources"} · StreamStar TV
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setPairOpen(true);
              showOsd();
            }}
            className="pointer-events-auto hidden items-center gap-1.5 rounded-full border border-white/12 bg-black/40 px-2.5 py-1 text-[10.5px] font-bold text-white/70 backdrop-blur-sm transition hover:text-white sm:flex"
          >
            <Smartphone className="size-3.5" /> {pairCode || "----"}
          </button>
          <span className="flex items-center gap-1.5 rounded-full bg-red-500/15 px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-red-300">
            <span className="size-1.5 animate-pulse rounded-full bg-red-400" /> Live
          </span>
          <span className="rounded-md bg-black/40 px-2 py-1 font-mono text-[11px] text-white/70 backdrop-blur-sm">
            {clock || "--:--"}
          </span>
        </div>
      </div>

      {/* Channel number entry */}
      {digits && (
        <div className="pointer-events-none absolute right-4 top-16 rounded-xl border border-white/15 bg-black/70 px-4 py-2 font-mono text-2xl font-bold tracking-[0.2em] text-white backdrop-blur-md">
          {pad(Number(digits))}
        </div>
      )}

      {/* Zap banner */}
      <div
        ref={zapRef}
        className={`pointer-events-none absolute bottom-16 left-3 max-w-[80%] transition-opacity duration-300 sm:bottom-20 sm:left-6 ${
          osd ? "opacity-100" : "opacity-0"
        }`}
      >
        <p className="text-[13px] font-semibold uppercase tracking-[0.22em] text-[#5cb3ff]">Now on air</p>
        <p className="mt-1 text-[13px] font-bold text-white/60">CH {number}</p>
        <p className="text-balance text-2xl font-black leading-tight tracking-tight text-white sm:text-4xl">
          {channel.name}
        </p>
        <p className="mt-1 text-[12px] text-white/55">
          {channel.kind === "movie" ? "Movie channel" : "Series channel"} · {channel.flag} {channel.countryName}
        </p>
      </div>

      {/* Bottom controls */}
      <div
        className={`absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 bg-gradient-to-t from-black/85 to-transparent px-3 pb-3 pt-10 transition-opacity duration-300 sm:px-5 sm:pb-4 ${
          osd || remote || guide ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      >
        <div className="flex items-center gap-1.5">
          <RemoteKey label="CH −" onPress={() => zap(-1)} icon={<ChevronDown className="size-4" />} />
          <RemoteKey label="CH +" onPress={() => zap(1)} icon={<ChevronUp className="size-4" />} />
          <RemoteKey
            label={muted ? "Unmute" : "Mute"}
            onPress={() => {
              setMuted((m) => !m);
              showOsd();
            }}
            icon={muted || volume === 0 ? <VolumeX className="size-4" /> : volume < 0.5 ? <Volume1 className="size-4" /> : <Volume2 className="size-4" />}
          />
          <div className="hidden items-center gap-2 pl-1 sm:flex">
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={muted ? 0 : volume}
              aria-label="TV volume"
              onChange={(e) => {
                const v = Number(e.target.value);
                setVolume(v);
                setMuted(v === 0);
                showOsd();
              }}
              className="player-range w-20 cursor-pointer"
              style={{
                background: `linear-gradient(90deg,#fff ${(muted ? 0 : volume) * 100}%, rgba(255,255,255,0.25) ${(muted ? 0 : volume) * 100}%)`,
              }}
            />
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setGuide(true)}
            className="flex h-9 items-center gap-1.5 rounded-full border border-white/10 bg-black/50 px-3 text-[11.5px] font-semibold text-white/80 backdrop-blur-md transition hover:bg-black/70 hover:text-white"
          >
            <ListVideo className="size-4" /> Guide
          </button>
          <button
            type="button"
            onClick={() => setRemote((r) => !r)}
            aria-pressed={remote}
            className={`grid size-9 place-items-center rounded-full border backdrop-blur-md transition ${
              remote
                ? "border-[#5cb3ff]/50 bg-[#1f80e0]/25 text-white"
                : "border-white/10 bg-black/50 text-white/80 hover:text-white"
            }`}
            aria-label="TV remote"
          >
            <SlidersHorizontal className="size-4" />
          </button>
          {immersive ? (
            <button
              type="button"
              onClick={() => void exitTv()}
              className="grid size-9 place-items-center rounded-full border border-white/10 bg-black/50 text-white/80 backdrop-blur-md transition hover:text-white"
              aria-label="Exit TV mode"
            >
              <Power className="size-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void toggleFullscreen()}
              className="grid size-9 place-items-center rounded-full border border-white/10 bg-black/50 text-white/80 backdrop-blur-md transition hover:text-white"
              aria-label="Fullscreen TV"
            >
              <Maximize className="size-4" />
            </button>
          )}
        </div>
      </div>

      {/* Remote */}
      {remote && (
        <div className="absolute bottom-16 right-3 z-30 w-[228px] rounded-2xl border border-white/12 bg-[#12141b]/96 p-3 shadow-[0_30px_60px_-20px_rgba(0,0,0,0.9)] backdrop-blur-xl sm:right-5">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-[9px] font-bold uppercase tracking-[0.2em] text-white/40">StreamStar Remote</span>
            <button type="button" onClick={() => setRemote(false)} aria-label="Close remote" className="text-white/40 hover:text-white">
              <X className="size-3.5" />
            </button>
          </div>

          <div className="mb-1.5 grid grid-cols-2 gap-1.5">
            <RemoteKey label="CH −" onPress={() => zap(-1)} icon={<ChevronDown className="size-4" />} wide />
            <RemoteKey label="CH +" onPress={() => zap(1)} icon={<ChevronUp className="size-4" />} wide />
          </div>

          <div className="grid grid-cols-3 gap-1.5">
            {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => tapDigit(n)}
                className="h-8 rounded-lg bg-white/[0.08] text-[13px] font-bold text-white/85 transition hover:bg-white/20"
              >
                {n}
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                setMuted((m) => !m);
                showOsd();
              }}
              className="h-8 rounded-lg bg-white/[0.08] text-[11px] font-bold text-white/70 transition hover:bg-white/20"
            >
              MUTE
            </button>
            <button
              type="button"
              onClick={() => tapDigit("0")}
              className="h-8 rounded-lg bg-white/[0.08] text-[13px] font-bold text-white/85 transition hover:bg-white/20"
            >
              0
            </button>
            <button
              type="button"
              onClick={() => setGuide(true)}
              className="h-8 rounded-lg bg-white/[0.08] text-[11px] font-bold text-white/70 transition hover:bg-white/20"
            >
              GUIDE
            </button>
          </div>

          <div className="mt-1.5 grid grid-cols-3 gap-1.5">
            <button
              type="button"
              onClick={() => {
                setVolume((v) => Math.max(0, Number((v - 0.1).toFixed(2))));
                setMuted(false);
                showOsd();
              }}
              className="h-8 rounded-lg bg-white/[0.08] text-[12px] font-bold text-white/75 transition hover:bg-white/20"
            >
              VOL−
            </button>
            <button
              type="button"
              onClick={() => {
                setVolume((v) => Math.min(1, Number((v + 0.1).toFixed(2))));
                setMuted(false);
                showOsd();
              }}
              className="h-8 rounded-lg bg-white/[0.08] text-[12px] font-bold text-white/75 transition hover:bg-white/20"
            >
              VOL+
            </button>
            <button
              type="button"
              onClick={() => void (isFullscreen ? exitTv() : toggleFullscreen())}
              className="grid h-8 place-items-center rounded-lg bg-white/[0.08] text-white/75 transition hover:bg-white/20"
              aria-label="Toggle fullscreen"
            >
              {isFullscreen ? <Minimize className="size-3.5" /> : <Maximize className="size-3.5" />}
            </button>
          </div>
        </div>
      )}

      {/* Guide */}
      {guide && (
        <div className="absolute inset-0 z-40 flex flex-col bg-[#0a0b0f]/95 backdrop-blur-xl">
          <div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-3 sm:px-6">
            <div>
              <p className="text-sm font-bold text-white">Channel guide</p>
              <p className="text-[11px] text-white/45">
                {channels.length} channels · tap to tune, or type a number on your keypad
              </p>
            </div>
            <button
              type="button"
              onClick={() => setGuide(false)}
              className="grid size-8 place-items-center rounded-full border border-white/10 bg-white/5 text-white/70 hover:text-white"
              aria-label="Close guide"
            >
              <X className="size-4" />
            </button>
          </div>
          <div className="grid flex-1 grid-cols-2 content-start gap-1.5 overflow-y-auto p-3 sm:grid-cols-3 sm:p-4 lg:grid-cols-4">
            {channels.map((c, i) => {
              const active = i === index;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    tune(i);
                    setGuide(false);
                  }}
                  className={`flex items-center gap-2.5 rounded-lg border px-2.5 py-2 text-left transition ${
                    active
                      ? "border-[#5cb3ff]/60 bg-[#1f80e0]/20"
                      : "border-white/[0.06] bg-white/[0.03] hover:border-white/20 hover:bg-white/[0.07]"
                  }`}
                >
                  <span className={`font-mono text-[11px] font-bold ${active ? "text-[#8cc7ff]" : "text-white/35"}`}>
                    {pad(i + 1)}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[12px] font-semibold text-white/90">{c.name}</span>
                    <span className="block truncate text-[10px] text-white/40">
                      {c.flag} {c.kind === "movie" ? "Movies" : "Series"} · {c.quality ?? "Auto"}
                    </span>
                  </span>
                  {active && <Radio className="size-3.5 shrink-0 text-[#5cb3ff]" />}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Pair a phone */}
      {pairOpen && (
        <div className="absolute inset-0 z-[60] grid place-items-center bg-[#0a0b0f]/92 p-4 backdrop-blur-xl">
          <div className="w-full max-w-sm rounded-2xl border border-white/12 bg-[#11131a] p-5">
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <p className="flex items-center gap-1.5 text-[9.5px] font-bold uppercase tracking-[0.22em] text-[#5cb3ff]">
                  <Smartphone className="size-3.5" /> Phone remote
                </p>
                <p className="mt-1 text-lg font-black tracking-tight text-white">Control this TV</p>
              </div>
              <button
                type="button"
                onClick={() => setPairOpen(false)}
                aria-label="Close pairing"
                className="grid size-8 shrink-0 place-items-center rounded-full border border-white/10 bg-white/5 text-white/60 hover:text-white"
              >
                <X className="size-4" />
              </button>
            </div>

            <p className="text-[12.5px] leading-relaxed text-white/55">
              1. On your phone, open{" "}
              <b className="break-all text-white/85">{(typeof window !== "undefined" ? window.location.host : "this-host") + "/remote"}</b>
              <br />
              2. Type this code:
            </p>
            <p className="my-3 rounded-xl border border-white/10 bg-black/40 py-3 text-center font-mono text-4xl font-black tracking-[0.35em] text-white">
              {pairCode || "----"}
            </p>
            <p className="text-[11.5px] leading-relaxed text-white/40">
              Same Wi-Fi as this screen. Your phone then gets CH ±, number pad, mute, volume, guide and
              full screen.
            </p>
          </div>
        </div>
      )}

      {/* Start gate */}
      {!started && (
        <div className="absolute inset-0 z-50 flex flex-col items-center justify-center gap-4 bg-[#0a0b0f]/80 px-6 text-center backdrop-blur-[2px]">
          <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.25em] text-[#5cb3ff]">
            <Radio className="size-3.5" /> StreamStar TV
          </div>
          <h2 className="text-balance text-2xl font-black tracking-tight text-white sm:text-3xl">
            CH {number} · {channel.name}
          </h2>
          <p className="max-w-sm text-[13px] leading-relaxed text-white/55">
            Press start to go full screen. Change channels with the remote, the channel guide, or the ↑ ↓ keys.
          </p>
          <Button
            size="lg"
            onPress={() => void enterTv()}
            className="mt-1 h-12 gap-2 rounded-xl bg-white px-7 text-[15px] font-bold text-[#0f1014] hover:bg-white/90"
          >
            <Power className="size-4" /> Start TV
          </Button>
          {pairCode && (
            <button
              type="button"
              onClick={() => setPairOpen(true)}
              className="flex items-center gap-1.5 text-[11.5px] font-semibold text-white/45 transition hover:text-white"
            >
              <Smartphone className="size-3.5" /> Phone remote: open /remote and enter{" "}
              <span className="font-mono tracking-[0.2em] text-white/80">{pairCode}</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function RemoteKey({
  label,
  icon,
  onPress,
  wide = false,
}: {
  label: string;
  icon: React.ReactNode;
  onPress: () => void;
  wide?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onPress}
      aria-label={label}
      className={`flex h-9 items-center justify-center gap-1.5 rounded-full border border-white/10 bg-black/50 text-[11px] font-semibold text-white/80 backdrop-blur-md transition hover:bg-black/70 hover:text-white ${
        wide ? "w-full" : "px-2.5"
      }`}
    >
      {icon}
      <span className={wide ? "" : "hidden sm:inline"}>{label}</span>
    </button>
  );
}
