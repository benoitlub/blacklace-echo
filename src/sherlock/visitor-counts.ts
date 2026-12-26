import type { D1Database } from "./persistence";

const ALLOWED = new Set(["island/entry", "island/session", "qa/probe"]);
const PATH = "/api/sherlock/visitor-count";
const HOST = "https://benoitlub.github.io";

export function isVisitorCount(path: string) { return path === PATH; }

async function readSignal(request: Request) {
  const reader = request.body?.getReader();
  if (!reader) return null;
  try {
    let length = 0, text = "";
    const decoder = new TextDecoder("utf-8", { fatal: true });
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) return text + decoder.decode();
      length += chunk.value.length;
      if (length > 32) return null;
      text += decoder.decode(chunk.value, { stream: true });
    }
  } catch { return null; }
  finally { void reader.cancel().catch(() => {}); }
}

export async function collectVisitorCount(request: Request, db: D1Database | undefined,
  enabled: boolean, limiter?: {limit(input: {key:string}): Promise<{success:boolean}>}) {
  const headers = { "cache-control": "no-store", "vary": "Origin" };
  if (request.headers.get("origin") !== HOST) return new Response(null, {status:403,headers});
  const cors = {...headers,"access-control-allow-origin":HOST};
  const reply = (status: number) => new Response(null,{status,headers:cors});
  if (!enabled || !db || !limiter) return reply(503);
  // Two coarse rolling aggregates are public; no daily data, other events or identities.
  if (request.method === "GET") {
    try {
      if (!(await limiter.limit({key:"blacklace-entrance-counter-read"})).success) return reply(429);
      const row = await db.prepare("SELECT COALESCE(SUM(CASE WHEN event = 'island/entry' THEN n ELSE 0 END), 0) AS entries, COALESCE(SUM(CASE WHEN event = 'island/session' THEN n ELSE 0 END), 0) AS sessions FROM visitor_daily_counts WHERE event IN ('island/entry', 'island/session') AND day >= date('now', '-29 days')").first<{entries:number;sessions:number}>();
      if (!row || !Number.isSafeInteger(row.entries) || row.entries < 0 || !Number.isSafeInteger(row.sessions) || row.sessions < 0) return reply(503);
      return new Response(JSON.stringify({entries:row.entries,sessions:row.sessions}),{status:200,headers:{...cors,"content-type":"application/json"}});
    } catch { return reply(503); }
  }
  if (request.method !== "POST") return reply(405);
  if (request.headers.get("sec-gpc") === "1" || request.headers.get("dnt") === "1") return reply(204);
  if (!/^text\/plain(?:;|$)/i.test(request.headers.get("content-type") ?? "")) return reply(415);
  if (Number(request.headers.get("content-length") || 0) > 32) return reply(413);
  const event = await readSignal(request);
  if (event === null || !ALLOWED.has(event)) return reply(400);
  try {
    if (!(await limiter.limit({key:"blacklace-anonymous-counts"})).success) return reply(429);
    const day = new Date().toISOString().slice(0,10);
    await db.batch([
      db.prepare("DELETE FROM visitor_daily_counts WHERE day < date(?, '-29 days')").bind(day),
      db.prepare("INSERT INTO visitor_daily_counts (day, event, n) VALUES (?, ?, 1) ON CONFLICT(day,event) DO UPDATE SET n = MIN(n+1, 20000)").bind(day,event),
    ]);
    return reply(204);
  } catch { return reply(503); }
}

