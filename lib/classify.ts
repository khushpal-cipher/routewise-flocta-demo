import { CallFeatures, TaskType } from "./types";

export type Difficulty = "easy" | "medium" | "hard";

export interface Reading {
  taskType: TaskType;
  features: CallFeatures;
  difficulty: Difficulty;
  promptTokens: number;
  completionTokens: number;
  why: string[];
}

const RULES: { type: TaskType; re: RegExp }[] = [
  { type: "contract_check", re: /\b(contract|clause|liabilit|indemn|agreement|terms of service|gdpr|nda|warranty)\b/i },
  { type: "code_review", re: /\b(code|function|bug|refactor|pull request|python|javascript|typescript|sql|stack trace|regex)\b/i },
  { type: "translation", re: /\b(translate|translation|in (french|german|spanish|italian|hindi|dutch)|into (french|german|spanish|italian|hindi|dutch))\b/i },
  { type: "summarization", re: /\b(summari[sz]e|summary|tl;?dr|shorten|key points|rewrite|rephrase|paraphrase|explain|simplify)\b/i },
  { type: "extraction", re: /\b(extract|pull out|list all|find all|parse|names and dates|which dates)\b/i },
  { type: "classification", re: /\b(classify|categori[sz]e|sentiment|label this|is this spam|tag this)\b/i },
  { type: "analysis", re: /\b(analy[sz]e|compare|trade-?offs?|pros and cons|evaluate|strategy|why (did|does|is)|reason about|should we|plan for|design)\b/i },
];
const BASE: Record<TaskType, 1 | 2 | 3 | 4 | 5> = {
  faq: 1, classification: 1, translation: 2, summarization: 3, extraction: 2, code_review: 3, analysis: 4, contract_check: 4,
};
const OUT_TOKENS: Record<TaskType, number> = {
  faq: 120, classification: 30, translation: 150, summarization: 200, extraction: 150, code_review: 350, analysis: 450, contract_check: 400,
};
const HIGH_RISK = /\b(legal|lawsuit|liabilit|medical|diagnos|dosage|invest|tax|security|password|payment|compliance|gdpr|contract|clause)\b/i;
const MULTI = /\b(step by step|first .* then|and then|multiple|several|in detail|detailed|edge cases?)\b/i;

export function estimateTokens(text: string): number {
  return Math.max(1, Math.ceil(text.length / 4));
}

export function compress(text: string): { text: string; saved: number } {
  const out = text.replace(/\s+/g, " ").replace(/\b(please|kindly|just|really|very)\b\s*/gi, "").trim();
  return { text: out, saved: Math.max(0, estimateTokens(text) - estimateTokens(out)) };
}

export function classify(text: string): Reading {
  const why: string[] = [];
  const hit = RULES.find((r) => r.re.test(text));
  const taskType: TaskType = hit ? hit.type : "faq";
  why.push(hit ? `Keywords point to "${taskType.replace("_", " ")}".` : "No task keywords found, so it is treated as a simple question (FAQ).");

  let c: number = BASE[taskType];
  if (text.length > 1200) { c += 2; why.push("Long input (+2 complexity)."); }
  else if (text.length > 400) { c += 1; why.push("Medium-length input (+1 complexity)."); }
  if (MULTI.test(text)) { c += 1; why.push("Asks for several steps or detail (+1 complexity)."); }
  const complexity = Math.min(5, Math.max(1, c)) as CallFeatures["complexity"];

  const high = HIGH_RISK.test(text) || taskType === "contract_check";
  const risk: CallFeatures["risk"] = high ? "high" : complexity >= 3 ? "med" : "low";
  why.push(high ? "Legal, money, medical or security words found: high risk." : risk === "med" ? "Not trivial, no high-risk words: medium risk." : "Simple and harmless: low risk.");

  let difficulty: Difficulty = complexity <= 2 ? "easy" : complexity === 3 ? "medium" : "hard";
  if (risk === "high" && difficulty === "easy") difficulty = "medium";
  const needsJson = /\bjson\b/i.test(text);
  return { taskType, features: { complexity, risk, needsJson }, difficulty, promptTokens: estimateTokens(text), completionTokens: OUT_TOKENS[taskType], why };
}
