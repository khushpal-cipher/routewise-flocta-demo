"use client";
import { useEffect, useState } from "react";

interface Rec {
  id: string; ts: string; text: string; diff: string; task: string; sim: string; tier: string; cost: number; baseline: number; pct: number;
  label?: string; answer: string; ms?: number; fell?: string[]; cached: boolean;
  steps: { n: string; d: string }[]; cands: { name: string; v: string; reason: string; cost: number }[];
}
const eur = (n: number) => "\u20AC" + n.toFixed(5);

export default function RealActivity() {
  const [recs, setRecs] = useState<Rec[]>([]);
  const [open, setOpen] = useState<Rec | null>(null);
  useEffect(() => { try { setRecs(JSON.parse(localStorage.getItem("rw-real") || "[]")); } catch {} }, []);
  if (recs.length === 0) return null;
  return (
    <>
      <ul className="divide-y divide-slate-100 border-b border-emerald-200 mb-1">
        {recs.map((c) => (
          <li key={c.id}>
            <button onClick={() => setOpen(c)} className="w-full min-w-0 text-left py-3 sm:py-2 flex items-center gap-2 hover:bg-slate-50 -mx-2 px-2 rounded">
              <span className="w-1.5 h-1.5 rounded-full shrink-0 bg-emerald-500" />
              <div className="min-w-0">
                <div className="text-sm truncate"><span className="text-[10px] font-semibold border rounded px-1 py-0.5 mr-1 bg-emerald-50 text-emerald-700 border-emerald-200">REAL</span>{c.task} &middot; {c.label}</div>
                <div className="text-[11px] text-slate-400 truncate">{new Date(c.ts).toLocaleTimeString()} &middot; {c.diff.toUpperCase()} &middot; your browser only</div>
              </div>
              <span className="ml-auto text-xs text-slate-600 shrink-0">{eur(c.cost)}</span>
            </button>
          </li>
        ))}
      </ul>
      {open && (
        <div className="fixed inset-0 z-50 !mt-0" role="dialog" aria-modal="true">
          <div className="absolute inset-0 bg-slate-900/30" onClick={() => setOpen(null)} />
          <div className="absolute right-0 top-0 h-[100dvh] w-full sm:w-[26rem] bg-white shadow-xl overflow-y-auto">
            <div className="sticky top-0 bg-white z-10 p-4 border-b border-slate-200 flex items-start justify-between">
              <div>
                <div className="label-xs">Router decision (your real try)</div>
                <div className="font-semibold">{open.task} &middot; {open.diff.toUpperCase()}</div>
                <div className="text-xs text-slate-400">{new Date(open.ts).toLocaleString()}</div>
              </div>
              <button onClick={() => setOpen(null)} className="text-slate-500 hover:text-slate-700 text-2xl leading-none w-11 h-11 -mt-2 -mr-2 flex items-center justify-center" aria-label="Close">&times;</button>
            </div>
            <div className="p-4 space-y-5">
              <section>
                <div className="label-xs mb-1">Your task</div>
                <p className="text-sm text-slate-700">{open.text}</p>
              </section>
              <section className="card p-3 border-emerald-300 bg-emerald-50">
                <div className="label-xs text-emerald-700 mb-1">Answered by (REAL): {open.label}{open.ms ? ` in ${(open.ms / 1000).toFixed(1)} s` : ""}</div>
                <p className="text-sm whitespace-pre-wrap">{open.answer}</p>
                {open.fell && <p className="text-xs text-amber-600 mt-2">{open.fell.map((f) => f.split(" / ")[0]).join(" and ")} failed, fell back to {(open.label ?? "").split(" / ")[0]}.</p>}
              </section>
              <section>
                <div className="label-xs mb-2">Pipeline</div>
                <ol className="space-y-1.5">
                  {open.steps.map((p, i) => (
                    <li key={p.n} className="flex gap-2 text-sm">
                      <span className="mt-0.5 w-5 h-5 shrink-0 rounded-full bg-slate-100 text-slate-500 text-[11px] flex items-center justify-center">{i + 1}</span>
                      <div><span className="font-medium">{p.n}.</span> <span className="text-slate-600">{p.d}</span></div>
                    </li>
                  ))}
                </ol>
              </section>
              <section className="grid grid-cols-3 gap-2 text-center">
                <div className="card p-2"><div className="label-xs">Cost</div><div className="font-semibold text-sm">{eur(open.cost)}</div></div>
                <div className="card p-2"><div className="label-xs">No router</div><div className="font-semibold text-sm">{eur(open.baseline)}</div></div>
                <div className="card p-2"><div className="label-xs">Cheaper</div><div className="font-semibold text-sm text-brand-600">{open.pct.toFixed(0)}%</div></div>
              </section>
              <section>
                <div className="label-xs mb-2">Router would pick (demo table, simulated): {open.sim}</div>
                <ul className="space-y-1.5 text-sm">
                  {open.cands.map((c) => (
                    <li key={c.name}><b>{c.name}</b> {eur(c.cost)} <span className="text-slate-400">[{c.v.replace("_", " ")}]</span> <span className="text-slate-500">{c.reason}</span></li>
                  ))}
                </ul>
              </section>
              <p className="text-[11px] text-slate-400">The table and prices are simulated. The answer above is real, from a free model. Saved in this browser only.</p>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
