import { describe, expect, it } from "vitest";
import { buildTaxPicture } from "./taxPicture";

describe("buildTaxPicture", () => {
  it("returns null when no prior-year Form 1040 AGI is stored", () => {
    expect(buildTaxPicture({})).toBeNull();
    expect(buildTaxPicture({ form1040: { returnYear: 2024, lines: {} } })).toBeNull();
  });

  it("derives income mix, federal+CA effective rates, and plain-English summaries", () => {
    const pic = buildTaxPicture({
      form1040: {
        returnYear: 2024,
        filingStatus: "single",
        itemized: false,
        digitalAssets: true,
        lines: {
          line1z: 320_000,
          line2b: 4_000,
          line3b: 6_000,
          line7: 70_000,
          line9: 400_000,
          line11: 400_000,
          line12: 14_600,
          line15: 385_400,
          line24: 100_000,
          line25d: 104_000,
          line34: 4_000,
        },
      },
      form540: {
        returnYear: 2024,
        lines: { line17: 400_000, line64: 36_000, line71: 35_000, line100: 1_000 },
      },
      recurringSources: { formsPresent: ["form_1040", "schedule_d", "form_8949", "form_540"] },
    });

    expect(pic).not.toBeNull();
    expect(pic!.agi).toBe(400_000);
    expect(pic!.combinedEffectiveRate).toBe(34);
    expect(pic!.afterTaxIncome).toBe(264_000);
    expect(pic!.incomeSegments.map((seg) => seg.label)).toEqual([
      "Wages",
      "Capital gains",
      "Interest & dividends",
    ]);
    expect(pic!.rates.map((rate) => rate.label)).toEqual(["Federal", "California", "Combined"]);
    expect(pic!.signals).toContain("Digital assets / crypto");
    expect(pic!.signals).toContain("Investment sales");
    expect(pic!.financialSummary).toContain("$400,000");
    expect(pic!.taxSummary).toContain("34.0% combined");
  });

  it("expands Form 1040 line 8 into Schedule C and Schedule E buckets when Schedule 1 is stored", () => {
    const pic = buildTaxPicture({
      form1040: {
        returnYear: 2024,
        lines: { line1z: 210_563, line8: 263_048, line11: 481_105, line24: 116_022 },
      },
      schedule1: { line3: 220_000, line5: 43_048, line10: 263_048 },
    });
    expect(pic!.incomeSegments.map((seg) => seg.label)).toEqual([
      "Wages",
      "Business (Sched C)",
      "Rentals & K-1s (Sched E)",
    ]);
  });
});
