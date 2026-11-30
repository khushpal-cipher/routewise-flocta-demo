export default function StatCard({ label, value, sub, green }: { label: string; value: string; sub?: string; green?: boolean }) {
  return (
    <div className="card p-4">
      <div className="label-xs">{label}</div>
      <div className={`mt-1 text-2xl font-semibold tracking-tight ${green ? "text-brand-600" : ""}`}>{value}</div>
      {sub ? <div className="mt-0.5 text-xs text-slate-400">{sub}</div> : null}
    </div>
  );
}
