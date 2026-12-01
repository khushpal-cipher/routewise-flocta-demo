import TryView from "@/components/TryView";
import { models } from "@/lib/data";

export const metadata = { title: "Try a task - RouteWise demo" };

export default function TryPage() {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-lg font-semibold">Try a task</h1>
        <p className="text-sm text-slate-500">
          Type a task or pick an example. The router reads it, shows its 7 steps and picks a model from the demo table
          (prices and scores are simulated). Then a real free model answers, labeled with its provider.
        </p>
      </div>
      <TryView models={models} />
    </div>
  );
}
