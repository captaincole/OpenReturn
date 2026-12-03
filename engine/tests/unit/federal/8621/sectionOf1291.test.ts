/*
 * Law audit fixes of Form 8621 (docs/law-audit/fixes/8621.md): when section
 * 1291 reaches a fund that is not a plain section 1291 fund, the deemed sales
 * whose loss is not recognized, and the holding period after a mark-to-market
 * election ends. Each case is one fund's form (fund.ts).
 */

import { describe, expect, it } from "vitest";
import type { PficFundFactValue } from "../../../../src/facts/index.js";
import { form8621Fund } from "../../../../src/federal/8621/fund.js";

const figure = (value: PficFundFactValue) => form8621Fund({ key: "pfic_fund.test", value });

const base: PficFundFactValue = {
  fundName: "Test Fund",
  fundAddress: "1 Main Street, Dublin, Ireland",
  shareClass: "Ordinary",
  acquiredDate: "2022-01-01",
  sharesAtYearEnd: 0,
  valueAtYearEnd: 0,
  regime: "section_1291",
};

/* A sale on December 31, 2025 at a $10,000 gain: 1,460 days held, 365 of them in 2025. */
const yearEndSale = { date: "2025-12-31", amountRealized: 30000, adjustedBasis: 20000 };

describe("8621-F1: an unpedigreed QEF is a section 1291 fund for its sale", () => {
  const unpedigreed: PficFundFactValue = {
    ...base,
    regime: "qef",
    elections: { qef: true },
    qef: { ordinaryEarnings: 0, netCapitalGain: 0 },
    disposition: yearEndSale,
  };

  it("Election A in 2025 on stock held since 2022: the gain goes through Part V", () => {
    const fund = figure(unpedigreed);
    expect(fund.gap).toBeUndefined();
    expect(fund.partV?.line15.line15f).toBe(10000);
    // 2,500 to 2025 (line 16b); 7,500 to 2022-2024 at 37% (line 16c).
    expect(fund.partV?.line16).toMatchObject({ line16b: 2500, line16c: 2775, line16e: 2775 });
    expect(fund.results.otherIncome).toBe(2500);
    expect(fund.results.section1291Tax).toBe(2775);
    expect(fund.partIII).toBeDefined();
  });

  it("a QEF since the first PFIC year of the holding period is pedigreed: no Part V", () => {
    const fund = figure({ ...unpedigreed, elections: {}, qefFirstYear: 2022 });
    expect(fund.gap).toBeUndefined();
    expect(fund.partV).toBeUndefined();
  });

  it("a QEF year after the first PFIC year, stated: unpedigreed", () => {
    const fund = figure({ ...unpedigreed, elections: {}, qefFirstYear: 2023 });
    expect(fund.partV?.line15.line15f).toBe(10000);
  });

  it("the fund became a PFIC only in 2025: the QEF is pedigreed", () => {
    const fund = figure({ ...unpedigreed, section1291: { firstPficYear: 2025 } });
    expect(fund.partV).toBeUndefined();
  });

  it("a QEF held before 2025 with a sale and no first QEF year stated is a gap", () => {
    const fund = figure({ ...unpedigreed, elections: {} });
    expect(fund.gap).toMatch(/first tax year .* QEF/);
  });

  it("with no sale and no section 1291 distribution the first QEF year is not needed", () => {
    const fund = figure({ ...unpedigreed, elections: {}, disposition: undefined });
    expect(fund.gap).toBeUndefined();
    expect(fund.partV).toBeUndefined();
  });
});

describe("8621-F2: the first year of a mark-to-market election", () => {
  const marked: PficFundFactValue = {
    ...base,
    regime: "mark_to_market",
    elections: { markToMarket: true },
  };
  const septemberSale = { date: "2025-09-01", amountRealized: 30000, adjustedBasis: 20000 };

  it("an actual sale in the first year is a section 1291 disposition, not dropped", () => {
    const fund = figure({ ...marked, disposition: septemberSale });
    expect(fund.gap).toBeUndefined();
    expect(fund.partV?.line15.line15f).toBe(10000);
    expect(fund.partV?.line16?.line16e).toBeGreaterThan(0);
    expect(fund.partIV).toBeUndefined();
  });

  it("a sale of part of the block and the rest held: the sale and the year-end gain both", () => {
    const fund = figure({
      ...marked,
      sharesAtYearEnd: 100,
      valueAtYearEnd: 15000,
      markToMarket: { adjustedBasisAtYearEnd: 12000 },
      disposition: septemberSale,
    });
    expect(fund.partV?.line15.line15f).toBe(13000);
    expect(fund.partV?.line15.events.map((event) => event.amountUsd)).toEqual([10000, 3000]);
  });

  it("a fund that became a PFIC only in 2025: no earlier PFIC year, so Part IV", () => {
    const fund = figure({
      ...marked,
      sharesAtYearEnd: 100,
      valueAtYearEnd: 15000,
      markToMarket: { adjustedBasisAtYearEnd: 12000 },
      section1291: { firstPficYear: 2025 },
    });
    expect(fund.partV).toBeUndefined();
    expect(fund.partIV?.yearEnd?.line10c).toBe(3000);
  });

  it("a fund that was a QEF for every earlier PFIC year: Part IV", () => {
    const fund = figure({
      ...marked,
      sharesAtYearEnd: 100,
      valueAtYearEnd: 15000,
      markToMarket: { adjustedBasisAtYearEnd: 12000 },
      qefFirstYear: 2022,
    });
    expect(fund.partV).toBeUndefined();
  });
});

describe("8621-F11: a deemed sale at a loss recognizes no loss", () => {
  const loss = { date: "2025-01-01", amountRealized: 8000, adjustedBasis: 10000 };

  it("Election C, first year, at a loss: no gain on line 15f and no general-rules loss", () => {
    const fund = figure({
      ...base,
      regime: "mark_to_market",
      elections: { markToMarket: true },
      sharesAtYearEnd: 100,
      valueAtYearEnd: 8000,
      markToMarket: { adjustedBasisAtYearEnd: 10000 },
    });
    expect(fund.gap).toBeUndefined();
    expect(fund.results.generalRulesLoss).toBe(0);
    expect(fund.partV?.line15.events).toEqual([]);
  });

  it("Election D at a loss: line 15f shows it, and it is not a general-rules loss", () => {
    const fund = figure({
      ...base,
      regime: "qef",
      elections: { qef: true, deemedSale: true },
      qef: { ordinaryEarnings: 0, netCapitalGain: 0 },
      disposition: loss,
    });
    expect(fund.partV?.line15.line15f).toBe(-2000);
    expect(fund.results.generalRulesLoss).toBe(0);
  });

  it("Election F at a loss: not a general-rules loss", () => {
    const fund = figure({ ...base, elections: { formerPficDeemedSale: true }, disposition: loss });
    expect(fund.results.generalRulesLoss).toBe(0);
  });

  it("an actual sale of a section 1291 fund at a loss stays a general-rules loss", () => {
    const fund = figure({ ...base, disposition: { ...loss, date: "2025-06-30" } });
    expect(fund.results.generalRulesLoss).toBe(-2000);
  });
});
