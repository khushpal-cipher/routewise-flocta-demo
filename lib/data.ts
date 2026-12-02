import callsJson from "../data/calls.json";
import sessionsJson from "../data/sessions.json";
import dailyJson from "../data/daily.json";
import modelsJson from "../data/models.json";
import routerAnswersJson from "../data/router-answers.json";
import allowlistJson from "../data/model-allowlist.json";
import { Call, DayRow, Model, RouterRecord, Session, Tier } from "./types";
export { fmtEur, fmtInt, fmtTokens } from "./format";
import { fmtEur, fmtInt, fmtTokens } from "./format";

export const models: Model[] = (modelsJson as { models: Model[] }).models;
export const calls: Call[] = callsJson as Call[];
export const sessions: Session[] = sessionsJson as Session[];
export const daily: DayRow[] = dailyJson as DayRow[];
export const routerAnswers: RouterRecord[] = routerAnswersJson as RouterRecord[];
export const routerAnswerByTask = new Map(routerAnswers.map((r) => [r.taskId, r]));
export const floctaAllowlist = (allowlistJson as { models: { id: string; label: string; tier: Tier; eurPer1M?: number }[] }).models;

export const modelById = new Map(models.map((m) => [m.id, m]));
export const sessionById = new Map(sessions.map((s) => [s.id, s]));
export const callById = new Map(calls.map((c) => [c.id, c]));

export function callsOfSession(s: Session): Call[] {
  return s.callIds.map((id) => callById.get(id)!).filter(Boolean);
}


export function overviewStats() {
  let spend = 0, baseline = 0, tokens = 0;
  for (const c of calls) {
    spend += c.cost; baseline += c.baselineCost;
    tokens += c.promptTokens + c.completionTokens;
  }
  const savingsPct = baseline > 0 ? (1 - spend / baseline) * 100 : 0;
  const blendedPer1M = tokens > 0 ? (spend / tokens) * 1_000_000 : 0;
  return { spend, baseline, savingsPct, blendedPer1M, tokens };
}

export function providerCounts() {
  const counts = new Map<string, number>();
  for (const c of calls) {
    const p = modelById.get(c.chosenModelId)?.provider ?? "unknown";
    counts.set(p, (counts.get(p) ?? 0) + 1);
  }
  return [...counts.entries()].map(([provider, value]) => ({ provider, value }));
}

export function modelUsage(tier: Tier) {
  const rows = new Map<string, { model: Model; calls: number; tokens: number; spend: number }>();
  for (const c of calls) {
    const m = modelById.get(c.chosenModelId)!;
    if (m.tier !== tier) continue;
    const r = rows.get(m.id) ?? { model: m, calls: 0, tokens: 0, spend: 0 };
    r.calls += 1;
    r.tokens += c.promptTokens + c.completionTokens;
    r.spend += c.cost;
    rows.set(m.id, r);
  }
  return [...rows.values()].sort((a, b) => b.calls - a.calls);
}

export function latestCalls(n: number): Call[] {
  return calls.slice().sort((a, b) => b.ts.localeCompare(a.ts)).slice(0, n);
}

export function sessionStats(s: Session) {
  const cs = callsOfSession(s);
  let cost = 0, baseline = 0, tokens = 0;
  const used = new Map<string, number>();
  const tierMix: Record<Tier, number> = { economy: 0, standard: 0, frontier: 0 };
  for (const c of cs) {
    cost += c.cost; baseline += c.baselineCost;
    tokens += c.promptTokens + c.completionTokens;
    used.set(c.chosenModelId, (used.get(c.chosenModelId) ?? 0) + 1);
    const m = modelById.get(c.chosenModelId);
    if (m) tierMix[m.tier] += 1;
  }
  return {
    cost, baseline, tokens,
    savingsPct: baseline > 0 ? (1 - cost / baseline) * 100 : 0,
    modelsUsed: [...used.entries()].map(([id, n]) => ({ model: modelById.get(id)!, count: n }))
      .sort((a, b) => b.count - a.count),
    aiUsage: { calls: cs.length, tierMix },
    calls: cs,
  };
}
