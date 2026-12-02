export default function ProgressBar({ value }: { value: number }) {
  const color = value === 100 ? "bg-emerald-500" : value >= 60 ? "bg-sky-500" : "bg-amber-500";
  return (
    <div className="flex items-center gap-2 min-w-[90px]">
      <div className="h-1.5 flex-1 rounded-full bg-slate-100 overflow-hidden">
        <div className={`h-full rounded-full ${color}`} style={{ width: `${value}%` }} />
      </div>
      <span className="text-[11px] text-slate-500 tabular-nums w-8 text-right">{value}%</span>
    </div>
  );
}
