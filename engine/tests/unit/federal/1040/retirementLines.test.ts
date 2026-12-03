/*
 * Form 1040 lines 4a to 6b and line 9 for the law-audit findings 1040-F28 to
 * F35: the made-up taxpayer `alex` (single, $79,000 of wages) with one or more
 * Forms 1099-R or SSA-1099 added. Block ids are in irs-1040-inst-2025::sec::
 * unless named.
 */

import { describe, expect, it } from "vitest";
import {
  FEDERAL_RETURN_KEYS,
  makeAnnuityCostRecoveryKey,
  makePlanRolloverKey,
  makeRetirementDistributionFactKey,
  makeRothContributionFor2020OrEarlierKey,
  makeRothIraFactKey,
  makeSocialSecurityFactKey,
  makeTraditionalIraFactKey,
  type AnnuityCostRecoveryFactValue,
  type RetirementDistributionFactValue,
  type SocialSecurityFactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../src/index.js";
import { alexScenario as base } from "../../../scenarios/alex/index.js";

const fact = (key: string, value: unknown, category = "retirement"): TaxFactRow => ({
  ...base.facts[0],
  id: `f-${key}`,
  category,
  key,
  value,
});

const row = (id: string, change: Partial<RetirementDistributionFactValue>): TaxFactRow =>
  fact(makeRetirementDistributionFactKey("plan", id), {
    payerName: "Plan",
    box1: 20000,
    box2a: 20000,
    box7: "7",
    box7IraSepSimple: false,
    ...change,
  } satisfies RetirementDistributionFactValue);

/* Born in 1950: past 59½ and 70½ all of 2025. */
const withFacts = (extra: TaxFactRow[]) => [
  ...base.facts.map((each) =>
    each.key === "identity.dob" ? { ...each, value: "03/01/1950" } : each,
  ),
  ...extra,
];

function form1040(extra: TaxFactRow[]) {
  const result = evaluateScenario({
    filing: { id: "retirement-lines-test", taxYear: base.taxYear },
    facts: withFacts(extra),
    decisions: base.decisions,
    authEmail: null,
  });
  const form = result.forms.get("form-1040")!;
  const line = (id: string) => {
    const field = form.fields.find((each) => each.fieldId === `form-1040.${id}`)!;
    return field.result.ok
      ? field.result.value
      : field.result.unsupported
        ? "unsupported"
        : undefined;
  };
  return { line, missing: form.missingInputs ?? [] };
}

const WAGES = 79000;

describe("1040-F29: a qualified charitable distribution (code Y)", () => {
  it("keeps the other IRA's taxable amount on line 4b and in line 9", () => {
    const { line } = form1040([
      row("qcd", { box1: 5000, box2a: 5000, box7: "7Y", box7IraSepSimple: true }),
      row("rmd", { box1: 20000, box2a: 20000, box7: "7", box7IraSepSimple: true }),
      fact(FEDERAL_RETURN_KEYS.qcdTaxpayer, 5000, "other"),
    ]);
    expect(line("line.4a")).toBe(25000);
    expect(line("line.4b")).toBe(20000);
    expect(line("line.9")).toBe(WAGES + 20000);
  });

  it("caps the QCD at $108,000", () => {
    const { line } = form1040([
      row("qcd", { box1: 120000, box2a: 120000, box7: "7Y", box7IraSepSimple: true }),
      fact(FEDERAL_RETURN_KEYS.qcdTaxpayer, 120000, "other"),
    ]);
    expect(line("line.4b")).toBe(12000);
  });
});

describe("1040-F35: repayments of social security benefits more than the benefits", () => {
  const ssa = (value: SocialSecurityFactValue) => fact(makeSocialSecurityFactKey("ssa"), value);

  it("line 6b is 0, not a negative amount", () => {
    const { line } = form1040([ssa({ payerName: "SSA", box3: 1000, box4: 3000, box5: -2000 })]);
    expect(line("line.6b")).toBe(0);
    expect(line("line.9")).toBe(WAGES);
  });
});

describe("1040-F28: a Roth IRA distribution coded T", () => {
  // Box 1 $50,000; first Roth IRA contribution for 2015; $20,000 of contribution basis.
  const codeT = row("roth", { box1: 50000, box2a: undefined, box7: "T" });
  const rothAnswers = fact(makeRothIraFactKey("taxpayer"), {
    contributionBasis: 20000,
    conversionAndRolloverBasis: 0,
  });
  const by2020 = (value: boolean) =>
    fact(makeRothContributionFor2020OrEarlierKey("taxpayer"), value);

  it("is not taxable with a Roth IRA contribution for 2020 or earlier", () => {
    const { line } = form1040([codeT, rothAnswers, by2020(true)]);
    expect(line("line.4a")).toBe(50000);
    expect(line("line.4b")).toBe(0);
    expect(line("line.9")).toBe(WAGES);
  });

  it("takes Form 8606 Part III without one", () => {
    const { line } = form1040([codeT, rothAnswers, by2020(false)]);
    expect(line("line.4b")).toBe(30000);
  });

  it("asks the question, and lines 4b and 9 wait for it", () => {
    const { line, missing } = form1040([codeT, rothAnswers]);
    expect(missing).toContain(makeRothContributionFor2020OrEarlierKey("taxpayer"));
    expect(line("line.4b")).toBeUndefined();
    expect(line("line.9")).toBeUndefined();
  });
});

describe("1040-F30: a 1099-R that does not show the taxable amount", () => {
  // Box 1 $30,000, box 2a blank, box 2b checked, box 9b $60,000.
  const pension = row("annuity", {
    box1: 30000,
    box2a: undefined,
    box2b: { taxableAmountNotDetermined: true },
    box9b: 60000,
  });
  const annuity = (value: AnnuityCostRecoveryFactValue) =>
    fact(makeAnnuityCostRecoveryKey("plan", "annuity"), value);

  it("figures line 5b by the Simplified Method", () => {
    // Line 3 for age 65 after November 18, 1996: 260. Line 4 $230.77, line 8 $2,769: line 9 $27,231.
    const { line } = form1040([
      pension,
      annuity({
        simplifiedMethod: true,
        startPeriod: "after_1997",
        cost: 60000,
        ageAtStart: 65,
        months: 12,
      }),
    ]);
    expect(line("line.5a")).toBe(30000);
    expect(line("line.5b")).toBe(27231);
    expect(line("line.9")).toBe(WAGES + 27231);
  });

  it("asks the Simplified Method answers, and lines 5b and 9 wait", () => {
    const { line, missing } = form1040([pension, row("other", { box1: 10000, box2a: 10000 })]);
    expect(missing).toContain(makeAnnuityCostRecoveryKey("plan", "annuity"));
    expect(line("line.5b")).toBeUndefined();
    expect(line("line.9")).toBeUndefined();
  });

  it("is a gap under the General Rule", () => {
    const { line } = form1040([pension, annuity({ simplifiedMethod: false })]);
    expect(line("line.5b")).toBe("unsupported");
  });

  it("an IRA row is fully taxable on line 4b", () => {
    const ira = row("ira", {
      box1: 12000,
      box2a: undefined,
      box2b: { taxableAmountNotDetermined: true },
      box7IraSepSimple: true,
    });
    const { line } = form1040([
      ira,
      fact(makeTraditionalIraFactKey("taxpayer"), { basisPriorYears: 0, yearEndValue: 0 }),
    ]);
    expect(line("line.4b")).toBe(12000);
    expect(line("line.9")).toBe(WAGES + 12000);
  });
});

describe("1040-F32: IRA recharacterizations (codes N and R)", () => {
  it("a 2025 recharacterization goes on line 4a, not line 5a, and adds nothing to line 4b", () => {
    const { line } = form1040([row("n", { box1: 6000, box2a: 0, box7: "N" })]);
    expect(line("line.4a")).toBe(6000);
    expect(line("line.4b")).toBe(0);
    expect(line("line.5a")).toBeUndefined();
  });

  it("a recharacterization of a 2024 contribution goes on no line", () => {
    const { line } = form1040([row("r", { box1: 6000, box2a: 0, box7: "R" })]);
    expect(line("line.4a")).toBeUndefined();
    expect(line("line.5a")).toBeUndefined();
  });
});

describe("1040-F34: a rollover from an employer plan within 60 days", () => {
  it("comes off line 5b and checks box 1 on line 5c", () => {
    const { line } = form1040([
      row("lump", { box1: 50000, box2a: 50000 }),
      fact(makePlanRolloverKey("plan", "lump"), 50000),
    ]);
    expect(line("line.5a")).toBe(50000);
    expect(line("line.5b")).toBe(0);
    expect(line("line.5c_rollover")).toBe(true);
  });

  it("takes box 1 less box 5 less the rollover", () => {
    const { line } = form1040([
      row("lump", { box1: 50000, box2a: undefined, box5: 5000 }),
      fact(makePlanRolloverKey("plan", "lump"), 30000),
    ]);
    expect(line("line.5b")).toBe(15000);
  });
});

describe("1040-F29: a QCD with Form 8606 Part I", () => {
  it("line 4b is line 15c, which already leaves the code Y row out", () => {
    /*
     * Basis $7,000, year-end value $50,000; a $20,000 distribution and a $5,000 QCD.
     * Line 10: 7,000 / 70,000 = 0.1; line 13 $2,000; line 15c $18,000.
     */
    const { line } = form1040([
      row("qcd", { box1: 5000, box2a: 5000, box7: "7Y", box7IraSepSimple: true }),
      row("rmd", { box1: 20000, box2a: 20000, box7: "7", box7IraSepSimple: true }),
      fact(FEDERAL_RETURN_KEYS.qcdTaxpayer, 5000, "other"),
      fact(makeTraditionalIraFactKey("taxpayer"), { basisPriorYears: 7000, yearEndValue: 50000 }),
    ]);
    expect(line("line.4b")).toBe(18000);
  });

  it("line 4b waits while the QCD is not stated", () => {
    const { line } = form1040([
      row("qcd", { box1: 5000, box2a: 5000, box7: "7Y", box7IraSepSimple: true }),
    ]);
    expect(line("line.4b")).toBeUndefined();
    expect(line("line.9")).toBeUndefined();
  });
});

describe("1040-F28 on Forms 8606 and 5329: a code T row answered yes", () => {
  // Born 1950, so code T: no Roth IRA answers stated.
  const codeT = row("roth", { box1: 50000, box2a: undefined, box7: "T" });
  const by2020 = (value: boolean) =>
    fact(makeRothContributionFor2020OrEarlierKey("taxpayer"), value);
  const evaluate = (extra: TaxFactRow[]) => {
    const result = evaluateScenario({
      filing: { id: "roth-code-t-test", taxYear: base.taxYear },
      facts: withFacts(extra),
      decisions: base.decisions,
      authEmail: null,
    });
    const files = (formId: string) => {
      const mustFile = result.forms.get(formId)?.mustFile;
      return mustFile?.ok === true && mustFile.value === true;
    };
    const missing = [...result.forms.values()].flatMap((form) => form.missingInputs);
    return { files, missing };
  };

  it("files no Form 8606 or 5329 for it and asks nothing more", () => {
    const { files, missing } = evaluate([codeT, by2020(true)]);
    expect(files("form-8606")).toBe(false);
    expect(files("form-5329")).toBe(false);
    expect(missing).not.toContain(makeRothIraFactKey("taxpayer"));
  });

  it("with no, Form 8606 Part III asks for the Roth IRA answers, as before", () => {
    const { missing } = evaluate([codeT, by2020(false)]);
    expect(missing).toContain(makeRothIraFactKey("taxpayer"));
  });
});
