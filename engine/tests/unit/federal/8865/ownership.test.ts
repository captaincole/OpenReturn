import { describe, expect, it } from "vitest";
import { makeTradeFactKey } from "../../../../src/facts/index.js";
import { hasRecordedSaleFact } from "../../../../src/federal/8865/ownership.js";

describe("hasRecordedSaleFact", () => {
  it.each([
    ["a whole quantity", makeTradeFactKey("etrade", "acme-2025-03-04-q10")],
    ["a fraction of a share", makeTradeFactKey("etrade", "acme-2025-03-04-q10.5")],
    ["an account with a dot in its slug", makeTradeFactKey("j.p.morgan", "acme-2025-03-04-q10")],
  ])("finds a recorded Form 8949 sale: %s", (_, key) => {
    const facts = [{ key, category: "investment_income", value: {} }];
    expect(hasRecordedSaleFact(facts, key)).toBe(true);
    expect(hasRecordedSaleFact(facts, `${key}.reported_basis`)).toBe(false);
    expect(hasRecordedSaleFact([], key)).toBe(false);
  });
});
