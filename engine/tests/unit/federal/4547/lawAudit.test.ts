/*
 * Law-audit findings of Form 4547 (docs/law-audit/fixes/4547.md): a prior
 * Trump account election, an empty foreign country, the elector's full middle
 * name, the spouse elector's phone and email, and the year the election is
 * made. The synthetic taim scenario is the base (Taim elects for Nell and Corin).
 */

import { describe, expect, it } from "vitest";
import {
  makeTrumpAccountElectionFactKey,
  SPOUSE_KEYS,
  type TrumpAccountElectionFactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../src/index.js";
import { taimDecisions } from "../../../scenarios/synthetic/taim/decisions.js";
import {
  CORIN_ELECTION,
  CORIN_SLUG,
  NELL_ELECTION,
  NELL_SLUG,
  TAIM_TAX_YEAR,
  TAIM_USER_ID,
  taimFacts,
} from "../../../scenarios/synthetic/taim/facts.js";

const NELL_KEY = makeTrumpAccountElectionFactKey(NELL_SLUG);
const CORIN_KEY = makeTrumpAccountElectionFactKey(CORIN_SLUG);
const FORM = "form-4547";

const row = (category: string, key: string, value: unknown): TaxFactRow => ({
  id: `f-test-${key}`,
  userId: TAIM_USER_ID,
  taxYear: TAIM_TAX_YEAR,
  category,
  key,
  value,
  sourceNote: "test",
  createdAt: "2026-11-28T00:00:00Z",
});

/* taim's facts with each key replaced (undefined drops it) and new keys added. */
function factsWith(changes: Record<string, [string, unknown] | undefined>): TaxFactRow[] {
  const kept = taimFacts
    .filter((fact) => !(fact.key in changes) || changes[fact.key] !== undefined)
    .map((fact) => {
      const change = changes[fact.key];
      return change ? row(change[0], fact.key, change[1]) : fact;
    });
  const added = Object.entries(changes)
    .filter(([key, change]) => change && !taimFacts.some((fact) => fact.key === key))
    .map(([key, change]) => row(change![0], key, change![1]));
  return [...kept, ...added];
}

const election = (value: TrumpAccountElectionFactValue): [string, unknown] => ["dependents", value];

function evaluate(facts: TaxFactRow[]) {
  const result = evaluateScenario({
    filing: { id: "form-4547-law-audit", taxYear: TAIM_TAX_YEAR },
    facts,
    decisions: taimDecisions,
    authEmail: null,
  });
  const form = result.forms.get(FORM);
  const value = (id: string) => {
    const found = form?.fields.find((each) => each.fieldId === `${FORM}.${id}`)?.result;
    return found?.ok ? found.value : undefined;
  };
  return { value, missing: form?.missingInputs ?? [] };
}

describe("4547-F1: a child with a prior Trump account election gets no new one (account-beneficiary::b01)", () => {
  it("a prior election: no account to open, so Corin (no pilot election) leaves the form", () => {
    const run = evaluate(
      factsWith({ [CORIN_KEY]: election({ ...CORIN_ELECTION, priorAccountElection: true }) }),
    );
    expect(run.value("0.line.1a_child_first_name_col_b")).toBeUndefined();
    expect(run.value("0.line.6_authorized_to_open_account_col_a")).toBe(true);
  });

  it("no answer: line 6 waits and the election is asked", () => {
    const run = evaluate(
      factsWith({ [CORIN_KEY]: election({ ...CORIN_ELECTION, priorAccountElection: undefined }) }),
    );
    expect(run.value("0.line.6_authorized_to_open_account_col_b")).toBeUndefined();
    expect(run.missing).toContain(CORIN_KEY);
  });
});

describe("4547-F2: an empty foreign country is a U.S. address (face-part-ii::b01)", () => {
  it("lines 5d to 5f print, and 5g stays blank", () => {
    const address = { ...CORIN_ELECTION.address!, foreignCountry: "" };
    const run = evaluate(factsWith({ [CORIN_KEY]: election({ ...CORIN_ELECTION, address }) }));
    expect([
      run.value("0.line.5d_child_county_col_b"),
      run.value("0.line.5e_child_state_col_b"),
      run.value("0.line.5f_child_zip_col_b"),
    ]).toEqual(["Bell", "TX", "76502"]);
    expect(run.value("0.line.5g_child_foreign_country_col_b")).toBeUndefined();
  });

  it("an empty country with no state: the address waits", () => {
    const { state: _state, ...rest } = CORIN_ELECTION.address!;
    const address = { ...rest, foreignCountry: "" };
    const run = evaluate(factsWith({ [CORIN_KEY]: election({ ...CORIN_ELECTION, address }) }));
    expect(run.missing).toContain(CORIN_KEY);
  });
});

describe("4547-F3: Part I prints the full middle name (face-part-i::b01, specific-instructions::b01)", () => {
  it("the stated middle name, not the initial", () => {
    expect(evaluate(taimFacts).value("0.header.parent_middle_name")).toBe("Rowan");
  });

  it("a middle initial with no middle name: Part I asks for it", () => {
    const run = evaluate(factsWith({ "identity.name.middle": undefined }));
    expect(run.value("0.header.parent_middle_name")).toBeUndefined();
    expect(run.missing).toContain("identity.name.middle");
  });
});

describe("4547-F4: a spouse elector's own phone and email (face-part-i::b01)", () => {
  const spouseElects = {
    [NELL_KEY]: election({ ...NELL_ELECTION, elector: "spouse" }),
    [CORIN_KEY]: undefined,
    [SPOUSE_KEYS.phone]: ["identity", "254-555-0199"] as [string, unknown],
    [SPOUSE_KEYS.email]: ["identity", "ilse@example.com"] as [string, unknown],
  };

  it("prints the spouse's phone and email", () => {
    const run = evaluate(factsWith(spouseElects));
    expect(run.value("0.header.parent_phone")).toBe("2545550199");
    expect(run.value("0.header.parent_email")).toBe("ilse@example.com");
  });

  it("asks for the spouse's phone, never prints the taxpayer's", () => {
    const run = evaluate(factsWith({ ...spouseElects, [SPOUSE_KEYS.phone]: undefined }));
    expect(run.value("0.header.parent_phone")).toBeUndefined();
    expect(run.missing).toContain(SPOUSE_KEYS.phone);
  });
});

describe("4547-F5: under 18 at the end of the year the election is made (26 U.S.C. 530A(b)(2)(A))", () => {
  const born2009 = (electionYear?: number) =>
    factsWith({
      [CORIN_KEY]: election({
        ...CORIN_ELECTION,
        electionYear,
        child: { ...CORIN_ELECTION.child!, dob: "03/01/2009" },
      }),
    });

  it("born in 2009, elected in 2026: line 6 is checked", () => {
    expect(evaluate(born2009()).value("0.line.6_authorized_to_open_account_col_b")).toBe(true);
  });

  it("born in 2009, a late return filed in 2027: 18 at the end of 2027, no account (Corin leaves the form)", () => {
    expect(evaluate(born2009(2027)).value("0.line.1a_child_first_name_col_b")).toBeUndefined();
  });
});
