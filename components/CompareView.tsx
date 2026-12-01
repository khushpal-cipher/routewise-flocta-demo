"use client";
import { useState } from "react";
import { CartesianGrid, ReferenceDot, ReferenceLine, ResponsiveContainer, Scatter, ScatterChart, Tooltip, XAxis, YAxis, ZAxis } from "recharts";
import { Model, TASK_LABELS, TaskType } from "@/lib/types";
import TierBadge from "./TierBadge";
import VerdictBadge from "./VerdictBadge";
import { routeCall, qualityBar } from "@/lib/router";
import { calls } from "@/lib/data";
import { fmtEur } from "@/lib/format";

const TASKS = Object.keys(TASK_LABELS) as TaskType[];
const P = 2000, Q = 400; // canonical sample call

type Risk = "low" | "med" | "high";
const RISKS: { id: Risk; label: string; bar: number }[] = [
  { id: "low", label: "Low", bar: 70 },
  { id: "med", label: "Medium", bar: 80 },
  { id: "high", label: "High", bar: 90 },
];

export default function CompareView({ models }: { models: Model[] }) {
  const [task, setTask] = useState<TaskType>("summarization");
  const [risk, setRisk] = useState<Risk>("med");
  const { chosen, candidates } = routeCall(
    { taskType: task, features: { complexity: 3, risk, needsJson: false }, effectivePromptTokens: P, completionTokens: Q },
    models
  );
  const candById = new Map(candidates.map((c) => [c.modelId, c]));
  const bar = qualityBar(risk);
  const usageCounts = new Map<string, number>();
  for (const c of calls) usageCounts.set(c.chosenModelId, (usageCounts.get(c.chosenModelId) ?? 0) + 1);
  const blended = (m: Model) => (P * m.inputPer1M + Q * m.outputPer1M) / 1_000_000;
  const scatter = models.map((m) => ({
    name: m.name, cost: blended(m), quality: m.quality[task], tier: m.tier,
    fill: m.id === chosen.id ? "#16a34a" : m.tier === "frontier" ? "#8b5cf6" : m.tier === "standard" ? "#0ea5e9" : "#10b981",
  }));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-1.5">
        {TASKS.map((t) => (
          <button
            key={t}
            onClick={() => setTask(t)}
            className={`px-3 py-2 sm:py-1.5 text-xs font-medium rounded-full border ${
              task === t ? "bg-brand-600 text-white border-brand-600" : "bg-white text-slate-600 border-slate-200 hover:border-slate-300"
            }`}
          >
            {TASK_LABELS[t]}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-[11px] text-slate-400 mr-1">Risk:</span>
        {RISKS.map((r) => (
          <button
            key={r.id}
            onClick={() => setRisk(r.id)}
            className={`px-3 py-2 sm:py-1.5 text-xs font-medium rounded-full border ${
              risk === r.id ? "bg-amber-500 text-white border-amber-500" : "bg-white text-slate-600 border-slate-200 hover:border-slate-300"
            }`}
          >
            {r.label} &middot; bar {r.bar}
          </button>
        ))}
      </div>

      <div className="grid lg:grid-cols-2 gap-4 items-start">
        <div className="card p-4">
          <div className="label-xs mb-2">Cost vs quality &middot; {TASK_LABELS[task]}</div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart margin={{ top: 10, right: 12, left: -14, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis type="number" dataKey="cost" name="cost" tick={{ fontSize: 11, fill: "#94a3b8" }}
                  tickFormatter={(v: number) => "\u20AC" + v.toFixed(4)} />
                <YAxis type="number" dataKey="quality" name="quality" domain={[40, 100]} tick={{ fontSize: 11, fill: "#94a3b8" }} />
                <ZAxis range={[90, 90]} />
                <Tooltip cursor={{ strokeDasharray: "3 3" }}
                  formatter={(v: number, name: string) => (name === "cost" ? fmtEur(v, 4) : v)} />
                <ReferenceLine y={bar} stroke="#f59e0b" strokeDasharray="4 4"
                  label={{ value: `bar ${bar}`, fontSize: 10, fill: "#f59e0b" }} />
                <Scatter isAnimationActive={false} data={scatter} dataKey="quality" />
              </ScatterChart>
            </ResponsiveContainer>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">Green dot is what the router picked. Amber line is the quality bar for a {RISKS.find((r) => r.id === risk)!.label.toLowerCase()}-risk call.</p>
        </div>

        <div className="card p-4">
          <div className="label-xs mb-2">All models, side by side</div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left label-xs border-b border-slate-100">
                  <th className="py-1.5 font-medium">Model</th>
                  <th className="py-1.5 font-medium text-right">Cost</th>
                  <th className="py-1.5 font-medium text-right">Quality</th>
                  <th className="py-1.5 font-medium text-right hidden sm:table-cell">Latency</th>
                  <th className="py-1.5 font-medium text-right">Verdict</th>
                </tr>
              </thead>
              <tbody>
                {models.slice().sort((a, b) => blended(a) - blended(b)).map((m) => {
                  const c = candById.get(m.id)!;
                  return (
                    <tr key={m.id} className={`border-b border-slate-50 ${m.id === chosen.id ? "bg-emerald-50/50" : ""}`}>
                      <td className="py-2">
                        <div className="font-medium text-slate-800 flex flex-wrap items-center gap-x-1.5">{m.name} <TierBadge tier={m.tier} /></div>
                        <div className="text-[11px] text-slate-400 capitalize">{m.provider}</div>
                        {(usageCounts.get(m.id) ?? 0) === 0 && (
                          <div className="hidden sm:block text-[10px] text-amber-600 mt-0.5">Not chosen this month &middot; cheaper models passed the bar</div>
                        )}
                      </td>
                      <td className="py-2 text-right text-slate-600">{fmtEur(blended(m), 4)}</td>
                      <td className="py-2 text-right text-slate-600">{m.quality[task]}</td>
                      <td className="py-2 text-right text-slate-600 hidden sm:table-cell">{m.latencyMs} ms</td>
                      <td className="py-2 text-right"><VerdictBadge verdict={c.verdict} /></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="card p-4">
        <div className="label-xs mb-2">Why the others lose on {TASK_LABELS[task]}</div>
        <ul className="space-y-1.5">
          {candidates.filter((c) => c.verdict !== "chosen").map((c) => {
            const m = models.find((x) => x.id === c.modelId)!;
            return (
              <li key={c.modelId} className="flex flex-col sm:flex-row items-start gap-1 sm:gap-2 text-sm">
                <VerdictBadge verdict={c.verdict} />
                <span><b>{m.name}.</b> <span className="text-slate-600">{c.reason}</span></span>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
