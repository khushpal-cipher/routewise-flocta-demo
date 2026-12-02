import TierBadge from "./TierBadge";
import { Model } from "@/lib/types";

export default function ModelChips({ models, max = 2 }: { models: { model: Model; count: number }[]; max?: number }) {
  const shown = models.slice(0, max);
  const rest = models.length - shown.length;
  return (
    <div className="flex flex-wrap items-center gap-1">
      {shown.map(({ model }) => (
        <span key={model.id} title={model.id} className="inline-flex items-center gap-1 text-[11px] text-slate-500 border border-slate-200 rounded px-1.5 py-0.5">
          {model.name} <TierBadge tier={model.tier} />
        </span>
      ))}
      {rest > 0 && <span className="text-[11px] text-slate-400">+{rest}</span>}
    </div>
  );
}
