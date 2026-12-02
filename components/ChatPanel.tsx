"use client";
import DataBadge from "./DataBadge";
import { fmtEurExact, fmtInt, fmtMs } from "@/lib/format";

export interface PanelData {
  title: string;
  badge: "recorded" | "live";
  badgeDate?: string;
  answer?: string;
  servedBy?: string;
  requestedModel?: string;
  fallback?: boolean;
  costEur?: number;
  tokens?: number;
  latencyMs?: number;
  state: "empty" | "loading" | "success" | "error";
  errorMsg?: string;
  elapsedS?: number;
}

export default function ChatPanel({ taskPrompt, data }: { taskPrompt: string; data: PanelData }) {
  return (
    <div className="card p-3 sm:p-4 flex flex-col gap-3 min-h-[220px]">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm font-medium">{data.title}</span>
        <DataBadge kind={data.badge} date={data.badgeDate} />
      </div>
      <div className="rounded-lg bg-slate-50 border border-slate-100 p-2.5 text-sm text-slate-700 max-h-24 overflow-y-auto whitespace-pre-wrap">{taskPrompt}</div>
      {data.state === "empty" && (
        <div className="flex-1 rounded-lg border border-dashed border-slate-200 grid place-items-center text-sm text-slate-500 p-6">
          Pick a model, then press Run.
        </div>
      )}
      {data.state === "loading" && (
        <div className="flex-1 rounded-lg border border-slate-100 grid place-items-center p-6">
          <span className="inline-flex items-center gap-2 text-sm text-slate-600">
            <span className="w-3.5 h-3.5 rounded-full border-2 border-brand-600 border-t-transparent animate-spin" />
            Running{typeof data.elapsedS === "number" ? ` · ${data.elapsedS}s` : "…"}
          </span>
        </div>
      )}
      {data.state === "error" && (
        <div className="flex-1 rounded-lg border border-red-100 bg-red-50 grid place-items-center p-4 text-sm text-red-700 text-center">{data.errorMsg}</div>
      )}
      {data.state === "success" && (
        <>
          <div className="rounded-lg border border-slate-100 p-2.5 text-sm text-slate-800 max-h-80 overflow-y-auto whitespace-pre-wrap">{data.answer}</div>
          <div className="text-sm text-slate-600 space-y-0.5">
            <div>
              served by <span className="font-medium text-slate-700">{data.servedBy}</span>
              {data.requestedModel && data.servedBy && !data.servedBy.endsWith(data.requestedModel.split("/").pop() ?? "~~") && (
                <span className="text-slate-500"> (asked for {data.requestedModel})</span>
              )}
            </div>
            {data.fallback && <div className="text-amber-600">Flocta used a fallback model for this call.</div>}
            <div className="tabular-nums">
              {typeof data.costEur === "number" && <>{fmtEurExact(data.costEur)} · </>}
              {typeof data.tokens === "number" && <>{fmtInt(data.tokens)} tokens · </>}
              {typeof data.latencyMs === "number" && fmtMs(data.latencyMs)}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
