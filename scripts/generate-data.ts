/**
 * Seeded generator: same output every run.
 * ~300 sessions, 3-10 calls each, 1-30 Nov 2026, weekday-heavy.
 */
import { writeFileSync } from "node:fs";
import modelsJson from "../data/models.json";
import routerAnswersJson from "../data/router-answers.json";
import { priceCall } from "../lib/pricing";
import { routeCall } from "../lib/router";
import { TASKS } from "../data/tasks";
import { Call, DayRow, Model, RouterRecord, Session, SessionStatus, TaskType } from "../lib/types";

// REAL router answers recorded from the Flocta staging API (see scripts/record-router.ts).
const routerByTask = new Map((routerAnswersJson as RouterRecord[]).map((r) => [r.taskId, r]));

const models = (modelsJson as { models: Model[] }).models;

// mulberry32 seeded PRNG
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = rng(20261130);
const pick = <T,>(arr: T[]): T => arr[Math.floor(rand() * arr.length)];
const weighted = <T,>(pairs: [T, number][]): T => {
  const total = pairs.reduce((s, p) => s + p[1], 0);
  let r = rand() * total;
  for (const [v, w] of pairs) { r -= w; if (r <= 0) return v; }
  return pairs[pairs.length - 1][0];
};

const USERS = ["amina", "lukas", "sofia", "jonas", "priya", "mark", "elena", "tom", "ines", "raf"];
const APPS = ["SupportBot", "DocParse", "ContractAI", "TranslateHub", "PR-Reviewer", "Insights"];

const TASK_WEIGHTS: [TaskType, number][] = [
  ["faq", 18], ["classification", 13], ["extraction", 11], ["summarization", 13],
  ["translation", 15], ["code_review", 14], ["analysis", 8], ["contract_check", 7],
];
// risk by task type (weighted low/med/high)
const RISK: Record<TaskType, [("low" | "med" | "high"), number][]> = {
  faq: [["low", 100]],
  classification: [["low", 100]],
  extraction: [["low", 60], ["med", 40]],
  summarization: [["low", 35], ["med", 65]],
  translation: [["low", 70], ["med", 30]],
  code_review: [["med", 85], ["low", 15]],
  analysis: [["high", 90], ["med", 10]],
  contract_check: [["high", 100]],
};

function promptTokensFor(task: TaskType): number {
  switch (task) {
    case "faq": return 150 + Math.floor(rand() * 600);
    case "classification": return 120 + Math.floor(rand() * 500);
    case "extraction": return 800 + Math.floor(rand() * 14000);
    case "summarization": return 1200 + Math.floor(rand() * 9000);
    case "translation": return 300 + Math.floor(rand() * 2500);
    case "code_review": return 900 + Math.floor(rand() * 8000);
    case "analysis": return 1500 + Math.floor(rand() * 12000);
    case "contract_check": return 4000 + Math.floor(rand() * 16000);
  }
}
function completionTokensFor(task: TaskType): number {
  switch (task) {
    case "faq": return 80 + Math.floor(rand() * 250);
    case "classification": return 10 + Math.floor(rand() * 60);
    case "extraction": return 120 + Math.floor(rand() * 700);
    case "summarization": return 150 + Math.floor(rand() * 800);
    case "translation": return 200 + Math.floor(rand() * 1600);
    case "code_review": return 200 + Math.floor(rand() * 900);
    case "analysis": return 300 + Math.floor(rand() * 1200);
    case "contract_check": return 250 + Math.floor(rand() * 900);
  }
}
function complexityFor(task: TaskType, promptTokens: number): 1 | 2 | 3 | 4 | 5 {
  const base = task === "faq" || task === "classification" ? 1
    : task === "translation" || task === "extraction" ? 2
    : task === "summarization" || task === "code_review" ? 3 : 4;
  const extra = promptTokens > 8000 ? 1 : 0;
  return Math.min(5, base + extra) as 1 | 2 | 3 | 4 | 5;
}

const OUTCOME: Record<SessionStatus, Record<string, string[]>> = {
  done: {
    faq: ["Customer got the answer and closed the chat", "Reply sent, customer confirmed it worked", "Resolved in one reply"],
    classification: ["All tickets tagged and routed", "Batch classified, rules updated", "Queue cleared with new labels"],
    extraction: ["Fields extracted and saved to the sheet", "Invoice data pulled, no errors found", "All names and dates captured"],
    summarization: ["Summary sent to the team channel", "Two-line summary approved by the manager", "Thread condensed for the weekly report"],
    translation: ["Translation delivered to the customer", "Email translated and sent", "Reply shipped in both languages"],
    code_review: ["Fixed the failing test and opened a PR", "Two issues found and patched", "Review posted, author merged the fix"],
    analysis: ["Report finished with two clear drivers", "Read shared with the team, decision made", "Findings presented, follow-up booked"],
    contract_check: ["Risk flagged and wording proposed", "Clause rewritten and sent to legal", "Review done, changes accepted"],
  },
  open: {
    faq: ["Draft reply ready, waiting on product input", "Answered, follow-up question still open", "Waiting for the customer to confirm"],
    classification: ["Half the queue tagged, rest in progress", "New labels proposed, review pending", "Mostly routed, edge cases open"],
    extraction: ["Most fields captured, two need checking", "Extraction running on the last batch", "Draft ready, totals not verified"],
    summarization: ["Draft ready, facts being checked", "Summary written, approval pending", "First pass done, trimming now"],
    translation: ["First draft done, tone review open", "Translated, glossary check pending", "Ready, native review scheduled"],
    code_review: ["Fix written, one test still failing", "Review posted, author has questions", "Patch ready, CI running"],
    analysis: ["Numbers checked, write-up in progress", "Draft ready, one data source missing", "Hypotheses listed, tests running"],
    contract_check: ["Clause marked, counterproposal drafted", "Review started, one point with legal", "Risks listed, wording open"],
  },
  stalled: {
    faq: ["Blocked: no answer in the help center", "Waiting on engineering for a week", "Customer unhappy, no update yet"],
    classification: ["New category needed, decision pending", "Conflicting labels, no owner", "Queue paused after tooling broke"],
    extraction: ["Source format changed, parser broken", "Missing data, request unanswered", "Blocked on access to the archive"],
    summarization: ["Source thread too long, split undecided", "Draft rejected, no new direction", "Paused while priorities shift"],
    translation: ["Glossary missing, work paused", "Ambiguous source text, no reply", "Reviewer unavailable since last week"],
    code_review: ["Repro missing, author not responding", "Blocked by a failing CI setup", "Depends on an open migration"],
    analysis: ["Data access still pending", "Conflicting numbers, no owner", "Paused until quarter close"],
    contract_check: ["Waiting on external counsel", "Counterparty unresponsive", "Legal review overdue"],
  },
};

function outcomeFor(status: SessionStatus, category: string): string {
  const list = OUTCOME[status][category] ?? ["Work in progress"];
  return pick(list);
}

const sessions: Session[] = [];
const calls: Call[] = [];
const N_SESSIONS = 300;
const modelById = new Map(models.map((m) => [m.id, m]));

for (let i = 0; i < N_SESSIONS; i++) {
  // weekday-heavy day in Nov 2026 (1 Nov 2026 is a Sunday)
  const day = weighted(Array.from({ length: 30 }, (_, d) => {
    const wd = new Date(Date.UTC(2026, 10, d + 1)).getUTCDay();
    const w = wd === 0 || wd === 6 ? 4 : 10;
    return [d + 1, w] as [number, number];
  }));
  const hour = 7 + Math.floor(rand() * 13);
  const minute = Math.floor(rand() * 60);
  const start = Date.UTC(2026, 10, day, hour, minute);
  const sid = `s-${String(i + 1).padStart(4, "0")}`;
  const nCalls = 3 + Math.floor(rand() * 8);
  const callIds: string[] = [];
  const task = pick(TASKS);
  const rec = routerByTask.get(task.id);
  // status + progress: ~62% done, ~30% open, ~8% stalled
  const sr = rand();
  const status: SessionStatus = sr < 0.62 ? "done" : sr < 0.92 ? "open" : "stalled";
  const progress = status === "done" ? 100
    : status === "open" ? 10 + 5 * Math.floor(rand() * 17)
    : 20 + 5 * Math.floor(rand() * 9);

  for (let c = 0; c < nCalls; c++) {
    const ts = new Date(start + c * (60_000 + Math.floor(rand() * 600_000)));
    // about half the calls belong to the session's main task
    const taskType = c < Math.ceil(nCalls / 2) ? task.category : weighted(TASK_WEIGHTS);
    const risk = weighted(RISK[taskType]);
    const promptTokens = promptTokensFor(taskType);
    const completionTokens = completionTokensFor(taskType);
    const needsJson = taskType === "extraction" || taskType === "classification" ? rand() < 0.7 : rand() < 0.15;
    const cacheHit = taskType === "faq" ? rand() < 0.5 : rand() < 0.08;
    const compressedTokensSaved = promptTokens > 1500
      ? Math.floor(promptTokens * (0.10 + rand() * 0.15)) : 0;

    const features = { complexity: complexityFor(taskType, promptTokens), risk, needsJson } as Call["features"];
    const effectivePrompt = Math.max(0, promptTokens - compressedTokensSaved);
    const { chosen, candidates } = routeCall({ taskType, features, effectivePromptTokens: effectivePrompt, completionTokens }, models);
    const priced = priceCall({ promptTokens, completionTokens, compressedTokensSaved, cacheHit, chosenModelId: chosen.id }, models);

    const cid = `c-${sid}-${String(c + 1).padStart(2, "0")}`;
    callIds.push(cid);
    calls.push({
      id: cid, sessionId: sid, ts: ts.toISOString(), taskType,
      promptTokens, completionTokens, features, cacheHit, compressedTokensSaved,
      chosenModelId: chosen.id, candidates, ...priced,
    });
  }
  sessions.push({
    id: sid, user: pick(USERS), app: pick(APPS),
    startedAt: new Date(start).toISOString(), callIds,
    taskId: task.id, taskTitle: task.title, category: task.category,
    outcome: outcomeFor(status, task.category), status, progress,
  });
}

// daily aggregates from the calls themselves (single source of truth)
const byDay = new Map<string, DayRow>();
for (const call of calls) {
  const d = call.ts.slice(0, 10);
  const row = byDay.get(d) ?? { date: d, spend: 0, baseline: 0, calls: 0, tokens: 0, savingsPct: 0 };
  row.spend += call.cost; row.baseline += call.baselineCost; row.calls += 1;
  row.tokens += call.promptTokens + call.completionTokens;
  byDay.set(d, row);
}
const daily = [...byDay.values()].sort((a, b) => a.date.localeCompare(b.date)).map((r) => ({
  ...r,
  spend: Math.round(r.spend * 100) / 100,
  baseline: Math.round(r.baseline * 100) / 100,
  savingsPct: r.baseline > 0 ? Math.round((1 - r.spend / r.baseline) * 1000) / 10 : 0,
}));

writeFileSync("data/calls.json", JSON.stringify(calls));
writeFileSync("data/sessions.json", JSON.stringify(sessions));
writeFileSync("data/daily.json", JSON.stringify(daily));

// stats for tuning
const tiers = { economy: 0, standard: 0, frontier: 0 };
const byId = new Map(models.map((m) => [m.id, m]));
let spend = 0, base = 0, cache = 0;
for (const call of calls) {
  tiers[byId.get(call.chosenModelId)!.tier]++;
  spend += call.cost; base += call.baselineCost;
  if (call.cacheHit) cache++;
}
console.log(`sessions=${sessions.length} calls=${calls.length}`);
console.log(`tiers economy=${(100 * tiers.economy / calls.length).toFixed(1)}% standard=${(100 * tiers.standard / calls.length).toFixed(1)}% frontier=${(100 * tiers.frontier / calls.length).toFixed(1)}%`);
console.log(`cache=${(100 * cache / calls.length).toFixed(1)}% savings=${(100 * (1 - spend / base)).toFixed(1)}% spend=${spend.toFixed(2)} baseline=${base.toFixed(2)}`);
