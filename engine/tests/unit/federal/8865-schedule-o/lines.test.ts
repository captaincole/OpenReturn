/*
 * Schedule O (Form 8865) pure rules: the gain recognized on each property,
 * the rows of Part I and their totals, Part III, the supplemental lines and
 * the answers each row needs. The one published example with numbers is
 * Example 1 of Regulations section 1.721(c)-7; the rest are limit tests.
 */

import { describe, expect, it } from "vitest";
import type {
  ForeignPartnershipFactValue,
  ForeignPartnershipTransferAnswers,
  PartnershipScheduleOTransfer,
} from "../../../../src/facts/index.js";
import { missingAnswers } from "../../../../src/federal/8865-schedule-o/answers.js";
import {
  foreignLossGains,
  partIIIYes,
  partIOf,
  partITotals,
  type GainRules,
} from "../../../../src/federal/8865-schedule-o/lines.js";
import {
  SUPPLEMENTAL_LINE_CHARACTERS,
  percentText,
  supplementalLines,
  wrapEntry,
} from "../../../../src/federal/8865-schedule-o/supplemental.js";

const NO_OVERRIDE: GainRules = {
  section721cPartnership: false,
  gainDeferralApplied: false,
  deMinimisException: false,
  investmentCompanyPartnership: false,
  foreignLossBalance: 0,
};

const property = (value: Partial<PartnershipScheduleOTransfer>): PartnershipScheduleOTransfer => ({
  kind: "other",
  transferDate: "2025-03-01",
  description: "Item",
  fairMarketValue: 0,
  basis: 0,
  ...value,
});

/*
 * cfr-26-2025::sec::s1.721(c)-7::b-1-i: USP contributes "A patent with a book
 * value of $1.2 million and an adjusted tax basis of zero, a security ... with
 * a book value of $100,000 and an adjusted tax basis of $20,000, and a machine
 * with a book value of $200,000 and an adjusted tax basis of $600,000". The
 * patent is section 721(c) property (b-1-ii-A); the security is excluded
 * property (b-1-ii-B); the machine is excluded, its basis above its value
 * (b-1-ii-C). The de minimis exception does not apply, $1.2 million being
 * over $1 million (b-1-ii-E), so "section 721(a) does not apply to USP's
 * contribution of the patent to PRS1, unless the requirements of the gain
 * deferral method are satisfied".
 */
describe("Regulations section 1.721(c)-7, Example 1", () => {
  const patent = property({
    kind: "intangible_other",
    description: "Patent",
    fairMarketValue: 1_200_000,
    basis: 0,
    section704cMethod: "remedial",
    section721cProperty: true,
  });
  const security = property({
    kind: "stock_and_securities",
    description: "Security",
    fairMarketValue: 100_000,
    basis: 20_000,
    section721cProperty: false,
  });
  const machine = property({
    kind: "tangible_business_property",
    description: "Machine",
    fairMarketValue: 200_000,
    basis: 600_000,
  });
  const section721c: GainRules = { ...NO_OVERRIDE, section721cPartnership: true };

  it("without the gain deferral method, the patent's $1,200,000 of built-in gain is recognized", () => {
    expect(partIOf([patent, security, machine], section721c).gains).toEqual([1_200_000, 0, 0]);
  });

  it("with the gain deferral method applied (line 1b Yes), no gain is recognized", () => {
    const rules = { ...section721c, gainDeferralApplied: true };
    expect(partIOf([patent, security, machine], rules).gains).toEqual([0, 0, 0]);
  });

  it("gain deferral is elected property by property (8865-schedule-o-F2)", () => {
    const nonDeferred = property({
      kind: "tangible_business_property",
      description: "Non-deferred building",
      fairMarketValue: 500_000,
      basis: 100_000,
      section704cMethod: "remedial",
      section721cProperty: true,
      gainDeferralApplied: false,
    });
    const rules = { ...section721c, gainDeferralApplied: true };
    expect(partIOf([patent, nonDeferred], rules).gains).toEqual([0, 400_000]);
  });

  it("non-remedial section 704(c) method disqualifies gain deferral unless the ECI exception applies (8865-schedule-o-F5)", () => {
    const rules = { ...section721c, gainDeferralApplied: true };
    const traditional = { ...patent, section704cMethod: "traditional" as const };
    expect(partIOf([traditional], rules).gains).toEqual([1_200_000]);
    const eciException = { ...traditional, effectivelyConnectedException: true };
    expect(partIOf([eciException], rules).gains).toEqual([0]);
  });

  it("the de minimis exception of $1 million turns the rule off", () => {
    const rules = { ...section721c, deMinimisException: true };
    expect(partIOf([patent], rules).gains).toEqual([0]);
  });

  it("each property takes its own row: the patent and the security are appreciated, the machine is aggregated", () => {
    const { rows } = partIOf([patent, security, machine], section721c);
    expect(rows.intangible_other.map((row) => row.gain)).toEqual([1_200_000]);
    expect(rows.stock_and_securities.map((row) => row.fairMarketValue)).toEqual([100_000]);
    expect(rows.tangible_business_property).toMatchObject([
      { fairMarketValue: 200_000, basis: 600_000, gain: 0 },
    ]);
    expect(rows.tangible_business_property[0].section704cMethod).toBeUndefined();
    expect(partITotals(rows)).toEqual({
      fairMarketValue: 1_500_000,
      basis: 620_000,
      gain: 1_200_000,
    });
  });
});

describe("Column (g), the gain recognized (part-i-4::b02)", () => {
  const stock = property({ kind: "stock_and_securities", fairMarketValue: 90_000, basis: 40_000 });
  const loss = property({ fairMarketValue: 10_000, basis: 25_000 });

  it("section 721(a) applies: no gain on appreciated property", () => {
    expect(partIOf([stock], NO_OVERRIDE).gains).toEqual([0]);
  });

  it("section 721(b), an investment company partnership: the whole realized gain, never a loss", () => {
    const rules = { ...NO_OVERRIDE, investmentCompanyPartnership: true };
    expect(partIOf([stock, loss], rules).gains).toEqual([50_000, 0]);
  });

  it("section 721(c) property in a partnership that is not a section 721(c) partnership: no gain", () => {
    const flagged = { ...stock, section721cProperty: true };
    expect(partIOf([flagged], NO_OVERRIDE).gains).toEqual([0]);
  });
});

describe("Section 904(f)(3): priority, date order, pro-rata, and FTC baskets (8865-schedule-o-F3, F4)", () => {
  const abroad = (
    fairMarketValue: number,
    basis: number,
    extra: Partial<PartnershipScheduleOTransfer> = {},
  ) =>
    property({
      kind: "tangible_business_property",
      fairMarketValue,
      basis,
      usedPredominantlyAbroad: true,
      ...extra,
    });

  it("applies balance in ascending transferDate order (8865-schedule-o-F3)", () => {
    const later = abroad(50_000, 20_000, { transferDate: "2025-06-01" });
    const earlier = abroad(180_000, 95_000, { transferDate: "2025-02-01" });
    expect(
      foreignLossGains([later, earlier], { ...NO_OVERRIDE, foreignLossBalance: 100_000 }).gains,
    ).toEqual([15_000, 85_000]);
  });

  it("allocates pro rata by realized gain across simultaneous same-date transfers (8865-schedule-o-F3)", () => {
    const first = abroad(100_000, 0, { transferDate: "2025-03-01" });
    const second = abroad(50_000, 0, { transferDate: "2025-03-01" });
    expect(
      foreignLossGains([first, second], { ...NO_OVERRIDE, foreignLossBalance: 60_000 }).gains,
    ).toEqual([40_000, 20_000]);
  });

  it("reduces remaining balance first by already-recognized gains without triggering Part III (8865-schedule-o-F3)", () => {
    const nonrec = abroad(100_000, 0, {
      transferDate: "2025-02-01",
      section721cProperty: false,
    });
    const alreadyRecognized = abroad(100_000, 0, {
      transferDate: "2025-05-01",
      section721cProperty: true,
      section704cMethod: "remedial",
      gainDeferralApplied: false,
    });
    const rules: GainRules = {
      ...NO_OVERRIDE,
      section721cPartnership: true,
      foreignLossBalance: 100_000,
    };
    const result = partIOf([nonrec, alreadyRecognized], rules);
    expect(result.gains).toEqual([0, 100_000]);
    expect(partIIIYes([nonrec, alreadyRecognized], rules)).toBe(false);
  });

  it("isolates foreign loss balances by section 904(d) FTC basket and guards mismatched balances (8865-schedule-o-F4)", () => {
    const branchAsset = abroad(200_000, 100_000, { foreignTaxCreditCategory: "foreign_branch" });
    const generalAsset = abroad(200_000, 100_000, { foreignTaxCreditCategory: "general" });
    const bucketedRules: GainRules = {
      ...NO_OVERRIDE,
      foreignLossBalancesByCategory: { general: 75_000 },
    };
    expect(foreignLossGains([branchAsset], bucketedRules).gains).toEqual([0]);
    expect(partIIIYes([branchAsset], bucketedRules)).toBe(false);
    expect(foreignLossGains([branchAsset, generalAsset], bucketedRules).gains).toEqual([0, 75_000]);

    // Unbucketed positive balance with categorized transfer emits a gap.
    const unbucketed = foreignLossGains([branchAsset], {
      ...NO_OVERRIDE,
      foreignLossBalance: 75_000,
    });
    expect(unbucketed.gap).toBeDefined();

    // Bucketed positive balance with uncategorized transfer emits a gap.
    const uncategorized = foreignLossGains([abroad(200_000, 100_000)], bucketedRules);
    expect(uncategorized.gap).toBeDefined();
  });

  it("a balance above every gain recognizes the whole gain", () => {
    expect(
      foreignLossGains([abroad(180_000, 95_000)], { ...NO_OVERRIDE, foreignLossBalance: 1_000_000 })
        .gains,
    ).toEqual([85_000]);
  });

  it("property not used abroad, or with no gain, recognizes nothing", () => {
    const home = { ...abroad(180_000, 95_000), usedPredominantlyAbroad: false };
    expect(
      foreignLossGains([home, abroad(10_000, 30_000)], {
        ...NO_OVERRIDE,
        foreignLossBalance: 100_000,
      }).gains,
    ).toEqual([0, 0]);
  });

  it("Part III is Yes only when a section 904(f) gain is above 0", () => {
    expect(
      partIIIYes([abroad(180_000, 95_000)], { ...NO_OVERRIDE, foreignLossBalance: 40_000 }),
    ).toBe(true);
    expect(partIIIYes([abroad(180_000, 95_000)], { ...NO_OVERRIDE, foreignLossBalance: 0 })).toBe(
      false,
    );
  });

  it("column (g) holds the larger of the section 721 gain and the section 904(f) gain", () => {
    const rules = { ...NO_OVERRIDE, foreignLossBalance: 40_000 };
    expect(partIOf([abroad(180_000, 95_000)], rules).gains).toEqual([40_000]);
    const investment = { ...rules, investmentCompanyPartnership: true };
    expect(partIOf([abroad(180_000, 95_000)], investment).gains).toEqual([85_000]);
  });
});

describe("Part I rows (part-i-4::b01)", () => {
  it("cash adds with its cents into one row dated on the last transfer", () => {
    const cash = [
      property({ kind: "cash", transferDate: "2025-02-01", fairMarketValue: 1000.3 }),
      property({ kind: "cash", transferDate: "2025-04-10", fairMarketValue: 2000.3 }),
    ];
    expect(partIOf(cash, NO_OVERRIDE).rows.cash).toMatchObject([
      { transferDate: "2025-04-10", fairMarketValue: 3001 },
    ]);
  });

  it("property that is neither appreciated nor intangible is aggregated by kind", () => {
    const items = [
      property({
        kind: "inventory",
        description: "A",
        fairMarketValue: 400,
        basis: 500,
        transferDate: "2025-05-01",
      }),
      property({
        kind: "inventory",
        description: "B",
        fairMarketValue: 300,
        basis: 300,
        transferDate: "2025-06-01",
      }),
    ];
    expect(partIOf(items, NO_OVERRIDE).rows.inventory).toEqual([
      expect.objectContaining({
        description: "A; B",
        fairMarketValue: 700,
        basis: 800,
        transferDate: "2025-06-01",
      }),
    ]);
  });

  it("an intangible takes its own row even when it is not appreciated", () => {
    const items = [
      property({ kind: "intangible_197f9", description: "A", fairMarketValue: 400, basis: 500 }),
      property({ kind: "intangible_197f9", description: "B", fairMarketValue: 300, basis: 300 }),
    ];
    expect(partIOf(items, NO_OVERRIDE).rows.intangible_197f9).toHaveLength(2);
  });

  it("the totals equal the sum of the printed rows", () => {
    const items = [
      property({ kind: "cash", fairMarketValue: 5000 }),
      property({ kind: "other", fairMarketValue: 900.4, basis: 100.4 }),
      property({ kind: "other", fairMarketValue: 50, basis: 60 }),
    ];
    const { rows } = partIOf(items, { ...NO_OVERRIDE, investmentCompanyPartnership: true });
    expect(partITotals(rows)).toEqual({ fairMarketValue: 5950, basis: 160, gain: 800 });
  });
});

describe("Supplemental information (line-3::b01)", () => {
  it("an entry breaks between words at the line width", () => {
    const lines = wrapEntry("word ".repeat(60).trim(), SUPPLEMENTAL_LINE_CHARACTERS);
    expect(lines.every((line) => line.length <= SUPPLEMENTAL_LINE_CHARACTERS)).toBe(true);
    expect(lines.join(" ")).toBe("word ".repeat(60).trim());
  });

  it("more than four lines is a gap: the rest needs an attached statement", () => {
    expect(supplementalLines(["a", "b", "c", "d"])).toEqual(["a", "b", "c", "d"]);
    expect(supplementalLines(["a", "b", "c", "d", "e"])).toBeUndefined();
  });

  it("a percent prints with at most two decimal places", () => {
    expect([percentText(25), percentText(12.5), percentText(33.3333)]).toEqual([
      "25",
      "12.5",
      "33.33",
    ]);
  });
});

describe("The answers a row needs", () => {
  const partnership = {
    section721cPartnership: false,
    contribution: { percentAfter: 25, valueInDollars: 200_000, cashOnly: false },
  } as ForeignPartnershipFactValue;
  const answers = (
    value: Partial<ForeignPartnershipTransferAnswers>,
  ): ForeignPartnershipTransferAnswers => ({
    transfers: [],
    dispositions: [],
    interestsBefore: { capital: 10 },
    interestsAfter: { capital: 25 },
    ...value,
  });

  it("a contribution with no Part I rows waits for them", () => {
    expect(missingAnswers(answers({}), partnership)).toEqual(["transfers"]);
  });

  it("cash needs only its date and amount", () => {
    const cash = { kind: "cash" as const, transferDate: "2025-01-02", fairMarketValue: 5 };
    expect(missingAnswers(answers({ transfers: [cash] }), partnership)).toEqual([]);
  });

  it("appreciated property needs its description, method and the section 904(f) and 721(b) answers", () => {
    const stock = {
      kind: "stock_and_securities" as const,
      transferDate: "2025-01-02",
      fairMarketValue: 9,
      basis: 1,
      description: "S",
    };
    expect(missingAnswers(answers({ transfers: [stock] }), partnership)).toEqual([
      "transfers[0].generalDescription",
      "transfers[0].section704cMethod",
      "transfers[0].usedPredominantlyAbroad",
    ]);
    const complete = {
      ...stock,
      generalDescription: "G",
      section704cMethod: "traditional" as const,
      usedPredominantlyAbroad: true,
    };
    expect(missingAnswers(answers({ transfers: [complete] }), partnership)).toEqual([
      "investmentCompanyPartnership",
      "foreignLossBalance",
    ]);
  });

  it("a section 721(c) partnership asks which property is section 721(c) property", () => {
    const owner = { ...partnership, section721cPartnership: true };
    const stock = {
      kind: "stock_and_securities" as const,
      transferDate: "2025-01-02",
      fairMarketValue: 9,
      basis: 1,
      description: "S",
      generalDescription: "G",
      section704cMethod: "remedial" as const,
      usedPredominantlyAbroad: false,
    };
    expect(
      missingAnswers(answers({ transfers: [stock], investmentCompanyPartnership: false }), owner),
    ).toEqual(["transfers[0].section721cProperty"]);
  });

  it("a disposition of contributed property needs Part II rows", () => {
    const owner = { ...partnership, contribution: undefined, disposedOfContributedProperty: true };
    expect(missingAnswers(answers({}), owner)).toEqual(["dispositions"]);
  });

  it("a section 721(c) gain deferral contribution requires Part I transfers even without partnership.contribution (8865-F1)", () => {
    const owner = {
      ...partnership,
      contribution: undefined,
      section721cPartnership: true,
      interest: {
        ownsDirectInterest: true,
        largestPercent: 5,
        controlledByTenPercentUsPersons: false,
        anotherCategory1Filer: false,
        section721cTransferor: true,
      },
      gainDeferral: { contributionThisYear: true, methodAppliedThisYear: true },
    } as ForeignPartnershipFactValue;
    expect(missingAnswers(answers({}), owner)).toEqual(["transfers"]);
  });

  it("substitutedBasisProperty relaxes originalTransferDate and section1254Recapture relaxes recaptureAllocated (8865-schedule-o-F19, F21)", () => {
    const owner = { ...partnership, contribution: undefined, disposedOfContributedProperty: true };
    const disposition = {
      propertyDescription: "Natural gas lease",
      dispositionDate: "2025-09-15",
      manner: "Sale",
      partnershipGain: 10000,
      partnershipRecapture: 0,
      gainAllocated: 5000,
      substitutedBasisProperty: true,
      section1254Recapture: true,
    };
    expect(missingAnswers(answers({ dispositions: [disposition] }), owner)).toEqual([]);
  });
});
