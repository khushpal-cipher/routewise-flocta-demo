/** Sanity checks on generated data. Fails loudly on inconsistent sessions. */
import callsJson from "../data/calls.json";
import sessionsJson from "../data/sessions.json";
import modelsJson from "../data/models.json";
import routerAnswersJson from "../data/router-answers.json";
import { TASKS } from "../data/tasks";
import { Call, Model, RouterRecord, Session } from "../lib/types";

const calls = callsJson as Call[];
const sessions = sessionsJson as Session[];
const models = (modelsJson as { models: Model[] }).models;
const records = routerAnswersJson as RouterRecord[];
const modelIds = new Set(models.map((m) => m.id));
const taskIds = new Set(TASKS.map((t) => t.id));
const callById = new Map(calls.map((c) => [c.id, c]));

let bad = 0;
const fail = (msg: string) => { console.error("FAIL:", msg); bad++; };

for (const s of sessions) {
  if (s.status === "done" && s.progress !== 100) fail(`${s.id}: done but progress ${s.progress}`);
  if (s.status === "open" && (s.progress < 10 || s.progress >= 100)) fail(`${s.id}: open but progress ${s.progress}`);
  if (s.status === "stalled" && (s.progress < 0 || s.progress > 80)) fail(`${s.id}: stalled but progress ${s.progress}`);
  if (!taskIds.has(s.taskId)) fail(`${s.id}: unknown taskId ${s.taskId}`);
  if (!s.outcome || s.outcome.length < 8) fail(`${s.id}: missing outcome`);
  const cs = s.callIds.map((id) => callById.get(id)).filter(Boolean) as Call[];
  if (cs.length !== s.callIds.length) fail(`${s.id}: unresolved call ids`);
}
for (const c of calls) if (!modelIds.has(c.chosenModelId)) fail(`${c.id}: unknown model ${c.chosenModelId}`);
for (const t of TASKS) {
  const r = records.find((x) => x.taskId === t.id);
  if (!r) fail(`${t.id}: no recorded router answer`);
  else if (!r.answer || !r.model) fail(`${t.id}: empty router record`);
}
if (bad === 0) console.log(`OK: ${sessions.length} sessions, ${calls.length} calls, ${records.length} router records, ${models.length} models`);
else { console.error(`${bad} problems`); process.exit(1); }
