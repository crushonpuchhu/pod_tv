"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type Hls from "hls.js";
import { Button, Chip, Spinner } from "@heroui/react";
import {
  Gauge,
  Maximize,
  Minimize,
  Pause,
  PictureInPicture2,
  Play,
  RotateCcw,
  Volume1,
  Volume2,
  VolumeX,
} from "lucide-react";
import type { StreamSource } from "@/lib/types";
import { hlsConfig } from "@/lib/hls-config";

type Status = "loading" | "playing" | "paused" | "buffering" | "retrying" | "error";

export function Player({
  sources,
  poster,
  title,
}: {
  sources: StreamSource[];
  poster: string | null;
  title: string;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const hlsRef = useRef<Hls | null>(null);
  const fatalRetries = useRef(0);
  const hideTimer = useRef<number | null>(null);

  const [sourceIndex, setSourceIndex] = useState(0);
  const [status, setStatus] = useState<Status>("loading");
  const [muted, setMuted] = useState(true);
  const [volume, setVolume] = useState(0.8);
  const [levels, setLevels] = useState<{ index: number; height: number }[]>([]);
  const [activeLevel, setActiveLevel] = useState(-1);
  const [showQuality, setShowQuality] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(true);

  const source = sources[sourceIndex];

  const nextSource = useCallback(() => {
    setStatus("retrying");
    setSourceIndex((i) => {
      if (i + 1 < sources.length) return i + 1;
      setStatus("error");
      return i;
    });
  }, [sources.length]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !source) return;
    let cancelled = false;
    let hls: Hls | null = null;
    fatalRetries.current = 0;
    setStatus("loading");
    setLevels([]);

    (async () => {
      const mod = await import("hls.js");
      if (cancelled) return;
      const HlsLib = mod.default;
      const nativeHls = video.canPlayType("application/vnd.apple.mpegurl") !== "";

      if (!HlsLib.isSupported()) {
        if (nativeHls) {
          video.src = source.url;
          void video.play().catch(() => {});
          setStatus("playing");
        } else {
          setStatus("error");
        }
        return;
      }

      hls = new HlsLib(hlsConfig);
      hlsRef.current = hls;

      hls.on(HlsLib.Events.MANIFEST_PARSED, (_e, data) => {
        if (cancelled) return;
        setLevels(
          data.levels
            .map((l, index) => ({ index, height: l.height }))
            .filter((l) => l.height > 0)
            .sort((a, b) => b.height - a.height),
        );
        void video.play().catch(() => setStatus("paused"));
      });

      hls.on(HlsLib.Events.LEVEL_SWITCHED, (_e, data) => setActiveLevel(data.level));

      hls.on(HlsLib.Events.ERROR, (_e, data) => {
        if (!data.fatal || !hls) return;
        if (fatalRetries.current < 1) {
          fatalRetries.current += 1;
          if (data.type === HlsLib.ErrorTypes.NETWORK_ERROR) hls.startLoad();
          else if (data.type === HlsLib.ErrorTypes.MEDIA_ERROR) hls.recoverMediaError();
          else nextSource();
          return;
        }
        nextSource();
      });

      hls.attachMedia(video);
      hls.loadSource(source.url);
    })();

    return () => {
      cancelled = true;
      hls?.destroy();
      hlsRef.current = null;
    };
  }, [source, nextSource]);

  // Media element state → UI
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const onWaiting = () => setStatus((s) => (s === "playing" ? "buffering" : s));
    const onPlaying = () => setStatus("playing");
    const onPause = () => setStatus((s) => (s === "error" || s === "retrying" ? s : "paused"));
    const onVolume = () => {
      setMuted(video.muted);
      setVolume(video.volume);
    };
    video.addEventListener("waiting", onWaiting);
    video.addEventListener("playing", onPlaying);
    video.addEventListener("pause", onPause);
    video.addEventListener("volumechange", onVolume);
    return () => {
      video.removeEventListener("waiting", onWaiting);
      video.removeEventListener("playing", onPlaying);
      video.removeEventListener("pause", onPause);
      video.removeEventListener("volumechange", onVolume);
    };
  }, []);

  useEffect(() => {
    const onFs = () => setFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  const togglePlay = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) void video.play().catch(() => {});
    else video.pause();
  }, []);

  const toggleMute = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = !video.muted;
    if (!video.muted && video.volume === 0) video.volume = 0.6;
  }, []);

  const toggleFullscreen = useCallback(async () => {
    if (!document.fullscreenElement) await wrapRef.current?.requestFullscreen().catch(() => {});
    else await document.exitFullscreen().catch(() => {});
  }, []);

  const togglePip = useCallback(async () => {
    const video = videoRef.current;
    if (!video) return;
    try {
      if (document.pictureInPictureElement) await document.exitPictureInPicture();
      else await video.requestPictureInPicture();
    } catch {
      /* browser refused */
    }
  }, []);

  const wakeControls = useCallback(() => {
    setControlsVisible(true);
    if (hideTimer.current) window.clearTimeout(hideTimer.current);
    hideTimer.current = window.setTimeout(() => {
      if (videoRef.current && !videoRef.current.paused) setControlsVisible(false);
    }, 2800);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === "INPUT") return;
      const video = videoRef.current;
      if (!video) return;
      switch (e.key.toLowerCase()) {
        case " ":
        case "k":
          e.preventDefault();
          togglePlay();
          break;
        case "m":
          toggleMute();
          break;
        case "f":
          void toggleFullscreen();
          break;
        case "p":
          void togglePip();
          break;
        case "arrowup":
          e.preventDefault();
          video.volume = Math.min(1, video.volume + 0.1);
          break;
        case "arrowdown":
          e.preventDefault();
          video.volume = Math.max(0, video.volume - 0.1);
          break;
      }
      wakeControls();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      if (hideTimer.current) window.clearTimeout(hideTimer.current);
    };
  }, [togglePlay, toggleMute, toggleFullscreen, togglePip, wakeControls]);

  const showSpinner = status === "loading" || status === "buffering" || status === "retrying";
  const activeHeight = levels.find((l) => l.index === activeLevel)?.height;
  const activeLabel = activeLevel >= 0 && activeHeight ? `${activeHeight}p` : "Auto";

  return (
    <div
      ref={wrapRef}
      onMouseMove={wakeControls}
      onTouchStart={wakeControls}
      className="group relative aspect-video w-full overflow-hidden bg-black sm:rounded-xl"
    >
      <video
        ref={videoRef}
        className="size-full object-contain"
        playsInline
        muted={muted}
        poster={poster ?? undefined}
        onClick={togglePlay}
        aria-label={title}
      />

      {showSpinner && (
        <div className="pointer-events-none absolute inset-0 grid place-items-center bg-black/35">
          <div className="flex flex-col items-center gap-3">
            <Spinner size="lg" className="text-white" />
            <p className="text-[12px] font-medium text-white/70">
              {status === "retrying" ? "Switching to a faster source…" : "Tuning the stream…"}
            </p>
          </div>
        </div>
      )}

      {muted && status === "playing" && (
        <button
          type="button"
          onClick={toggleMute}
          className="absolute right-4 top-4 flex items-center gap-2 rounded-full bg-black/60 px-3 py-2 text-[12px] font-semibold text-white backdrop-blur-md transition hover:bg-black/80"
        >
          <VolumeX className="size-4" /> Tap to unmute
        </button>
      )}

      {status === "error" && (
        <div className="absolute inset-0 grid place-items-center bg-[#0b0c10]/92 px-6 text-center">
          <div className="max-w-sm space-y-3">
            <p className="text-base font-bold text-white">This stream is not responding</p>
            <p className="text-[13px] leading-relaxed text-white/60">
              Broadcasters take feeds down all the time. Try again, or pick a different title from the catalogue.
            </p>
            <div className="flex flex-wrap justify-center gap-2 pt-1">
              <Button
                onPress={() => {
                  setStatus("loading");
                  setSourceIndex(0);
                }}
                className="bg-white text-[#0f1014]"
              >
                <RotateCcw className="size-4" /> Retry
              </Button>
            </div>
          </div>
        </div>
      )}

      <div
        className={`absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/50 to-transparent px-3 pb-3 pt-14 transition-opacity duration-300 sm:px-4 sm:pb-4 ${
          controlsVisible ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      >
        <div className="mb-2 flex items-center gap-2">
          <Chip size="sm" className="border border-red-500/30 bg-red-500/15 text-[10px] font-bold uppercase tracking-wider text-red-300">
            <span className="mr-1 inline-block size-1.5 rounded-full bg-red-400" /> Live
          </Chip>
          <Chip size="sm" className="border border-white/10 bg-white/10 text-[10px] font-semibold text-white/70">
            {activeLabel}
          </Chip>
          <Chip size="sm" className="hidden border border-white/10 bg-white/10 text-[10px] font-semibold text-white/70 sm:inline-flex">
            {sourceIndex + 1}/{sources.length} sources
          </Chip>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={togglePlay}
            aria-label={status === "playing" ? "Pause" : "Play"}
            className="grid size-10 place-items-center rounded-full bg-white/12 text-white backdrop-blur-md transition hover:bg-white/25"
          >
            {status === "playing" || status === "buffering" ? (
              <Pause className="size-4 fill-white" strokeWidth={0} />
            ) : (
              <Play className="size-4 fill-white" strokeWidth={0} />
            )}
          </button>

          <div className="group/vol flex items-center gap-2">
            <button
              type="button"
              onClick={toggleMute}
              aria-label={muted ? "Unmute" : "Mute"}
              className="grid size-9 place-items-center rounded-full text-white/85 transition hover:bg-white/10"
            >
              {muted || volume === 0 ? (
                <VolumeX className="size-4" />
              ) : volume < 0.5 ? (
                <Volume1 className="size-4" />
              ) : (
                <Volume2 className="size-4" />
              )}
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={muted ? 0 : volume}
              onChange={(e) => {
                const video = videoRef.current;
                const v = Number(e.target.value);
                if (!video) return;
                video.muted = v === 0;
                video.volume = v;
              }}
              aria-label="Volume"
              className="player-range hidden w-16 cursor-pointer bg-white/25 sm:block sm:w-20"
              style={{ background: `linear-gradient(90deg, #fff ${(muted ? 0 : volume) * 100}%, rgba(255,255,255,0.25) ${(muted ? 0 : volume) * 100}%)` }}
            />
          </div>

          <div className="flex-1" />

          <div className="relative">
            <button
              type="button"
              onClick={() => setShowQuality((s) => !s)}
              aria-label="Stream quality"
              className="flex h-9 items-center gap-1.5 rounded-full px-2.5 text-[12px] font-semibold text-white/85 transition hover:bg-white/10"
            >
              <Gauge className="size-4" /> {activeLabel}
            </button>
            {showQuality && (
              <div className="absolute bottom-11 right-0 w-40 overflow-hidden rounded-xl border border-white/10 bg-[#16181f]/96 p-1 shadow-2xl backdrop-blur-xl">
                <button
                  type="button"
                  onClick={() => {
                    if (hlsRef.current) hlsRef.current.currentLevel = -1;
                    setShowQuality(false);
                  }}
                  className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-[12px] text-white/80 hover:bg-white/10"
                >
                  Auto <span className="text-[10px] text-white/50">ABR</span>
                </button>
                {levels.map((l) => (
                  <button
                    key={l.index}
                    type="button"
                    onClick={() => {
                      if (hlsRef.current) hlsRef.current.currentLevel = l.index;
                      setShowQuality(false);
                    }}
                    className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-[12px] hover:bg-white/10 ${
                      activeLevel === l.index ? "text-[#5cb3ff]" : "text-white/80"
                    }`}
                  >
                    {l.height}p
                    {activeLevel === l.index && <span className="text-[10px]">●</span>}
                  </button>
                ))}
              </div>
            )}
          </div>

          {sources.length > 1 && (
            <button
              type="button"
              onClick={nextSource}
              aria-label="Try next source"
              className="hidden h-9 items-center gap-1.5 rounded-full px-2.5 text-[12px] font-semibold text-white/70 transition hover:bg-white/10 hover:text-white sm:flex"
            >
              <RotateCcw className="size-3.5" /> Source
            </button>
          )}

          <button
            type="button"
            onClick={togglePip}
            aria-label="Picture in picture"
            className="hidden size-9 place-items-center rounded-full text-white/85 transition hover:bg-white/10 sm:grid"
          >
            <PictureInPicture2 className="size-4" />
          </button>

          <button
            type="button"
            onClick={toggleFullscreen}
            aria-label={fullscreen ? "Exit fullscreen" : "Fullscreen"}
            className="grid size-9 place-items-center rounded-full text-white/85 transition hover:bg-white/10"
          >
            {fullscreen ? <Minimize className="size-4" /> : <Maximize className="size-4" />}
          </button>
        </div>
      </div>
    </div>
  );
}
