import Link from "next/link";
import TierBadge from "@/components/TierBadge";
import { fmtEur, sessionStats, sessions } from "@/lib/data";

export default function SessionsPage() {
  const rows = sessions
    .slice()
    .sort((a, b) => b.startedAt.localeCompare(a.startedAt))
    .map((s) => ({ s, st: sessionStats(s) }));

  return (
    <div className="card">
      <div className="p-4 border-b border-slate-200 flex items-baseline gap-2">
        <h1 className="font-semibold">Sessions</h1>
        <span className="text-xs text-slate-400">{rows.length} simulated sessions, 1-30 Nov 2026</span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left label-xs border-b border-slate-100">
              <th className="p-2 sm:p-3 font-medium">Session</th>
              <th className="p-2 sm:p-3 font-medium">User</th>
              <th className="p-2 sm:p-3 font-medium hidden sm:table-cell">App</th>
              <th className="p-2 sm:p-3 font-medium text-right">Calls</th>
              <th className="p-3 font-medium hidden md:table-cell">Models used</th>
              <th className="p-2 sm:p-3 font-medium text-right">Cost</th>
              <th className="p-2 sm:p-3 font-medium text-right">Cheaper</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ s, st }) => (
              <tr key={s.id} className="border-b border-slate-50 hover:bg-slate-50">
                <td className="p-2 sm:p-3">
                  <Link href={`/sessions/${s.id}/`} className="text-brand-700 font-medium hover:underline">{s.id}</Link>
                  <div className="text-[11px] text-slate-400">{new Date(s.startedAt).toUTCString().slice(5, 16)}</div>
                </td>
                <td className="p-2 sm:p-3 text-slate-600">{s.user}</td>
                <td className="p-2 sm:p-3 text-slate-600 hidden sm:table-cell">{s.app}</td>
                <td className="p-2 sm:p-3 text-right text-slate-600">{st.calls.length}</td>
                <td className="p-3 hidden md:table-cell">
                  <div className="flex flex-wrap gap-1">
                    {st.modelsUsed.slice(0, 3).map(({ model }) => (
                      <span key={model.id} className="inline-flex items-center gap-1 text-[11px] text-slate-500 border border-slate-200 rounded px-1.5 py-0.5">
                        {model.name} <TierBadge tier={model.tier} />
                      </span>
                    ))}
                  </div>
                </td>
                <td className="p-2 sm:p-3 text-right">{fmtEur(st.cost, 3)}</td>
                <td className="p-2 sm:p-3 text-right text-brand-600 font-medium">{st.savingsPct.toFixed(0)}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
