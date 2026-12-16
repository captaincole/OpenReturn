/*
 * Form 7220 under a qualifying project labor agreement (line 7 Yes,
 * DECISION 7220-3): the penalties of Part III column (i) and Part IV column
 * (f), and the answer about the date of the correction payments.
 */

import { describe, expect, it } from "vitest";
import { makePwaFacilityFactKey, type PwaFacilityFactValue } from "../../../../src/facts/index.js";
import { facilityCopies } from "../../../../src/federal/7220/copies.js";
import { facilityPenalties, facilityPlan } from "../../../../src/federal/7220/plan.js";
import { apprenticeRow, correctionRow, FACILITY } from "./fixtures.js";

const cellsOf = (value: PwaFacilityFactValue) =>
  facilityCopies({ key: makePwaFacilityFactKey("pla"), value })[0]!.cells;
const pla = (value: Partial<PwaFacilityFactValue>): PwaFacilityFactValue => ({
  ...FACILITY,
  projectLaborAgreement: true,
  ...value,
});

describe("Form 7220 under a qualifying project labor agreement", () => {
  it("line 8 No: column (h) keeps the hours, column (i) is blank, no penalty (the reviewer's 3,400 hours: $0, not $170,000)", () => {
    const value = pla({ corrections: [], apprentices: [{ ...apprenticeRow, hoursShort: 3_400 }] });
    expect(facilityPlan(value)).toMatchObject({ pla: "relieved", waiting: false });
    const cells = cellsOf(value);
    expect(cells["0.part1.7_qualifying_pla_yes"]).toBe(true);
    expect(cells["2.part3.row1_col_h"]).toBe(3_400);
    expect(cells["2.part3.row1_col_i"]).toBeUndefined();
    expect(cells["2.part3.line18_col_h"]).toBe(3_400);
    expect(cells["2.part3.line18_col_i"]).toBeUndefined();
    expect(facilityPenalties(value)).toEqual({ prevailingWage: 0, apprenticeship: 0 });
  });

  it("line 8 Yes waits for the date of the correction payments", () => {
    const value = pla({});
    expect(facilityPlan(value)).toMatchObject({ pla: undefined, waiting: true });
    expect(cellsOf(value)["2.part3.row1_col_i"]).toBeUndefined();
    expect(cellsOf(value)["3.part4.row1_col_f"]).toBeUndefined();
    expect(facilityPenalties(value)).toBe("waiting");
  });

  it("paid by the claim date: workers in column (d) owe nothing", () => {
    const waived = { ...correctionRow, workersUnderWaiver: 3, workersWithPenalty: undefined };
    const value = pla({ correctionsPaidByClaimDate: true, corrections: [waived] });
    const cells = cellsOf(value);
    expect(cells["3.part4.row1_col_d"]).toBe(3);
    expect(cells["3.part4.row1_col_f"]).toBeUndefined();
    expect(cells["2.part3.row1_col_i"]).toBeUndefined();
    expect(facilityPenalties(value)).toEqual({ prevailingWage: 0, apprenticeship: 0 });
  });

  it("paid by the claim date: workers in column (e) are a gap (they belong in column (d))", () => {
    const value = pla({ correctionsPaidByClaimDate: true });
    const cells = cellsOf(value);
    expect(cells["3.part4.row1_col_e"]).toBe(2);
    expect(cells["3.part4.row1_col_f"]).toMatchObject({ unsupported: true });
    expect(cells["3.part4.line18_col_f"]).toMatchObject({ unsupported: true });
    expect(facilityPenalties(value)).toMatchObject({
      unsupported: true,
      reason: expect.stringContaining("column (d)"),
    });
  });

  it("paid after the claim date: the $5,000 penalty is owed, the $50 penalty is a gap", () => {
    const value = pla({ correctionsPaidByClaimDate: false });
    const cells = cellsOf(value);
    expect(cells["3.part4.row1_col_f"]).toBe(10_000);
    expect(cells["2.part3.row1_col_h"]).toBe(12.5);
    expect(cells["2.part3.row1_col_i"]).toMatchObject({ unsupported: true });
    expect(cells["2.part3.line18_col_i"]).toMatchObject({ unsupported: true });
    expect(facilityPenalties(value)).toMatchObject({
      unsupported: true,
      reason: expect.stringContaining("1.45-8(f)(2)(v)"),
    });
  });

  it("paid after the claim date with no hours short: the $5,000 penalty alone", () => {
    const value = pla({
      correctionsPaidByClaimDate: false,
      apprentices: [{ ...apprenticeRow, hoursShort: undefined }],
    });
    expect(facilityPenalties(value)).toEqual({ prevailingWage: 10_000, apprenticeship: 0 });
  });
});
