/*
 * Form 3115 law-audit fixes (docs/law-audit/fixes/3115.md): each test is a
 * finding's case, on the synthetic scenario gaebril (a Schedule C business).
 */

import { describe, expect, it } from "vitest";
import type {
  AccountingMethodChangeFactValue,
  OverallMethodChange,
} from "../../../../src/facts/kinds/accountingMethodChange.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { adjustmentBindings } from "../../../../src/federal/3115/adjustment.js";
import { missingAnswers } from "../../../../src/federal/3115/answers.js";
import type { Form3115FilingInfo } from "../../../../src/federal/3115/filingInfo.js";
import { headerBindings } from "../../../../src/federal/3115/header.js";
import { adjustmentPeriod } from "../../../../src/federal/3115/lines.js";
import { requestBindings } from "../../../../src/federal/3115/requests.js";
import { scheduleBindings } from "../../../../src/federal/3115/schedules.js";
import { evaluateScenario } from "../../../../src/index.js";
import {
  contractCosts,
  toAccrual,
  truckDepreciation,
} from "../../../scenarios/synthetic/gaebril/facts.js";
import { gaebrilScenario as gaebril } from "../../../scenarios/synthetic/gaebril/index.js";

const CHANGE_PREFIX = "accounting_method_change.";
const CONTRACTS = `${CHANGE_PREFIX}contract-cost-allocation`;

function evaluate(facts: TaxFactRow[]) {
  const result = evaluateScenario({
    filing: { id: "form-3115-law-audit", taxYear: gaebril.taxYear },
    facts,
    decisions: gaebril.decisions,
    authEmail: null,
  });
  const value = (formId: string, id: string) => {
    const found = result.forms
      .get(formId)
      ?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
    return found?.ok ? found.value : undefined;
  };
  const missing = result.forms.get("form-3115")?.missingInputs ?? [];
  return { value, missing };
}

/* gaebril's facts with the change `key` edited. */
function withChange(
  key: string,
  edit: (value: AccountingMethodChangeFactValue) => AccountingMethodChangeFactValue,
): TaxFactRow[] {
  return gaebril.facts.map((fact) =>
    fact.key === key
      ? { ...fact, value: edit(fact.value as AccountingMethodChangeFactValue) }
      : fact,
  );
}

/* One field of a binding table, for a copy that prints `change`. */
function printed(
  bindings: Record<string, unknown>,
  id: string,
  change: AccountingMethodChangeFactValue,
): unknown {
  const info = { form3115Copies: [{ key: CONTRACTS, change }] } as Form3115FilingInfo;
  return (bindings[id] as (form: unknown, info: Form3115FilingInfo) => unknown)(undefined, info);
}

describe("3115-F6: a change that lacks an answer places nothing by a default", () => {
  it("lines 27 and 28 unanswered: the +$12,000 adjustment waits instead of a 4-year default", () => {
    const facts = withChange(CONTRACTS, (value) => ({
      ...value,
      priorAdjustmentRemaining: undefined,
      fullAdjustmentElection: undefined,
    }));
    const run = evaluate(facts);
    expect(run.missing).toEqual([CONTRACTS]);
    // Line 6 keeps only the complete change's part ($60,000 / 4), not 12,000 / 4 by default.
    expect(run.value("schedule-c", "0.line.6")).toBe(15000);
  });
});

describe("3115-F9: line 7b Other is a category listed above the end-of-exam box", () => {
  it("an applicant under exam that states only Other does not also check Audit protection at end of exam", () => {
    const change = { ...contractCosts, auditProtectionCategories: ["other" as const] };
    expect(printed(requestBindings, "1.line.7b_other", change)).toBe(true);
    expect(printed(requestBindings, "1.line.7b_audit_protection_end_of_exam", change)).toBe(false);
  });
});

/* gaebril's change 3, under exam, with a +$40,000 adjustment and the stated line 7b categories. */
const underExam = (fields: Partial<AccountingMethodChangeFactValue>) => ({
  ...contractCosts,
  adjustmentComponents: [{ description: "test", amount: 40000 }],
  ...fields,
});

describe("3115-F10: the 3-month and 120-day windows need an item not under consideration (line 6b)", () => {
  it("line 6b Yes: the window does not apply, so the +$40,000 is spread over 2 years, not 4", () => {
    for (const category of ["three_month_window", "120_day_window"] as const) {
      const change = underExam({
        issueUnderConsideration: true,
        auditProtectionCategories: [category],
        examinationEndedOn: "2025-03-31",
      });
      expect(adjustmentPeriod(change, 40000)).toEqual({ kind: "years", years: 2 });
    }
  });

  it("line 6b Yes: the window box stays blank, and the end-of-exam box is checked", () => {
    const change = underExam({
      issueUnderConsideration: true,
      auditProtectionCategories: ["three_month_window"],
    });
    expect(printed(requestBindings, "1.line.7b_3_month_window", change)).toBe(false);
    expect(printed(requestBindings, "1.line.7b_audit_protection_end_of_exam", change)).toBe(true);
  });

  it("line 6b No: the window keeps the 4-year period", () => {
    const change = underExam({
      issueUnderConsideration: false,
      auditProtectionCategories: ["three_month_window"],
    });
    expect(adjustmentPeriod(change, 40000)).toEqual({ kind: "years", years: 4 });
  });
});

describe("3115-F13: line 7a No leaves no line 7b category to keep the 4-year period", () => {
  it("under exam, line 7a No: +$100,000 is spread over 2 years", () => {
    const change = underExam({
      auditProtection: "no",
      auditProtectionCategories: ["three_month_window"],
    });
    expect(adjustmentPeriod(change, 100000)).toEqual({ kind: "years", years: 2 });
  });
});

describe("3115-F15: Schedule A line 5 is Yes only for a change under section 15.17 (DCNs 233 and 259)", () => {
  const overall = toAccrual.overallMethod as OverallMethodChange;
  const toCash = (fields: Partial<AccountingMethodChangeFactValue>) => ({
    ...toAccrual,
    overallMethod: {
      ...overall,
      presentMethod: "accrual" as const,
      proposedMethod: "cash" as const,
    },
    ...fields,
  });
  const line5 = (change: AccountingMethodChangeFactValue) =>
    printed(adjustmentBindings, "3.scheda_part1.5_cash_method_change_yes", change);

  it("DCN 233 to the overall cash method: Yes", () => {
    expect(line5(toCash({ dcns: ["233"] }))).toBe(true);
  });

  it("a non-automatic change to the overall cash method: No", () => {
    expect(line5(toCash({ automatic: false, dcns: undefined }))).toBe(false);
  });

  it("DCN 259 to the hybrid method: Yes; a hybrid method under another DCN: No", () => {
    const hybrid = (dcns: string[]) =>
      toCash({ dcns, overallMethod: { ...overall, proposedMethod: "hybrid" } });
    expect(line5(hybrid(["259"]))).toBe(true);
    expect(line5(hybrid(["122"]))).toBe(false);
  });
});

describe("3115-F16: the eligible acquisition election covers every positive adjustment of the year", () => {
  it("one change elects it and another does not: the other asks line 28 again and places nothing", () => {
    const facts = gaebril.facts.map((fact) => {
      if (fact.key === CONTRACTS)
        return {
          ...fact,
          value: { ...contractCosts, fullAdjustmentElection: "eligible_acquisition" },
        };
      return fact;
    });
    const run = evaluate(facts);
    // cash-to-accrual (+$60,000, "none") conflicts with the election; contract costs (+$12,000) takes 1 year.
    expect(run.missing).toEqual([`${CHANGE_PREFIX}cash-to-accrual`]);
    expect(run.value("schedule-c", "0.line.6")).toBe(12000);
  });

  it("both elect it: each positive adjustment is taken in full in 2025", () => {
    const facts = gaebril.facts.map((fact) =>
      fact.key.startsWith(CHANGE_PREFIX)
        ? {
            ...fact,
            value: { ...(fact.value as object), fullAdjustmentElection: "eligible_acquisition" },
          }
        : fact,
    );
    const run = evaluate(facts);
    expect(run.missing).toEqual([]);
    expect(run.value("schedule-c", "0.line.6")).toBe(60000 + 12000);
  });
});

describe("3115-F17: line 25 checks both Yes and No for a form with items on both bases", () => {
  it("one item on a cut-off basis and another with an adjustment: both boxes, and line 26 stays", () => {
    const change = { ...contractCosts, cutOffBasis: false, someItemsCutOff: true };
    expect(printed(adjustmentBindings, "3.line.25_cut_off_basis_yes", change)).toBe(true);
    expect(printed(adjustmentBindings, "3.line.25_cut_off_basis_no", change)).toBe(true);
    expect(printed(adjustmentBindings, "3.line.26_section_481a_adjustment", change)).toBe(12000);
  });

  it("one basis only: one box", () => {
    expect(printed(adjustmentBindings, "3.line.25_cut_off_basis_yes", contractCosts)).toBe(false);
    expect(printed(adjustmentBindings, "3.line.25_cut_off_basis_no", contractCosts)).toBe(true);
  });
});

describe("3115-F26: the small business changes need the section 448(c) gross receipts test", () => {
  const overall = toAccrual.overallMethod as OverallMethodChange;
  /* DCN 233 to the overall cash method, with inventory on hand (Schedule A line 2f). */
  const toCash = (fields: Partial<AccountingMethodChangeFactValue>) => ({
    ...toAccrual,
    dcns: ["233"],
    taxShelter: false,
    overallMethod: {
      ...overall,
      presentMethod: "accrual" as const,
      proposedMethod: "cash" as const,
      inventoryOnHand: -40000,
    },
    ...fields,
  });
  const ineligible = (gaps: string[]) => gaps.some((gap) => gap.includes("small business"));

  it("average gross receipts of $100,000,000: DCN 233 is not available, and the change waits", () => {
    const change = toCash({ grossReceipts: [100_000_000, 100_000_000, 100_000_000] });
    expect(ineligible(missingAnswers(change))).toBe(true);
    const facts = withChange(`${CHANGE_PREFIX}cash-to-accrual`, () => change);
    expect(evaluate(facts).missing).toEqual([`${CHANGE_PREFIX}cash-to-accrual`]);
  });

  it("average of $31,000,000 or less meets the test", () => {
    const change = toCash({ grossReceipts: [31_000_000, 31_000_000, 31_000_000] });
    expect(missingAnswers(change)).toEqual([]);
  });

  it("a tax shelter does not qualify, and the answer is asked when not stated", () => {
    expect(ineligible(missingAnswers(toCash({ taxShelter: true })))).toBe(true);
    expect(missingAnswers(toCash({ taxShelter: undefined }))).toContain(
      "tax shelter (section 448(a)(3))",
    );
  });

  it("a non-automatic change to the cash method with inventory needs the test too", () => {
    const change = toCash({
      automatic: false,
      dcns: undefined,
      changeType: "other",
      otherChangeDescription: "x",
      describedAsAutomatic: false,
      userFee: 0,
      grossReceipts: [40_000_000, 40_000_000, 40_000_000],
    });
    expect(ineligible(missingAnswers(change))).toBe(true);
  });
});

describe("3115-F27: a change within the LIFO method does not use Schedule D, Part II", () => {
  const withinLifo = {
    ...contractCosts,
    adjustmentComponents: undefined,
    inventories: {
      subjectToSection263A: false,
      present: { identification: "lifo" as const, valuation: "cost" as const },
      proposed: { identification: "lifo" as const, valuation: "cost" as const },
      endingValuePresent: 100000,
      endingValueProposed: 120000,
      costOffsetMethod: false,
    },
  };

  it("LIFO to LIFO: no line 26 from line 4b, and the change asks again", () => {
    expect(
      printed(adjustmentBindings, "3.line.26_section_481a_adjustment", withinLifo),
    ).toBeUndefined();
    expect(missingAnswers(withinLifo).some((gap) => gap.includes("LIFO"))).toBe(true);
  });

  it("LIFO to LIFO: Part II prints nothing", () => {
    expect(
      printed(scheduleBindings, "5.schedd_part2.4a_lifo_present_col_a", withinLifo),
    ).toBeUndefined();
    expect(
      printed(scheduleBindings, "5.schedd_part2.4b_ending_value_proposed_col_b", withinLifo),
    ).toBeUndefined();
  });

  it("FIFO to LIFO still uses Part II and line 4b", () => {
    const change = {
      ...withinLifo,
      inventories: { ...withinLifo.inventories, present: { identification: "fifo" as const } },
    };
    expect(printed(adjustmentBindings, "3.line.26_section_481a_adjustment", change)).toBe(20000);
  });
});

describe("3115-F28: Schedule D, Part III is asked for section 263A property and long-term contracts", () => {
  it("long-term contracts with no Part III: asked", () => {
    expect(missingAnswers({ ...contractCosts, costAllocation: undefined })).toContain(
      "Schedule D, Part III",
    );
    expect(missingAnswers(contractCosts)).toEqual([]);
  });

  it("inventories subject to section 263A with no Part III: asked", () => {
    const change = {
      ...contractCosts,
      longTermContracts: undefined,
      costAllocation: undefined,
      inventories: {
        subjectToSection263A: true,
        presentMethodCompliesWith263A: false,
        present: { identification: "fifo" as const, valuation: "cost" as const },
        proposed: { identification: "fifo" as const, valuation: "cost" as const },
        endingValuePresent: 100000,
        endingValueProposed: 115000,
        costOffsetMethod: false,
      },
    };
    expect(missingAnswers(change)).toContain("Schedule D, Part III");
  });
});

describe("3115-F29: an obsolete or ended DCN cannot be used for 2025", () => {
  const withDcn = (dcn: string) => ({ ...truckDepreciation, dcns: [dcn] });

  it("DCN 235 (ended for tax years beginning on or after January 5, 2021): asked again, nothing placed", () => {
    expect(missingAnswers(withDcn("235"))).toContain(
      "line 1a: DCN 235 does not apply to tax years beginning on or after January 5, 2021",
    );
    const facts = withChange(`${CHANGE_PREFIX}box-truck-depreciation`, () => withDcn("235"));
    const run = evaluate(facts);
    expect(run.missing).toEqual([`${CHANGE_PREFIX}box-truck-depreciation`]);
    expect(run.value("schedule-c", "0.line.27b")).toBe(1850);
  });

  it("an obsolete DCN: asked again", () => {
    expect(missingAnswers(withDcn("119"))).toContain("line 1a: DCN 119 is obsolete");
  });
});

describe("3115-F30: the schedules a DCN names are asked", () => {
  it("DCN 7 with no type of change still asks Schedule E, and checks the Depreciation box", () => {
    const change = { ...truckDepreciation, changeType: undefined, depreciation: undefined };
    expect(missingAnswers(change)).toContain("Schedule E");
    const stated = { ...truckDepreciation, changeType: undefined };
    expect(
      printed(headerBindings, "0.header.method_change_type_depreciation_amortization", stated),
    ).toBe(true);
  });

  it("DCN 122 asks Schedule A, Part I; DCN 236 asks Schedule D, Part I", () => {
    expect(
      missingAnswers({ ...toAccrual, overallMethod: undefined, adjustmentComponents: [] }),
    ).toContain("Schedule A, Part I");
    expect(
      missingAnswers({
        ...truckDepreciation,
        dcns: ["236"],
        taxShelter: false,
        grossReceipts: [1, 2, 3],
      }),
    ).toContain("Schedule D, Part I");
  });
});

describe("3115-F31: a DCN's cut-off basis and its lack of audit protection", () => {
  it("DCN 218 (cut-off) with an adjustment of -$20,000: asked again, nothing placed", () => {
    const change = {
      ...truckDepreciation,
      dcns: ["218"],
      changeType: undefined,
      depreciation: undefined,
      adjustmentComponents: [{ description: "x", amount: -20000 }],
    };
    expect(missingAnswers(change)).toContain(
      "line 25: DCN 218 is implemented on a cut-off basis, with no section 481(a) adjustment",
    );
    expect(missingAnswers({ ...change, cutOffBasis: true })).toEqual([]);
  });

  it("a cut-off DCN next to another: line 25 checks both", () => {
    const change = { ...truckDepreciation, dcns: ["7", "1"] };
    expect(missingAnswers(change).some((gap) => gap.startsWith("line 25"))).toBe(true);
    expect(missingAnswers({ ...change, someItemsCutOff: true })).toEqual([]);
  });

  it("DCN 152 with audit protection Yes: asked again", () => {
    const change = {
      ...truckDepreciation,
      dcns: ["152"],
      changeType: undefined,
      depreciation: undefined,
    };
    expect(missingAnswers(change)).toContain("line 7a: DCN 152 does not receive audit protection");
    expect(missingAnswers({ ...change, auditProtection: "no" as const })).toEqual([]);
  });
});
