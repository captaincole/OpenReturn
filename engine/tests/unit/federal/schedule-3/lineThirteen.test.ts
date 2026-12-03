/*
 * Schedule 3 lines 6e, 6z and 13a to 15 on a whole return, and Form 1040 line
 * 31, which takes line 15. The synthetic rafela scenario is the base: a K-1
 * box 15 code H of $1,764, a $6,500 repayment with a $1,430 credit, and $1,200
 * paid with an extension.
 */

import { describe, expect, it } from "vitest";
import {
  CLAIM_OF_RIGHT_KEYS,
  ESTIMATED_TAX_KEYS,
  makeGeneralBusinessCreditFactKey,
  makeK1HoldingFactKey,
  makePartnershipK1FactKey,
  makeSection965DeferredFactKey,
  makeSection965OtherLiabilityFactKey,
  type PartnershipK1FactValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { line13c, line13z } from "../../../../src/federal/schedule-3/partTwo.js";
import { CLAIM_OF_RIGHT_DEDUCTION_GAP } from "../../../../src/federal/schedule-3/resolvePartTwo.js";
import { evaluateScenario } from "../../../../src/index.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { feraneScenario as ferane } from "../../../scenarios/synthetic/ferane/index.js";
import { SANDSTONE_ID, sandstoneK1 } from "../../../scenarios/synthetic/rafela/facts.js";
import { rafelaScenario as base } from "../../../scenarios/synthetic/rafela/index.js";

const SANDSTONE_KEY = makePartnershipK1FactKey(SANDSTONE_ID);

const row = (category: string, key: string, value: unknown): TaxFactRow => ({
  ...base.facts[0]!,
  id: `f-${key}`,
  category,
  key,
  value,
});

/* The base facts with each fact for a key replaced (undefined drops it) and extra facts added. */
function factsWith(changes: Record<string, unknown>, extra: TaxFactRow[] = []): TaxFactRow[] {
  const kept = base.facts
    .filter((fact) => !(fact.key in changes) || changes[fact.key] !== undefined)
    .map((fact) => (fact.key in changes ? { ...fact, value: changes[fact.key] } : fact));
  return [...kept, ...extra];
}

function evaluate(
  facts: TaxFactRow[],
  decisions: AIDecisionRow[] = base.decisions,
  taxYear = base.taxYear,
) {
  const result = evaluateScenario({
    filing: { id: "schedule-3-line-13-test", taxYear },
    facts,
    decisions,
    authEmail: null,
  });
  const files = (formId: string) => {
    const form = result.forms.get(formId);
    return form?.mustFile.ok ? form.mustFile.value : undefined;
  };
  const field = (formId: string, id: string) =>
    result.forms.get(formId)?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
  const value = (formId: string, id: string) => {
    const found = field(formId, id);
    return found?.ok ? found.value : undefined;
  };
  const line = (id: string) => value("schedule-3", `0.line.${id}`);
  const missing = result.forms.get("schedule-3")?.missingInputs ?? [];
  return { files, field, value, line, missing };
}

const isGap = (result: unknown) =>
  (result as { unsupported?: boolean } | undefined)?.unsupported === true;

describe("Schedule 3 lines 13a to 15 on the rafela return", () => {
  it("fills 13a, 13b, 14 and 15, and Form 1040 line 31 takes line 15", () => {
    const run = evaluate(base.facts);
    expect(run.line("13a")).toBe(1764);
    expect(run.line("13b")).toBe(1430);
    expect(run.line("13c")).toBeUndefined();
    expect(run.line("13d")).toBeUndefined();
    expect(run.line("13z_amount")).toBeUndefined();
    expect(run.line("14")).toBe(3194);
    expect(run.line("15")).toBe(1200 + 3194);
    expect(run.value("form-1040", "line.31")).toBe(4394);
  });

  it("leaves lines 6e and 6z blank by rule, never a gap", () => {
    const run = evaluate(base.facts);
    for (const id of ["6e", "6z_description", "6z_amount"]) {
      expect(isGap(run.field("schedule-3", `0.line.${id}`))).toBe(false);
      expect(run.line(id)).toBeUndefined();
    }
  });

  it("no line 13 facts: lines 13a to 14 are blank and line 15 is the extension payment", () => {
    const k1 = { ...sandstoneK1, boxes: sandstoneK1.boxes.filter((box) => box.box !== "15") };
    const run = evaluate(
      factsWith({ [SANDSTONE_KEY]: k1, [CLAIM_OF_RIGHT_KEYS.repaid]: undefined }),
    );
    for (const id of ["13a", "13b", "13c", "13d", "13z_amount", "14"]) {
      expect(run.line(id)).toBeUndefined();
    }
    expect(run.line("15")).toBe(1200);
    expect(run.value("form-1040", "line.31")).toBe(1200);
  });

  it("no Schedule 3 facts at all: Schedule 3 does not file and Form 1040 line 31 is blank", () => {
    const k1 = { ...sandstoneK1, boxes: sandstoneK1.boxes.filter((box) => box.box !== "15") };
    const run = evaluate(
      factsWith({
        [SANDSTONE_KEY]: k1,
        [CLAIM_OF_RIGHT_KEYS.repaid]: undefined,
        [ESTIMATED_TAX_KEYS.extensionPayment]: undefined,
      }),
    );
    expect(run.files("schedule-3")).toBe(false);
    expect(run.value("form-1040", "line.31")).toBeUndefined();
  });
});

describe("line 13a: Schedule K-1 code H", () => {
  it("the code H tax alone files Schedule 3", () => {
    const run = evaluate(
      factsWith({
        [CLAIM_OF_RIGHT_KEYS.repaid]: undefined,
        [ESTIMATED_TAX_KEYS.extensionPayment]: undefined,
      }),
    );
    expect(run.files("schedule-3")).toBe(true);
    expect(run.line("13a")).toBe(1764);
    expect(run.line("14")).toBe(1764);
    expect(run.line("15")).toBe(1764);
  });

  it("adds the code H tax of two partnerships, with cents, rounded once", () => {
    const second: PartnershipK1FactValue = {
      ...sandstoneK1,
      entityName: "Red Rock Fund Partners LP",
      entityEin: "00-0002440",
      boxes: [{ box: "15", code: "H", amount: 210.6 }],
    };
    const facts = factsWith(
      {
        [SANDSTONE_KEY]: {
          ...sandstoneK1,
          boxes: [
            { box: "9a", amount: 8400 },
            { box: "15", code: "H", amount: 1764.45 },
          ],
        },
      },
      [
        row("k1", makePartnershipK1FactKey("red-rock"), second),
        row("k1", makeK1HoldingFactKey("red-rock"), {
          owner: "taxpayer",
          materiallyParticipated: false,
          allInvestmentAtRisk: true,
          partnershipBasisAtStart: 9000,
        }),
      ],
    );
    expect(evaluate(facts).line("13a")).toBe(1975);
  });

  it("no longer leaves code H without a route: Schedule E line 41 is not a gap", () => {
    const run = evaluate(base.facts);
    expect(isGap(run.field("schedule-e", "1.line.41"))).toBe(false);
  });
});

describe("line 13b: the section 1341 credit", () => {
  it("a repayment of $3,000 or less takes no credit", () => {
    const run = evaluate(factsWith({ [CLAIM_OF_RIGHT_KEYS.repaid]: 3000 }));
    expect(run.line("13b")).toBeUndefined();
    expect(run.line("14")).toBe(1764);
  });

  it("waits for the earlier year's taxes and lists them, and line 15 waits with it", () => {
    const run = evaluate(
      factsWith({
        [CLAIM_OF_RIGHT_KEYS.earlierYearTax]: undefined,
        [CLAIM_OF_RIGHT_KEYS.earlierYearTaxRefigured]: undefined,
      }),
    );
    expect(run.files("schedule-3")).toBe(true);
    expect(run.missing).toEqual([
      CLAIM_OF_RIGHT_KEYS.earlierYearTax,
      CLAIM_OF_RIGHT_KEYS.earlierYearTaxRefigured,
    ]);
    expect(run.line("13b")).toBeUndefined();
    expect(run.line("14")).toBeUndefined();
    expect(run.line("15")).toBeUndefined();
    expect(run.value("form-1040", "line.31")).toBeUndefined();
  });

  it("asks the method first, and asks the earlier year's taxes only with the credit", () => {
    const run = evaluate(
      factsWith({
        [CLAIM_OF_RIGHT_KEYS.method]: undefined,
        [CLAIM_OF_RIGHT_KEYS.earlierYearTax]: undefined,
        [CLAIM_OF_RIGHT_KEYS.earlierYearTaxRefigured]: undefined,
      }),
    );
    expect(run.files("schedule-3")).toBe(true);
    expect(run.missing).toEqual([CLAIM_OF_RIGHT_KEYS.method]);
    expect(run.line("13b")).toBeUndefined();
    expect(run.line("14")).toBeUndefined();
    expect(run.value("form-1040", "line.31")).toBeUndefined();
  });

  it("Pub. 525 Example 40 with the credit: 2024 tax $1,571, refigured $1,003, line 13b $568", () => {
    const run = evaluate(
      factsWith({
        [CLAIM_OF_RIGHT_KEYS.repaid]: 5000,
        [CLAIM_OF_RIGHT_KEYS.earlierYearTax]: 1571,
        [CLAIM_OF_RIGHT_KEYS.earlierYearTaxRefigured]: 1003,
      }),
    );
    expect(run.line("13b")).toBe(568);
    expect(run.line("14")).toBe(1764 + 568);
  });

  it("Pub. 525 Example 40 with the deduction (less tax): line 13b is the Method 1 gap, through Form 1040 line 31", () => {
    // irs-pub-525-2025::sec::other-income::b46: "You pay less tax using method 1".
    const run = evaluate(
      factsWith({
        [CLAIM_OF_RIGHT_KEYS.repaid]: 5000,
        [CLAIM_OF_RIGHT_KEYS.method]: "deduction",
        [CLAIM_OF_RIGHT_KEYS.earlierYearTax]: undefined,
        [CLAIM_OF_RIGHT_KEYS.earlierYearTaxRefigured]: undefined,
      }),
    );
    expect(run.files("schedule-3")).toBe(true);
    expect(run.missing).toEqual([]);
    const gap = run.field("schedule-3", "0.line.13b") as { reason?: string } | undefined;
    expect(isGap(gap)).toBe(true);
    expect(gap?.reason).toBe(CLAIM_OF_RIGHT_DEDUCTION_GAP);
    expect(isGap(run.field("schedule-3", "0.line.14"))).toBe(true);
    expect(isGap(run.field("schedule-3", "0.line.15"))).toBe(true);
    expect(isGap(run.field("form-1040", "line.31"))).toBe(true);
  });

  it("a refigured tax at or above the tax shown gives no credit", () => {
    const run = evaluate(factsWith({ [CLAIM_OF_RIGHT_KEYS.earlierYearTaxRefigured]: 10250 }));
    expect(run.line("13b")).toBeUndefined();
    expect(run.line("14")).toBe(1764);
  });
});

describe("line 13c: Form 3800's net elective payment", () => {
  it("an elective payment makes line 13c the gap of Form 3800 column (j), and line 15 with it", () => {
    const credit = row("other", makeGeneralBusinessCreditFactKey("battery-cells"), {
      sourceForm: "7207",
      line: "1b",
      amount: 5000,
      passive: false,
      electivePayment: { amount: 5000, registrationNumber: "EP-7207-0001" },
    });
    const run = evaluate([...base.facts, credit]);
    expect(run.files("form-3800")).toBe(true);
    expect(isGap(run.field("schedule-3", "0.line.13c"))).toBe(true);
    expect(isGap(run.field("schedule-3", "0.line.14"))).toBe(true);
    expect(isGap(run.field("schedule-3", "0.line.15"))).toBe(true);
    expect(isGap(run.field("form-1040", "line.31"))).toBe(true);
  });

  it("is blank without Form 3800, or when no credit makes the election", () => {
    expect(line13c({}, {})).toBeUndefined();
    const info = {
      mustFile: { "form-3800": { value: true } },
      form3800Sources: { current: [{ credit: { line: "1e", amount: 500 } }], carryovers: [] },
    };
    expect(line13c({}, info as never)).toBeUndefined();
  });
});

describe("line 13d: the deferred net 965 tax liability", () => {
  const triggeredKey = makeSection965OtherLiabilityFactKey("tillicum-triggered");

  it("blank by rule on a return with Form 965-A and no 2025 triggering event", () => {
    const run = evaluate(ferane.facts, ferane.decisions, ferane.taxYear);
    expect(isGap(run.field("schedule-3", "0.line.13d"))).toBe(false);
    expect(run.line("13d")).toBeUndefined();
  });

  it("a 2025 triggering event with installments: line 13d is the part after year 1 (12,400 − 992)", () => {
    const tillicum = {
      ...ferane.facts[0]!,
      id: "f-tillicum-deferred",
      category: "foreign",
      key: makeSection965DeferredFactKey("tillicum-bay"),
      value: {
        electionOrTransferYear: 2018,
        name: "Tillicum Bay Exports Inc",
        ein: "00-0009653",
        beginningDeferred: 12400,
        triggeredThisYear: 12400,
      },
    };
    const facts = ferane.facts.map((fact) =>
      fact.key === triggeredKey
        ? { ...fact, value: { ...(fact.value as object), year: 2025, paidByInstallmentYear: {} } }
        : fact,
    );
    const run = evaluate([...facts, tillicum], ferane.decisions, ferane.taxYear);
    expect(run.files("schedule-3")).toBe(true);
    expect(run.line("13d")).toBe(11408);
  });
});

describe("line 13z: the section 960(c) credit", () => {
  it("a gap while Form 1116 files with its line 22 a gap (Form 5471)", () => {
    const info = {
      mustFile: { "form-1116": { value: true } },
      foreignTax: { line22Gap: "Form 5471 files" },
    };
    const value = line13z({}, info as never);
    expect(isGap(value)).toBe(true);
  });

  it("blank with neither Form 8689 nor a line 22 gap", () => {
    expect(line13z({}, { mustFile: { "form-1116": { value: true } } } as never)).toBeUndefined();
  });
});

describe("the decision false keeps Schedule 3 off", () => {
  it("files nothing and Form 1040 line 31 is blank", () => {
    const decisions = [
      ...base.decisions,
      decisionRow({
        userId: base.userId,
        taxYear: base.taxYear,
        key: "decisions.scope.must_file_schedule_3",
        decision: false,
        rationale: "test",
      }),
    ];
    const run = evaluate(base.facts, decisions);
    expect(run.files("schedule-3")).toBe(false);
    expect(run.value("form-1040", "line.31")).toBeUndefined();
  });
});
