import { Call, CallFeatures, Candidate, Model, TaskType } from "./types";

// Quality bar by risk: low 70, medium 80, high 90.
export function qualityBar(risk: CallFeatures["risk"]): number {
  return risk === "high" ? 90 : risk === "med" ? 80 : 70;
}

// Latency limit in ms. Tighter for high-risk interactive flows.
export function latencyLimit(risk: CallFeatures["risk"]): number {
  return risk === "high" ? 2600 : risk === "med" ? 2200 : 2000;
}

export function eur(n: number): string {
  return "\u20AC" + n.toFixed(4);
}

export interface RouteInput {
  taskType: TaskType;
  features: CallFeatures;
  effectivePromptTokens: number; // after compression
  completionTokens: number;
}

/**
 * The router in one sentence: pick the cheapest model that is good enough
 * for this task, and be able to show why every other model lost.
 */
export function routeCall(input: RouteInput, models: Model[]): { chosen: Model; candidates: Candidate[] } {
  const bar = qualityBar(input.features.risk);
  const latLimit = latencyLimit(input.features.risk);

  const scored = models.map((m) => {
    const quality = m.quality[input.taskType];
    const estCost =
      (input.effectivePromptTokens * m.inputPer1M + input.completionTokens * m.outputPer1M) / 1_000_000;
    return { model: m, quality, estCost };
  });

  // First pass: eliminate with hard reasons.
  const survivors = scored.filter((s) => {
    if (!s.model.euHosted) return false;
    if (input.effectivePromptTokens + input.completionTokens > s.model.contextWindow) return false;
    if (s.quality < bar) return false;
    if (s.model.latencyMs > latLimit) return false;
    return true;
  });

  // Pick the cheapest survivor; tie-break on speed.
  const chosen = survivors.slice().sort((a, b) => a.estCost - b.estCost || a.model.latencyMs - b.model.latencyMs)[0];
  if (!chosen) throw new Error("router: no surviving model; check models.json quality bars");

  const candidates: Candidate[] = scored
    .map((s) => {
      let verdict: Candidate["verdict"];
      let reason: string;
      if (s.model.id === chosen.model.id) {
        verdict = "chosen";
        reason = `Cheapest model above the quality bar of ${bar}. Quality ${s.quality}, latency ${s.model.latencyMs} ms.`;
      } else if (!s.model.euHosted) {
        verdict = "policy";
        reason = "Not EU-hosted, so blocked by this customer's policy.";
      } else if (input.effectivePromptTokens + input.completionTokens > s.model.contextWindow) {
        verdict = "policy";
        reason = `Context window ${(s.model.contextWindow / 1000).toFixed(0)}k is too small for this ${((input.effectivePromptTokens + input.completionTokens) / 1000).toFixed(1)}k-token call.`;
      } else if (s.quality < bar) {
        verdict = "too_weak";
        const cheaper = s.estCost < chosen.estCost;
        reason = cheaper
          ? `Cheaper (-${eur(chosen.estCost - s.estCost)}) but quality ${s.quality} is below the bar of ${bar}. Risk of wrong answers.`
          : `Quality ${s.quality} is below the bar of ${bar} and it is not cheaper either.`;
      } else if (s.model.latencyMs > latLimit) {
        verdict = "too_slow";
        reason = `Latency ${s.model.latencyMs} ms is over the ${latLimit} ms limit for this flow.`;
      } else {
        verdict = "too_expensive";
        const mult = chosen.estCost > 0 ? s.estCost / chosen.estCost : 0;
        const qd = s.quality - chosen.quality;
        reason = `Quality ${qd >= 0 ? "+" : ""}${qd} but ${mult >= 10 ? mult.toFixed(0) : mult.toFixed(1)}\u00D7 the cost. The task does not need it.`;
      }
      return { modelId: s.model.id, estCost: round6(s.estCost), quality: s.quality, verdict, reason };
    })
    .sort((a, b) => a.estCost - b.estCost);

  return { chosen: chosen.model, candidates };
}

export function round6(n: number): number {
  return Math.round(n * 1e6) / 1e6;
}
