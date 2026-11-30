export type Tier = "economy" | "standard" | "frontier";
export type Provider = "aws" | "scaleway" | "azure-eu";
export type TaskType =
  | "faq" | "classification" | "extraction" | "summarization"
  | "translation" | "code_review" | "analysis" | "contract_check";

export interface Model {
  id: string;
  name: string;
  provider: Provider;
  tier: Tier;
  inputPer1M: number;   // EUR, illustrative
  outputPer1M: number;  // EUR, illustrative
  latencyMs: number;
  contextWindow: number;
  euHosted: boolean;
  quality: Record<TaskType, number>; // 0-100, simulated
}

export type Verdict = "chosen" | "too_weak" | "too_expensive" | "too_slow" | "policy";

export interface Candidate {
  modelId: string;
  estCost: number;
  quality: number;
  verdict: Verdict;
  reason: string;
}

export interface CallFeatures {
  complexity: 1 | 2 | 3 | 4 | 5;
  risk: "low" | "med" | "high";
  needsJson: boolean;
}

export interface Call {
  id: string;
  sessionId: string;
  ts: string;
  taskType: TaskType;
  promptTokens: number;
  completionTokens: number;
  features: CallFeatures;
  cacheHit: boolean;
  compressedTokensSaved: number;
  chosenModelId: string;
  candidates: Candidate[];
  cost: number;
  baselineCost: number;
  savingsPct: number;
  savingsBreakdown: { routing: number; caching: number; compression: number };
}

export interface Session {
  id: string;
  user: string;
  app: string;
  startedAt: string;
  callIds: string[];
}

export interface DayRow {
  date: string; // YYYY-MM-DD
  spend: number;
  baseline: number;
  calls: number;
  tokens: number;
  savingsPct: number;
}

export const TASK_LABELS: Record<TaskType, string> = {
  faq: "FAQ",
  classification: "Classification",
  extraction: "Extraction",
  summarization: "Summarization",
  translation: "Translation",
  code_review: "Code review",
  analysis: "Analysis",
  contract_check: "Contract check",
};
