/*
 * Form 540 law audit findings (docs/law-audit/fixes/540.md), each on a whole
 * return. The synthetic jarna scenario (a joint return) and tcb-ca-007 (a
 * separate return) are the bases, changed one answer at a time. Block ids are
 * in ca-540-inst-2025::sec:: unless named.
 */

import { describe, expect, it } from "vitest";
import { RETURN_HEADER_KEYS, SPOUSE_KEYS, makeW2FactKey } from "../../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../../src/facts/rows.js";
import { evaluateScenario, pendingInputs } from "../../../../../src/index.js";
import { decisionRow } from "../../../../helpers/fixtureBuilders.js";
import { jarnaScenario } from "../../../../scenarios/synthetic/jarna/index.js";
import { tcbCa007Scenario } from "../../../../scenarios/tcb-ca-007/index.js";
import type { Scenario } from "../../../../types.js";

const DESIGN_W2 = makeW2FactKey("fogline-design");

/* A fact row shaped like one of the scenario's own. */
const added = (
  scenario: Scenario,
  key: string,
  value: unknown,
  category = "other",
): TaxFactRow => ({
  ...scenario.facts[0]!,
  id: `f-${key}`,
  category,
  key,
  value,
});

/* The scenario's facts with `replace` swapped in by key, `add` appended and `drop` removed. */
function factsOf(
  scenario: Scenario,
  replace: Record<string, unknown> = {},
  add: TaxFactRow[] = [],
  drop: string[] = [],
): TaxFactRow[] {
  return [
    ...scenario.facts
      .filter((fact) => !drop.includes(fact.key))
      .map((fact) => (fact.key in replace ? { ...fact, value: replace[fact.key] } : fact)),
    ...add,
  ];
}

const decisionOf = (scenario: Scenario, key: string, value: unknown): AIDecisionRow =>
  decisionRow({
    userId: scenario.userId,
    taxYear: scenario.taxYear,
    key,
    decision: value,
    rationale: "t",
  });

function evaluate(scenario: Scenario, facts = scenario.facts, extra: AIDecisionRow[] = []) {
  const decisions = [
    ...scenario.decisions.filter(
      (each) => !extra.some((one) => one.decisionKey === each.decisionKey),
    ),
    ...extra,
  ];
  const result = evaluateScenario({
    filing: { id: "form-540-law-audit", taxYear: scenario.taxYear },
    facts,
    decisions,
    authEmail: null,
  });
  const field = (id: string) =>
    result.forms.get("form-540")?.fields.find((each) => each.fieldId === `form-540.${id}`)?.result;
  const line = (id: string) => {
    const found = field(id);
    return found?.ok ? found.value : undefined;
  };
  const gap = (id: string) =>
    (field(id) as { unsupported?: boolean } | undefined)?.unsupported === true;
  const pending = pendingInputs(result);
  return { line, gap, pending: [...pending.pendingDecisions, ...pending.pendingFacts] };
}

describe("540-F1: the spouse's date of birth on a separate return (date-of-birth-dob::b01)", () => {
  it("prints on a separate return, as on a joint one", () => {
    const separate = evaluate(tcbCa007Scenario);
    expect(separate.line("header.spouse_date_of_birth")).toBe("09/22/1985");
    const joint = evaluate(jarnaScenario);
    expect(joint.line("header.spouse_date_of_birth")).toBe(
      jarnaScenario.facts.find((fact) => fact.key === SPOUSE_KEYS.dob)?.value,
    );
  });

  it("stays blank on a single return", () => {
    const single = evaluate(jarnaScenario, jarnaScenario.facts, [
      decisionOf(jarnaScenario, "decisions.scope.filing_status", "single"),
    ]);
    expect(single.line("header.spouse_date_of_birth")).toBeUndefined();
    expect(single.pending).not.toContain(SPOUSE_KEYS.dob);
  });

  it("is asked on a separate return that lacks it", () => {
    const run = evaluate(tcbCa007Scenario, factsOf(tcbCa007Scenario, {}, [], [SPOUSE_KEYS.dob]));
    expect(run.pending).toContain(SPOUSE_KEYS.dob);
  });
});

describe("540-F2: the county and principal residence section (principal-residence::b01)", () => {
  const SECTION = [
    "header.county_at_filing",
    "header.mailing_same_as_residence",
    "header.residence_street_address",
    "header.residence_city",
  ];
  const blank = (run: ReturnType<typeof evaluate>) => SECTION.map(run.line);

  it("prints on jarna, who filed in 2024 and lives at another address", () => {
    const run = evaluate(jarnaScenario);
    expect(run.line("header.county_at_filing")).toBeDefined();
    expect(run.line("header.mailing_same_as_residence")).toBe(false);
    expect(run.line("header.residence_city")).toBeDefined();
  });

  it("is blank, and not asked, with no 2024 California resident return", () => {
    const facts = factsOf(
      jarnaScenario,
      {},
      [added(jarnaScenario, RETURN_HEADER_KEYS.filedPriorYearCaResidentReturn, false, "identity")],
      [RETURN_HEADER_KEYS.principalResidence, "identity.address.county"],
    );
    const run = evaluate(jarnaScenario, facts);
    expect(blank(run)).toEqual(SECTION.map(() => undefined));
    expect(run.pending).toEqual([]);
  });

  it("is blank for a taxpayer under 18 at the end of 2025", () => {
    const run = evaluate(jarnaScenario, factsOf(jarnaScenario, { "identity.dob": "03/15/2009" }));
    expect(blank(run)).toEqual(SECTION.map(() => undefined));
  });

  it("leaves the county blank for a residence abroad", () => {
    const facts = factsOf(
      jarnaScenario,
      {},
      [
        added(
          jarnaScenario,
          RETURN_HEADER_KEYS.foreignAddress,
          { country: "Canada", provinceStateCounty: "British Columbia", postalCode: "V6B 1A1" },
          "identity",
        ),
      ],
      ["identity.address.county"],
    );
    const run = evaluate(jarnaScenario, facts, [
      decisionOf(jarnaScenario, "decisions.scope.mailing_same_as_principal_residence", true),
    ]);
    expect(run.line("header.county_at_filing")).toBeUndefined();
    expect(run.line("header.mailing_same_as_residence")).toBe(true);
    expect(run.pending).not.toContain("identity.address.county");
  });
});

export { DESIGN_W2 };
