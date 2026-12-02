import Link from "next/link";
import { notFound } from "next/navigation";
import DecisionDrawer from "@/components/DecisionDrawer";
import TierBadge from "@/components/TierBadge";
import StatCard from "@/components/StatCard";
import StatusChip from "@/components/StatusChip";
import ProgressBar from "@/components/ProgressBar";
import CompareSection from "@/components/CompareSection";
import DataBadge from "@/components/DataBadge";
import { callsOfSession, floctaAllowlist, fmtEur, fmtInt, fmtTokens, modelById, models, routerAnswerByTask, sessionById, sessionStats, sessions } from "@/lib/data";
import { taskById } from "@/data/tasks";
import { TASK_LABELS } from "@/lib/types";

export function generateStaticParams() {
  return sessions.map((s) => ({ id: s.id }));
}

export default function SessionDetail({ params }: { params: { id: string } }) {
  const s = sessionById.get(params.id);
  if (!s) return notFound();
  const st = sessionStats(s);
  const sessionCalls = callsOfSession(s);
  const task = taskById.get(s.taskId);
  const record = routerAnswerByTask.get(s.taskId) ?? null;

  return (
    <div className="space-y-4">
      <div className="text-sm text-slate-500">
        <Link href="/sessions/" className="hover:underline text-brand-700">&larr; Sessions</Link>
      </div>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <h1 className="text-lg font-semibold">{s.id}</h1>
        <StatusChip status={s.status} />
        <DataBadge kind="sim" />
        <span className="text-sm text-slate-500">{s.user} &middot; {s.app} &middot; {new Date(s.startedAt).toUTCString().slice(5, 22)} UTC</span>
      </div>

      <div className="card p-4 space-y-2">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
          <span className="label-xs">Task</span>
          <span className="font-medium">{s.taskTitle}</span>
          <span className="text-xs text-slate-400">{TASK_LABELS[s.category]}</span>
        </div>
        <p className="text-sm text-slate-600"><span className="text-slate-400">Outcome: </span>{s.outcome}</p>
        <div className="max-w-xs"><ProgressBar value={s.progress} /></div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard label="Session spend" value={fmtEur(st.cost, 3)} sub={`${st.savingsPct.toFixed(1)}% cheaper than one strong default`} green />
        <StatCard label="Tokens" value={fmtInt(st.tokens)} />
        <StatCard label="AI usage" value={`${st.aiUsage.calls} calls`} sub={`${st.aiUsage.tierMix.economy} economy · ${st.aiUsage.tierMix.standard} standard · ${st.aiUsage.tierMix.frontier} frontier`} />
        <StatCard label="Models" value={String(st.modelsUsed.length)} sub={st.modelsUsed.slice(0, 2).map((m) => m.model.name).join(", ")} />
      </div>

      <div className="card p-4">
        <div className="label-xs mb-3">Model stack for this session</div>
        <ol className="relative border-l border-slate-200 ml-2 space-y-4">
          {sessionCalls.map((c) => {
            const m = modelById.get(c.chosenModelId)!;
            const chosenReason = c.candidates.find((x) => x.verdict === "chosen")?.reason ?? "";
            return (
              <li key={c.id} className="ml-4">
                <span className="absolute -left-[5px] mt-1.5 w-2.5 h-2.5 rounded-full bg-brand-600 border-2 border-white" />
                <a href={`#${c.id}`} className="block hover:bg-slate-50 rounded-lg p-2 -m-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium text-sm">{TASK_LABELS[c.taskType]}</span>
                    <span className="text-xs text-slate-400">{new Date(c.ts).toUTCString().slice(17, 22)} UTC</span>
                    <span className="text-xs text-slate-500">{m.name}</span>
                    <TierBadge tier={m.tier} />
                    {c.cacheHit && <span className="text-[10px] text-sky-600 bg-sky-50 border border-sky-200 rounded px-1.5 py-0.5">cached</span>}
                    <span className="basis-full sm:basis-auto sm:ml-auto text-xs text-slate-600">{fmtEur(c.cost, 4)} <span className="text-brand-600">(-{c.savingsPct.toFixed(0)}%)</span></span>
                  </div>
                  <p className="mt-1 text-xs text-slate-600">
                    <span className="text-slate-400">Why:</span> {chosenReason}
                    {c.compressedTokensSaved > 0 && <> Compressed first, saving {fmtTokens(c.compressedTokensSaved)} input tokens.</>}
                  </p>
                </a>
              </li>
            );
          })}
        </ol>
        <p className="mt-3 text-[11px] text-slate-400">Tap any call to open the full router decision with the model switcher. Reasons are simulated: the Flocta API does not explain its picks.</p>
      </div>

      {task && (
        <CompareSection
          taskId={task.id}
          taskTitle={s.taskTitle}
          taskPrompt={task.prompt}
          record={record}
          allowlist={floctaAllowlist}
          routerModelId={record?.model ?? null}
        />
      )}

      <DecisionDrawer calls={sessionCalls} models={models} />
    </div>
  );
}
