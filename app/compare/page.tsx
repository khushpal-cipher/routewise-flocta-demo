import CompareView from "@/components/CompareView";
import { models } from "@/lib/data";

export default function ComparePage() {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-lg font-semibold">Model comparison</h1>
        <p className="text-sm text-slate-500">
          For a typical medium-risk call (2,000 tokens in, 400 out). Verdicts come from the same router logic as the dashboard. Quality scores are simulated.
        </p>
      </div>
      <CompareView models={models} />
    </div>
  );
}
