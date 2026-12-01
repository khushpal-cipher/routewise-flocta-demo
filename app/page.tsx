import Link from "next/link";
import StatCard from "@/components/StatCard";
import SpendChart from "@/components/SpendChart";
import ProviderDonut from "@/components/ProviderDonut";
import ModelsTabs from "@/components/ModelsTabs";
import RealActivity from "@/components/RealActivity";
import TierBadge from "@/components/TierBadge";
import { calls, daily, fmtEur, fmtInt, fmtTokens, latestCalls, modelById, modelUsage, overviewStats, providerCounts } from "@/lib/data";
import { TASK_LABELS } from "@/lib/types";

export default function Overview() {
  const s = overviewStats();
  const byTier = { economy: modelUsage("economy"), standard: modelUsage("standard"), frontier: modelUsage("frontier") };
  const live = latestCalls(10);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard label="Spend (Nov)" value={fmtEur(s.spend)} sub={`${fmtInt(s.tokens)} tokens`} />
        <StatCard label="Savings" value={fmtEur(s.baseline - s.spend)} sub={`${s.savingsPct.toFixed(1)}% cheaper modelled`} green />
        <StatCard label="Blended price / 1M tokens" value={fmtEur(s.blendedPer1M, 3)} sub="across all routed calls" />
        <StatCard label="Total tokens" value={fmtTokens(s.tokens)} sub={`${fmtInt(calls.length)} calls`} />
      </div>

      <div className="grid lg:grid-cols-3 gap-4">
        <div className="card p-4 lg:col-span-2">
          <div className="label-xs mb-2">Measured vs Without-router spend</div>
          <SpendChart daily={daily} />
        </div>
        <div className="card p-4">
          <div className="label-xs mb-2">Calls by provider</div>
          <ProviderDonut data={providerCounts()} />
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-4 items-start">
        <div className="card p-4 lg:col-span-2">
          <div className="label-xs mb-2">Most-used models</div>
          <ModelsTabs byTier={byTier} />
        </div>
        <div className="card p-4">
          <div className="label-xs mb-2">Live activity</div>
          <RealActivity />
          <ul className="divide-y divide-slate-100">
            {live.map((c) => {
              const m = modelById.get(c.chosenModelId)!;
              return (
                <li key={c.id}>
                  <Link href={`/sessions/${c.sessionId}/#${c.id}`} className="py-2 flex items-center gap-2 hover:bg-slate-50 -mx-2 px-2 rounded">
                    <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${c.cacheHit ? "bg-sky-400" : "bg-brand-600"}`} />
                    <div className="min-w-0">
                      <div className="text-sm truncate">{TASK_LABELS[c.taskType]} &middot; {m.name}</div>
                      <div className="text-[11px] text-slate-400 flex items-center gap-1.5">
                        <TierBadge tier={m.tier} />
                        <span>{new Date(c.ts).toUTCString().slice(17, 22)} UTC</span>
                      </div>
                    </div>
                    <span className="ml-auto text-xs text-slate-600 shrink-0">{c.cacheHit ? "cached" : fmtEur(c.cost, 4)}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
          <p className="mt-2 text-[11px] text-slate-400">Latest 10 of {fmtInt(calls.length)} simulated calls. Tap one to open its router decision.</p>
        </div>
      </div>
    </div>
  );
}
