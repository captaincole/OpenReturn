/*
 * Form 8606 on a whole return: one form for each spouse, Form 1040 line 4b
 * from both, the blocks used only when the form is filed by itself, and the
 * answers the form asks for. The synthetic aeron scenario is the base.
 */

import { describe, expect, it } from "vitest";
import {
  makeRetirementDistributionFactKey,
  makeRothContributionFor2020OrEarlierKey,
  makeRothIraFactKey,
  makeTraditionalIraFactKey,
  type TraditionalIraFactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import type { IraHolder } from "../../../../src/federal/8606/filingInfo.js";
import { partIFigures, partIIFigures, statedLine1 } from "../../../../src/federal/8606/lines.js";
import { line16Of, partIIIFigures } from "../../../../src/federal/8606/partIII.js";
import { evaluateScenario } from "../../../../src/index.js";
import { aeronScenario as base } from "../../../scenarios/synthetic/aeron/index.js";

const TAXPAYER = makeTraditionalIraFactKey("taxpayer");
const SPOUSE = makeTraditionalIraFactKey("spouse");

/* An engine gap: unsupported(reason), not a blank line. */
const isGap = (result: unknown) =>
  (result as { unsupported?: boolean } | undefined)?.unsupported === true;

const iraOf = (key: string) =>
  base.facts.find((fact) => fact.key === key)!.value as TraditionalIraFactValue;

/* The base facts with each fact for a key replaced (undefined drops it). */
function factsWith(changes: Record<string, unknown>): TaxFactRow[] {
  return base.facts
    .filter((fact) => !(fact.key in changes) || changes[fact.key] !== undefined)
    .map((fact) => (fact.key in changes ? { ...fact, value: changes[fact.key] } : fact));
}

function evaluate(facts: TaxFactRow[]) {
  const result = evaluateScenario({
    filing: { id: "form-8606-test", taxYear: base.taxYear },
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
  const filers = (result.filingInfo as { form8606Filers?: IraHolder[] }).form8606Filers ?? [];
  const missing = result.forms.get("form-8606")?.missingInputs ?? [];
  return { field, value, filers, missing };
}

describe("Form 8606 for each spouse", () => {
  const run = evaluate(base.facts);

  it("files one form for each spouse, taxpayer first", () => {
    expect(run.filers.map((holder) => holder.owner)).toEqual(["taxpayer", "spouse"]);
    expect(run.missing).toEqual([]);
  });

  it("the spouse's copy: a backdoor Roth conversion and a Roth IRA distribution within basis", () => {
    const ilvane = run.filers[1]!;
    const one = partIFigures(ilvane, statedLine1(ilvane))!;
    expect([one.line1, one.line3, one.line5, one.line8, one.line9]).toEqual([
      7000, 7000, 7000, 7050, 7050,
    ]);
    expect([one.scaledRatio, one.line11, one.line13, one.line14]).toEqual([99291, 7000, 7000, 0]);
    expect(partIIFigures(ilvane, one)).toEqual({ line16: 7050, line17: 7000, line18: 50 });
    const three = partIIIFigures(ilvane.rothRows, ilvane.roth!);
    expect([three.line19, three.line21, three.line22, three.line23]).toEqual([4000, 4000, 4500, 0]);
  });

  it("line 24 adds the spouse's 2025 conversion (line-24::b01): a $15,000 code T distribution is not taxable", () => {
    const rothKey = makeRetirementDistributionFactKey("black-mountain", "roth");
    const bigger = evaluate(
      factsWith({
        [rothKey]: {
          ...(base.facts.find((fact) => fact.key === rothKey)!.value as object),
          box1: 15000,
        },
      }),
    );
    /*
     * Line 23: 15,000 − 4,500 = 10,500; line 24: 6,000 + 7,050 = 13,050; line 25a: 0.
     * Line 4b keeps 12,909 + 17,540 + 50; the stated $6,000 alone would add $4,500.
     */
    expect(bigger.value("form-1040", "line.4a")).toBe(59050);
    expect(bigger.value("form-1040", "line.4b")).toBe(30499);
  });

  it("Form 1040 line 4b adds both forms: 12,909 + 17,540 + 50", () => {
    expect(run.value("form-1040", "line.4a")).toBe(48050);
    expect(run.value("form-1040", "line.4b")).toBe(30499);
  });

  it("a spouse's line 1 gap with a conversion makes line 4b a gap", () => {
    const gapRun = evaluate(
      factsWith({
        [SPOUSE]: { ...iraOf(SPOUSE), nondeductibleContributions: undefined, contributions: 7000 },
      }),
    );
    expect(isGap(gapRun.field("form-1040", "line.4b"))).toBe(true);
  });

  it("line 4b waits while a spouse's line 6 is not stated, and the form asks again", () => {
    const waiting = evaluate(
      factsWith({ [SPOUSE]: { ...iraOf(SPOUSE), yearEndValue: undefined } }),
    );
    expect(waiting.field("form-1040", "line.4b")?.ok).toBe(false);
    expect(isGap(waiting.field("form-1040", "line.4b"))).toBe(false);
    expect(waiting.missing).toContain(SPOUSE);
  });
});

describe("Form 8606 blocks for a form filed by itself", () => {
  const run = evaluate(base.facts);
  it.each([
    "0.header.home_address",
    "0.header.apt_no",
    "0.header.city_state_zip",
    "0.header.foreign_country_name",
    "0.header.foreign_province_state_county",
    "0.header.foreign_postal_code",
    "1.signing.preparer_self_employed",
    "1.signing.preparer_name",
    "1.signing.preparer_ptin",
    "1.signing.firm_name",
    "1.signing.firm_ein",
    "1.signing.firm_address",
    "1.signing.firm_phone",
  ])("%s is blank by rule, not a gap", (id) => {
    const result = run.field("form-8606", id);
    expect(result?.ok).toBe(false);
    expect(isGap(result)).toBe(false);
  });
});

describe("Form 8606 answers", () => {
  it("a repayment of a repayable distribution needs the repaid distributions (worksheet line 3a)", () => {
    const run = evaluate(
      factsWith({ [TAXPAYER]: { ...iraOf(TAXPAYER), repayableDistributions: undefined } }),
    );
    expect(run.missing).toContain(TAXPAYER);
  });

  it("without the repayment answers, line 6 and line 15c take none", () => {
    const plain = {
      ...iraOf(TAXPAYER),
      repaymentsIn2025: undefined,
      repayableDistributions: undefined,
      repaymentsOfRepayableDistributions: undefined,
    };
    const run = evaluate(factsWith({ [TAXPAYER]: plain }));
    expect(run.value("form-8606", "0.line.6_traditional_ira_year_end_value")).toBe(152000);
    expect(run.value("form-8606", "1.line.15c_taxable_traditional_distributions")).toBe(
      run.value("form-8606", "1.line.15a_line_7_minus_line_12"),
    );
  });

  it("line 15b is blank, not a gap, without a Form 8915-F", () => {
    const run = evaluate(base.facts);
    const result = run.field("form-8606", "1.line.15b_qualified_disaster_distributions");
    expect(result?.ok).toBe(false);
    expect(isGap(result)).toBe(false);
  });
});

describe("8606-F1: what line 7 leaves out (irs-8606-inst-2025::sec::line-7::b01)", () => {
  const LINE_7 = "0.line.7_traditional_ira_distributions";
  /* A $6,000 2025 contribution returned by the due date with $120 of earnings: code 8, IRA box checked. */
  const returned = {
    key: makeRetirementDistributionFactKey("lake-mead-trust", "returned"),
    value: {
      payerName: "Lake Mead Trust Company",
      owner: "taxpayer",
      box1: 6120,
      box2a: 120,
      box7: "8",
      box7IraSepSimple: true,
    },
  };
  const template = base.facts.find((fact) => fact.key === TAXPAYER)!;
  const extra = (key: string, value: unknown, category = "retirement"): TaxFactRow => ({
    ...template,
    id: `f-${key}`,
    key,
    category,
    value,
  });

  it("a returned contribution (code 8) is not on line 7; its earnings stay on line 4b", () => {
    const run = evaluate([...base.facts, extra(returned.key, returned.value)]);
    expect(run.value("form-8606", LINE_7)).toBe(17000);
    expect(run.value("form-1040", "line.4a")).toBe(48050 + 6120);
    expect(run.value("form-1040", "line.4b")).toBe(30499 + 120);
  });

  it("a returned contribution with one Form 8606 filer: line 4b is line 15c plus the earnings", () => {
    const isSpouse = (fact: TaxFactRow) =>
      fact.key === SPOUSE ||
      fact.key.startsWith("roth_ira.spouse") ||
      (fact.value as { owner?: string } | null)?.owner === "spouse" ||
      fact.key.includes("roth_contribution_2020_or_earlier.spouse");
    const alone = base.facts.filter((fact) => !isSpouse(fact));
    const plain = evaluate(alone);
    const run = evaluate([...alone, extra(returned.key, returned.value)]);
    expect(run.filers.map((holder) => holder.owner)).toEqual(["taxpayer"]);
    expect(run.value("form-8606", LINE_7)).toBe(plain.value("form-8606", LINE_7));
    expect(run.value("form-1040", "line.4b")).toBe(
      (plain.value("form-1040", "line.4b") as number) + 120,
    );
  });

  it("a qualified HSA funding distribution is not on line 7", () => {
    const funding = extra("hsa.qualified_funding_distribution", 1000, "hsa");
    const run = evaluate([...base.facts, funding]);
    expect(run.value("form-8606", LINE_7)).toBe(16000);
  });
});

describe("8606-F2: an inherited IRA does not share the person's own basis", () => {
  /* $20,000 from a parent's traditional IRA, no basis: code 4, IRA box checked. */
  const inherited: TaxFactRow = {
    ...base.facts.find((fact) => fact.key === TAXPAYER)!,
    id: "f-inherited",
    key: makeRetirementDistributionFactKey("granite-trust", "inherited"),
    value: {
      payerName: "Granite Trust Company",
      owner: "taxpayer",
      box1: 20000,
      box2a: 20000,
      box7: "4",
      box7IraSepSimple: true,
    },
  };

  it("the code 4 row is not on line 7, and all of it stays on line 4b (Pub. 590-B)", () => {
    const run = evaluate([...base.facts, inherited]);
    expect(run.value("form-8606", "0.line.7_traditional_ira_distributions")).toBe(17000);
    expect(run.value("form-1040", "line.4b")).toBe(30499 + 20000);
  });
});

describe("8606-F5: line 20 needs a Roth IRA contribution for 1998 through 2020 (line-20::b01)", () => {
  const rothKey = makeRetirementDistributionFactKey("black-mountain", "roth");
  const by2020 = makeRothContributionFor2020OrEarlierKey("spouse");
  /* Ilvane takes $30,000 (code J) and states $10,000 of first-time homebuyer expenses. */
  const homebuyer = (answer: boolean | undefined) =>
    factsWith({
      [rothKey]: {
        ...(base.facts.find((fact) => fact.key === rothKey)!.value as object),
        box1: 30000,
        box7: "J",
      },
      [makeRothIraFactKey("spouse")]: {
        ...(base.facts.find((fact) => fact.key === makeRothIraFactKey("spouse"))!.value as object),
        firstTimeHomebuyerExpenses: 10000,
      },
      [by2020]: answer,
    });

  /* Ilvane's copy is the second; only the first copy is evaluated, so read her figures. */
  const ilvaneFigures = (run: ReturnType<typeof evaluate>) => {
    const ilvane = run.filers[1]!;
    return partIIIFigures(ilvane.rothRows, ilvane.roth!, undefined, line16Of(ilvane.ira));
  };

  it("no contribution for 2020 or earlier: line 20 is 0, line 25c 12,450", () => {
    const run = evaluate(homebuyer(false));
    // 30,000 − 4,500 = 25,500; 25,500 − (6,000 + 7,050) = 12,450.
    const figures = ilvaneFigures(run);
    expect([figures.line20, figures.line21, figures.line25c]).toEqual([0, 30000, 12450]);
    expect(run.value("form-1040", "line.4b")).toBe(30499 + 12450);
  });

  it("with one: line 20 is 10,000 and line 25c 2,450", () => {
    const run = evaluate(homebuyer(true));
    const figures = ilvaneFigures(run);
    expect([figures.line20, figures.line25c]).toEqual([10000, 2450]);
    expect(run.value("form-1040", "line.4b")).toBe(30499 + 2450);
  });

  it("without the answer: the form asks for it and line 4b waits", () => {
    const run = evaluate(homebuyer(undefined));
    expect(run.missing).toContain(by2020);
    expect(run.value("form-1040", "line.4b")).toBeUndefined();
    expect(ilvaneFigures(run).line25c).toBeUndefined();
  });
});

describe("8606-F4: a Roth IRA distribution that is all rolled over", () => {
  const rothAnswersKey = makeRothIraFactKey("spouse");
  /* Ilvane rolled her $4,000 code T distribution over within 60 days and states no basis. */
  const rolledOver = factsWith({
    [rothAnswersKey]: { notOnLine19: 4000 },
  });

  it("is not taxable, and nothing is asked: line 4b keeps 12,909 + 17,540 + 50", () => {
    const run = evaluate(rolledOver);
    expect(run.missing).toEqual([]);
    expect(run.value("form-1040", "line.4b")).toBe(30499);
  });

  it("does not make the person a filer for Part III (who-must-file::b02)", () => {
    const run = evaluate(rolledOver);
    expect(run.filers[1]?.rothDistribution).toBe(false);
  });
});
