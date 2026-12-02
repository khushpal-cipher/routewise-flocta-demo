import { SessionStatus } from "@/lib/types";

export default function StatusChip({ status }: { status: SessionStatus }) {
  const cls = status === "done"
    ? "text-emerald-700 bg-emerald-50 border-emerald-200"
    : status === "open"
      ? "text-sky-700 bg-sky-50 border-sky-200"
      : "text-amber-700 bg-amber-50 border-amber-200";
  return <span className={`text-[11px] font-medium border rounded px-1.5 py-0.5 ${cls}`}>{status}</span>;
}
