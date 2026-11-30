"use client";
import { Line, LineChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { DayRow } from "@/lib/types";

export default function SpendChart({ daily }: { daily: DayRow[] }) {
  const data = daily.map((d) => ({ day: d.date.slice(8), Measured: d.spend, "Without router": d.baseline }));
  return (
    <div className="h-64">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
          <XAxis dataKey="day" tick={{ fontSize: 11, fill: "#94a3b8" }} tickLine={false} />
          <YAxis tick={{ fontSize: 11, fill: "#94a3b8" }} tickLine={false} axisLine={false} />
          <Tooltip formatter={(v: number) => `\u20AC${Number(v).toFixed(2)}`} />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          <Line isAnimationActive={false} type="monotone" dataKey="Without router" stroke="#94a3b8" strokeWidth={2} dot={false} />
          <Line isAnimationActive={false} type="monotone" dataKey="Measured" stroke="#16a34a" strokeWidth={2} dot={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
