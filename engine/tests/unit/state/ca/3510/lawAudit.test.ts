/*
 * The law audit's FTB 3510 findings (docs/law-audit/forms/3510.md): line 29
 * with no 2024 AMT and a carryover (F1), a waiting Section A credit on line 34
 * (F2), a gap on line 32 that Schedule P line 10 reads (F3), and the line 9
 * child limit (F4). The synthetic setalle scenario is the base.
 */

import { describe, expect, it } from "vitest";
import {
  CA_PRIOR_YEAR_AMT_KEYS,
  type CaPriorYearAmtExclusionsFactValue,
} from "../../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../../src/index.js";
import { makeResolverInputs } from "../../../../../src/resolverInputs.js";
import { form3510Bindings } from "../../../../../src/state/ca/3510/bindings.js";
import type { Form3510FilingInfo } from "../../../../../src/state/ca/3510/filingInfo.js";
import { creditAllowed } from "../../../../../src/state/ca/3510/partII.js";
import { resolve3510Info } from "../../../../../src/state/ca/3510/resolveInfo.js";
import { setalleScenario as base } from "../../../../scenarios/synthetic/setalle/index.js";

const EXCLUSIONS = base.facts.find((fact) => fact.key === CA_PRIOR_YEAR_AMT_KEYS.exclusions)!
  .value as CaPriorYearAmtExclusionsFactValue;

function factsWith(changes: Record<string, unknown>): TaxFactRow[] {
  return base.facts
    .filter((fact) => !(fact.key in changes) || changes[fact.key] !== undefined)
    .map((fact) => (fact.key in changes ? { ...fact, value: changes[fact.key] } : fact));
}

function evaluate(facts: TaxFactRow[]) {
  const result = evaluateScenario({
    filing: { id: "form-3510-law-audit", taxYear: base.taxYear },
    facts,
    decisions: base.decisions,
    authEmail: null,
  });
  const field = (formId: string, id: string) =>
    result.forms.get(formId)?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
  const value = (formId: string, id: string) => {
    const found = field(formId, id);
    return found?.ok ? found.value : undefined;
  };
  const missing = result.forms.get("form-3510")?.missingInputs ?? [];
  return { field, value, missing, line: (id: string) => value("form-3510", id) };
}

describe("3510-F1: line 29 with no 2024 AMT and a carryover", () => {
  it("asks for Part I when the carryover is the only amount", () => {
    const run = evaluate(
      factsWith({
        [CA_PRIOR_YEAR_AMT_KEYS.amt]: 0,
        [CA_PRIOR_YEAR_AMT_KEYS.creditCarryover]: 10_000,
        [CA_PRIOR_YEAR_AMT_KEYS.exclusions]: undefined,
      }),
    );
    expect(run.missing).toEqual([CA_PRIOR_YEAR_AMT_KEYS.exclusions]);
    expect(run.line("0.line.32_combine_lines_30_and_31")).toBeUndefined();
  });

  it("line 29 takes line 13, so line 30 is negative and lowers line 32", () => {
    const run = evaluate(
      factsWith({
        [CA_PRIOR_YEAR_AMT_KEYS.amt]: 0,
        [CA_PRIOR_YEAR_AMT_KEYS.creditCarryover]: 10_000,
      }),
    );
    /* setalle's 2024 Part I gives line 13 = 1,623 (TMT on exclusions over the regular tax). */
    expect(run.line("0.line.13_net_amt_on_exclusions")).toBe(1_623);
    expect(run.line("0.line.29_net_amt_on_exclusions")).toBe(1_623);
    expect(run.line("0.line.30_adjusted_net_amt")).toBe(-1_623);
    expect(run.line("0.line.32_combine_lines_30_and_31")).toBe(8_377);
  });
});

const FILES = (...formIds: string[]) =>
  Object.fromEntries(
    formIds.map((formId) => [
      formId,
      { decisionKey: `decisions.scope.${formId}`, value: true, derivation: undefined },
    ]),
  );

/* The finding's numbers: $20,000 of regular tax, $153 of exemption credits, $14,000 of TMT, a $6,000 credit. */
const PART_II = {
  "0.line.32_combine_lines_30_and_31": 6_000,
  "form-540.line.31_tax_amount": 20_000,
  "form-540.line.32_exemption_credits": 153,
  "schedule-p.1.line.24_tentative_minimum_tax": 14_000,
};
const allowed = (info: Form3510FilingInfo, form: Record<string, unknown> = PART_II) =>
  creditAllowed(form as never, info);

describe("3510-F2: line 34 waits while a Section A credit waits", () => {
  it("figures the credit with no Section A credit", () => {
    expect(allowed({ mustFile: FILES("schedule-p") })).toMatchObject({
      line34: 153,
      line38: 5_847,
    });
  });

  it("waits while FTB 3506's credit waits, instead of counting it as $0", () => {
    expect(allowed({ mustFile: FILES("schedule-p", "form-3506") })).toBeUndefined();
    const figured = { ...PART_II, "form-3506.0.line.12_child_dependent_care_credit": 4_000 };
    const withCredit = {
      ...figured,
      "schedule-p.1.part3.5_child_dependent_care_credit_col_b": 4_000,
    };
    expect(allowed({ mustFile: FILES("schedule-p", "form-3506") }, withCredit)).toMatchObject({
      line34: 4_153,
      line38: 1_847,
    });
  });

  it("waits while FTB 3507's credit waits", () => {
    expect(allowed({ mustFile: FILES("schedule-p", "form-3507") })).toBeUndefined();
  });
});

describe("3510-F3: a gap on line 32 reaches the lines that read it", () => {
  /* A 2024 Form 540NR that itemized with line 16 at 0: line 21 has no rule (SECTION_B_NO_BASE). */
  const nonresident: CaPriorYearAmtExclusionsFactValue = {
    returnForm: "540nr",
    filingStatus: "single",
    taxableIncome: 0,
    exclusionItems: {},
    nonresident: { itemized: true, totalAmtItemizedDeductions: 0, line28: 0, regularTax: 0 },
  };

  it("Schedule P line 10 and line 11 and Form 540 lines 43 to 48 are blank behind line 32's gap", () => {
    const run = evaluate(factsWith({ [CA_PRIOR_YEAR_AMT_KEYS.exclusions]: nonresident }));
    const root = "form-3510.0.line.32_combine_lines_30_and_31";
    const behind = (formId: string, id: string) =>
      (run.field(formId, id) as { behindGap?: { fieldId: string } } | undefined)?.behindGap
        ?.fieldId;
    expect(run.field("form-3510", "0.line.32_combine_lines_30_and_31")).toMatchObject({
      unsupported: true,
    });
    expect(behind("form-3510", "0.line.38_prior_year_amt_credit")).toBe(root);
    expect(behind("schedule-p", "2.part3.10_prior_year_amt_credit_used_col_b")).toBe(root);
    expect(behind("schedule-p", "2.part3.11_tax_balance_col_c")).toBe(root);
    expect(behind("form-540", "line.43_credit_amount")).toBe(root);
    expect(behind("form-540", "line.48_tax_after_credits")).toBe(root);
  });
});

describe("3510-F4: the line 9 child limit (::specific-line-instructions::b03)", () => {
  const resolve = (dob: string, exclusions: Partial<CaPriorYearAmtExclusionsFactValue>) =>
    resolve3510Info(
      makeResolverInputs({
        facts: [
          { key: "identity.dob", category: "identity", value: dob },
          { key: CA_PRIOR_YEAR_AMT_KEYS.amt, category: "other", value: 5_000 },
          { key: CA_PRIOR_YEAR_AMT_KEYS.creditCarryover, category: "other", value: 0 },
          {
            key: CA_PRIOR_YEAR_AMT_KEYS.exclusions,
            category: "other",
            value: { ...EXCLUSIONS, ...exclusions },
          },
        ],
        decisions: [{ decisionKey: "decisions.scope.must_file_ca_540", decision: true }],
      }),
    );

  it("a filer 16 at the end of 2024 is asked whether the limit applied", () => {
    const info = resolve("05/05/2008", {});
    expect(info.missingInputs?.["form-3510"]).toEqual([CA_PRIOR_YEAR_AMT_KEYS.exclusions]);
    expect(info.caPriorYearAmtExclusions).toBeUndefined();
    const limited = resolve("05/05/2008", { childLimitApplies: true, childEarnedIncome: 0 });
    expect(limited.caPriorYearAmtExclusions?.childEarnedIncome).toBe(0);
  });

  it("a limit that applies waits for the 2024 earned income", () => {
    const info = resolve("05/05/2008", { childLimitApplies: true });
    expect(info.missingInputs?.["form-3510"]).toEqual([CA_PRIOR_YEAR_AMT_KEYS.exclusions]);
  });

  it("a 2024 joint return, or a filer 24 or older, takes no limit", () => {
    const joint = resolve("05/05/2008", {
      filingStatus: "married_filing_jointly",
      childEarnedIncome: 0,
    });
    expect(joint.caPriorYearAmtExclusions?.childEarnedIncome).toBeUndefined();
    /* Born January 1, 2001: age 24 at the end of 2024. */
    const adult = resolve("01/01/2001", { childEarnedIncome: 0 });
    expect(adult.caPriorYearAmtExclusions?.childEarnedIncome).toBeUndefined();
    expect(adult.missingInputs?.["form-3510"]).toEqual([]);
  });
});

describe("the header on a joint California return of partners (as 3803-F5 and 3804-cr-F3)", () => {
  it("names both partners", () => {
    const info = {
      filingStatus: "single",
      californiaFilingStatus: "married_filing_jointly",
      taxpayerFirstName: "Ana",
      taxpayerLastName: "Doe",
      spouseFirstName: "Rae",
      spouseLastName: "Lin",
    } as unknown as Form3510FilingInfo;
    const name = form3510Bindings()["0.header.taxpayer_name"]!;
    expect(name({} as Parameters<typeof name>[0], info)).toBe("Ana Doe & Rae Lin");
  });
});
