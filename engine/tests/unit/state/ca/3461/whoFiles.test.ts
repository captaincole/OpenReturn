/*
 * Who files FTB 3461 when California's business losses differ from the
 * federal ones (law audit 3461-F1): the bound adds the losses federal Form
 * 461 counts (a Form 4797 ordinary loss) and what California adds (a
 * business capital loss). Line 4 then reads Schedule CA line 4.
 */

import { describe, expect, it } from "vitest";
import {
  makeBusinessFactKey,
  makeBusinessPropertySaleFactKey,
  type BusinessFactValue,
} from "../../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../../src/facts/rows.js";
import { egeaninScenario as egeanin } from "../../../../scenarios/synthetic/egeanin/index.js";
import { CA, COLUMN_C_8P, evaluate, L14A, L16, LINE, withK1Loss } from "./evaluate.js";

/* A Part II sale of property the consulting business held under a year: an ordinary loss (Schedule 1 line 4). */
const ordinaryLoss = (loss: number): TaxFactRow => ({
  ...egeanin.facts[0]!,
  id: "f-sale",
  category: "other",
  key: makeBusinessPropertySaleFactKey("crane"),
  value: {
    description: "Dock crane",
    kind: "ordinary",
    dateAcquired: "2025-01-10",
    dateSold: "2025-09-30",
    grossSalesPrice: 40000,
    costOrOtherBasis: 40000 + loss,
    businessId: "sarvane-marine-consulting",
  },
});

describe("who files: the losses the federal bound counts (ca-3461-inst-2025::sec::b-who-must-file::b01)", () => {
  /*
   * Business: Schedule C $42,000, the Form 4797 loss -$400,000, the K-1
   * -$10,000, line 8 $6,000; the business capital loss -$3,000 of line 3.
   * Line 9: 42,000 - 3,000 - 400,000 + 500 + 6,000 = -354,500 (line 5 is the
   * rental's 12,000, the royalty's -1,500 and the K-1's -10,000). Line 13
   * takes the nonbusiness 10,500 out: line 14a -365,000, line 16 -52,000.
   */
  it("files for a $400,000 Form 4797 ordinary loss, and line 4 takes Schedule CA line 4", () => {
    const run = evaluate(egeanin, [...withK1Loss(egeanin, -10000), ordinaryLoss(400000)]);
    expect(run.files("form-461")).toBe(true);
    expect(run.files("form-3461")).toBe(true);
    expect(run.value(CA("0.line.b4_federal"))).toBe(-400000);
    expect(run.value(LINE("4_schedule_ca_section_b_line_4"))).toBe(-400000);
    expect(run.value(L14A)).toBe(-365000);
    expect(run.value(L16)).toBe(-52000);
    expect(run.value(COLUMN_C_8P)).toBe(52000);
  });

  it("files when a business capital loss takes the losses past $313,000", () => {
    // The K-1's $311,000 loss and the royalty's $1,500: $312,500; the business capital loss adds $3,000.
    const run = evaluate(egeanin, withK1Loss(egeanin, -311000));
    expect(run.files("form-3461")).toBe(true);
    expect(run.value(L16)).toBeUndefined();
    expect(run.value(COLUMN_C_8P)).toBeUndefined();
  });

  it("does not file below the threshold with the same losses", () => {
    expect(evaluate(egeanin, withK1Loss(egeanin, -300000)).files("form-3461")).toBe(false);
  });
});

/*
 * schedule-ca-F3: California's larger depreciation (FTB 3885A, Schedule CA
 * line 3 column B) makes the California loss larger than the federal one.
 */
describe("who files: California's larger depreciation counts (schedule-ca-F3)", () => {
  const charter = (californiaDepreciation?: number): TaxFactRow => ({
    ...egeanin.facts[0]!,
    id: "f-charter",
    category: "self_employment",
    key: makeBusinessFactKey("bay-charter"),
    value: {
      owner: "taxpayer",
      activity: "Boat charters",
      code: "487210",
      accountingMethod: "cash",
      materiallyParticipated: true,
      startedThisYear: false,
      paymentsRequire1099: false,
      sellsGoods: false,
      grossReceipts: 60000,
      expenses: { depreciation: 10000, supplies: 2000 },
      californiaDepreciation,
    } satisfies BusinessFactValue,
  });

  it("the K-1's $250,000 loss and the royalty's $1,500 alone: no FTB 3461", () => {
    const run = evaluate(egeanin, [...withK1Loss(egeanin, -250000), charter(10000)]);
    expect(run.files("form-3461")).toBe(false);
  });

  it("$100,000 more California depreciation: $351,500 is over $313,000, so FTB 3461 files", () => {
    const run = evaluate(egeanin, [...withK1Loss(egeanin, -250000), charter(110000)]);
    expect(run.value(CA("0.line.b3_subtractions"))).toBe(100000);
    expect(run.files("form-3461")).toBe(true);
  });
});
