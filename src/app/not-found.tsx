import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-lg flex-col items-center justify-center gap-4 px-6 text-center">
      <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#5cb3ff]">404</p>
      <h1 className="text-2xl font-black tracking-tight text-white">That channel is not in the catalogue</h1>
      <p className="text-[13.5px] leading-relaxed text-white/50">
        The broadcaster may have gone offline, or the link is wrong. Try the full catalogue instead.
      </p>
      <Link
        href="/explore"
        className="mt-2 rounded-full bg-white px-6 py-2.5 text-[13px] font-bold text-[#0f1014] transition hover:bg-white/90"
      >
        Browse everything
      </Link>
    </div>
  );
}
