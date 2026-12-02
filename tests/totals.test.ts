import test from "node:test";
import assert from "node:assert/strict";
import callsJson from "../data/calls.json";
import dailyJson from "../data/daily.json";
import sessionsJson from "../data/sessions.json";
import { Call, DayRow, Session } from "../lib/types";

const calls = callsJson as Call[];
const daily = dailyJson as DayRow[];
const sessions = sessionsJson as Session[];

test("overview totals equal the sum of the calls", () => {
  const sumCalls = calls.reduce((s, c) => s + c.cost, 0);
  const sumDaily = daily.reduce((s, d) => s + d.spend, 0);
  assert.ok(Math.abs(sumCalls - sumDaily) < 0.5, `calls ${sumCalls} vs daily ${sumDaily}`);
  assert.equal(daily.reduce((s, d) => s + d.calls, 0), calls.length);
});

test("every session's call ids resolve and every call belongs to a session", () => {
  const callIds = new Set(calls.map((c) => c.id));
  let linked = 0;
  for (const s of sessions) for (const id of s.callIds) { assert.ok(callIds.has(id), `${s.id} -> ${id}`); linked++; }
  assert.equal(linked, calls.length);
});

test("savings land in the honest 60-80% band", () => {
  const cost = calls.reduce((s, c) => s + c.cost, 0);
  const base = calls.reduce((s, c) => s + c.baselineCost, 0);
  const pct = (1 - cost / base) * 100;
  assert.ok(pct >= 60 && pct <= 80, `savings ${pct.toFixed(1)}%`);
});

test("every call's breakdown sums to baseline minus cost", () => {
  for (const c of calls) {
    const sum = c.savingsBreakdown.routing + c.savingsBreakdown.caching + c.savingsBreakdown.compression;
    assert.ok(Math.abs(sum - (c.baselineCost - c.cost)) < 2e-5, c.id);
  }
});
