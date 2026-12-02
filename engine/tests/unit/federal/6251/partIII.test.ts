/*
 * Form 6251 Part III lines 13, 15, 20 and 27 from the regular tax worksheet
 * (form face, irs-6251-face-2025::sec::face-part-iii::b01–b04): the Schedule D
 * Tax Worksheet when Schedule D line 19 has an amount, else the QDCG worksheet.
 * The worksheet amounts are hand-figured from the worksheet's own lines
 * (worksheets/scheduleDTax.ts).
 */

import { describe, expect, it } from "vitest";
import { completesPartIII, regularWorksheet } from "../../../../src/federal/6251/partIII.js";

const RETURN = {
  "form-6251.0.line.6_amti_less_exemption": 300000,
  "form-1040.line.15": 400000,
  "form-1040.line.3a": 10000,
  "schedule-d.0.line.15_net_long_term_gain_loss": 50000,
  "schedule-d.1.line.16_combined_gain_loss": 60000,
};

describe("Form 6251 Part III worksheet amounts", () => {
  it("takes the Schedule D Tax Worksheet with an amount on Schedule D line 19", () => {
    /*
     * SDTW: line 6 = 10,000; line 9 = min(50,000, 60,000) = 50,000; line 10 = 60,000;
     * line 12 = min(50,000, 20,000) = 20,000; line 13 = 40,000; line 14 = 360,000;
     * line 18 = 340,000; line 20 = min(360,000, 197,300); line 21 = max(340,000, 197,300).
     */
    const amounts = regularWorksheet(
      { ...RETURN, "schedule-d.1.line.19_unrecaptured_sec1250_gain": 20000 },
      "single",
    );
    expect(amounts).toEqual({ line13: 40000, line15: 60000, line20: 360000, line27: 340000 });
  });

  it("line 15 is the smaller of lines 13 + 14 and SDTW line 10", () => {
    // line 19 = 5,000: SDTW line 12 = 5,000, line 13 = 55,000; 55,000 + 5,000 = 60,000 = line 10
    const amounts = regularWorksheet(
      { ...RETURN, "schedule-d.1.line.19_unrecaptured_sec1250_gain": 5000 },
      "single",
    );
    expect(amounts?.line13).toBe(55000);
    expect(amounts?.line15).toBe(60000);
  });

  it("takes the QDCG worksheet with no Schedule D line 19 amount", () => {
    // QDCG line 4 = 10,000 + min(50,000, 60,000) = 60,000; line 5 = 400,000 − 60,000
    const amounts = regularWorksheet(RETURN, "single");
    expect(amounts).toEqual({ line13: 60000, line15: 60000, line20: 340000, line27: 340000 });
  });

  it("is blank when line 7 does not send the filer to Part III", () => {
    const noGains = {
      ...RETURN,
      "form-1040.line.3a": 0,
      "schedule-d.0.line.15_net_long_term_gain_loss": -1,
    };
    expect(completesPartIII(noGains)).toBe(false);
    expect(regularWorksheet(noGains, "single")).toBeUndefined();
    expect(
      regularWorksheet({ ...RETURN, "form-6251.0.line.6_amti_less_exemption": 0 }, "single"),
    ).toBeUndefined();
  });
});
