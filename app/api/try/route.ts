import { NextRequest, NextResponse } from "next/server";
import { CHAINS, RealModel } from "@/lib/realmodels";

export const runtime = "nodejs";
export const maxDuration = 30;

// Keys live only in Vercel environment variables. They are never sent to the browser.
const KEYS = { groq: "GROQ_API_KEY", gemini: "GEMINI_API_KEY", nvidia: "NVIDIA_API_KEY" } as const;

// Limits (in memory per server instance; best effort on the free plan).
const PER_IP_10MIN = 6;
const PER_IP_DAY = 30;
const GLOBAL_DAY = 400;
const MAX_CHARS = 700;
const hits = new Map<string, number[]>();
let globalDay = { day: "", n: 0 };

function limited(ip: string): string | null {
  const now = Date.now();
  const day = new Date(now).toISOString().slice(0, 10);
  if (globalDay.day !== day) globalDay = { day, n: 0 };
  if (globalDay.n >= GLOBAL_DAY) return "The daily limit for this free demo is used up. Try again tomorrow.";
  const arr = (hits.get(ip) ?? []).filter((t) => now - t < 86_400_000);
  if (arr.filter((t) => now - t < 600_000).length >= PER_IP_10MIN) return "Too many tries in a short time. Wait a few minutes.";
  if (arr.length >= PER_IP_DAY) return "You reached today's limit of tries from this connection.";
  arr.push(now); hits.set(ip, arr); globalDay.n += 1;
  if (hits.size > 5000) hits.clear();
  return null;
}

const SYSTEM = "You are a helpful assistant inside a demo. Answer clearly and concisely, in at most 150 words. Plain text only: no markdown, no asterisks, no tables.";

async function call(m: RealModel, prompt: string): Promise<{ text: string; ms: number }> {
  const key = process.env[KEYS[m.provider]];
  if (!key) throw new Error("not configured");
  const t0 = Date.now();
  const signal = AbortSignal.timeout(12_000);
  if (m.provider === "gemini") {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m.model}:generateContent`, {
      method: "POST", signal,
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({ systemInstruction: { parts: [{ text: SYSTEM }] }, contents: [{ parts: [{ text: prompt }] }], generationConfig: { maxOutputTokens: 700 } }),
    });
    if (!r.ok) throw new Error(`status ${r.status}`);
    const j = await r.json();
    const text = (j.candidates?.[0]?.content?.parts ?? []).map((p: { text?: string }) => p.text ?? "").join("").trim();
    if (!text) throw new Error("empty");
    return { text, ms: Date.now() - t0 };
  }
  const url = m.provider === "groq" ? "https://api.groq.com/openai/v1/chat/completions" : "https://integrate.api.nvidia.com/v1/chat/completions";
  const body: Record<string, unknown> = { model: m.model, messages: [{ role: "system", content: SYSTEM }, { role: "user", content: prompt }], max_tokens: 900, temperature: 0.3 };
  if (m.provider === "groq") body.reasoning_effort = "low";
  const r = await fetch(url, { method: "POST", signal, headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` }, body: JSON.stringify(body) });
  if (!r.ok) throw new Error(`status ${r.status}`);
  const j = await r.json();
  const text = String(j.choices?.[0]?.message?.content ?? "").trim();
  if (!text) throw new Error("empty");
  return { text, ms: Date.now() - t0 };
}

export async function POST(req: NextRequest) {
  let body: { prompt?: unknown; difficulty?: unknown };
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Bad request." }, { status: 400 }); }
  const prompt = typeof body.prompt === "string" ? body.prompt.trim() : "";
  const difficulty = body.difficulty === "easy" || body.difficulty === "medium" || body.difficulty === "hard" ? body.difficulty : null;
  if (prompt.length < 3 || prompt.length > MAX_CHARS || !difficulty) {
    return NextResponse.json({ error: `Write between 3 and ${MAX_CHARS} characters.` }, { status: 400 });
  }
  const ip = (req.headers.get("x-forwarded-for") ?? "unknown").split(",")[0].trim();
  const lim = limited(ip);
  if (lim) return NextResponse.json({ error: lim }, { status: 429 });

  const tried: string[] = [];
  for (const m of CHAINS[difficulty]) {
    try {
      const r = await call(m, prompt);
      return NextResponse.json({ text: r.text.slice(0, 2500), provider: m.provider, model: m.model, label: m.label, ms: r.ms, fellBack: tried.length > 0 ? tried : undefined });
    } catch { tried.push(m.label); }
  }
  return NextResponse.json({ error: "No free model answered right now (they are busy or the free limit is reached). The router steps above are still real." }, { status: 503 });
}
