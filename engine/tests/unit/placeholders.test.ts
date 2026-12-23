/*
 * The ID token grammar and the engine's refusal of a token (placeholders.ts):
 * an exact token in place of a number must fail loudly, the error must keep keys
 * private, and text that only resembles a token is ordinary tax data.
 */

import { describe, expect, it } from "vitest";
import { evaluateScenario } from "../../src/index.js";
import {
  assertNoPlaceholders,
  containsPlaceholder,
  PLACEHOLDER_KINDS,
  PLACEHOLDER_RE,
  PlaceholderError,
  placeholderPaths,
} from "../../src/placeholders.js";
import { decisionRow, identityFact } from "../helpers/fixtureBuilders.js";

describe("the token grammar", () => {
  /* The list is the one source of kinds: a kind added to it is a token with no other change. */
  it.each(PLACEHOLDER_KINDS)("[%s-n] is a token", (kind) => {
    expect(containsPlaceholder(`[${kind}-1]`)).toBe(true);
    expect(containsPlaceholder(`payer.[${kind}-12].name`)).toBe(true);
    expect(`a [${kind}-3] b`.match(PLACEHOLDER_RE)).toEqual([`[${kind}-3]`]);
  });

  it("a letter after the number is the same value in another spelling", () => {
    expect("[SSN-1b] and [NOTE-1b]".match(PLACEHOLDER_RE)).toEqual(["[SSN-1b]"]);
    expect(containsPlaceholder("[SSN-1B]")).toBe(false);
    expect(containsPlaceholder("[SSN-1abc]")).toBe(false);
  });

  it("a birth date shows its year, and no other kind does", () => {
    expect("[DOB-1982-1], [DOB-1982-1b] and [DOB-2]".match(PLACEHOLDER_RE)).toEqual([
      "[DOB-1982-1]",
      "[DOB-1982-1b]",
      "[DOB-2]",
    ]);
    for (const text of ["[SSN-1982-1]", "[DOB-82-1]", "[DOB-1982-]", "[DOB-1982-01]"]) {
      expect(containsPlaceholder(text)).toBe(false);
    }
  });

  it("finds every token with the global regex, and none in a value that is not text", () => {
    expect([..."a [SSN-1] b [ACCT-3]".matchAll(PLACEHOLDER_RE)].map((match) => match[0])).toEqual([
      "[SSN-1]",
      "[ACCT-3]",
    ]);
    expect(containsPlaceholder("spouse [SSN-2], routing [RTN-1]")).toBe(true);
    expect(containsPlaceholder(42)).toBe(false);
    expect(containsPlaceholder(undefined)).toBe(false);
  });

  /*
   * A copy the model got wrong. Whether it may be stored is decided where the
   * field is known to hold an ID; the engine cannot tell it from the text below.
   */
  it.each([
    "[SSN-0]",
    "[SSN-01]",
    "[SSN-]",
    "[ssn-1]",
    "[ACCT 1]",
    "[BANK-1]",
    "[ACCOUNT-1]",
    "[REDACTED]",
    "SSN-1",
    "ACCT-1",
    "ACCT_1",
    "ACCT–1",
    "acct 1",
  ])("the near copy %j is not a token", (text) => {
    expect(containsPlaceholder(text)).toBe(false);
  });

  /* Keys the ingest tools build from a payer's name, and words a taxpayer or a form uses. */
  it.each([
    "account.ally-bank-2.interest",
    "account.us-bank-1.dividends",
    "account.bank-1.interest",
    "retirement.us-bank-401-k-plan.code-7-1000000",
    "business.food-bank-2.gross_receipts",
    "rental.west-bank-2.rents",
    "dependents.tin-2.first_name",
    "US Bank 401(k) Plan",
    "Schwab Acct 2",
    "Fidelity acct 401(k)",
    "Vanguard ACCT 529 plan",
    "IRA acct 1 and acct 2 rollover",
    "Tin 10 Holdings",
    "RTN 7 LLC",
    "Unit ACCT-2",
    "First Bank-1",
    "Checking BANK-1",
    "EIN 2",
    "EIN 12",
    "EIN 12-3456789",
    "SSN 1 of 2",
    "SSN 666 12 3456",
    "666-12-3456",
    "ITIN 7 application",
    "See [Box 12] of the W-2",
    "[CA 540]",
    "[Form 540]",
    "[Line 16]",
    "[Sch 1]",
    "[Stmt 1]",
    "Paid [Jan 15]",
    "CALL AAPL [JAN 17] 150",
    "Form W-2",
    "Apt 3",
  ])("%j is not a token", (text) => {
    expect(containsPlaceholder(text)).toBe(false);
  });
});

describe("placeholderPaths", () => {
  it("lists nested tokens by position", () => {
    expect(
      placeholderPaths({ employee: { ssn: "[SSN-1]", name: "Pat" }, items: ["x", "[EIN-1]"] }),
    ).toEqual(["value.fields[0].fields[0]", "value.fields[1][1]"]);
  });

  it("checks property names, and only for an exact token", () => {
    expect(placeholderPaths([{ "[SSN-12345]": "x", "ACCT-1": "y", "[SSN-01]": "z" }])).toEqual([
      "value[0].fields[0].key",
    ]);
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

  it("checks fact, assumption, decision and supporting fact keys", () => {
    const key = "payer.[TIN-1].interest";
    const fact = { key, value: 120 };
    expect(() => assertNoPlaceholders({ facts: [fact], decisions: [] })).toThrow(PlaceholderError);
    expect(() => assertNoPlaceholders({ facts: [], assumptions: [fact], decisions: [] })).toThrow(
      PlaceholderError,
    );
    const decisions = [{ decisionKey: key, decision: true }];
    expect(() => assertNoPlaceholders({ facts: [], decisions })).toThrow(PlaceholderError);
    const linked = [{ decisionKey: "test", decision: true, supportingFactKeys: [key] }];
    expect(() => assertNoPlaceholders({ facts: [], decisions: linked })).toThrow(PlaceholderError);
  });

  it("accepts keys and values that only resemble a token", () => {
    const key = "account.ally-bank-2.interest";
    expect(() =>
      assertNoPlaceholders({
        facts: [
          { key, value: { payerName: "First Bank-2", box1: 4500 } },
          { key: "k1.footnote", value: "see [Box 20] code Z and [Line 16]" },
        ],
        assumptions: [{ key: "investment.payer_name", value: "Schwab Acct 2" }],
        decisions: [
          { decisionKey: "decisions.acct-1", decision: "EIN 2", supportingFactKeys: [key] },
        ],
      }),
    ).not.toThrow();
  });
});

describe("evaluateScenario and tokens in a current row", () => {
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
  const headerSsn = (facts: (typeof ssn)[]) =>
    evaluateScenario({ filing, facts, decisions })
      .forms.get("form-1040")
      ?.fields.find((item) => item.fieldId === "form-1040.header.ssn")?.result;

  it("throws before any form is evaluated", () => {
    expect(() => evaluateScenario({ filing, facts: [token], decisions })).toThrow(PlaceholderError);
  });

  it("refuses a token in a fact key", () => {
    const facts = [ssn, { ...ssn, id: "keyed", key: "account.[ACCT-1].interest", value: 120 }];
    expect(() => evaluateScenario({ filing, facts, decisions })).toThrow(PlaceholderError);
  });

  it("passes when a newer row with the real number replaces the token", () => {
    // Rows come newest first, so only the first SSN is current.
    const result = evaluateScenario({ filing, facts: [ssn, token], decisions });
    expect(result.facts).toEqual([ssn]);
    expect(headerSsn([ssn, token])).toMatchObject({ ok: true, value: "666123456" });
  });

  /* Rows a return may already hold: one of them must never stop the whole return. */
  it.each([
    ["account.ally-bank-2.interest", { payerName: "Ally Bank", box1: 120 }],
    ["account.first-bank-2.interest", { payerName: "First Bank-2", box1: 100 }],
    ["account.bank-1.interest", { payerName: "Bank-1", box1: 100 }],
    ["rental.property_1.description", "Duplex [unit 2]"],
    ["business.name", "Acct 1 Bookkeeping"],
    ["interest.payer_9.name", "Chase Savings Acct 123"],
  ])("evaluates a return that holds the fact %s", (key, value) => {
    const row = { ...ssn, id: "ordinary", category: "other", key, value };
    expect(headerSsn([ssn, row])).toMatchObject({ ok: true, value: "666123456" });
  });
});
