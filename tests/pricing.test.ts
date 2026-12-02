import test from "node:test";
import assert from "node:assert/strict";
import modelsJson from "../data/models.json";
import { priceCall } from "../lib/pricing";
import { Model } from "../lib/types";

const models = (modelsJson as { models: Model[] }).models;

test("breakdown sums to baseline minus cost", () => {
  const p = priceCall({ promptTokens: 5000, completionTokens: 800, compressedTokensSaved: 700, cacheHit: false, chosenModelId: "meta-llama/llama-3.3-70b-instruct" }, models);
  const sum = p.savingsBreakdown.routing + p.savingsBreakdown.caching + p.savingsBreakdown.compression;
  assert.ok(Math.abs(sum - (p.baselineCost - p.cost)) < 1e-5, `${sum} != ${p.baselineCost - p.cost}`);
});

test("cache hit makes cost zero and never negative savings", () => {
  const p = priceCall({ promptTokens: 400, completionTokens: 120, compressedTokensSaved: 0, cacheHit: true, chosenModelId: "mistralai/mistral-small-3.2-24b-instruct" }, models);
  assert.equal(p.cost, 0);
  assert.ok(p.savingsPct <= 100 && p.savingsPct >= 0);
});

test("baseline is the single strong default model without cache or compression", () => {
  const p = priceCall({ promptTokens: 10000, completionTokens: 1000, compressedTokensSaved: 2000, cacheHit: false, chosenModelId: "mistralai/ministral-3b-2512" }, models);
  const def = models.find((m) => m.id === "anthropic/claude-sonnet-4.6")!;
  const expected = (10000 * def.inputPer1M + 1000 * def.outputPer1M) / 1e6;
  assert.ok(Math.abs(p.baselineCost - expected) < 1e-5);
});
