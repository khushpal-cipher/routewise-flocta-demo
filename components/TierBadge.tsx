import { Tier } from "@/lib/types";

const styles: Record<Tier, string> = {
  economy: "bg-emerald-50 text-emerald-700 border-emerald-200",
  standard: "bg-sky-50 text-sky-700 border-sky-200",
  frontier: "bg-violet-50 text-violet-700 border-violet-200",
};
export default function TierBadge({ tier }: { tier: Tier }) {
  return (
    <span className={`inline-block text-[10px] font-medium border rounded px-1.5 py-0.5 capitalize ${styles[tier]}`}>
      {tier}
    </span>
  );
}
