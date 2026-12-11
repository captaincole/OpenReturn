/*
 * Form 5329 Parts II–IX from the facts: who files (irs-5329-inst-2025::sec::who-must-file::b02),
 * each part's lines, its gaps, and the answers it waits for.
 */

import { describe, expect, it } from "vitest";
import {
  CA_DEPENDENT_OF_ANOTHER_KEYS,
  HSA_COVERAGE_KEYS,
  SPOUSE_KEYS,
  makeBusinessFactKey,
  makePartnershipK1FactKey,
  makeRetirementDistributionFactKey,
  makeTaxFavoredAccountsFactKey,
  makeTraditionalIraFactKey,
  makeW2FactKey,
  type TaxFavoredAccountsFactValue,
} from "../../../../src/facts/index.js";
import { EDUCATION_DISTRIBUTION_GAP } from "../../../../src/federal/5329/accounts.js";
import type { PartRead } from "../../../../src/federal/5329/filingInfo.js";
import { COMPENSATION_GAP, SPOUSAL_IRA_GAP } from "../../../../src/federal/5329/iraCompensation.js";
import { IRA_BASIS_LINE_11_GAP } from "../../../../src/federal/5329/iraParts.js";
import {
  resolve5329Info,
  scheduleTwoNeededForEarlyDistributions,
} from "../../../../src/federal/5329/resolveInfo.js";
import { makeResolverInputs } from "../../../../src/resolverInputs.js";

type Fact = { key: string; category: string; value: unknown };

const accountsFact = (
  value: TaxFavoredAccountsFactValue,
  owner: "taxpayer" | "spouse" = "taxpayer",
): Fact => ({
  key: makeTaxFavoredAccountsFactKey(owner),
  category: "retirement",
  value,
});
const w2 = (box1: number, owner: "taxpayer" | "spouse" = "taxpayer"): Fact => ({
  key: makeW2FactKey(`employer-${owner}`),
  category: "wages",
  value: { owner, employerName: "Employer", box1, box2: 0 },
});
const dob = (value: string, key = "identity.dob"): Fact => ({ key, category: "identity", value });
const traditional = (value: object): Fact => ({
  key: makeTraditionalIraFactKey("taxpayer"),
  category: "retirement",
  value,
});
const MFJ = [{ decisionKey: "decisions.scope.filing_status", decision: "married_filing_jointly" }];

function resolve(facts: Fact[], decisions: Array<{ decisionKey: string; decision: unknown }> = []) {
  const inputs = makeResolverInputs({ facts, decisions });
  const info = resolve5329Info(inputs);
  return {
    info,
    files: info.mustFile?.["form-5329"]?.value,
    filers: info.form5329Filers ?? [],
    accounts: info.form5329Filers?.[0]?.accounts,
    missing: info.missingInputs?.["form-5329"] ?? [],
    schedule2: scheduleTwoNeededForEarlyDistributions(inputs),
  };
}

const linesOf = <T>(read: PartRead<T> | undefined): T => {
  if (read?.kind !== "lines") throw new Error(`expected lines, got ${read?.kind}`);
  return read.lines;
};

describe("Form 5329 Parts II–IX: who files", () => {
  it("no answers: nothing files", () => {
    const result = resolve([w2(90000)]);
    expect(result.files).toBe(false);
    expect(result.filers).toEqual([]);
  });

  it("a stated prior-year excess files the form, and Schedule 2; the tax waits for the value", () => {
    const stated = accountsFact({ coverdellPriorExcess: 300, coverdellContributions: 2500 });
    const result = resolve([w2(90000), dob("05/01/1990"), stated]);
    expect(result.files).toBe(true);
    expect(result.schedule2).toBe(true);
    expect(linesOf(result.accounts?.partV)).toMatchObject({ total: 800, tax: undefined });
    expect(result.missing).toContain(makeTaxFavoredAccountsFactKey("taxpayer"));
  });

  it("a prior excess the year's room absorbs still files the form, with a tax of 0", () => {
    const result = resolve([accountsFact({ coverdellPriorExcess: 300 })]);
    expect(result.files).toBe(true);
    expect(linesOf(result.accounts?.partV)).toMatchObject({
      shortfall: 2000,
      priorRemaining: 0,
      tax: 0,
    });
    expect(result.missing).toEqual([]);
  });

  it("a waiver without its statement of explanation asks for the answers again", () => {
    const result = resolve([accountsFact({ minimumRequiredOther: 3000, waivedOther: 3000 })]);
    expect(result.files).toBe(true);
    expect(linesOf(result.accounts?.partIX).line55).toBe(0);
    expect(result.missing).toContain(makeTaxFavoredAccountsFactKey("taxpayer"));
  });

  it("a minimum required distribution that was received in full files nothing", () => {
    const result = resolve([accountsFact({ minimumRequiredOther: 3000, distributedOther: 3000 })]);
    expect(result.files).toBe(false);
  });

  it("a taxable education or ABLE distribution files the form with Part II as a gap", () => {
    const result = resolve([accountsFact({ taxableEducationOrAbleDistribution: true })]);
    expect(result.files).toBe(true);
    expect(result.accounts?.partII).toEqual({ kind: "gap", reason: EDUCATION_DISTRIBUTION_GAP });
  });

  it("an unreadable answer is asked again", () => {
    const result = resolve([
      accountsFact({ coverdellPriorExcess: -5 } as TaxFavoredAccountsFactValue),
    ]);
    expect(result.missing).toContain(makeTaxFavoredAccountsFactKey("taxpayer"));
  });

  it("the spouse's answers count only on a joint return, and the taxpayer's form comes first", () => {
    const spouse = accountsFact({ ableContributions: 20000, ableYearEndValue: 30000 }, "spouse");
    expect(resolve([spouse]).files).toBe(false);
    const joint = resolve(
      [spouse, accountsFact({ coverdellPriorExcess: 100, coverdellYearEndValue: 900 })],
      MFJ,
    );
    expect(joint.filers.map((filer) => filer.owner)).toEqual(["taxpayer", "spouse"]);
    expect(linesOf(joint.filers[1].accounts.partVIII)).toEqual({ excess2025: 1000, tax: 60 });
  });
});

describe("Form 5329 Part III from the facts", () => {
  it("contributions within $7,000 and the wages need no date of birth and file nothing", () => {
    const result = resolve([w2(50000), traditional({ contributions: 6000 })]);
    expect(result.files).toBe(false);
    expect(result.missing).toEqual([]);
  });

  it("$8,000 contributed waits for the date of birth (the age-50 limit)", () => {
    const result = resolve([w2(50000), traditional({ contributions: 8000 })]);
    expect(result.files).toBeUndefined();
    expect(result.missing).toContain("identity.dob");
  });

  it("$8,000 at age 40 is $1,000 of excess; at 50, none", () => {
    const young = resolve([w2(50000), dob("01/02/1985"), traditional({ contributions: 8000 })]);
    expect(linesOf(young.accounts?.partIII).excess2025).toBe(1000);
    const older = resolve([w2(50000), dob("01/01/1976"), traditional({ contributions: 8000 })]);
    expect(older.files).toBe(false);
  });

  it("compensation under the limit is the limit (irs-5329-inst-2025::sec::line-10::b01)", () => {
    const result = resolve([w2(4000), dob("05/05/1990"), traditional({ contributions: 5000 })]);
    expect(linesOf(result.accounts?.partIII).excess2025).toBe(1000);
  });

  it("wages under the limit with self-employment income is a gap", () => {
    const business: Fact = { key: "business.shop", category: "self_employment", value: {} };
    const result = resolve([
      w2(4000),
      dob("05/05/1990"),
      business,
      traditional({ contributions: 5000 }),
    ]);
    expect(result.accounts?.partIII).toEqual({ kind: "gap", reason: COMPENSATION_GAP });
  });

  /*
   * Net earnings from self-employment are compensation
   * (irs-pub-590a-2025::sec::can-you-contribute-to-a-roth::b02), as Schedule 1
   * line 20 reads them: Schedule SE line 6 less Schedule 1 lines 15 and 16.
   */
  const shop = (grossReceipts: number): Fact => ({
    key: makeBusinessFactKey("shop"),
    category: "self_employment",
    value: {
      owner: "taxpayer",
      activity: "Repairs",
      accountingMethod: "cash",
      materiallyParticipated: true,
      startedThisYear: false,
      paymentsRequire1099: false,
      sellsGoods: false,
      grossReceipts,
    },
  });

  it("a Schedule C filer with no W-2 within the limit files no Form 5329", () => {
    const facts = [shop(90000), dob("05/05/1981"), traditional({ contributions: 5000 })];
    const result = resolve(facts);
    expect(result.files).toBe(false);
    expect(result.schedule2).toBe(false);
    const roth = resolve([
      shop(90000),
      dob("05/05/1981"),
      accountsFact({ rothIraContributions: 5000 }),
    ]);
    expect(roth.accounts?.partIV.kind).toBe("lines");
  });

  it("self-employment compensation under the limit: $6,000 of profit, $5,000 contributed", () => {
    /*
     * Line 3 6,000; line 4a 5,541; line 13 at most 424 (687 + 161, halved):
     * compensation 6,000 − 424 = 5,576 (decision 5329-4), no excess.
     */
    const within = resolve([shop(6000), dob("05/05/1981"), traditional({ contributions: 5000 })]);
    expect(within.files).toBe(false);
    // $6,000 contributed: $424 over the 5,576 of compensation.
    const over = resolve([shop(6000), dob("05/05/1981"), traditional({ contributions: 6000 })]);
    expect(linesOf(over.accounts?.partIII).excess2025).toBe(424);
  });

  it("a profit under Schedule SE's $400 is compensation all the same", () => {
    // $300 of profit: no self-employment tax, and $300 of compensation (irs-pub-590a-2025::sec::what-is-compensation::b03).
    const over = resolve([shop(300), dob("05/05/1981"), traditional({ contributions: 1000 })]);
    expect(linesOf(over.accounts?.partIII).excess2025).toBe(700);
  });

  it("a K-1 without self-employment earnings is not compensation; one with box 14 code A is a gap", () => {
    const k1 = (boxes: object[]): Fact => ({
      key: makePartnershipK1FactKey("oak"),
      category: "k1",
      value: { form: "1065", entityName: "Oak Partners", entityEin: "00-0000002", boxes },
    });
    const facts = [w2(4000), dob("05/05/1990"), traditional({ contributions: 5000 })];
    const plain = resolve([...facts, k1([{ box: "1", amount: 3000 }])]);
    expect(linesOf(plain.accounts?.partIII).excess2025).toBe(1000);
    const earnings = resolve([...facts, k1([{ box: "14", code: "A", amount: 3000 }])]);
    expect(earnings.accounts?.partIII).toEqual({ kind: "gap", reason: COMPENSATION_GAP });
  });

  it("a joint return under the two limits is the spousal IRA gap", () => {
    const facts = [
      w2(9000),
      dob("05/05/1990"),
      dob("05/05/1991", SPOUSE_KEYS.dob),
      traditional({ contributions: 7500 }),
    ];
    expect(resolve(facts, MFJ).accounts?.partIII).toEqual({ kind: "gap", reason: SPOUSAL_IRA_GAP });
  });

  it("line 11 counts the IRA distributions in income but not an inherited IRA's (code 4)", () => {
    const own = (id: string, box7: string, amount: number): Fact => ({
      key: makeRetirementDistributionFactKey("ira", id),
      category: "retirement",
      value: { payerName: "IRA", box1: amount, box2a: amount, box7, box7IraSepSimple: true },
    });
    const result = resolve([
      w2(90000),
      dob("05/05/1960"),
      own("a", "7", 2500),
      own("b", "4", 900),
      accountsFact({ traditionalIraPriorExcess: 4000, traditionalIraYearEndValue: 50000 }),
    ]);
    const lines = linesOf(result.accounts?.partIII);
    expect([lines.prior, lines.shortfall, lines.distributions, lines.priorRemaining]).toEqual([
      4000, 8000, 2500, 0,
    ]);
  });

  it("line 11 with IRA basis is Form 8606 line 15c: a gap", () => {
    const row: Fact = {
      key: makeRetirementDistributionFactKey("ira", "a"),
      category: "retirement",
      value: { payerName: "IRA", box1: 2500, box2a: 2500, box7: "7", box7IraSepSimple: true },
    };
    const result = resolve([
      w2(90000),
      dob("05/05/1960"),
      row,
      traditional({ basisPriorYears: 3000, yearEndValue: 20000 }),
      accountsFact({ traditionalIraPriorExcess: 4000, traditionalIraYearEndValue: 50000 }),
    ]);
    expect(result.accounts?.partIII).toEqual({ kind: "gap", reason: IRA_BASIS_LINE_11_GAP });
  });
});

describe("Form 5329 Parts IV, VII from the facts", () => {
  it("Roth IRA contributions always file Part IV; the bindings finish it with the modified AGI", () => {
    const result = resolve([
      w2(90000),
      dob("05/05/1990"),
      accountsFact({ rothIraContributions: 3000 }),
    ]);
    expect(result.files).toBe(true);
    const roth = linesOf(result.accounts?.partIV);
    expect([roth.contributions, roth.baseLimit, roth.phaseOut.start]).toEqual([3000, 7000, 150000]);
    expect(result.missing).toContain(makeTaxFavoredAccountsFactKey("taxpayer"));
  });

  it("married filing separately waits for whether the spouses lived apart", () => {
    const mfs = [
      { decisionKey: "decisions.scope.filing_status", decision: "married_filing_separately" },
    ];
    const result = resolve(
      [w2(90000), dob("05/05/1990"), accountsFact({ rothIraContributions: 3000 })],
      mfs,
    );
    expect(result.missing).toContain(SPOUSE_KEYS.livedApartAllYear);
  });

  it("HSA contributions over Form 8889 line 12 are line 47", () => {
    const hsa = (key: string, value: unknown): Fact => ({ key, category: "hsa", value });
    const result = resolve([
      w2(90000),
      dob("05/05/1990"),
      hsa(HSA_COVERAGE_KEYS.coverageType, "family"),
      hsa(HSA_COVERAGE_KEYS.coverageMonths, 12),
      hsa(HSA_COVERAGE_KEYS.ownContributions, 9000),
      accountsFact({ hsaYearEndValue: 20000 }),
    ]);
    expect(linesOf(result.accounts?.partVII)).toMatchObject({
      excess2025: 450,
      total: 450,
      tax: 27,
    });
  });

  it("stated HSA contributions with no coverage answer wait for it", () => {
    const result = resolve([
      { key: HSA_COVERAGE_KEYS.ownContributions, category: "hsa", value: 9000 },
    ]);
    expect(result.missing).toContain(HSA_COVERAGE_KEYS.coverageType);
  });

  it("the spouse's prior HSA excess with no 2025 room is the spouse's Part VII", () => {
    const result = resolve(
      [
        accountsFact({ hsaPriorExcess: 200, hsaYearEndValue: 900 }, "spouse"),
        accountsFact({ coverdellPriorExcess: 100 }),
      ],
      MFJ,
    );
    expect(result.filers[1].accounts.partVII).toMatchObject({ kind: "lines" });
  });

  it("the spouse's 2025 room absorbs the prior excess: the spouse's Part VII is figured (line 13 takes it, 8889/priorExcess.ts)", () => {
    const spouseHsa = (key: string, value: unknown): Fact => ({
      key: key.replace("hsa.", "hsa.spouse."),
      category: "hsa",
      value,
    });
    const result = resolve(
      [
        dob("05/05/1990", SPOUSE_KEYS.dob),
        spouseHsa(HSA_COVERAGE_KEYS.coverageType, "self-only"),
        spouseHsa(HSA_COVERAGE_KEYS.coverageMonths, 12),
        spouseHsa(HSA_COVERAGE_KEYS.ownContributions, 0),
        accountsFact({ hsaPriorExcess: 200, hsaYearEndValue: 900 }, "spouse"),
        // A return with no income is a sign that someone could claim the couple: Form 8889 waits for the answers.
        { key: CA_DEPENDENT_OF_ANOTHER_KEYS.taxpayer, category: "other", value: false },
        { key: CA_DEPENDENT_OF_ANOTHER_KEYS.spouse, category: "other", value: false },
      ],
      MFJ,
    );
    const spouse = result.filers.find((filer) => filer.owner === "spouse");
    expect(spouse?.accounts.partVII).toMatchObject({
      kind: "lines",
      lines: { prior: 200, shortfall: 4300, absorbed: 4300, priorRemaining: 0, total: 0 },
    });
  });
});
