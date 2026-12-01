"use client";
import { useEffect, useMemo, useState } from "react";
import { Call, Model } from "@/lib/types";
import TierBadge from "./TierBadge";
import VerdictBadge from "./VerdictBadge";
import { fmtEur, fmtTokens } from "@/lib/format";
import { TASK_LABELS } from "@/lib/types";
import { qualityBar, latencyLimit } from "@/lib/router";

/**
 * The heart of the demo: full router pipeline, all candidates with verdicts,
 * and a model switcher that recomputes "what this call would have cost on it".
 * Opens via URL hash: #c-xxxx so it deep-links from any call row.
 */
export default function DecisionDrawer({ calls, models }: { calls: Call[]; models: Model[] }) {
  const [openId, setOpenId] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);

  useEffect(() => {
    const read = () => {
      const h = window.location.hash.replace("#", "");
      setOpenId(h || null);
      setSelected(null);
    };
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, []);

  const byId = useMemo(() => new Map(calls.map((c) => [c.id, c])), [calls]);
  const modelById = useMemo(() => new Map(models.map((m) => [m.id, m])), [models]);
  const call = openId ? byId.get(openId) : undefined;
  useEffect(() => { if (!call) return; const o = document.body.style.overflow; document.body.style.overflow = "hidden"; return () => { document.body.style.overflow = o; }; }, [call]);
  if (!call) return null;

  const chosen = modelById.get(call.chosenModelId)!;
  const bar = qualityBar(call.features.risk);
  const lat = latencyLimit(call.features.risk);
  const effectivePrompt = Math.max(0, call.promptTokens - call.compressedTokensSaved);

  const whatIf = (m: Model) =>
    (effectivePrompt * m.inputPer1M + call.completionTokens * m.outputPer1M) / 1_000_000;

  const sel = selected ? modelById.get(selected)! : chosen;
  const selCand = call.candidates.find((c) => c.modelId === sel.id);

  const close = () => { window.location.hash = ""; };

  const pipeline = [
    { name: "Cache", detail: call.cacheHit ? "Hit. Served from cache, cost ~\u20AC0." : "Miss. Continue." },
    { name: "Compress", detail: call.compressedTokensSaved > 0 ? `Saved ${fmtTokens(call.compressedTokensSaved)} input tokens.` : "Prompt short enough, skipped." },
    { name: "Read", detail: `${TASK_LABELS[call.taskType]}, complexity ${call.features.complexity}/5, ${call.features.risk} risk${call.features.needsJson ? ", JSON output" : ""}.` },
    { name: "Filter", detail: `Quality bar ${bar}, latency limit ${lat} ms, EU-only.` },
    { name: "Pick", detail: `${chosen.name}: cheapest model above the bar.` },
  ];

  return (
    <div className="fixed inset-0 z-50 !mt-0" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-slate-900/30" onClick={close} />
      <div className="absolute right-0 top-0 h-[100dvh] w-full sm:w-[26rem] bg-white shadow-xl overflow-y-auto">
        <div className="sticky top-0 bg-white z-10 p-4 border-b border-slate-200 flex items-start justify-between">
          <div>
            <div className="label-xs">Router decision</div>
            <div className="font-semibold">{TASK_LABELS[call.taskType]}</div>
            <div className="text-xs text-slate-400">{new Date(call.ts).toUTCString().slice(5, 22)} UTC &middot; {call.id}</div>
          </div>
          <button onClick={close} className="text-slate-500 hover:text-slate-700 text-2xl leading-none w-11 h-11 -mt-2 -mr-2 flex items-center justify-center" aria-label="Close">&times;</button>
        </div>

        <div className="p-4 space-y-5">
          <section>
            <div className="label-xs mb-2">Pipeline</div>
            <ol className="space-y-1.5">
              {pipeline.map((p, i) => (
                <li key={p.name} className="flex gap-2 text-sm">
                  <span className="mt-0.5 w-5 h-5 shrink-0 rounded-full bg-slate-100 text-slate-500 text-[11px] flex items-center justify-center">{i + 1}</span>
                  <div><span className="font-medium">{p.name}.</span> <span className="text-slate-600">{p.detail}</span></div>
                </li>
              ))}
            </ol>
          </section>

          <section className="grid grid-cols-3 gap-2 text-center">
            <div className="card p-2"><div className="label-xs">Cost</div><div className="font-semibold text-sm">{fmtEur(call.cost, 4)}</div></div>
            <div className="card p-2"><div className="label-xs">No router</div><div className="font-semibold text-sm">{fmtEur(call.baselineCost, 4)}</div></div>
            <div className="card p-2"><div className="label-xs">Cheaper</div><div className="font-semibold text-sm text-brand-600">{call.savingsPct.toFixed(0)}%</div></div>
          </section>

          <section>
            <div className="label-xs mb-2">Candidates &middot; tap a model to compare</div>
            <div className="space-y-1.5">
              {call.candidates.map((c) => {
                const m = modelById.get(c.modelId)!;
                const active = sel.id === c.modelId;
                return (
                  <button
                    key={c.modelId}
                    onClick={() => setSelected(active && c.verdict !== "chosen" ? null : c.modelId)}
                    className={`w-full text-left border rounded-lg p-3 sm:p-2.5 transition ${active ? "border-brand-600 ring-1 ring-brand-600" : "border-slate-200 hover:border-slate-300"}`}
                  >
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className="font-medium text-sm">{m.name}</span>
                      <TierBadge tier={m.tier} />
                      <span className="ml-auto text-xs text-slate-500">{fmtEur(whatIf(m), 4)}</span>
                      <VerdictBadge verdict={c.verdict} />
                    </div>
                    {(active || c.verdict === "chosen") && (
                      <p className="mt-1.5 text-xs text-slate-600">{c.reason}</p>
                    )}
                  </button>
                );
              })}
            </div>
          </section>

          {selected && sel.id !== chosen.id && selCand && (
            <section className="card p-3 bg-slate-50">
              <div className="label-xs mb-1">If routed to {sel.name}</div>
              <p className="text-sm text-slate-700">
                This call would have cost <b>{fmtEur(whatIf(sel), 4)}</b>
                {whatIf(sel) > call.cost
                  ? <> instead of {fmtEur(call.cost, 4)} (<b>{(whatIf(sel) / Math.max(call.cost, 1e-9)).toFixed(1)}&times;</b>).</>
                  : <> instead of {fmtEur(call.cost, 4)}.</>}
              </p>
              <p className="text-sm text-slate-700 mt-1"><VerdictBadge verdict={selCand.verdict} /> <span className="align-middle">{selCand.reason}</span></p>
            </section>
          )}

          <section>
            <div className="label-xs mb-2">Savings breakdown</div>
            <div className="text-sm space-y-1">
              <div className="flex justify-between"><span className="text-slate-600">Routing</span><span>{fmtEur(call.savingsBreakdown.routing, 4)}</span></div>
              <div className="flex justify-between"><span className="text-slate-600">Caching</span><span>{fmtEur(call.savingsBreakdown.caching, 4)}</span></div>
              <div className="flex justify-between"><span className="text-slate-600">Compression</span><span>{fmtEur(call.savingsBreakdown.compression, 4)}</span></div>
              <div className="flex justify-between border-t border-slate-100 pt-1 font-medium"><span>Total saved</span><span className="text-brand-600">{fmtEur(call.baselineCost - call.cost, 4)}</span></div>
            </div>
          </section>

          <p className="text-[11px] text-slate-400">
            Tokens: {fmtTokens(call.promptTokens)} in / {fmtTokens(call.completionTokens)} out. Quality scores are simulated; in a real system they come from evals.
          </p>
        </div>
      </div>
    </div>
  );
}
