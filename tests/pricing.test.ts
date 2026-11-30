import test from "node:test";
import assert from "node:assert/strict";
import modelsJson from "../data/models.json";
import { priceCall } from "../lib/pricing";
import { Model } from "../lib/types";

const models = (modelsJson as { models: Model[] }).models;

test("breakdown sums to baseline minus cost", () => {
  const p = priceCall({ promptTokens: 5000, completionTokens: 800, compressedTokensSaved: 700, cacheHit: false, chosenModelId: "m-llama-70b" }, models);
  const sum = p.savingsBreakdown.routing + p.savingsBreakdown.caching + p.savingsBreakdown.compression;
  assert.ok(Math.abs(sum - (p.baselineCost - p.cost)) < 1e-5, `${sum} != ${p.baselineCost - p.cost}`);
});

test("cache hit makes cost zero and never negative savings", () => {
  const p = priceCall({ promptTokens: 400, completionTokens: 120, compressedTokensSaved: 0, cacheHit: true, chosenModelId: "m-mistral-small" }, models);
  assert.equal(p.cost, 0);
  assert.ok(p.savingsPct <= 100 && p.savingsPct >= 0);
});

test("baseline is the frontier price without cache or compression", () => {
  const p = priceCall({ promptTokens: 10000, completionTokens: 1000, compressedTokensSaved: 2000, cacheHit: false, chosenModelId: "m-phi4-mini" }, models);
  const frontier = models.filter((m) => m.tier === "frontier" && m.euHosted).sort((a, b) => b.outputPer1M - a.outputPer1M)[0];
  const expected = (10000 * frontier.inputPer1M + 1000 * frontier.outputPer1M) / 1e6;
  assert.ok(Math.abs(p.baselineCost - expected) < 1e-5);
});
