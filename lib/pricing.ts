import { Call, Model } from "./types";

/**
 * Single source of truth for every number on the dashboard.
 * Cards, charts and tables only sum the output of priceCall().
 */
export interface PriceInput {
  promptTokens: number;
  completionTokens: number;
  compressedTokensSaved: number;
  cacheHit: boolean;
  chosenModelId: string;
}

export function priceCall(input: PriceInput, models: Model[]): Pick<Call, "cost" | "baselineCost" | "savingsPct" | "savingsBreakdown"> {
  const byId = new Map(models.map((m) => [m.id, m]));
  const chosen = byId.get(input.chosenModelId);
  if (!chosen) throw new Error(`priceCall: unknown model ${input.chosenModelId}`);

  // Baseline: the same call on one strong default model, with no cache and no
  // compression. "Without router" = a team that points everything at a single
  // good model. We use Claude Sonnet 4.6, a realistic default, not the most
  // expensive model in the catalogue.
  const baselineModel = byId.get("anthropic/claude-sonnet-4.6")
    ?? models.filter((m) => m.tier === "frontier" && m.euHosted)
      .sort((a, b) => b.outputPer1M - a.outputPer1M)[0];
  const baselineCost =
    (input.promptTokens * baselineModel.inputPer1M + input.completionTokens * baselineModel.outputPer1M) / 1_000_000;

  // Actual cost on the chosen model, applying compression then cache.
  const effectivePrompt = Math.max(0, input.promptTokens - input.compressedTokensSaved);
  const fullChosen = (input.promptTokens * chosen.inputPer1M + input.completionTokens * chosen.outputPer1M) / 1_000_000;
  const withCompression = (effectivePrompt * chosen.inputPer1M + input.completionTokens * chosen.outputPer1M) / 1_000_000;
  const cost = input.cacheHit ? 0 : withCompression;

  // Breakdown sums to baseline - cost.
  const routing = baselineCost - fullChosen;
  const compression = fullChosen - withCompression;
  const caching = withCompression - cost;

  const savingsPct = baselineCost > 0 ? (1 - cost / baselineCost) * 100 : 0;
  const r6 = (n: number) => Math.round(n * 1e6) / 1e6;
  return {
    cost: r6(cost),
    baselineCost: r6(baselineCost),
    savingsPct: Math.round(savingsPct * 10) / 10,
    savingsBreakdown: { routing: r6(routing), caching: r6(caching), compression: r6(compression) },
  };
}
