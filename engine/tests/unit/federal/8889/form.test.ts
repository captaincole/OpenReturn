/*
 * Form 8889 on a whole return: one form for each spouse, who files, the
 * answers it waits for, and the lines Schedules 1 and 2 take. The synthetic
 * carlinya scenario is the base; the engine evaluates the first copy, so the
 * spouse's copy is read from results.ts.
 */

import { describe, expect, it } from "vitest";
import {
  HSA_FAMILY_LIMIT_SHARE_KEY,
  hsaKeysFor,
  makeRetirementDistributionFactKey,
  makeW2FactKey,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import type { Form8889FilingInfo } from "../../../../src/federal/8889/filingInfo.js";
import { form8889Lines } from "../../../../src/federal/8889/results.js";
import { evaluateScenario } from "../../../../src/index.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { carlinyaScenario as base } from "../../../scenarios/synthetic/carlinya/index.js";

const FORM = "form-8889";
const taxpayer = hsaKeysFor("taxpayer");
const spouse = hsaKeysFor("spouse");
const template = base.facts.find((fact) => fact.category === "hsa")!;

const answer = (key: string, value: unknown): TaxFactRow => ({
  ...template,
  id: `f-${key}`,
  key,
  value,
});
const decision = (key: string, value: unknown): AIDecisionRow =>
  decisionRow({
    userId: base.userId,
    taxYear: base.taxYear,
    key,
    decision: value,
    rationale: "test",
  });

/* The scenario with some facts dropped or replaced (same key), and some decisions replaced. */
function evaluate(opts: {
  drop?: (fact: TaxFactRow) => boolean;
  facts?: TaxFactRow[];
  decisions?: AIDecisionRow[];
}) {
  const replaced = new Set((opts.facts ?? []).map((fact) => fact.key));
  const facts = base.facts.filter((fact) => !replaced.has(fact.key) && !opts.drop?.(fact));
  const decisions = base.decisions.filter(
    (kept) => !(opts.decisions ?? []).some((extra) => extra.decisionKey === kept.decisionKey),
  );
  const result = evaluateScenario({
    filing: { id: "form-8889-test", taxYear: base.taxYear },
    facts: [...facts, ...(opts.facts ?? [])],
    decisions: [...decisions, ...(opts.decisions ?? [])],
    authEmail: null,
  });
  const info = result.filingInfo as Form8889FilingInfo;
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
  const copies = (info.hsaHolders ?? []).map((holder) => form8889Lines(info, holder));
  const missing = () => result.filingInfo?.missingInputs?.[FORM] ?? [];
  return { files, field, value, copies, missing, info };
}

const SINGLE = decision("decisions.scope.filing_status", "single");
const SEPARATE = decision("decisions.scope.filing_status", "married_filing_separately");
const isSpouseHsa = (fact: TaxFactRow) => fact.key.startsWith("hsa.spouse.");

describe("one Form 8889 for each spouse (irs-8889-inst-2025::sec::specific-instructions::b01)", () => {
  const run = evaluate({});

  it("two copies, the taxpayer's first, each with its holder's SSN", () => {
    expect(run.info.hsaHolders?.map((holder) => holder.owner)).toEqual(["taxpayer", "spouse"]);
    expect(run.copies[0]["0.header.hsa_beneficiary_ssn"]).toBe("400008889");
    expect(run.copies[1]["0.header.hsa_beneficiary_ssn"]).toBe("400008890");
  });

  it("Lewin's copy: the 40% share, line 7, the funding distribution and Part III", () => {
    const lewin = run.copies[1];
    expect(lewin["0.line.6_adjusted_limit_separate_hsa"]).toBe(3420);
    expect(lewin["0.line.7_additional_contribution_age_55"]).toBe(1000);
    expect(lewin["0.line.9_employer_contributions"]).toBe(1200);
    expect(lewin["0.line.10_qualified_hsa_funding_distributions"]).toBe(2000);
    expect(lewin["0.line.12_subtract_line11_from_line8"]).toBe(1220);
    expect(lewin["0.line.13_hsa_deduction"]).toBe(1000);
    expect(lewin["0.line.18_last_month_rule"]).toBe(4721);
    expect(lewin["0.line.19_qualified_hsa_funding_distribution"]).toBe(2000);
    expect(lewin["0.line.20_total_income"]).toBe(6721);
    expect(lewin["0.line.21_additional_tax_10pct"]).toBe(672);
  });

  it("Schedules 1 and 2 add both copies: lines 8f, 13, 17c and 17d", () => {
    expect(run.value("schedule-1", "0.line.8f")).toBe(1100 + 6721);
    expect(run.value("schedule-1", "1.line.13")).toBe(2500 + 1000);
    expect(run.value("schedule-2", "1.line.17c_additional_tax_hsa_distributions")).toBe(140);
    expect(run.value("schedule-2", "1.line.17d_additional_tax_hsa_ineligible_individual")).toBe(
      672,
    );
  });

  it("no unsupported field and no missing answer", () => {
    const fields = run.copies.flatMap((lines) => Object.values(lines));
    expect(fields.some((each) => typeof each === "object" && each !== null)).toBe(false);
    expect(run.missing()).toEqual([]);
  });

  it("with no stated allocation the family limit splits equally", () => {
    const equal = evaluate({ drop: (fact) => fact.key === HSA_FAMILY_LIMIT_SHARE_KEY });
    expect(equal.copies.map((lines) => lines["0.line.6_adjusted_limit_separate_hsa"])).toEqual([
      4275, 4275,
    ]);
  });
});

describe("no HSA facts: nothing changes", () => {
  const run = evaluate({
    drop: (fact) => fact.category === "hsa",
    facts: base.facts
      .filter((fact) => fact.category === "wages")
      .map((fact) => ({ ...fact, value: { ...(fact.value as W2FactValue), box12: [] } })),
  });

  it("Form 8889 does not file, and neither do Schedules 1 and 2", () => {
    expect(run.files(FORM)).toBe(false);
    expect(run.files("schedule-1")).toBe(false);
    expect(run.files("schedule-2")).toBe(false);
    expect(run.info.hsaHolders).toEqual([]);
  });
});

describe("who files and what it waits for", () => {
  it("files for a spouse's W-2 code W alone, and asks for the spouse's coverage", () => {
    const run = evaluate({ drop: (fact) => fact.category === "hsa" });
    expect(run.files(FORM)).toBe(true);
    expect(run.missing()).toContain(spouse.coverageType);
    expect(run.missing()).toContain(taxpayer.coverageType);
  });

  it("a taxable distribution under 65 waits for the disability answer", () => {
    const run = evaluate({
      drop: (fact) => fact.key === taxpayer.disabled,
      facts: [{ ...base.facts.find((fact) => fact.key === "identity.dob")!, value: "07/20/1970" }],
    });
    expect(run.missing()).toContain(taxpayer.disabled);
    expect(run.value(FORM, "0.line.17b_additional_20pct_tax")).toBeUndefined();
  });

  it("turning 65 in 2025 waits for the part paid before the birthday", () => {
    const run = evaluate({ drop: (fact) => fact.key === taxpayer.taxableBeforeException });
    expect(run.missing()).toContain(taxpayer.taxableBeforeException);
  });

  it("a separate return with family coverage waits for the allocation; 100 keeps line 5", () => {
    const facts = (share?: number) =>
      share === undefined ? [] : [answer(HSA_FAMILY_LIMIT_SHARE_KEY, share)];
    const waits = evaluate({
      drop: (fact) => isSpouseHsa(fact) || fact.key === HSA_FAMILY_LIMIT_SHARE_KEY,
      decisions: [SEPARATE],
    });
    expect(waits.missing()).toContain(HSA_FAMILY_LIMIT_SHARE_KEY);
    expect(waits.value(FORM, "0.line.6_adjusted_limit_separate_hsa")).toBeUndefined();
    const whole = evaluate({ drop: isSpouseHsa, decisions: [SEPARATE], facts: facts(100) });
    expect(whole.value(FORM, "0.line.6_adjusted_limit_separate_hsa")).toBe(8550);
  });
});

describe("single filer: the last-month rule and the exceptions", () => {
  const single = (facts: TaxFactRow[]) =>
    evaluate({ drop: isSpouseHsa, decisions: [SINGLE], facts });

  it("eligible on December 1 with 3 months: the full $9,550 at 55, unmarried, family", () => {
    const run = single([
      answer(taxpayer.coverageMonths, 3),
      answer(taxpayer.eligibleOnDecember1, true),
    ]);
    expect(run.value(FORM, "0.line.3_annual_hsa_contribution_limit")).toBe(9550);
    expect(run.value(FORM, "0.line.7_additional_contribution_age_55")).toBeUndefined();
  });

  it("not eligible on December 1: the months prorate ($9,550 × 3 ÷ 12)", () => {
    const run = single([
      answer(taxpayer.coverageMonths, 3),
      answer(taxpayer.eligibleOnDecember1, false),
    ]);
    expect(run.value(FORM, "0.line.3_annual_hsa_contribution_limit")).toBe(2388);
  });

  it("65 before 2025: the box is checked and line 17b is blank", () => {
    const run = single([
      { ...base.facts.find((fact) => fact.key === "identity.dob")!, value: "03/01/1955" },
    ]);
    expect(run.value(FORM, "0.line.17a_exception_to_additional_tax")).toBe(true);
    expect(run.value(FORM, "0.line.17b_additional_20pct_tax")).toBeUndefined();
    expect(run.value("schedule-2", "1.line.17c_additional_tax_hsa_distributions")).toBeUndefined();
  });

  it("under 65 and not disabled: 20% of all of line 16", () => {
    const run = single([
      { ...base.facts.find((fact) => fact.key === "identity.dob")!, value: "07/20/1970" },
    ]);
    expect(run.value(FORM, "0.line.17a_exception_to_additional_tax")).toBeUndefined();
    expect(run.value(FORM, "0.line.17b_additional_20pct_tax")).toBe(220);
  });
});

describe("a W-2 code W on a joint return that names neither spouse", () => {
  it("line 9 is a gap, not a guess", () => {
    const unplaced: W2FactValue = {
      ...(base.facts.find((fact) => fact.key === makeW2FactKey("palouse-freight"))!
        .value as W2FactValue),
      owner: undefined,
      employee: undefined,
    };
    const run = evaluate({
      facts: [
        {
          ...base.facts.find((fact) => fact.key === makeW2FactKey("palouse-freight"))!,
          value: unplaced,
        },
      ],
    });
    const line9 = run.field(FORM, "0.line.9_employer_contributions");
    expect(line9?.ok).toBe(false);
    /* "Combine the amounts on line 13 of both Forms 8889" (::how-to-complete-part-i::b01): a gap, not one spouse's amount. */
    expect(run.copies.some((lines) => typeof lines["0.line.13_hsa_deduction"] === "object")).toBe(
      true,
    );
    expect(run.field("schedule-1", "1.line.13")?.ok).toBe(false);
  });
});

describe("an IRA's HSA funding distribution on Form 1040 line 4b", () => {
  const ira = {
    ...template,
    id: "f-ira",
    category: "retirement",
    key: makeRetirementDistributionFactKey("ridgeline-ira", "hfd"),
    value: {
      payerName: "Ridgeline Trust",
      owner: "spouse",
      box1: 2000,
      box2a: 2000,
      box7: "7",
      box7IraSepSimple: true,
    },
  } satisfies TaxFactRow;

  it("is a gap, not the 1099-R's taxable amount (irs-1040-inst-2025::sec::attach-form-s-1099-r-to::b04)", () => {
    const run = evaluate({ facts: [ira] });
    expect(run.copies[1]["0.line.10_qualified_hsa_funding_distributions"]).toBe(2000);
    expect(run.field("form-1040", "line.4b")?.ok).toBe(false);
  });

  it("without the funding distribution the 1099-R's taxable amount stays on line 4b", () => {
    const run = evaluate({ facts: [ira], drop: (fact) => fact.key === spouse.fundingDistribution });
    expect(run.value("form-1040", "line.4b")).toBe(2000);
  });
});
