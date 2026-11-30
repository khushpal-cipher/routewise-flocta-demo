"use client";
import { useState } from "react";
import { Model, Tier } from "@/lib/types";
import TierBadge from "./TierBadge";
import { fmtEur, fmtTokens } from "@/lib/format";

type Row = { model: Model; calls: number; tokens: number; spend: number };

export default function ModelsTabs({ byTier }: { byTier: Record<Tier, Row[]> }) {
  const [tab, setTab] = useState<Tier>("economy");
  const tabs: Tier[] = ["economy", "standard", "frontier"];
  return (
    <div>
      <div className="flex gap-1 border-b border-slate-200 mb-2">
        {tabs.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-3 py-1.5 text-xs font-medium capitalize rounded-t border-b-2 -mb-px ${
              tab === t ? "border-brand-600 text-slate-900" : "border-transparent text-slate-500 hover:text-slate-700"
            }`}
          >
            {t}
          </button>
        ))}
      </div>
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left label-xs border-b border-slate-100">
            <th className="py-1.5 font-medium">Model</th>
            <th className="py-1.5 font-medium text-right">Calls</th>
            <th className="py-1.5 font-medium text-right hidden sm:table-cell">Tokens</th>
            <th className="py-1.5 font-medium text-right">Spend</th>
          </tr>
        </thead>
        <tbody>
          {byTier[tab].map((r) => (
            <tr key={r.model.id} className="border-b border-slate-50">
              <td className="py-2">
                <div className="font-medium text-slate-800">{r.model.name}</div>
                <div className="text-[11px] text-slate-400 capitalize">{r.model.provider} &middot; {r.model.latencyMs} ms</div>
              </td>
              <td className="py-2 text-right text-slate-600">{r.calls.toLocaleString()}</td>
              <td className="py-2 text-right text-slate-600 hidden sm:table-cell">{fmtTokens(r.tokens)}</td>
              <td className="py-2 text-right text-slate-800">{fmtEur(r.spend)}</td>
            </tr>
          ))}
          {byTier[tab].length === 0 && (
            <tr><td colSpan={4} className="py-4 text-center text-xs text-slate-400">No calls in this tier.</td></tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
