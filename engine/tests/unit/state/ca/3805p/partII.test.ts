/*
 * FTB 3805P Part II (lines 5 to 8) and the signature area.
 * Sources: ca-3805p-face-2025::sec::face-part-ii::b01 (the lines),
 * ca-3805p-inst-2025::sec::part-ii-additional-tax-on-certain-distributions-from-education-accounts-and-able-accounts::b01–b02,
 * ca-3805p-face-2025::sec::face-part-iii::b01 (the signature area), and the two
 * Coverdell ESA examples of Pub. 970 (irs-pub-970-2025::sec::figuring-the-taxable-portion-of-a::b02–b03,
 * ::coordination-with-american-opportunity::b01–b03) for the amounts that reach line 5.
 */

import { describe, expect, it } from "vitest";
import {
  CA_EDUCATION_ABLE_DISTRIBUTION_KEYS,
  makeRetirementDistributionFactKey,
  RETURN_PREPARER_KEY,
} from "../../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../../src/index.js";
import {
  CA_EDUCATION_ABLE_TAX_RATE,
  partIILine7,
  partIILine8,
} from "../../../../../src/state/ca/3805p/lines.js";
import { decisionRow } from "../../../../helpers/fixtureBuilders.js";
import { alexScenario as base } from "../../../../scenarios/alex/index.js";

describe("FTB 3805P Part II arithmetic (lines.ts)", () => {
  it("the rate is California's 2½%, not the federal 10%", () => {
    expect(CA_EDUCATION_ABLE_TAX_RATE).toBe(0.025);
  });

  // Pub. 970, figuring the taxable portion: $25 of taxable earnings, no exception.
  it("Pub. 970 $850 Coverdell example: line 5 $25, line 7 $25, line 8 $1 (0.625 rounds up)", () => {
    const line7 = partIILine7(25, undefined);
    expect(line7).toBe(25);
    expect(partIILine8(line7)).toBe(1);
  });

  /*
   * Pub. 970, coordination with the AOTC: the $75 is in income only because the
   * expenses figured the credit, an exception of ::b02, so line 6 takes all of it.
   */
  it("Pub. 970 AOTC example: $75 in income, all excepted: line 7 0, line 8 0", () => {
    const line7 = partIILine7(75, 75);
    expect(line7).toBe(0);
    expect(partIILine8(line7)).toBe(0);
  });

  it("line 7 is line 5 less line 6, never below 0", () => {
    expect(partIILine7(4000, 1500)).toBe(2500);
    expect(partIILine7(4000, 4000)).toBe(0);
    expect(partIILine7(4000, 5000)).toBe(0);
  });

  it("line 8 rounds to the nearest dollar at the 50-cent edge", () => {
    expect(partIILine8(20)).toBe(1); // 0.50 → 1
    expect(partIILine8(19)).toBe(0); // 0.475 → 0
    expect(partIILine8(2500)).toBe(63); // 62.50 → 63
  });
});

const template = base.facts[0];
const fact = (category: string, key: string, value: unknown): TaxFactRow => ({
  ...template,
  id: `f-${key}`,
  category,
  key,
  value,
});
const earlyPlan = fact("retirement", makeRetirementDistributionFactKey("plan", "k1"), {
  payerName: "Plan",
  box1: 8000,
  box2a: 8000,
  box7: "1",
  box7IraSepSimple: false,
});
const yes = fact("education", CA_EDUCATION_ABLE_DISTRIBUTION_KEYS.taxpayer, true);
const no = fact("education", CA_EDUCATION_ABLE_DISTRIBUTION_KEYS.taxpayer, false);

const PART_II = [
  "0.part2.line_5_education_able_distributions_in_income",
  "0.part2.line_6_distributions_not_subject_to_tax",
  "0.part2.line_7_amount_subject_to_additional_tax",
  "0.part2.line_8_education_able_tax_due",
];
const SIGNING = [
  "0.signing.date_signed",
  "0.signing.preparer_ptin",
  "0.signing.preparer_firm_name_and_address",
  "0.signing.preparer_firm_ein",
];

function evaluate(extra: TaxFactRow[]) {
  const result = evaluateScenario({
    filing: { id: "form-3805p-part-ii-test", taxYear: base.taxYear },
    facts: [...base.facts, ...extra],
    decisions: base.decisions,
    authEmail: null,
  });
  const form = result.forms.get("form-3805p");
  const field = (formId: string, id: string) =>
    result.forms.get(formId)?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
  const value = (formId: string, id: string) => {
    const found = field(formId, id);
    return found?.ok ? found.value : undefined;
  };
  return {
    mustFile: form?.mustFile.ok ? form.mustFile.value : undefined,
    partII: PART_II.map((id) => field("form-3805p", id)),
    signing: SIGNING.map((id) => field("form-3805p", id)),
    firstName: value("form-3805p", "0.header.first_name"),
    line4: value("form-3805p", "0.part1.line_4_early_distribution_tax_due"),
    line63: value("form-540", "line.63_other_taxes_credit_recapture"),
    line64: value("form-540", "line.64_total_tax"),
    line63Result: field("form-540", "line.63_other_taxes_credit_recapture"),
  };
}

const isGap = (result: unknown) =>
  typeof result === "object" && (result as { unsupported?: boolean } | null)?.unsupported === true;

describe("FTB 3805P Part II on a return", () => {
  it("no facts: the form does not file and Form 540 is unchanged", () => {
    const before = evaluate([]);
    const answeredNo = evaluate([no]);
    expect(before.mustFile).toBe(false);
    expect(answeredNo.mustFile).toBe(false);
    expect(answeredNo.line63).toBe(before.line63);
    expect(answeredNo.line64).toBe(before.line64);
  });

  it("an early distribution and no education amount: Part II and the signature area are blank, not gaps", () => {
    const result = evaluate([earlyPlan, no]);
    expect(result.mustFile).toBe(true);
    expect(result.line4).toBe(200);
    expect(result.line63).toBe(200);
    for (const line of [...result.partII, ...result.signing]) expect(isGap(line)).toBe(false);
    expect(result.partII.every((line) => line?.ok === false)).toBe(true);
    expect(result.signing.every((line) => line?.ok === false)).toBe(true);
  });

  it("a stated amount in California income: the form files, and lines 5–8 are gaps", () => {
    const result = evaluate([yes]);
    expect(result.mustFile).toBe(true);
    expect(result.partII.every(isGap)).toBe(true);
    // The header names the one person Part II is for.
    expect(result.firstName).toBe(
      base.facts.find((row) => row.key === "identity.name.first")?.value,
    );
    // The signature area stays blank: the form goes with Form 540.
    for (const line of result.signing) expect(isGap(line)).toBe(false);
  });

  it("with an early distribution too: Part I still figures, Part II is the gap", () => {
    const result = evaluate([earlyPlan, yes]);
    expect(result.line4).toBe(200);
    expect(result.partII.every(isGap)).toBe(true);
  });

  /*
   * Line 8: "include this amount in the total on Form 540, line 63"
   * (ca-3805p-face-2025::sec::face-part-ii::b01). Line 4 alone ($200) would
   * leave the Part II tax out of the total.
   */
  it("with an early distribution too: Form 540 line 63 is the Part II gap and line 64 has no total", () => {
    const result = evaluate([earlyPlan, yes]);
    expect(isGap(result.line63Result)).toBe(true);
    expect(result.line63).toBeUndefined();
    expect(result.line64).toBeUndefined();
  });
});

/*
 * "Signature. Complete only if you are filing this form by itself and not with
 * your tax return" (ca-3805p-face-2025::sec::face-part-iii::b01); the preparer
 * block asks for the PTIN, "Firm's name (or yours if self-employed) and
 * address" and "Firm's FEIN" (::b02), from the stated paid preparer.
 */
describe("FTB 3805P signature area and the stated paid preparer", () => {
  const preparer = fact("other", RETURN_PREPARER_KEY, {
    name: "Rand Tax Services",
    ptin: "P01234567",
    firmName: "Two Rivers Tax LLC",
    firmAddress: "12 Emond Way, Sacramento CA 95814",
    firmEin: "12-3456789",
  });
  const signing = (decisions: AIDecisionRow[]) => {
    const result = evaluateScenario({
      filing: { id: "form-3805p-signing-test", taxYear: base.taxYear },
      facts: [...base.facts, earlyPlan, no, preparer],
      decisions: [
        ...base.decisions.filter(
          (each) => !decisions.some((one) => one.decisionKey === each.decisionKey),
        ),
        ...decisions,
      ],
      authEmail: null,
    });
    const value = (id: string) => {
      const found = result.forms
        .get("form-3805p")
        ?.fields.find((each) => each.fieldId === `form-3805p.${id}`)?.result;
      return found?.ok ? found.value : undefined;
    };
    return SIGNING.map(value);
  };
  const decision = (key: string, value: unknown) =>
    decisionRow({
      userId: base.userId,
      taxYear: base.taxYear,
      key,
      decision: value,
      rationale: "t",
    });

  it("filed with Form 540: the area stays blank, preparer and all", () => {
    expect(signing([])).toEqual([undefined, undefined, undefined, undefined]);
  });

  it("filed by itself: the preparer's PTIN, firm and address, and FEIN; the date stays blank", () => {
    const alone = signing([
      decision("decisions.scope.must_file_ca_540", false),
      decision("decisions.scope.must_file_3805p", true),
    ]);
    expect(alone).toEqual([
      undefined,
      "P01234567",
      "Two Rivers Tax LLC, 12 Emond Way, Sacramento CA 95814",
      "123456789",
    ]);
  });
});
