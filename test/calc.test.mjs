import test from "node:test";
import assert from "node:assert/strict";
import { quoteRoute, rankRoutes, safetyScore, receiptId } from "../src/calc.js";

test("quoteRoute deducts fixed and percentage fees before converting", () => {
  const q = quoteRoute(100, { name: "Anchor", rate: 1500, feePct: 1, fixedFeeUsd: 1 });
  assert.equal(q.feeUsd, 1.99);
  assert.equal(Math.round(q.netNgn), 147015);
  assert.ok(q.effectiveRate < 1500);
});

test("rankRoutes picks highest net naira, not highest headline rate", () => {
  const ranked = rankRoutes(100, [
    { name: "High rate, high fee", rate: 1550, feePct: 5, fixedFeeUsd: 0 },
    { name: "Lower rate, no fee", rate: 1500, feePct: 0, fixedFeeUsd: 0 },
  ]);
  assert.equal(ranked[0].name, "Lower rate, no fee");
});

test("invalid inputs return null", () => {
  assert.equal(quoteRoute(0, { rate: 1500, feePct: 1 }), null);
  assert.equal(quoteRoute(10, { rate: 1500, feePct: 1, fixedFeeUsd: 10 }), null);
});

test("safetyScore weights memo and address most", () => {
  assert.equal(safetyScore(["memo", "address"]), 50);
  assert.equal(safetyScore(["memo", "address", "quote", "test", "name"]), 100);
});

test("receiptId fits Stellar memo limit", () => {
  assert.ok(receiptId().length <= 28);
});
