/**
 * Records one REAL Flocta router answer per demo task (model "flocta/auto")
 * into data/router-answers.json. Run once before generate-data.ts.
 * Usage: FLOCTA_API_KEY=... npx tsx scripts/record-router.ts [startIdx] [endIdx]
 * The key is read from the environment only and never written to any file.
 */
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { TASKS } from "../data/tasks";
import { RouterRecord } from "../lib/types";

export const ROUTER_SYSTEM =
  "You are a helpful assistant inside a demo. Answer clearly and concisely, in at most 150 words. Plain text only: no markdown, no asterisks, no tables.";
export const ROUTER_PARAMS = { max_tokens: 500, temperature: 0.2 } as const;

const BASE = process.env.FLOCTA_BASE_URL ?? "https://api.staging.flocta.ai/openai/v1";
const KEY = process.env.FLOCTA_API_KEY;
if (!KEY) { console.error("FLOCTA_API_KEY missing"); process.exit(1); }

const start = Number(process.argv[2] ?? 0);
const end = Number(process.argv[3] ?? TASKS.length);
const FILE = "data/router-answers.json";
const existing: RouterRecord[] = existsSync(FILE) ? JSON.parse(readFileSync(FILE, "utf8")) : [];
const byTask = new Map(existing.map((r) => [r.taskId, r]));

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

(async () => {
  for (let i = start; i < Math.min(end, TASKS.length); i++) {
    const t = TASKS[i];
    const t0 = Date.now();
    const res = await fetch(`${BASE}/chat/completions`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${KEY}` },
      body: JSON.stringify({
        model: "flocta/auto",
        messages: [
          { role: "system", content: ROUTER_SYSTEM },
          { role: "user", content: t.prompt },
        ],
        max_tokens: ROUTER_PARAMS.max_tokens,
        temperature: ROUTER_PARAMS.temperature,
      }),
    });
    const latencyMs = Date.now() - t0;
    if (!res.ok) { console.error(`${t.id}: HTTP ${res.status} ${await res.text()}`); process.exit(1); }
    const j = await res.json();
    const answer = String(j.choices?.[0]?.message?.content ?? "").trim();
    if (!answer) { console.error(`${t.id}: empty answer (finish=${j.choices?.[0]?.finish_reason})`); process.exit(1); }
    const rec: RouterRecord = {
      taskId: t.id,
      recordedAt: new Date().toISOString().slice(0, 10),
      params: { max_tokens: ROUTER_PARAMS.max_tokens, temperature: ROUTER_PARAMS.temperature, system: ROUTER_SYSTEM },
      requestedModel: "flocta/auto",
      servedBy: String(j.flocta?.served_by ?? ""),
      model: String(j.model ?? ""),
      routingMode: String(j.flocta?.routing_mode ?? ""),
      fallback: Boolean(j.flocta?.fallback ?? false),
      answer,
      promptTokens: Number(j.usage?.prompt_tokens ?? 0),
      completionTokens: Number(j.usage?.completion_tokens ?? 0),
      costEur: Number(j.usage?.cost ?? 0),
      latencyMs,
    };
    byTask.set(t.id, rec);
    console.log(`${t.id} -> ${rec.model} (${rec.latencyMs} ms, ${rec.costEur} EUR)`);
    if (i + 1 < Math.min(end, TASKS.length)) await sleep(1200);
  }
  const out = TASKS.map((t) => byTask.get(t.id)).filter(Boolean) as RouterRecord[];
  writeFileSync(FILE, JSON.stringify(out, null, 2));
  console.log(`saved ${out.length}/${TASKS.length} records`);
})();
