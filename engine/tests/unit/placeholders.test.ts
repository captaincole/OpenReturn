/*
 * The ID token grammar and the engine's refusal of a token (placeholders.ts):
 * a token in place of a number must fail loudly, and the error must keep keys private.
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
import { decisionRow, identityFact } from "../helpers/fixtureBuilders.js";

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
    ["key[SSN-12345]suffix", true],
    ["key[ssn-0012]suffix", true],
    ["ACCT–1", true],
    ["BANK-1", true],
    ["Checking BANK-1", true],
    ["Bank 1", false],
    ["SSN 666 12 3456", false],
    ["SSN 666.12.3456", false],
    ["SSN 666–12–3456", false],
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
    ).toEqual(["value.fields[0].fields[0]", "value.fields[1][1]"]);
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

  it("identifies rows and nested fields by position only", () => {
    let error: unknown;
    try {
      assertNoPlaceholders({
        facts: [
          { key: "identity.ssn", value: "[SSN-1]" },
          { key: `employer.${SECRET}`, value: { [SECRET]: { ssn: "[SSN-1]" }, wages: 1 } },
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
      "fact[0].value",
      "fact[1].value.fields[0].fields[0]",
      "assumption[0].value.fields[0]",
      "decision[0].decision.fields[0]",
    ]);
    expect(message).not.toContain(SECRET);
    expect(message).not.toContain("666");
  });
});

describe("tokens in keys", () => {
  it("checks nested property names in both modes", () => {
    const value = [{ "[SSN-12345]": "x", "ACCT-1": "y" }];
    expect(placeholderPaths(value)).toEqual(["value[0].fields[0].key"]);
    expect(placeholderPaths(value, "value", true)).toEqual([
      "value[0].fields[0].key",
      "value[0].fields[1].key",
    ]);
  });

  it("accepts a generated bank slug in fact keys and decision references", () => {
    const key = "account.bank-1.interest";
    expect(() =>
      assertNoPlaceholders({
        facts: [{ key, value: { payerName: "Bank 1", box1: 4500 } }],
        decisions: [
          { decisionKey: "decisions.interest", decision: true, supportingFactKeys: [key] },
        ],
      }),
    ).not.toThrow();
    expect(looksLikePlaceholder("account.[BANK-1].interest")).toBe(true);
    expect(looksLikePlaceholder("account.ACCT-1.interest")).toBe(true);
  });

  it("checks fact, assumption, decision and supporting fact keys", () => {
    const key = "account.ACCT-1";
    const fact = { key, value: "checking" };
    expect(() => assertNoPlaceholders({ facts: [fact], decisions: [] })).toThrow(PlaceholderError);
    expect(() => assertNoPlaceholders({ facts: [], assumptions: [fact], decisions: [] })).toThrow(
      PlaceholderError,
    );
    const decisions = [{ decisionKey: key, decision: true }];
    expect(() => assertNoPlaceholders({ facts: [], decisions })).toThrow(PlaceholderError);
    const linked = [{ decisionKey: "test", decision: true, supportingFactKeys: [key] }];
    expect(() => assertNoPlaceholders({ facts: [], decisions: linked })).toThrow(PlaceholderError);
  });
});

describe("evaluateScenario refuses a token in a current row", () => {
  const filing = { id: "f", taxYear: 2025 };
  const ssn = identityFact({ userId: "u", taxYear: 2025, suffix: "ssn", value: "666-12-3456" });
  const token = { ...ssn, value: "[SSN-1]" };
  const decisions = [
    decisionRow({
      userId: ssn.userId,
      taxYear: filing.taxYear,
      key: "decisions.scope.must_file_federal",
      decision: true,
      rationale: "Test Form 1040.",
    }),
  ];

  it("throws before any form is evaluated", () => {
    expect(() => evaluateScenario({ filing, facts: [token], decisions })).toThrow(PlaceholderError);
  });

  it("passes when a newer row with the real number replaces the token", () => {
    // Rows come newest first, so only the first SSN is current.
    const result = evaluateScenario({ filing, facts: [ssn, token], decisions });
    expect(result.facts).toEqual([ssn]);
    const form = result.forms.get("form-1040");
    const field = form?.fields.find((item) => item.fieldId === "form-1040.header.ssn");
    expect(field?.result).toMatchObject({ ok: true, value: "666123456" });
  });

  it("refuses a near copy of a token on a refund account", () => {
    const facts = [{ ...ssn, key: "refund_deposit.account_1", value: { accountNumber: "ACCT-1" } }];
    expect(() => evaluateScenario({ filing, facts, decisions })).toThrow(PlaceholderError);
  });
});
