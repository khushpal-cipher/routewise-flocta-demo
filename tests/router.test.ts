import test from "node:test";
import assert from "node:assert/strict";
import modelsJson from "../data/models.json";
import { routeCall, qualityBar } from "../lib/router";
import { Model } from "../lib/types";

const models = (modelsJson as { models: Model[] }).models;

test("quality bars are 70/80/90 by risk", () => {
  assert.equal(qualityBar("low"), 70);
  assert.equal(qualityBar("med"), 80);
  assert.equal(qualityBar("high"), 90);
});

test("low-risk FAQ picks a cheap economy model", () => {
  const { chosen } = routeCall(
    { taskType: "faq", features: { complexity: 1, risk: "low", needsJson: false }, effectivePromptTokens: 500, completionTokens: 150 },
    models
  );
  assert.equal(chosen.tier, "economy");
});

test("high-risk contract check picks frontier and explains losers", () => {
  const { chosen, candidates } = routeCall(
    { taskType: "contract_check", features: { complexity: 4, risk: "high", needsJson: true }, effectivePromptTokens: 8000, completionTokens: 600 },
    models
  );
  assert.equal(chosen.tier, "frontier");
  const verdicts = new Set(candidates.map((c) => c.verdict));
  assert.ok(verdicts.has("too_weak"), "expected some too_weak candidates");
  for (const c of candidates) assert.ok(c.reason.length > 10, "every candidate needs a reason");
});

test("non-EU model always loses on policy", () => {
  // the live Flocta catalogue is all-EU; add a fake non-EU model to test the rule
  const withUs = [...models, { ...models[0], id: "test/us-model", euHosted: false, inputPer1M: 0.001, outputPer1M: 0.001 }];
  const { candidates } = routeCall(
    { taskType: "faq", features: { complexity: 1, risk: "low", needsJson: false }, effectivePromptTokens: 500, completionTokens: 150 },
    withUs
  );
  const us = candidates.find((c) => c.modelId === "test/us-model")!;
  assert.equal(us.verdict, "policy");
});

test("chosen model is the cheapest survivor", () => {
  const { chosen, candidates } = routeCall(
    { taskType: "translation", features: { complexity: 2, risk: "low", needsJson: false }, effectivePromptTokens: 1200, completionTokens: 800 },
    models
  );
  const passing = candidates.filter((c) => c.verdict === "chosen" || c.verdict === "too_expensive");
  const chosenCand = candidates.find((c) => c.modelId === chosen.id)!;
  assert.equal(chosenCand.verdict, "chosen");
  for (const c of passing) if (c.verdict === "too_expensive") assert.ok(c.estCost >= chosenCand.estCost);
});
