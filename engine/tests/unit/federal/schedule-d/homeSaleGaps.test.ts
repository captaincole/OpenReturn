/*
 * The main home sales the simple rule does not cover (law audit
 * schedule-d-F6): each is a named gap on its Form 8949 row, never a guess,
 * and Schedule D line 16 is blank behind it. Depreciation after May 6, 1997
 * leaves the row figured and makes Schedule D line 19 the gap. California's
 * Peace Corps rule and Form 4952's investment property are checked here too.
 */

import { describe, expect, it } from "vitest";
import type { MainHomeExclusion } from "../../../../src/facts/index.js";
import { notHeldForInvestment, type DispositionsInfo } from "../../../../src/federal/4952/lines.js";
import { saleDocuments } from "../../../../src/federal/schedule-d/saleDocuments.js";
import { scheduleDCaAdjustment } from "../../../../src/state/ca/schedule-ca/capitalGain.js";
import type { ScheduleCaFilingInfo } from "../../../../src/state/ca/schedule-ca/filingInfo.js";
import { daeridScenario } from "../../../scenarios/synthetic/daerid/index.js";
import { LINE_16, ROW, SALE_KEY, homeSale, run } from "./homeSaleHelpers.js";

const GAPS: Array<[string, Partial<MainHomeExclusion>, string]> = [
  [
    "a business or rental part outside the living area",
    { businessOrRentalPartOutsideLivingArea: true },
    "outside the living area",
  ],
  ["a seller-financed sale", { sellerFinanced: true }, "Form 6252"],
  ["vacant land or a remainder interest", { vacantLandOrRemainderInterest: true }, "vacant land"],
  [
    "a home from a like-kind exchange",
    { acquiredInLikeKindExchangeWithinFiveYears: true },
    "like-kind exchange",
  ],
  ["an expatriate", { subjectToExpatriateTax: true }, "expatriate"],
  ["nonqualified use after 2008", { nonqualifiedUseAfter2008: true }, "nonqualified use"],
  ["a partial exclusion", { useTestMet: false, claimsPartialExclusion: true }, "partial exclusion"],
];

describe("schedule-d-F6: the cases the simple rule does not cover", () => {
  it.each(GAPS)(
    "%s is a gap on columns (f) to (h), and line 16 is behind it",
    (_, answers, words) => {
      const gapped = run({ sale: homeSale(answers) });
      expect(gapped.value("form-8949", ROW.proceeds)).toBe(1520000);
      expect(gapped.gapOf("form-8949", ROW.code)).toContain(words);
      expect(gapped.gapOf("form-8949", ROW.gain)).toContain(words);
      expect(gapped.value("schedule-d", LINE_16)).toBeUndefined();
      expect(gapped.behindGap("schedule-d", LINE_16)).toContain(words);
    },
  );

  it("a surviving spouse with more than $250,000 of gain is a gap; with less, $250,000 applies", () => {
    const survivor = homeSale({ survivingSpouseWithinTwoYears: true });
    expect(run({ sale: survivor, status: "single" }).gapOf("form-8949", ROW.gain)).toContain(
      "surviving spouse",
    );
    const small = homeSale({ survivingSpouseWithinTwoYears: true }, { basis: 1250000 });
    expect(run({ sale: small, status: "single" }).value("form-8949", ROW.gain)).toBe(0);
  });

  /* usc-26-2025::sec::s121::d-6: the depreciation is taxed, and line 19 does not take it yet. */
  it("depreciation after May 6, 1997 stays taxable and makes Schedule D line 19 the gap", () => {
    const sale = homeSale({ depreciationAfterMay1997: 20000 }, { basis: 1100000 });
    const depreciated = run({ sale });
    expect(depreciated.value("form-8949", ROW.gain)).toBe(20000);
    expect(depreciated.value("schedule-d", LINE_16)).toBe(20000);
    expect(depreciated.gapOf("schedule-d", "1.line.19_unrecaptured_sec1250_gain")).toContain(
      "May 6, 1997",
    );
  });

  it("a gap that changes nothing on a loss is not raised", () => {
    const sale = homeSale({ nonqualifiedUseAfter2008: true }, { basis: 1600000 });
    expect(run({ sale }).value("form-8949", ROW.gain)).toBe(0);
  });
});

const factsWith = (answers: Partial<MainHomeExclusion>) =>
  daeridScenario.facts.map((fact) =>
    fact.key === SALE_KEY ? { ...fact, value: homeSale(answers) } : fact,
  );

/* ca-rtc-2025::sec::s17152::a */
describe("schedule-d-F6: California's Peace Corps rule", () => {
  const caInfo = (answers: Partial<MainHomeExclusion>) =>
    ({
      scheduleDSaleDocuments: saleDocuments(factsWith(answers), true),
    }) as unknown as ScheduleCaFilingInfo;

  it("Schedule CA line 7a column B is a gap when a test failed and the seller served", () => {
    const info = caInfo({
      useTestMet: false,
      claimsPartialExclusion: false,
      peaceCorpsServiceWithinFiveYears: true,
    });
    expect(scheduleDCaAdjustment({}, info, "12a", "none")).toMatchObject({
      unsupported: true,
      reason: expect.stringContaining("Peace Corps"),
    });
  });

  it("no gap when the seller meets the federal tests", () => {
    const info = caInfo({ peaceCorpsServiceWithinFiveYears: true });
    expect(scheduleDCaAdjustment({}, info, "12a", "none")).toMatchObject({ assumedNone: true });
  });
});

/* irs-4952-form-2025::sec::line-4d::b01: a main home is not property held for investment. */
describe("schedule-d-F6: Form 4952 takes a home's gain out of line 4d", () => {
  it("the taxable home gain is not held for investment", () => {
    const info = {
      scheduleDSaleDocuments: saleDocuments(factsWith({}), true),
    } as unknown as DispositionsInfo;
    expect(notHeldForInvestment(info)).toEqual({ shortTerm: 0, longTerm: 46600 });
  });

  it("a home sale gap is a gap on line 4d", () => {
    const info = {
      scheduleDSaleDocuments: saleDocuments(factsWith({ sellerFinanced: true }), true),
    } as unknown as DispositionsInfo;
    expect(notHeldForInvestment(info)).toMatchObject({ unsupported: true });
  });
});
