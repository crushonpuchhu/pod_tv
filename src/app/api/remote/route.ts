import { NextResponse } from "next/server";

/**
 * In-memory pairing between a phone remote (/remote) and the TV (/tv).
 * Single-process only: works with `npm run start`, not serverless.
 * shortcut: no persistence, restarting the server drops paired sessions.
 */
type Entry = { seq: number; key: string };
type Session = { seq: number; log: Entry[]; at: number };

const sessions = new Map<string, Session>();
const KEY = /^(ArrowUp|ArrowDown|ArrowLeft|ArrowRight|PageUp|PageDown|Enter|Escape|[0-9]|m|g|f)$/;
const CODE = /^\d{4}$/;

function prune() {
  const cutoff = Date.now() - 6 * 60 * 60 * 1000;
  for (const [code, s] of sessions) if (s.at < cutoff) sessions.delete(code);
}

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { code?: unknown; key?: unknown } | null;
  const code = typeof body?.code === "string" ? body.code : "";
  const key = typeof body?.key === "string" ? body.key : "";
  if (!CODE.test(code) || !KEY.test(key)) {
    return NextResponse.json({ error: "bad request" }, { status: 400 });
  }

  prune();
  const session = sessions.get(code) ?? { seq: 0, log: [], at: 0 };
  session.seq += 1;
  session.log.push({ seq: session.seq, key });
  if (session.log.length > 50) session.log.splice(0, session.log.length - 50);
  session.at = Date.now();
  sessions.set(code, session);
  return NextResponse.json({ ok: true, seq: session.seq });
}

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const code = params.get("code") ?? "";
  const since = Number(params.get("since") ?? 0);
  if (!CODE.test(code)) return NextResponse.json({ error: "bad code" }, { status: 400 });

  prune();
  const session = sessions.get(code);
  if (!session) return NextResponse.json({ seq: 0, keys: [] });
  return NextResponse.json({
    seq: session.seq,
    keys: session.log.filter((e) => e.seq > since),
  });
}
