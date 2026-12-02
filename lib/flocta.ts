// Server-only Flocta staging API client. Imported only by app/api/flocta/route.ts
// and scripts. The key never leaves the server.
import { TASKS } from "../data/tasks";

export const FLOCTA_SYSTEM =
  "You are a helpful assistant inside a demo. Answer clearly and concisely, in at most 150 words. Plain text only: no markdown, no asterisks, no tables.";
export const FLOCTA_MAX_TOKENS = 500;
export const FLOCTA_TEMPERATURE = 0.2;
export const FLOCTA_TIMEOUT_MS = 25_000;

export interface FloctaResult {
  requestedModel: string;
  servedBy: string;
  model: string;
  routingMode: string;
  fallback: boolean;
  answer: string;
  usage: { promptTokens: number; completionTokens: number; costEur: number };
  latencyMs: number;
  finishReason: string;
}

export class FloctaError extends Error {
  constructor(public kind: "timeout" | "upstream" | "auth" | "rate", public status: number, public retryAfterS?: number) {
    super(kind);
  }
}

export async function callFlocta(taskId: string, model: string): Promise<FloctaResult> {
  const task = TASKS.find((t) => t.id === taskId);
  if (!task) throw new Error("unknown task");
  const key = process.env.FLOCTA_API_KEY;
  if (!key) throw new FloctaError("auth", 401);
  const base = process.env.FLOCTA_BASE_URL ?? "https://api.staging.flocta.ai/openai/v1";
  const t0 = Date.now();
  let res: Response;
  try {
    res = await fetch(`${base}/chat/completions`, {
      method: "POST",
      signal: AbortSignal.timeout(FLOCTA_TIMEOUT_MS),
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${key}`,
        "Idempotency-Key": crypto.randomUUID(),
      },
      body: JSON.stringify({
        model,
        stream: false,
        max_tokens: FLOCTA_MAX_TOKENS,
        temperature: FLOCTA_TEMPERATURE,
        messages: [
          { role: "system", content: FLOCTA_SYSTEM },
          { role: "user", content: task.prompt },
        ],
      }),
    });
  } catch {
    throw new FloctaError("timeout", 504);
  }
  const latencyMs = Date.now() - t0;
  if (res.status === 429) {
    const ra = Number(res.headers.get("retry-after") ?? 20);
    throw new FloctaError("rate", 429, Number.isFinite(ra) ? ra : 20);
  }
  if (res.status === 401 || res.status === 403) throw new FloctaError("auth", res.status);
  if (!res.ok) throw new FloctaError("upstream", 502);
  let j: Record<string, unknown>;
  try { j = await res.json(); } catch { throw new FloctaError("upstream", 502); }
  const choices = (j.choices as { message?: { content?: string }; finish_reason?: string }[]) ?? [];
  const answer = String(choices[0]?.message?.content ?? "").trim();
  if (!answer) throw new FloctaError("upstream", 502);
  const f = (j.flocta ?? {}) as Record<string, unknown>;
  const u = (j.usage ?? {}) as Record<string, unknown>;
  return {
    requestedModel: String(f.requested_model ?? model),
    servedBy: String(f.served_by ?? ""),
    model: String(j.model ?? model),
    routingMode: String(f.routing_mode ?? ""),
    fallback: Boolean(f.fallback ?? false),
    answer: answer.slice(0, 4000),
    usage: {
      promptTokens: Number(u.prompt_tokens ?? 0),
      completionTokens: Number(u.completion_tokens ?? 0),
      costEur: Number(u.cost ?? 0),
    },
    latencyMs,
    finishReason: String(choices[0]?.finish_reason ?? ""),
  };
}
