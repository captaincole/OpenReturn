/*
 * Form 8960 on a whole return: the answers it asks for, the stated lines, the
 * section 6013(g) election, and the estates and trusts lines. The synthetic
 * adeleas scenario is the base.
 */

import { describe, expect, it } from "vitest";
import {
  NET_INVESTMENT_INCOME_KEYS as KEYS,
  makeRetirementDistributionFactKey,
  makeTrustK1FactKey,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../src/index.js";
import { adeleasScenario as base } from "../../../scenarios/synthetic/adeleas/index.js";

const TRUST = makeTrustK1FactKey("olver-family-trust");
const ANNUITY = makeRetirementDistributionFactKey("puget-mutual-life", "r-1");

const row = (category: string, key: string, value: unknown): TaxFactRow => ({
  ...base.facts[0]!,
  id: `f-${key}`,
  category,
  key,
  value,
});

const valueOf = (key: string) => base.facts.find((fact) => fact.key === key)!.value as object;

/* The base facts with each fact for a key replaced (undefined drops it) and extra facts added. */
function factsWith(changes: Record<string, unknown>, extra: TaxFactRow[] = []): TaxFactRow[] {
  const kept = base.facts
    .filter((fact) => !(fact.key in changes) || changes[fact.key] !== undefined)
    .map((fact) => (fact.key in changes ? { ...fact, value: changes[fact.key] } : fact));
  return [...kept, ...extra];
}

const isGap = (result: unknown) =>
  (result as { unsupported?: boolean } | undefined)?.unsupported === true;

function evaluate(facts: TaxFactRow[], decisions: AIDecisionRow[] = base.decisions) {
  const result = evaluateScenario({
    filing: { id: "form-8960-test", taxYear: base.taxYear },
    facts,
    decisions,
    authEmail: null,
  });
  const form = result.forms.get("form-8960");
  const field = (id: string) => form?.fields.find((each) => each.fieldId === `form-8960.${id}`);
  const line = (id: string) => {
    const found = field(id)?.result;
    return found?.ok ? found.value : undefined;
  };
  const files = form?.mustFile.ok ? form.mustFile.value : undefined;
  const schedule2 = result.forms
    .get("schedule-2")
    ?.fields.find((each) => each.fieldId === "schedule-2.0.line.12_net_investment_income_tax");
  const line12 = schedule2?.result.ok ? schedule2.result.value : undefined;
  return { line, field, files, missing: form?.missingInputs ?? [], schedule2Line12: line12 };
}

const ESTATE_LINES = ["18a", "18b", "18c", "19a", "19b", "19c", "20", "21"];

describe("Form 8960 on the adeleas return", () => {
  it("files, asks for nothing, and sends line 17 to Schedule 2 line 12", () => {
    const run = evaluate(base.facts);
    expect(run.files).toBe(true);
    expect(run.missing).toEqual([]);
    expect(run.line("0.line.17")).toBe(1843);
    expect(run.schedule2Line12).toBe(1843);
  });

  it("names both spouses and checks the 6013(g) box", () => {
    const run = evaluate(base.facts);
    expect(run.line("0.header.taxpayer_name")).toBe("Adeleas Mardell & Henrik Mardell");
    expect(run.line("0.header.election_6013g")).toBe(true);
    expect(run.line("0.header.election_6013h")).toBeUndefined();
  });

  it("checks the Form 1040 box for treating the nonresident spouse as a resident", () => {
    const form1040 = (facts: TaxFactRow[]) => {
      const result = evaluateScenario({
        filing: { id: "form-1040-test", taxYear: base.taxYear },
        facts,
        decisions: base.decisions,
        authEmail: null,
      });
      const fields = result.forms.get("form-1040")?.fields ?? [];
      return (id: string) => {
        const found = fields.find((each) => each.fieldId === `form-1040.header.${id}`)?.result;
        return found?.ok ? found.value : undefined;
      };
    };
    const withElection = form1040(base.facts);
    expect(withElection("nonresident_alien_spouse_checkbox")).toBe(true);
    expect(withElection("nonresident_alien_spouse_name")).toBe("Henrik Mardell");
    const sectionH = form1040(factsWith({ [KEYS.nonresidentSpouseElection]: "section_6013h" }));
    expect(sectionH("nonresident_alien_spouse_checkbox")).toBe(true);
    const without = form1040(
      factsWith({
        [KEYS.nonresidentSpouseElection]: undefined,
        [KEYS.jointElectionAppliedForNiit]: undefined,
      }),
    );
    expect(without("nonresident_alien_spouse_checkbox")).toBeUndefined();
    expect(without("nonresident_alien_spouse_name")).toBeUndefined();
  });

  it("checks the 6013(h) box for a section 6013(h) election", () => {
    const run = evaluate(factsWith({ [KEYS.nonresidentSpouseElection]: "section_6013h" }));
    expect(run.line("0.header.election_6013h")).toBe(true);
    expect(run.line("0.header.election_6013g")).toBeUndefined();
  });

  it("leaves the estates and trusts lines blank by rule, not as gaps", () => {
    const run = evaluate(base.facts);
    for (const id of ESTATE_LINES) {
      expect(isGap(run.field(`0.line.${id}`)?.result)).toBe(false);
      expect(run.line(`0.line.${id}`)).toBeUndefined();
    }
  });
});

describe("Form 8960 asks for the answers it needs", () => {
  it("asks whether the 6013(g) election applies for the NIIT; lines 13 to 17 wait", () => {
    const run = evaluate(factsWith({ [KEYS.jointElectionAppliedForNiit]: undefined }));
    expect(run.missing).toEqual([KEYS.jointElectionAppliedForNiit]);
    expect(run.line("0.line.13")).toBeUndefined();
    expect(run.line("0.line.17")).toBeUndefined();
  });

  it("asks for the trust's MAGI change for a negative code H, then uses it", () => {
    const negative = {
      ...valueOf(TRUST),
      boxes: [
        { box: "1", amount: 2000 },
        { box: "14", code: "H", amount: -600 },
      ],
    };
    const asked = evaluate(factsWith({ [TRUST]: negative }));
    expect(asked.missing).toEqual([KEYS.trustMagiAdjustment]);
    expect(asked.line("0.line.7")).toBe(-600);
    expect(asked.line("0.line.13")).toBeUndefined();
    const stated = evaluate(
      factsWith({ [TRUST]: negative }, [row("investment_income", KEYS.trustMagiAdjustment, -600)]),
    );
    expect(stated.missing).toEqual([]);
    expect(stated.line("0.line.13")).toBe(309000 - 600);
  });
});

describe("Form 8960 without the NIIT election", () => {
  it("uses $125,000 and shows the U.S. spouse's NII and MAGI as a gap", () => {
    const run = evaluate(factsWith({ [KEYS.jointElectionAppliedForNiit]: false }));
    expect(run.line("0.header.election_6013g")).toBeUndefined();
    expect(run.line("0.line.14")).toBe(125000);
    expect(isGap(run.field("0.line.8")?.result)).toBe(true);
    expect(isGap(run.field("0.line.12")?.result)).toBe(true);
    expect(isGap(run.field("0.line.13")?.result)).toBe(true);
    expect(run.line("0.line.17")).toBeUndefined();
  });
});

describe("Form 8960 who files", () => {
  const W2 = base.facts.find((fact) => fact.category === "wages")!.key;
  const lowerWages = { ...valueOf(W2), box1: 150000, box5: 150000, box6: 2175 };
  it("files for a code D annuity, the investment income signal of line 3", () => {
    // No interest, dividends or trust K-1: the annuity is the only investment income.
    const facts = base.facts.filter(
      (fact) => fact.category !== "investment_income" && fact.category !== "k1",
    );
    const run = evaluate(facts);
    expect(run.files).toBe(true);
    expect(run.line("0.line.3")).toBe(9000);
  });

  it("tests MAGI against $125,000 when the election is not applied for the NIIT", () => {
    const applied = evaluate(factsWith({ [W2]: lowerWages }));
    const notApplied = evaluate(
      factsWith({ [W2]: lowerWages, [KEYS.jointElectionAppliedForNiit]: false }),
    );
    // MAGI (upper bound) about $197,500: under $250,000, over $125,000.
    expect(applied.files).toBe(false);
    expect(notApplied.files).toBe(true);
  });
});

describe("Form 8960 stated lines on the whole return", () => {
  it("adds line 5c to 5d, the stated line 7 to code H, and line 9c to 9d", () => {
    const run = evaluate(
      factsWith({}, [
        row("investment_income", KEYS.partnershipDispositionAdjustment, -2000),
        row("investment_income", KEYS.otherModifications, -2500),
        row("investment_income", KEYS.allowedMiscInvestmentExpenses, 700),
      ]),
    );
    expect(run.line("0.line.5c")).toBe(-2000);
    expect(run.line("0.line.5d")).toBe(4000);
    expect(run.line("0.line.7")).toBe(-1000);
    expect(run.line("0.line.9d")).toBe(700);
    expect(run.line("0.line.12")).toBe(48500 - 2000 - 2500 - 700);
  });

  it("makes line 3 a gap when box 2b says the taxable amount is not determined", () => {
    const undetermined = {
      ...valueOf(ANNUITY),
      box2a: undefined,
      box2b: { taxableAmountNotDetermined: true },
    };
    const run = evaluate(factsWith({ [ANNUITY]: undetermined }));
    expect(isGap(run.field("0.line.3")?.result)).toBe(true);
  });
});
