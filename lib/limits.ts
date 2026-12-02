// In-memory best-effort limits (per serverless instance on the free plan).
// Interface allows swapping in a shared store later: allow(ip) -> { ok, retryAfterS }.
const PER_IP_MIN = 6;
const GLOBAL_MIN = 40;
const GLOBAL_DAY = 400;

const ipHits = new Map<string, number[]>();
let globMin: number[] = [];
let globDay = { day: "", n: 0 };

export function allow(ip: string): { ok: boolean; retryAfterS?: number; message?: string } {
  if (process.env.FLOCTA_ENABLED === "false")
    return { ok: false, message: "paused" };
  const now = Date.now();
  const day = new Date(now).toISOString().slice(0, 10);
  if (globDay.day !== day) globDay = { day, n: 0 };
  if (globDay.n >= GLOBAL_DAY)
    return { ok: false, message: "The daily limit for this demo is used up. Try again tomorrow." };
  globMin = globMin.filter((t) => now - t < 60_000);
  if (globMin.length >= GLOBAL_MIN)
    return { ok: false, retryAfterS: Math.ceil((60_000 - (now - globMin[0])) / 1000), message: "The demo is busy. Try again in a minute." };
  const arr = (ipHits.get(ip) ?? []).filter((t) => now - t < 60_000);
  if (arr.length >= PER_IP_MIN)
    return { ok: false, retryAfterS: Math.ceil((60_000 - (now - arr[0])) / 1000), message: "Too many tries in a short time. Wait a moment." };
  arr.push(now);
  ipHits.set(ip, arr);
  globMin.push(now);
  globDay.n += 1;
  if (ipHits.size > 5000) ipHits.clear();
  return { ok: true };
}
