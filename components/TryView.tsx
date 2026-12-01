"use client";
import { useEffect, useRef, useState } from "react";
import { Model, TASK_LABELS, Verdict } from "@/lib/types";
import { classify, compress, Reading, Difficulty } from "@/lib/classify";
import { routeCall, qualityBar, latencyLimit } from "@/lib/router";
import { priceCall } from "@/lib/pricing";
import { fmtEur } from "@/lib/format";
import TierBadge from "./TierBadge";
import VerdictBadge from "./VerdictBadge";

const EXAMPLES: { label: string; text: string }[] = [
  { label: "Easy: simple question", text: "What is the capital of France, and what is it known for?" },
  { label: "Easy: sentiment", text: "Classify the sentiment of this review as positive, negative or neutral: 'The delivery was late but the support team fixed it fast.'" },
  { label: "Medium: summarize", text: "Summarize in 3 bullet points: Our team shipped the new billing page on Monday. Two customers reported a rounding error on invoices. We patched it on Tuesday and added a test. Next week we will migrate the old invoices." },
  { label: "Hard: legal clause", text: "Check this contract clause for risk: 'The supplier's liability is unlimited for any indirect damages, and the customer may not terminate within 5 years.' Explain the main risks step by step." },
  { label: "Hard: analysis", text: "Analyze the trade-offs of routing AI requests to small cheap models versus always using one strong model. Compare cost, quality and risk, and give a recommendation." },
];

interface Answer { text?: string; label?: string; ms?: number; error?: string; fellBack?: string[]; cached?: boolean }
interface Result {
  text: string; reading: Reading; saved: number; cacheHit: boolean;
  chosen: Model; candidates: ReturnType<typeof routeCall>["candidates"];
  cost: number; baseline: number; savingsPct: number; promptEff: number;
}

const eur5 = (n: number) => "\u20AC" + n.toFixed(5);
interface Recent { t: string; task: string; diff: string; sim: string; real: string; cost: number }
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export default function TryView({ models }: { models: Model[] }) {
  const [text, setText] = useState("");
  const [shown, setShown] = useState(0);
  const [res, setRes] = useState<Result | null>(null);
  const [ans, setAns] = useState<Answer | null>(null);
  const [busy, setBusy] = useState(false);
  const [recent, setRecent] = useState<Recent[]>([]);
  useEffect(() => { try { setRecent(JSON.parse(localStorage.getItem("rw-recent") || "[]")); } catch {} }, []);
  const remember = (r: Result, a: Answer) => {
    const item: Recent = { t: new Date().toLocaleTimeString(), task: r.text.slice(0, 60), diff: r.reading.difficulty, sim: r.chosen.name, real: a.label || "no answer", cost: r.cost };
    if (a.text) {
      try {
        const rec = {
          id: "real-" + Date.now(), ts: new Date().toISOString(), text: r.text, diff: r.reading.difficulty, task: TASK_LABELS[r.reading.taskType],
          sim: r.chosen.name, tier: r.chosen.tier, cost: r.cost, baseline: r.baseline, pct: r.savingsPct,
          label: a.label, answer: a.text, ms: a.ms, fell: a.fellBack, cached: !!a.cached,
          steps: buildSteps(r), cands: r.candidates.map((c) => ({ name: byId.get(c.modelId)?.name ?? c.modelId, v: c.verdict, reason: c.reason, cost: c.estCost })),
        };
        const old = JSON.parse(localStorage.getItem("rw-real") || "[]");
        localStorage.setItem("rw-real", JSON.stringify([rec, ...old].slice(0, 10)));
      } catch {}
    }
    setRecent((old) => { const n = [item, ...old].slice(0, 10); try { localStorage.setItem("rw-recent", JSON.stringify(n)); } catch {} return n; });
  };
  const cache = useRef(new Map<string, Answer>());
  const byId = new Map(models.map((m) => [m.id, m]));

  async function run(input: string) {
    const raw = input.trim();
    if (raw.length < 3 || busy) return;
    setBusy(true); setShown(0); setRes(null); setAns(null);
    const c = compress(raw);
    const key = c.text.toLowerCase();
    const cacheHit = cache.current.has(key);
    const reading = classify(c.text);
    const promptEff = Math.max(1, reading.promptTokens);
    const { chosen, candidates } = routeCall(
      { taskType: reading.taskType, features: reading.features, effectivePromptTokens: promptEff, completionTokens: reading.completionTokens }, models);
    const p = priceCall({ promptTokens: promptEff + c.saved, completionTokens: reading.completionTokens, compressedTokensSaved: c.saved, cacheHit, chosenModelId: chosen.id }, models);
    const r: Result = { text: c.text, reading, saved: c.saved, cacheHit, chosen, candidates, cost: p.cost, baseline: p.baselineCost, savingsPct: p.savingsPct, promptEff };
    setRes(r);
    for (let i = 1; i <= 7; i++) { setShown(i); await wait(380); }
    if (cacheHit) { const ca = { ...cache.current.get(key)!, cached: true }; setAns(ca); remember(r, ca); setBusy(false); return; }
    try {
      const resp = await fetch("/api/try/", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ prompt: c.text, difficulty: reading.difficulty }) });
      const j = await resp.json();
      const a: Answer = resp.ok ? j : { error: j.error || "Something went wrong." };
      if (resp.ok) cache.current.set(key, a);
      setAns(a); remember(r, a);
    } catch { setAns({ error: "Could not reach the server." }); }
    setBusy(false);
  }

  const diffColor: Record<Difficulty, string> = { easy: "text-emerald-700 bg-emerald-50 border-emerald-200", medium: "text-sky-700 bg-sky-50 border-sky-200", hard: "text-violet-700 bg-violet-50 border-violet-200" };
  const buildSteps = (res: Result) => [
    { n: "Cache", d: res.cacheHit ? "Hit. You asked this before in this session, so the saved answer is reused. Cost about EUR 0." : "Miss. Never seen in this session. Continue." },
    { n: "Compress", d: res.saved > 0 ? `Removed filler words and extra spaces, saved ${res.saved} input tokens.` : "Prompt short enough, nothing to remove." },
    { n: "Read", d: `${TASK_LABELS[res.reading.taskType]}, complexity ${res.reading.features.complexity}/5, ${res.reading.features.risk === "med" ? "medium" : res.reading.features.risk} risk. Difficulty: ${res.reading.difficulty.toUpperCase()}. ${res.reading.why.join(" ")}` },
    { n: "Quality bar", d: `${res.reading.features.risk === "med" ? "Medium" : res.reading.features.risk === "high" ? "High" : "Low"} risk needs quality ${qualityBar(res.reading.features.risk)} or more.` },
    { n: "Filter", d: `Drop models under ${qualityBar(res.reading.features.risk)} quality, over ${latencyLimit(res.reading.features.risk)} ms, or not EU-hosted: ${res.candidates.filter((c) => c.verdict === "too_weak" || c.verdict === "too_slow" || c.verdict === "policy").length} dropped.` },
    { n: "Pick", d: `${res.chosen.name} (${res.chosen.tier}): the cheapest model that is left.` },
    { n: "Explain", d: "Every other model gets a reason below." },
  ];
  const steps = res ? buildSteps(res) : [];

  return (
    <div className="space-y-4">
      <div className="card p-4 space-y-3">
        <label className="label-xs" htmlFor="task">Your task</label>
        <textarea id="task" value={text} onChange={(e) => setText(e.target.value)} maxLength={700} rows={5}
          placeholder="Type a task, for example: Summarize this paragraph..." className="w-full border border-slate-200 rounded-lg p-2 text-base sm:text-sm" />
        <div className="flex flex-wrap gap-2">
          {EXAMPLES.map((e) => (
            <button key={e.label} onClick={() => { setText(e.text); }} className="px-3 py-2.5 sm:py-1.5 text-xs font-medium rounded-full border border-slate-200 bg-white hover:bg-slate-50">{e.label}</button>
          ))}
        </div>
        <div className="flex items-center gap-3">
          <button onClick={() => run(text)} disabled={busy || text.trim().length < 3}
            className="px-5 py-3 sm:py-2 text-sm font-medium rounded-lg bg-brand-600 text-white disabled:opacity-50">{busy ? "Routing..." : "Route this task"}</button>
          <span className="text-xs text-slate-400">{text.length}/700. Free demo with daily limits. Do not enter private data.</span>
        </div>
      </div>

      {recent.length > 0 && (
        <div className="card p-4">
          <div className="label-xs mb-2">Your recent tries (saved in this browser only)</div>
          <ul className="space-y-1 text-sm">
            {recent.map((x, i) => (
              <li key={i} className="flex flex-wrap gap-x-2"><span className="text-slate-400">{x.t}</span><span className="truncate max-w-xs">{x.task}</span><span className="uppercase text-xs border rounded px-1">{x.diff}</span><span className="text-slate-500">table: {x.sim}</span><span className="text-slate-500">real: {x.real}</span><span className="text-slate-500">{eur5(x.cost)}</span></li>
            ))}
          </ul>
        </div>
      )}

      {res && (
        <div className="card p-4">
          <div className="label-xs mb-2">Router steps</div>
          <ol className="space-y-2">
            {steps.map((s, i) => i < shown && (
              <li key={s.n} className="flex gap-3 text-sm">
                <span className="mt-0.5 w-5 h-5 shrink-0 rounded-full bg-slate-100 text-[11px] flex items-center justify-center">{i + 1}</span>
                <span><b>{s.n}.</b> {s.d}</span>
              </li>
            ))}
          </ol>
        </div>
      )}

      {res && shown >= 7 && (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 [&>*:last-child]:col-span-2 sm:[&>*:last-child]:col-span-1">
            <div className="card p-4"><div className="label-xs">Difficulty</div><div className={`mt-1 inline-block text-sm font-semibold border rounded px-2 py-0.5 ${diffColor[res.reading.difficulty]}`}>{res.reading.difficulty.toUpperCase()}</div></div>
            <div className="card p-4"><div className="label-xs">Router would pick (demo table, simulated)</div><div className="mt-1 text-sm font-semibold">{res.chosen.name}</div><div className="mt-1"><TierBadge tier={res.chosen.tier} /></div></div>
            <div className="card p-4 border-emerald-300 bg-emerald-50"><div className="label-xs text-emerald-700">Answered by (REAL)</div><div className="mt-1 text-sm font-semibold">{!ans ? "Asking..." : ans.label ?? "No answer"}</div></div>
            <div className="card p-4"><div className="label-xs">Cost vs no router</div><div className="mt-1 text-sm font-semibold">{eur5(res.cost)} vs {eur5(res.baseline)}</div></div>
            <div className="card p-4"><div className="label-xs">Cheaper modelled</div><div className="mt-1 text-2xl font-semibold text-brand-600">{res.savingsPct.toFixed(1)}%</div></div>
          </div>

          <div className="card p-4">
            <div className="label-xs mb-2">Answer</div>
            {!ans && <div className="text-sm text-slate-500">Asking a real model...</div>}
            {ans?.error && <div className="text-sm text-amber-700">{ans.error}</div>}
            {ans?.text && (
              <>
                <div className="inline-block text-[11px] font-medium border rounded px-1.5 py-0.5 bg-emerald-50 text-emerald-700 border-emerald-200 mb-2">
                  REAL answer from {ans.label}{ans.ms ? ` in ${(ans.ms / 1000).toFixed(1)} s` : ""}{ans.cached ? " (reused from cache)" : ""}
                </div>
                <p className="text-sm whitespace-pre-wrap">{ans.text}</p>
                {ans.fellBack && <p className="text-xs text-amber-600 mt-2">{ans.fellBack.map((f) => f.split(" / ")[0]).join(" and ")} failed, fell back to {(ans.label ?? "").split(" / ")[0]}.</p>}
              </>
            )}
            <p className="text-xs text-slate-400 mt-3">
              The router table above is simulated (made-up prices and scores). The real answer comes from a free model in the same difficulty class:
              easy goes to a small model, medium to a mid model, hard to the strongest free one. These are different models than the table shows. Keys stay on the server.
            </p>
          </div>

          <div className="card p-4">
            <div className="label-xs mb-2">Why the other models lost</div>
            <ul className="space-y-2">
              {res.candidates.map((c) => (
                <li key={c.modelId} className="flex gap-2 text-sm items-start">
                  <span className="shrink-0 mt-0.5"><VerdictBadge verdict={c.verdict as Verdict} /></span>
                  <span><b>{byId.get(c.modelId)?.name}</b> {eur5(c.estCost)} · quality {c.quality}. <span className="text-slate-500">{c.reason}</span></span>
                </li>
              ))}
            </ul>
            <p className="text-xs text-slate-400 mt-3">The reader of your text is a simple keyword and length rule, so unusual tasks can be misread. A real router would use a trained classifier.</p>
          </div>
        </>
      )}
    </div>
  );
}
