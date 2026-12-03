/*
 * Law audit fixes of Form 8621 (docs/law-audit/fixes/8621.md): when section
 * 1291 reaches a fund that is not a plain section 1291 fund, the deemed sales
 * whose loss is not recognized, and the holding period after a mark-to-market
 * election ends. Each case is one fund's form (fund.ts).
 */

import { describe, expect, it } from "vitest";
import type { PficFundFactValue } from "../../../../src/facts/index.js";
import { form8621Fund } from "../../../../src/federal/8621/fund.js";
import { partVIColumn } from "../../../../src/federal/8621/partVI.js";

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

describe("8621-F21: a QEF's distribution beyond the year's inclusions", () => {
  const qef: PficFundFactValue = {
    ...base,
    acquiredDate: "2020-01-01",
    regime: "qef",
    qefFirstYear: 2020,
    sharesAtYearEnd: 100,
    valueAtYearEnd: 50000,
    qef: { ordinaryEarnings: 600, netCapitalGain: 400, distributions: 5000 },
  };

  it("the part not included before is a section 301(c)(1) dividend", () => {
    const fund = figure({ ...qef, qef: { ...qef.qef!, previouslyIncludedDistributions: 0 } });
    expect(fund.gap).toBeUndefined();
    expect(fund.results.dividendsUsd).toBe(4000);
  });

  it("the part shown to be included before is not taxed again (section 1293(c))", () => {
    const fund = figure({ ...qef, qef: { ...qef.qef!, previouslyIncludedDistributions: 2500 } });
    expect(fund.results.dividendsUsd).toBe(1500);
  });

  it("a return of basis under section 301(c)(2) is not a dividend", () => {
    const amounts = {
      ...qef.qef!,
      previouslyIncludedDistributions: 0,
      distributionsReturnOfBasis: 1000,
    };
    expect(figure({ ...qef, qef: amounts }).results.dividendsUsd).toBe(3000);
  });

  it("an excess with no statement of what was included before is a gap", () => {
    expect(figure(qef).gap).toMatch(/previouslyIncludedDistributions/);
  });

  it("a distribution within the year's inclusions needs nothing more", () => {
    const fund = figure({ ...qef, qef: { ...qef.qef!, distributions: 900 } });
    expect([fund.gap, fund.results.dividendsUsd]).toEqual([undefined, 0]);
  });

  it("an unpedigreed QEF sends the part not included before through section 1291", () => {
    const unpedigreed = {
      ...qef,
      qefFirstYear: 2023,
      qef: { ...qef.qef!, previouslyIncludedDistributions: 0 },
    };
    expect(figure(unpedigreed).gap).toMatch(/section 1291/);
    const stated = figure({
      ...unpedigreed,
      section1291: {
        distributions: [{ date: "2025-06-30", amount: 4000 }],
        precedingDistributions: 0,
      },
    });
    expect(stated.gap).toBeUndefined();
    expect(stated.partV?.line15.line15e1).toBe(4000);
    expect(stated.results.dividendsUsd).toBe(0);
  });
});

describe("8621-F22: a section 301 distribution of a section 1291 fund", () => {
  const distribution = { date: "2025-06-30", amount: 5000 };

  it("in the first year of the holding period a return of basis is not a dividend", () => {
    const fund = figure({
      ...base,
      acquiredDate: "2025-01-10",
      sharesAtYearEnd: 100,
      valueAtYearEnd: 30000,
      section1291: { distributions: [{ ...distribution, returnOfBasis: 5000 }] },
    });
    expect(fund.partV?.line15.line15a).toBe(5000);
    expect(fund.results.dividendsUsd).toBe(0);
  });

  it("a nonexcess distribution: only the part out of earnings is a dividend", () => {
    const fund = figure({
      ...base,
      sharesAtYearEnd: 100,
      valueAtYearEnd: 30000,
      section1291: {
        distributions: [{ ...distribution, returnOfBasis: 2000 }],
        precedingDistributions: 12000,
      },
    });
    // 125% of the $4,000 average is $5,000: no excess distribution.
    expect(fund.partV?.line15.line15e1).toBe(0);
    expect(fund.results.dividendsUsd).toBe(3000);
  });

  it("a gain beyond the basis (section 301(c)(3)) is a gap: it belongs on Form 8949", () => {
    const fund = figure({
      ...base,
      acquiredDate: "2025-01-10",
      section1291: { distributions: [{ ...distribution, gainBeyondBasis: 500 }] },
    });
    expect(fund.gap).toMatch(/301\(c\)\(3\)/);
  });
});

describe("8621-F23: the holding period after a mark-to-market election ends", () => {
  it("starts on January 1 of the year after the last section 1296 year", () => {
    const fund = figure({
      ...base,
      acquiredDate: "2020-01-01",
      lastMarkToMarketYear: 2023,
      disposition: { date: "2025-12-31", amountRealized: 32000, adjustedBasis: 20000 },
    });
    // 731 days from 2024-01-01: 365 of them in 2025 (line 16b), 366 in 2024 at 37%.
    expect(fund.partV?.line16).toMatchObject({ line16b: 5992, line16c: 2223 });
  });

  it("a section 1296 election that ended in 2024: 2025 is the first year, all ordinary income", () => {
    const fund = figure({
      ...base,
      acquiredDate: "2020-01-01",
      lastMarkToMarketYear: 2024,
      disposition: { date: "2025-12-31", amountRealized: 32000, adjustedBasis: 20000 },
    });
    expect(fund.partV?.line16).toMatchObject({ line16b: 12000, line16c: 0 });
  });
});

describe("8621-F33: a section 1294 election that ends in full", () => {
  const election = {
    taxYear: 2023,
    undistributedEarnings: 10000,
    deferredTax: 3700,
    terminatingEvent: "The fund is no longer a PFIC",
    earningsDistributed: 0,
  };

  it("a complete termination with nothing distributed makes all of line 19 due", () => {
    const column = partVIColumn({ ...election, completeTermination: true });
    expect(column).toMatchObject({ line23: 3700, line25: undefined });
    expect(typeof column === "string" ? 0 : column.line24).toBeGreaterThan(500);
  });

  it("an event that distributes nothing can only end the election in full", () => {
    expect(partVIColumn(election)).toMatchObject({ line23: 3700 });
  });

  it("a complete termination with part of the earnings distributed: still all of line 19", () => {
    const column = partVIColumn({
      ...election,
      earningsDistributed: 4000,
      completeTermination: true,
    });
    expect(column).toMatchObject({ line23: 3700, line25: undefined });
  });

  it("a partial termination stays proportionate", () => {
    expect(partVIColumn({ ...election, earningsDistributed: 4000 })).toMatchObject({
      line23: 1480,
      line25: 2220,
    });
  });
});
