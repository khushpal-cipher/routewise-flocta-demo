"use client";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";

const COLORS: Record<string, string> = { aws: "#f59e0b", scaleway: "#8b5cf6", "azure-eu": "#0ea5e9" };

export default function ProviderDonut({ data }: { data: { provider: string; value: number }[] }) {
  const total = data.reduce((s, d) => s + d.value, 0);
  return (
    <div>
      <div className="h-48">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie isAnimationActive={false} data={data} dataKey="value" nameKey="provider" innerRadius={48} outerRadius={72} paddingAngle={2}>
              {data.map((d) => <Cell key={d.provider} fill={COLORS[d.provider] ?? "#94a3b8"} />)}
            </Pie>
            <Tooltip />
          </PieChart>
        </ResponsiveContainer>
      </div>
      <div className="mt-1 space-y-1">
        {data.map((d) => (
          <div key={d.provider} className="flex items-center gap-2 text-xs text-slate-600">
            <span className="w-2.5 h-2.5 rounded-sm" style={{ background: COLORS[d.provider] ?? "#94a3b8" }} />
            <span className="capitalize">{d.provider}</span>
            <span className="ml-auto text-slate-400">{((100 * d.value) / total).toFixed(0)}%</span>
          </div>
        ))}
      </div>
    </div>
  );
}
