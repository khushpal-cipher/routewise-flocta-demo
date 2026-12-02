"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import ModelChips from "./ModelChips";
import ProgressBar from "./ProgressBar";
import StatusChip from "./StatusChip";
import { fmtEur, fmtInt } from "@/lib/format";
import { Model, Session, SessionStatus } from "@/lib/types";

export interface SessionRow {
  s: Session;
  cost: number;
  tokens: number;
  calls: number;
  savingsPct: number;
  modelsUsed: { model: Model; count: number }[];
}

export default function SessionsTable({ rows }: { rows: SessionRow[] }) {
  const [status, setStatus] = useState<"" | SessionStatus>("");
  const [sort, setSort] = useState<"recent" | "cost" | "progress">("recent");

  const shown = useMemo(() => {
    let r = rows.filter((x) => !status || x.s.status === status);
    if (sort === "cost") r = r.slice().sort((a, b) => b.cost - a.cost);
    else if (sort === "progress") r = r.slice().sort((a, b) => a.s.progress - b.s.progress);
    else r = r.slice().sort((a, b) => b.s.startedAt.localeCompare(a.s.startedAt));
    return r;
  }, [rows, status, sort]);

  const counts = useMemo(() => {
    const c: Record<string, number> = { "": rows.length };
    for (const r of rows) c[r.s.status] = (c[r.s.status] ?? 0) + 1;
    return c;
  }, [rows]);

  return (
    <div className="card">
      <div className="p-4 border-b border-slate-200 flex flex-wrap items-center gap-2">
        <h1 className="font-semibold">Sessions</h1>
        <span className="text-xs text-slate-400">{rows.length} simulated sessions, 1-30 Nov 2026</span>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <select value={status} onChange={(e) => setStatus(e.target.value as "" | SessionStatus)}
            className="text-xs border border-slate-300 rounded-lg px-2 py-2 bg-white min-h-[36px]" aria-label="Filter by status">
            <option value="">All ({counts[""]})</option>
            <option value="done">done ({counts.done ?? 0})</option>
            <option value="open">open ({counts.open ?? 0})</option>
            <option value="stalled">stalled ({counts.stalled ?? 0})</option>
          </select>
          <select value={sort} onChange={(e) => setSort(e.target.value as typeof sort)}
            className="text-xs border border-slate-300 rounded-lg px-2 py-2 bg-white min-h-[36px]" aria-label="Sort">
            <option value="recent">newest first</option>
            <option value="cost">highest cost</option>
            <option value="progress">lowest progress</option>
          </select>
        </div>
      </div>

      {/* phone: cards */}
      <div className="md:hidden divide-y divide-slate-100">
        {shown.map(({ s, cost, tokens, calls, savingsPct, modelsUsed }) => (
          <Link key={s.id} href={`/sessions/${s.id}/`} className="block p-3 active:bg-slate-50">
            <div className="flex items-center gap-2">
              <span className="text-brand-700 font-medium text-sm">{s.id}</span>
              <StatusChip status={s.status} />
              <span className="ml-auto text-sm tabular-nums">{fmtEur(cost, 3)}</span>
            </div>
            <div className="mt-1 text-xs text-slate-600">{s.taskTitle}</div>
            <div className="mt-1.5"><ProgressBar value={s.progress} /></div>
            <div className="mt-1.5 flex items-center gap-2 text-[11px] text-slate-400">
              <span>{calls} calls</span><span>{fmtInt(tokens)} tokens</span>
              <span className="text-brand-600 font-medium">-{savingsPct.toFixed(0)}%</span>
              <span className="ml-auto">{new Date(s.startedAt).toUTCString().slice(5, 16)}</span>
            </div>
            <div className="mt-1.5"><ModelChips models={modelsUsed} /></div>
          </Link>
        ))}
      </div>

      {/* desktop: table */}
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left label-xs border-b border-slate-100">
              <th className="p-3 font-medium">Session</th>
              <th className="p-3 font-medium">Task</th>
              <th className="p-3 font-medium">Status</th>
              <th className="p-3 font-medium">Progress</th>
              <th className="p-3 font-medium">Models used</th>
              <th className="p-3 font-medium text-right">Calls</th>
              <th className="p-3 font-medium text-right">Tokens</th>
              <th className="p-3 font-medium text-right">Cost</th>
              <th className="p-3 font-medium text-right">Cheaper</th>
            </tr>
          </thead>
          <tbody>
            {shown.map(({ s, cost, tokens, calls, savingsPct, modelsUsed }) => (
              <tr key={s.id} className="border-b border-slate-50 hover:bg-slate-50">
                <td className="p-3">
                  <Link href={`/sessions/${s.id}/`} className="text-brand-700 font-medium hover:underline">{s.id}</Link>
                  <div className="text-[11px] text-slate-400">{s.user} · {new Date(s.startedAt).toUTCString().slice(5, 16)}</div>
                </td>
                <td className="p-3 text-slate-600 max-w-[180px]"><span className="line-clamp-2 text-xs">{s.taskTitle}</span></td>
                <td className="p-3"><StatusChip status={s.status} /></td>
                <td className="p-3"><ProgressBar value={s.progress} /></td>
                <td className="p-3"><ModelChips models={modelsUsed} /></td>
                <td className="p-3 text-right text-slate-600 tabular-nums">{calls}</td>
                <td className="p-3 text-right text-slate-600 tabular-nums">{fmtInt(tokens)}</td>
                <td className="p-3 text-right tabular-nums">{fmtEur(cost, 3)}</td>
                <td className="p-3 text-right text-brand-600 font-medium tabular-nums">{savingsPct.toFixed(0)}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
