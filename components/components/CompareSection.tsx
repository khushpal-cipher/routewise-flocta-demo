"use client";
import { useEffect, useRef, useState } from "react";
import ChatPanel, { PanelData } from "./ChatPanel";
import DataBadge from "./DataBadge";
import { RouterRecord } from "@/lib/types";
import { deltaPct, fmtEurExact, fmtInt, fmtMs } from "@/lib/format";

interface AllowModel { id: string; label: string; tier: "economy" | "standard" | "frontier"; eurPer1M?: number }

interface ApiOk {
  ok: true; requestedModel: string; servedBy: string; model: string; routingMode: string;
  fallback: boolean; answer: string;
  usage: { promptTokens: number; completionTokens: number; costEur: number };
  latencyMs: number; finishReason: string;
}
interface ApiErr { error: string; message: string; retryAfterS?: number }

const cacheKey = (taskId: string, model: string) => `flocta:${taskId}:${model}`;

export default function CompareSection({ taskId, taskTitle, taskPrompt, record, allowlist, routerModelId }: {
  taskId: string;
  taskTitle: string;
  taskPrompt: string;
  record: RouterRecord | null;
  allowlist: AllowModel[];
  routerModelId: string | null;
}) {
  const [picked, setPicked] = useState<string>("");
  const [right, setRight] = useState<PanelData>({ title: "Your pick", badge: "live", state: "empty" });
  const [diff, setDiff] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => () => { if (timer.current) clearInterval(timer.current); }, []);

  const startTimer = () => {
    if (timer.current) clearInterval(timer.current);
    const t0 = Date.now();
    timer.current = setInterval(() => {
      setRight((r) => r.state === "loading" ? { ...r, elapsedS: Math.floor((Date.now() - t0) / 1000) } : r);
    }, 500);
  };
  const stopTimer = () => { if (timer.current) { clearInterval(timer.current); timer.current = null; } };

  const toPanel = (r: ApiOk, title: string): PanelData => ({
    title, badge: "live", state: "success",
    answer: r.answer, servedBy: r.servedBy || r.model, requestedModel: r.requestedModel,
    fallback: r.fallback, costEur: r.usage.costEur,
    tokens: r.usage.promptTokens + r.usage.completionTokens, latencyMs: r.latencyMs,
  });

  const applyDiff = (r: ApiOk) => {
    if (!record) { setDiff(null); return; }
    const lCost = record.costEur, rCost = r.usage.costEur;
    const lTok = record.promptTokens + record.completionTokens;
    const rTok = r.usage.promptTokens + r.usage.completionTokens;
    const parts = [
      `cost ${fmtEurExact(lCost)} \u2192 ${fmtEurExact(rCost)} (${deltaPct(lCost, rCost)})`,
      `tokens ${fmtInt(lTok)} \u2192 ${fmtInt(rTok)} (${deltaPct(lTok, rTok)})`,
      `latency ${fmtMs(record.latencyMs)} \u2192 ${fmtMs(r.latencyMs)}`,
      `answer length ${record.answer.length} \u2192 ${r.answer.length} chars`,
    ];
    setDiff("Difference: " + parts.join(" · "));
  };

  const run = async (model: string, force = false) => {
    if (!model) return;
    if (!force) {
      try {
        const hit = localStorage.getItem(cacheKey(taskId, model));
        if (hit) {
          const r = JSON.parse(hit) as ApiOk;
          setRight(toPanel(r, allowlist.find((a) => a.id === model)?.label ?? model));
          applyDiff(r);
          return;
        }
      } catch { /* ignore bad cache */ }
    }
    setRight({ title: allowlist.find((a) => a.id === model)?.label ?? model, badge: "live", state: "loading", elapsedS: 0 });
    setDiff(null);
    startTimer();
    try {
      const res = await fetch("/api/flocta/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ taskId, model }),
      });
      const j = (await res.json()) as ApiOk | ApiErr;
      stopTimer();
      if (res.ok && "ok" in j) {
        try { localStorage.setItem(cacheKey(taskId, model), JSON.stringify(j)); } catch { /* full */ }
        setRight(toPanel(j, allowlist.find((a) => a.id === model)?.label ?? model));
        applyDiff(j);
      } else {
        const err = j as ApiErr;
        setRight({ title: "Your pick", badge: "live", state: "error", errorMsg: err.message ?? "Something went wrong." });
      }
    } catch {
      stopTimer();
      setRight({ title: "Your pick", badge: "live", state: "error", errorMsg: "Network problem. Try again." });
    }
  };

  const left: PanelData = record
    ? {
        title: "Flocta router (auto)", badge: "recorded", badgeDate: record.recordedAt, state: "success",
        answer: record.answer, servedBy: record.servedBy || record.model, requestedModel: record.requestedModel,
        fallback: record.fallback, costEur: record.costEur,
        tokens: record.promptTokens + record.completionTokens, latencyMs: record.latencyMs,
      }
    : { title: "Flocta router (auto)", badge: "recorded", state: "empty" };

  const tiers: ["economy" | "standard" | "frontier", string][] = [["economy", "Economy"], ["standard", "Standard"], ["frontier", "Frontier"]];

  return (
    <div id="compare" className="card p-4 space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="font-semibold text-sm">Try a different model</h2>
        <DataBadge kind="recorded" />
        <DataBadge kind="live" />
        <span className="text-[11px] text-slate-400">Real calls to the Flocta staging API. Small and rate limited.</span>
      </div>
      <div className="text-xs text-slate-500">
        Task: <span className="font-medium text-slate-700">{taskTitle}</span>. The router&apos;s real answer is already in on the left. Pick another model on the right to run the same task live and compare.
      </div>

      {!record && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800 flex flex-wrap items-center gap-2">
          No recorded router answer for this task.
          <button onClick={() => run("flocta/auto", true)} className="rounded-md bg-brand-600 text-white text-xs font-medium px-3 py-1.5 hover:bg-brand-700 min-h-[36px]">
            Run router now
          </button>
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center gap-2">
        <select
          value={picked}
          onChange={(e) => setPicked(e.target.value)}
          className="text-sm border border-slate-300 rounded-lg px-2.5 py-2 bg-white min-h-[44px] flex-1 sm:flex-none"
          aria-label="Pick a model"
        >
          <option value="">Pick a model…</option>
          {tiers.map(([tier, label]) => (
            <optgroup key={tier} label={label}>
              {allowlist.filter((a) => a.tier === tier).map((a) => (
                <option key={a.id} value={a.id} disabled={a.id === routerModelId}>
                  {a.label}{a.id === routerModelId ? " (router picked this)" : ""}{typeof a.eurPer1M === "number" ? ` · ~€${a.eurPer1M}/1M` : ""}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
        <button
          onClick={() => run(picked)}
          disabled={!picked || right.state === "loading"}
          className="rounded-lg bg-brand-600 text-white text-sm font-medium px-4 py-2 hover:bg-brand-700 disabled:opacity-40 disabled:cursor-not-allowed min-h-[44px]"
        >
          {right.state === "loading" ? "Running…" : "Run"}
        </button>
        {right.state === "success" && (
          <button onClick={() => run(picked, true)} className="text-xs text-slate-500 hover:text-slate-800 underline min-h-[44px] px-2">
            Run again (fresh call)
          </button>
        )}
      </div>

      <div className="grid gap-3 md:grid-cols-2 md:items-start">
        <ChatPanel taskPrompt={taskPrompt} data={left} />
        <ChatPanel taskPrompt={taskPrompt} data={right} />
      </div>

      {diff && (
        <div className="rounded-lg bg-slate-50 border border-slate-100 p-2.5 text-[11px] text-slate-600">{diff}</div>
      )}
      <p className="text-[11px] text-slate-400">
        Facts only: cost, tokens, latency and length. Which answer is better is for you to judge by reading both.
      </p>
    </div>
  );
        }
