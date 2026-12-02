"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Hash,
  ListVideo,
  Power,
  Radio,
  VolumeX,
} from "lucide-react";

type Sent = "idle" | "sending" | "ok" | "error";

const KEYPAD = ["1", "2", "3", "4", "5", "6", "7", "8", "9"];

export default function RemotePage() {
  const [code, setCode] = useState("");
  const [connected, setConnected] = useState(false);
  const [sent, setSent] = useState<Sent>("idle");
  const [last, setLast] = useState<string>("");

  useEffect(() => {
    const saved = window.sessionStorage.getItem("streamstar-remote-code");
    if (saved && /^\d{4}$/.test(saved)) {
      setCode(saved);
      setConnected(true);
    }
  }, []);

  const send = useCallback(
    async (key: string) => {
      if (!connected) return;
      setSent("sending");
      setLast(key);
      navigator.vibrate?.(8);
      try {
        const res = await fetch("/api/remote", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ code, key }),
          cache: "no-store",
        });
        setSent(res.ok ? "ok" : "error");
      } catch {
        setSent("error");
      }
    },
    [code, connected],
  );

  const connect = (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{4}$/.test(code)) return;
    window.sessionStorage.setItem("streamstar-remote-code", code);
    setConnected(true);
  };

  const reset = () => {
    window.sessionStorage.removeItem("streamstar-remote-code");
    setConnected(false);
    setCode("");
    setSent("idle");
  };

  if (!connected) {
    return (
      <main className="mx-auto flex min-h-[100dvh] w-full max-w-md flex-col justify-center px-5 py-10">
        <div className="mb-6 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.25em] text-[#5cb3ff]">
          <Radio className="size-3.5" /> StreamStar TV
        </div>
        <h1 className="text-3xl font-black tracking-tight text-white">Pair this phone</h1>
        <p className="mt-2 text-[13.5px] leading-relaxed text-white/55">
          Open <b className="text-white/80">Live TV</b> on the big screen and press Start TV. The TV shows a
          4-digit pairing code. Type it here. Both devices must be on the same Wi-Fi.
        </p>
        <form onSubmit={connect} className="mt-6 space-y-3">
          <label htmlFor="pair-code" className="block text-[11px] font-semibold uppercase tracking-wider text-white/40">
            Pairing code
          </label>
          <input
            id="pair-code"
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 4))}
            inputMode="numeric"
            autoComplete="one-time-code"
            placeholder="0000"
            className="h-16 w-full rounded-2xl border border-white/12 bg-white/[0.04] text-center font-mono text-3xl font-bold tracking-[0.4em] text-white placeholder:text-white/20 focus:border-[#1f80e0]/60 focus:outline-none"
          />
          <button
            type="submit"
            disabled={code.length !== 4}
            className="h-12 w-full rounded-xl bg-white text-[15px] font-bold text-[#0f1014] transition enabled:hover:bg-white/90 disabled:opacity-30"
          >
            Connect remote
          </button>
        </form>
        <p className="mt-4 text-[12px] leading-relaxed text-white/35">
          Can&apos;t reach the TV? Use the same address you opened on the TV, but on your phone, for example{" "}
          <span className="text-white/60">http://192.168.1.20:3000/remote</span>.
        </p>
        <Link href="/tv" className="mt-6 text-[12px] font-semibold text-white/45 hover:text-white">
          Back to Live TV
        </Link>
      </main>
    );
  }

  return (
    <main className="mx-auto flex min-h-[100dvh] w-full max-w-md flex-col px-4 pb-6 pt-5">
      <header className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="grid size-8 place-items-center rounded-lg bg-gradient-to-br from-[#2a8bf2] to-[#1150a8]">
            <Radio className="size-4 text-white" />
          </span>
          <div>
            <p className="text-[12px] font-bold leading-tight text-white">StreamStar Remote</p>
            <p className="text-[10.5px] leading-tight text-white/40">Paired · code {code}</p>
          </div>
        </div>
        <button type="button" onClick={reset} className="text-[11.5px] font-semibold text-white/40 hover:text-white">
          Change code
        </button>
      </header>

      <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3">
        <div className="mb-2 grid grid-cols-2 gap-2">
          <Key label="CH +" onPress={() => send("ArrowDown")} icon={<ChevronUp className="size-4" />} />
          <Key label="CH −" onPress={() => send("ArrowUp")} icon={<ChevronDown className="size-4" />} />
        </div>

        <div className="grid grid-cols-3 gap-2">
          {KEYPAD.map((n) => (
            <Key key={n} label={n} onPress={() => send(n)} big />
          ))}
          <Key label="Mute" onPress={() => send("m")} icon={<VolumeX className="size-4" />} />
          <Key label="0" onPress={() => send("0")} big />
          <Key label="OK" onPress={() => send("Enter")} big />
        </div>

        <div className="mt-2 grid grid-cols-3 gap-2">
          <Key label="VOL −" onPress={() => send("ArrowLeft")} icon={<ArrowLeft className="size-4" />} />
          <Key label="VOL +" onPress={() => send("ArrowRight")} icon={<ArrowRight className="size-4" />} />
          <Key label="Guide" onPress={() => send("g")} icon={<ListVideo className="size-4" />} />
        </div>

        <div className="mt-2 grid grid-cols-2 gap-2">
          <Key label="Full screen" onPress={() => send("f")} icon={<Hash className="size-4" />} />
          <Key label="Exit TV" onPress={() => send("Escape")} icon={<Power className="size-4" />} />
        </div>
      </div>

      <p className="mt-3 text-center text-[11px] text-white/35">
        {sent === "error"
          ? "TV not responding. Check the code and Wi-Fi."
          : sent === "sending"
            ? "Sending…"
            : last
              ? `Last key: ${last === "ArrowUp" ? "CH −" : last === "ArrowDown" ? "CH +" : last === "ArrowLeft" ? "VOL −" : last === "ArrowRight" ? "VOL +" : last.toUpperCase()}`
              : "Keys land on the TV within a second."}
      </p>

      <Link href="/tv" className="mt-4 text-center text-[12px] font-semibold text-white/40 hover:text-white">
        Open Live TV on this device
      </Link>
    </main>
  );
}

function Key({
  label,
  onPress,
  icon,
  big = false,
}: {
  label: string;
  onPress: () => void;
  icon?: React.ReactNode;
  big?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onPress}
      aria-label={label}
      className={`flex items-center justify-center gap-1.5 rounded-xl border border-white/[0.07] bg-white/[0.07] font-semibold text-white/85 transition active:scale-[0.97] active:bg-white/20 ${
        big ? "h-12 text-[15px] font-bold" : "h-11 text-[12px]"
      }`}
    >
      {icon}
      <span>{label}</span>
    </button>
  );
}
