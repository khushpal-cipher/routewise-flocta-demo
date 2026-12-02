export default function DataBadge({ kind, date }: { kind: "sim" | "recorded" | "live"; date?: string }) {
  if (kind === "sim")
    return <span className="text-[10px] font-medium uppercase tracking-wide text-amber-700 bg-amber-50 border border-amber-200 rounded px-1.5 py-0.5">Simulated</span>;
  if (kind === "recorded")
    return <span className="text-[10px] font-medium uppercase tracking-wide text-emerald-700 bg-emerald-50 border border-emerald-200 rounded px-1.5 py-0.5">Real &middot; recorded{date ? ` ${date}` : ""}</span>;
  return <span className="text-[10px] font-medium uppercase tracking-wide text-emerald-700 bg-emerald-50 border border-emerald-200 rounded px-1.5 py-0.5">Real &middot; live</span>;
}
