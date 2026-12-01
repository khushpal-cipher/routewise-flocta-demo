import { Verdict } from "@/lib/types";

const styles: Record<Verdict, { cls: string; label: string }> = {
  chosen: { cls: "bg-emerald-50 text-emerald-700 border-emerald-200", label: "Chosen" },
  too_weak: { cls: "bg-rose-50 text-rose-700 border-rose-200", label: "Too weak" },
  too_expensive: { cls: "bg-amber-50 text-amber-700 border-amber-200", label: "Too expensive" },
  too_slow: { cls: "bg-orange-50 text-orange-700 border-orange-200", label: "Too slow" },
  policy: { cls: "bg-slate-100 text-slate-600 border-slate-300", label: "Policy" },
};
export default function VerdictBadge({ verdict }: { verdict: Verdict }) {
  const s = styles[verdict];
  return <span className={`inline-block whitespace-nowrap text-[10px] font-medium border rounded px-1.5 py-0.5 ${s.cls}`}>{s.label}</span>;
}
