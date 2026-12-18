/*
 * The ID token grammar and the engine's refusal of a token (placeholders.ts):
 * a token in place of a number must fail loudly, and the error names keys only.
 */

import { describe, expect, it } from "vitest";
import { evaluateScenario } from "../../src/index.js";
import {
  assertNoPlaceholders,
  containsPlaceholder,
  isPlaceholder,
  looksLikePlaceholder,
  PLACEHOLDER_RE,
  PlaceholderError,
  placeholderPaths,
} from "../../src/placeholders.js";
import { loadScenario } from "../scenarios/index.js";

describe("the token grammar", () => {
  it.each([
    ["[SSN-1]", true],
    ["[ITIN-2]", true],
    ["[ATIN-3]", true],
    ["[EIN-12]", true],
    ["[TIN-1]", true],
    ["[RTN-1]", true],
    ["[ACCT-4]", true],
    ["[BANK-1]", false],
    ["[SSN-0]", false],
    ["[SSN-]", false],
    ["SSN-1", false],
    ["[ssn-1]", false],
    ["[SSN-1] ", false],
  ])("isPlaceholder(%j) is %s", (value, expected) => {
    expect(isPlaceholder(value)).toBe(expected);
  });

  it("finds a token inside text, and every token with the global regex", () => {
    expect(containsPlaceholder("spouse [SSN-2], routing [RTN-1]")).toBe(true);
    expect(containsPlaceholder("ACCT-1 without brackets")).toBe(false);
    expect(containsPlaceholder(42)).toBe(false);
    expect([..."a [SSN-1] b [ACCT-3]".matchAll(PLACEHOLDER_RE)].map((match) => match[0])).toEqual([
      "[SSN-1]",
      "[ACCT-3]",
    ]);
  });

  it.each([
    ["[SSN-1]", true],
    ["ACCT-1", true],
    ["[ACCT-01]", true],
    ["[acct-1]", true],
    ["[ACCT 1]", true],
    ["ACCT_1", true],
    ["acct 1", true],
    ["[BANK-1]", true],
    ["for [ssn-2] only", true],
    ["Apt 3", false],
    ["EIN 12-3456789", false],
    ["acct 4455667788", false],
    ["666-12-3456", false],
    ["Form W-2", false],
    ["CA-540", false],
  ])("looksLikePlaceholder(%j) is %s", (value, expected) => {
    expect(looksLikePlaceholder(value)).toBe(expected);
  });

  it("lists the paths of nested tokens", () => {
    expect(
      placeholderPaths({ employee: { ssn: "[SSN-1]", name: "Pat" }, items: ["x", "[EIN-1]"] }),
    ).toEqual(["value.employee.ssn", "value.items[1]"]);
  });
});

describe("assertNoPlaceholders", () => {
  const SECRET = "666-12-3456";

  it("passes rows with real numbers", () => {
    expect(() =>
      assertNoPlaceholders({
        facts: [{ key: "identity.ssn", value: SECRET }],
        decisions: [{ decisionKey: "decisions.x", decision: "yes" }],
      }),
    ).not.toThrow();
  });

  it("names the fact, assumption and decision keys, and no value", () => {
    let error: unknown;
    try {
      assertNoPlaceholders({
        facts: [
          { key: "identity.ssn", value: "[SSN-1]" },
          { key: "employer.acme", value: { employee: { ssn: "[SSN-1]" }, wages: 1 } },
          { key: "identity.spouse.ssn", value: SECRET },
        ],
        assumptions: [{ key: "refund_deposit.account_1", value: { routingNumber: "[RTN-1]" } }],
        decisions: [{ decisionKey: "decisions.y", decision: { who: "[SSN-2]" } }],
      });
    } catch (err) {
      error = err;
    }
    expect(error).toBeInstanceOf(PlaceholderError);
    const message = (error as Error).message;
    expect((error as PlaceholderError).locations).toEqual([
      "fact identity.ssn",
      "fact employer.acme.employee.ssn",
      "assumption refund_deposit.account_1.routingNumber",
      "decision decisions.y.who",
    ]);
    expect(message).not.toContain(SECRET);
    expect(message).not.toContain("666");
  });
});

describe("evaluateScenario refuses a token in a current row", () => {
  it("throws before any form is evaluated", async () => {
    const scenario = await loadScenario("bair");
    const facts = scenario.facts.map((fact) =>
      fact.key === "identity.ssn" ? { ...fact, value: "[SSN-1]" } : fact,
    );
    expect(() =>
      evaluateScenario({
        filing: { id: "f", taxYear: 2025 },
        facts,
        decisions: scenario.decisions,
      }),
    ).toThrow(PlaceholderError);
  });

  it("passes when a newer row with the real number replaces the token", async () => {
    const scenario = await loadScenario("bair");
    const ssnRow = scenario.facts.find((fact) => fact.key === "identity.ssn")!;
    /* Rows come newest first: the real number is current, the token is superseded. */
    const facts = [
      ssnRow,
      { ...ssnRow, value: "[SSN-1]" },
      ...scenario.facts.filter((fact) => fact !== ssnRow),
    ];
    expect(() =>
      evaluateScenario({
        filing: { id: "f", taxYear: 2025 },
        facts,
        decisions: scenario.decisions,
      }),
    ).not.toThrow();
  });

  it("refuses a near copy of a token on a refund account", async () => {
    const scenario = await loadScenario("bair");
    const facts = [
      { ...scenario.facts[0], key: "refund_deposit.account_1", value: { accountNumber: "ACCT-1" } },
      ...scenario.facts,
    ];
    expect(() =>
      evaluateScenario({
        filing: { id: "f", taxYear: 2025 },
        facts,
        decisions: scenario.decisions,
      }),
    ).toThrow(PlaceholderError);
  });
});
