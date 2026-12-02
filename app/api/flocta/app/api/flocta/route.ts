import { NextRequest, NextResponse } from "next/server";
import allowlistJson from "@/data/model-allowlist.json";
import { TASKS } from "@/data/tasks";
import { callFlocta, FloctaError } from "@/lib/flocta";
import { allow } from "@/lib/limits";

export const runtime = "nodejs";
export const maxDuration = 30;

// The browser sends only a task id and a model id. The prompt is looked up
// server-side, so the key can never be used as a free chatbot.
const ALLOWED = new Set((allowlistJson as { models: { id: string }[] }).models.map((m) => m.id));
const TASK_IDS = new Set(TASKS.map((t) => t.id));

export async function POST(req: NextRequest) {
  let body: { taskId?: unknown; model?: unknown };
  try { body = await req.json(); } catch {
    return NextResponse.json({ error: "bad_request", message: "Pick a model first." }, { status: 400 });
  }
  const taskId = typeof body.taskId === "string" ? body.taskId : "";
  const model = typeof body.model === "string" ? body.model : "";
  if (!taskId || !model) return NextResponse.json({ error: "bad_request", message: "Pick a model first." }, { status: 400 });
  if (!TASK_IDS.has(taskId)) return NextResponse.json({ error: "task_not_found", message: "Task not found." }, { status: 404 });
  const isRouterRun = model === "flocta/auto";
  if (!isRouterRun && !ALLOWED.has(model))
    return NextResponse.json({ error: "model_not_allowed", message: "That model is not in this demo." }, { status: 403 });

  if (process.env.FLOCTA_ENABLED === "false")
    return NextResponse.json({ error: "disabled", message: "Live calls are paused." }, { status: 503 });

  const ip = (req.headers.get("x-forwarded-for") ?? "unknown").split(",")[0].trim();
  const gate = allow(ip);
  if (!gate.ok) {
    const status = gate.message === "paused" ? 503 : 429;
    return NextResponse.json(
      { error: status === 503 ? "disabled" : "rate_limited", message: gate.message, retryAfterS: gate.retryAfterS },
      { status });
  }

  try {
    const r = await callFlocta(taskId, model);
    // log line: taskId, model, latency, cost only - never the key or the answer
    console.log(`flocta task=${taskId} model=${model} served=${r.servedBy} ms=${r.latencyMs} eur=${r.usage.costEur}`);
    return NextResponse.json({ ok: true, ...r });
  } catch (e) {
    if (e instanceof FloctaError) {
      if (e.kind === "timeout")
        return NextResponse.json({ error: "timeout", message: "This model took too long. Try again or pick another." }, { status: 504 });
      if (e.kind === "rate")
        return NextResponse.json({ error: "rate_limited", message: "Flocta is busy. Try again shortly.", retryAfterS: e.retryAfterS ?? 20 }, { status: 429 });
      if (e.kind === "auth")
        return NextResponse.json({ error: "upstream_error", message: "The demo key was refused. Please tell the demo owner." }, { status: 502 });
    }
    return NextResponse.json({ error: "upstream_error", message: "Flocta staging had a problem. Try again." }, { status: 502 });
  }
}
