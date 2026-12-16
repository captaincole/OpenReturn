/*
 * Form 7220 line by line, from one facility fact: the skip logic of each Part I
 * answer, the computed columns and the penalties, a missing answer for each
 * kind of line, and rows beyond a table (DECISION 7220-1).
 */

import { describe, expect, it } from "vitest";
import { makePwaFacilityFactKey, type PwaFacilityFactValue } from "../../../../src/facts/index.js";
import { facilityCopies } from "../../../../src/federal/7220/copies.js";
import { descriptionLines } from "../../../../src/federal/7220/partI.js";
import { einText } from "../../../../src/federal/7220/parts.js";
import { facilityPenalties, facilityPlan } from "../../../../src/federal/7220/plan.js";
import { apprenticeRow, correctionRow, EARLIER_YEAR, FACILITY, wageRow } from "./fixtures.js";

const KEY = makePwaFacilityFactKey("test-solar");
const copiesOf = (value: Partial<PwaFacilityFactValue>) =>
  facilityCopies({ key: KEY, value: value as PwaFacilityFactValue });
const cellsOf = (value: Partial<PwaFacilityFactValue>) => copiesOf(value)[0]!.cells;
const without = (field: keyof PwaFacilityFactValue) => {
  const copy: Partial<PwaFacilityFactValue> = { ...FACILITY };
  delete copy[field];
  return copy;
};

describe("Form 7220 Part I", () => {
  it("prints the facility, line 5 Yes from the date, and the box of line 6", () => {
    const cells = cellsOf(FACILITY);
    expect(cells["0.part1.2a_facility_description"]).toBe("Ground-mounted solar array");
    expect(cells["0.part1.2c_latitude_sign"]).toBe("+");
    expect(cells["0.part1.2c_longitude_degrees"]).toBe("097");
    expect(cells["0.part1.3_date_construction_began"]).toBe("03/11/2024");
    expect(cells["0.part1.4_date_placed_in_service"]).toBe("08/29/2025");
    expect(cells["0.part1.5_placed_in_service_this_year_yes"]).toBe(true);
    expect(cells["0.part1.6_form_3468_part_vi"]).toBe(true);
    expect(cells["0.part1.7_qualifying_pla_no"]).toBe(true);
    expect(cells["0.part1.8_wage_correction_payments_yes"]).toBe(true);
    expect(cells["0.part1.9_good_faith_effort_exception_no"]).toBe(true);
    expect(cells["0.part1.10_alterations_or_repairs_no"]).toBe(true);
  });

  it("line 5 No skips lines 6 and 9, and Parts III and V", () => {
    const value = { ...EARLIER_YEAR, alterationsOrRepairs: true, goodFaithRequests: undefined };
    const plan = facilityPlan(value);
    expect(plan).toMatchObject({ placedThisYear: false, line9: undefined, waiting: false });
    expect(plan).toMatchObject({ partII: true, partIII: false, partIV: true, partV: false });
    const cells = cellsOf(value);
    expect(cells["0.part1.5_placed_in_service_this_year_no"]).toBe(true);
    expect(cells["0.part1.6_form_3468_part_vi"]).toBeUndefined();
    expect(Object.keys(cells).some((key) => key.startsWith("0.part1.9_"))).toBe(false);
    expect(cells["2.part3.row1_col_a"]).toBeUndefined();
  });

  it("line 5 No and line 10 No: no Part II", () => {
    const plan = facilityPlan(EARLIER_YEAR);
    expect(plan.partII).toBe(false);
    expect(cellsOf(EARLIER_YEAR)["1.part2.row1_col_a"]).toBeUndefined();
  });

  it("Form 8908 and Form 7213: no Part III, line 9 Not applicable", () => {
    for (const claimedOn of ["8908", "7213_part_ii"] as const) {
      const value = { ...FACILITY, claimedOn, goodFaithRequests: undefined };
      const plan = facilityPlan(value);
      expect(plan).toMatchObject({ partIII: false, line9: "not_applicable", waiting: false });
      expect(cellsOf(value)["0.part1.9_good_faith_effort_exception_not_applicable"]).toBe(true);
      expect(facilityPenalties(value)).toEqual({ prevailingWage: 10_000, apprenticeship: 0 });
    }
  });

  it("an incentive with no alteration requirement completes no Part II or IV in a later year (7220-2)", () => {
    const value = {
      ...EARLIER_YEAR,
      claimedOn: "3468_part_iii" as const,
      alterationsOrRepairs: true,
      corrections: [{ ...correctionRow, workersWithPenalty: undefined }],
    };
    const plan = facilityPlan(value);
    expect(plan).toMatchObject({ partII: false, partIV: false, line8: true });
    expect(plan.strandedPenalty).toBe(false);
    expect(cellsOf(value)["3.part4.row1_col_f"]).toBeUndefined();
    expect(cellsOf(value)["3.part4.line18_col_f"]).toBeUndefined();
    expect(facilityPenalties(value)).toEqual({ prevailingWage: 0, apprenticeship: 0 });
  });

  it("a penalty stated for such a facility is a gap, not $0 (7220-2)", () => {
    const value = {
      ...EARLIER_YEAR,
      claimedOn: "3468_part_iii" as const,
      alterationsOrRepairs: true,
    };
    expect(facilityPlan(value).strandedPenalty).toBe(true);
    expect(cellsOf(value)["3.part4.row1_col_f"]).toBeUndefined();
    expect(cellsOf(value)["3.part4.line18_col_f"]).toMatchObject({ unsupported: true });
    expect(facilityPenalties(value)).toMatchObject({
      unsupported: true,
      reason: expect.stringContaining("Part IV is not completed"),
    });
  });

  it("line 8 No with no correction rows: Part IV is blank", () => {
    const value = { ...FACILITY, corrections: [] };
    expect(cellsOf(value)["0.part1.8_wage_correction_payments_no"]).toBe(true);
    expect(cellsOf(value)["3.part4.line18_col_f"]).toBeUndefined();
  });

  it("line 9 Yes completes Part V with its boxes", () => {
    const request = {
      ...apprenticeRow,
      apprenticesRequested: 2,
      hoursNeeded: 400,
      hoursDenied: 150,
      response: "no_response" as const,
    };
    const cells = cellsOf({ ...FACILITY, goodFaithRequests: [request] });
    expect(cells["0.part1.9_good_faith_effort_exception_yes"]).toBe(true);
    expect(cells["4.part5.row1_col_f"]).toBe(150);
    expect(cells["4.part5.row1_col_g"]).toBeUndefined();
    expect(cells["4.part5.row1_col_h"]).toBe(true);
    expect(cells["4.part5.line20_col_e"]).toBe(400);
  });
});

describe("Form 7220 computed columns", () => {
  const cells = cellsOf(FACILITY);

  it("Part II column (h) adds the rounded wages and fringe benefits", () => {
    expect(cells["1.part2.row1_col_b"]).toBe("00-1234567");
    expect(cells["1.part2.row1_col_f"]).toBe(5_000);
    expect(cells["1.part2.row1_col_g"]).toBe(1_001);
    expect(cells["1.part2.row1_col_h"]).toBe(6_001);
    expect(cells["1.part2.line19_col_h"]).toBeUndefined();
    expect(cells["1.part2.line20_col_d"]).toBe(4);
    expect(cells["1.part2.line20_col_h"]).toBe(12_002);
  });

  it("Part III column (i) is column (h) times $50", () => {
    expect(cells["2.part3.row1_col_h"]).toBe(12.5);
    expect(cells["2.part3.row1_col_i"]).toBe(625);
    expect(cells["2.part3.line18_col_i"]).toBe(625);
  });

  it("Part III columns (h) and (i) are blank when the requirements were met", () => {
    const met = cellsOf({ ...FACILITY, apprentices: [{ ...apprenticeRow, hoursShort: 0 }] });
    expect(met["2.part3.row1_col_h"]).toBeUndefined();
    expect(met["2.part3.row1_col_i"]).toBeUndefined();
    expect(met["2.part3.line18_col_i"]).toBeUndefined();
  });

  it("Part IV column (f) is column (e) times $5,000, and (g)(iii) adds (g)(i) and (g)(ii)", () => {
    expect(cells["3.part4.row1_col_d"]).toBe(1);
    expect(cells["3.part4.row1_col_f"]).toBe(10_000);
    expect(cells["3.part4.row1_col_g_i"]).toBe(1_200);
    expect(cells["3.part4.row1_col_g_ii"]).toBe(81);
    expect(cells["3.part4.row1_col_g_iii"]).toBe(1_281);
    expect(cells["3.part4.line18_col_f"]).toBe(10_000);
  });

  it("Part IV columns (e) and (f) are blank with no penalty workers", () => {
    const none = cellsOf({
      ...FACILITY,
      corrections: [{ ...correctionRow, workersWithPenalty: undefined }],
    });
    expect(none["3.part4.row1_col_e"]).toBeUndefined();
    expect(none["3.part4.row1_col_f"]).toBeUndefined();
    expect(facilityPenalties({ ...FACILITY, corrections: [] })).toEqual({
      prevailingWage: 0,
      apprenticeship: 625,
    });
  });

  it("the penalties are the line 18 totals of Parts IV and III", () => {
    expect(facilityPenalties(FACILITY)).toEqual({ prevailingWage: 10_000, apprenticeship: 625 });
  });

  it("an EIN of nine digits prints with its dash; other text as stated", () => {
    expect(einText("001234567")).toBe("00-1234567");
    expect(einText("Applied for")).toBe("Applied for");
  });

  it("a long description goes on in the second widget of line 2a", () => {
    const long = "Ground-mounted single-axis tracking solar array with a co-located 2 MWh battery";
    const lines = descriptionLines(long);
    expect(lines["2a_facility_description"]).toBe(
      "Ground-mounted single-axis tracking solar array with a",
    );
    expect(lines["2a_facility_description_cont"]).toBe("co-located 2 MWh battery");
  });
});

describe("Form 7220 with a missing answer", () => {
  // The field, a line it blanks, and whether the penalties wait too (they read the date, the form, line 8 and Part III).
  const cases: Array<[keyof PwaFacilityFactValue, string, boolean]> = [
    ["projectLaborAgreement", "0.part1.7_qualifying_pla_no", true],
    ["alterationsOrRepairs", "0.part1.10_alterations_or_repairs_no", false],
    ["corrections", "0.part1.8_wage_correction_payments_yes", true],
    ["goodFaithRequests", "0.part1.9_good_faith_effort_exception_no", false],
    ["wages", "1.part2.row1_col_a", false],
    ["apprentices", "2.part3.row1_col_a", true],
    ["placedInService", "0.part1.5_placed_in_service_this_year_yes", true],
    ["claimedOn", "0.part1.6_form_3468_part_vi", true],
  ];

  it.each(cases)("without %s the line is blank and the facility waits", (field, cell, penalty) => {
    const [own] = copiesOf(without(field));
    expect(own!.waiting).toBe(true);
    expect(own!.cells[cell]).toBeUndefined();
    const penalties = facilityPenalties(without(field));
    if (penalty) expect(penalties).toBe("waiting");
    else expect(penalties).toEqual({ prevailingWage: 10_000, apprenticeship: 625 });
  });

  it("a Part III row without column (h) waits; 0 means met and prints blank", () => {
    const { hoursShort: _dropped, ...noAnswer } = apprenticeRow;
    const value = { ...FACILITY, apprentices: [noAnswer as typeof apprenticeRow] };
    const [own] = copiesOf(value);
    expect(own!.waiting).toBe(true);
    expect(own!.cells["2.part3.row1_col_h"]).toBeUndefined();
    expect(facilityPenalties(value)).toBe("waiting");
    const met = { ...FACILITY, apprentices: [{ ...apprenticeRow, hoursShort: 0 }] };
    expect(copiesOf(met)[0]!.waiting).toBe(false);
    expect(copiesOf(met)[0]!.cells["2.part3.row1_col_h"]).toBeUndefined();
  });

  it("Part III rows are not asked when Part III is not completed", () => {
    const value = { ...EARLIER_YEAR, apprentices: undefined, goodFaithRequests: undefined };
    expect(facilityPlan(value).waiting).toBe(false);
  });
});

describe("Form 7220 rows beyond a table (7220-1)", () => {
  const twenty = Array.from({ length: 20 }, (_, index) => wageRow(index + 1));
  const copies = copiesOf({ ...FACILITY, wages: twenty });

  it("adds one attached copy for the next page of rows", () => {
    expect(copies.map((copy) => copy.page)).toEqual([0, 1]);
    expect(copies[1]!.waiting).toBe(false);
    expect(copies[1]!.noAlterationsStatement).toBe(false);
  });

  it("the facility's own form holds 18 rows, the attached total on line 19 and all rows on line 20", () => {
    const own = copies[0]!.cells;
    expect(own["1.part2.row18_col_a"]).toBe("Contractor 18");
    expect(own["1.part2.line19_col_d"]).toBe(4);
    expect(own["1.part2.line19_col_h"]).toBe(12_002);
    expect(own["1.part2.line20_col_h"]).toBe(20 * 6_001);
  });

  it("the attached copy holds the next rows, its total on line 20, and line 2a only of Part I", () => {
    const attached = copies[1]!.cells;
    expect(attached["1.part2.row1_col_a"]).toBe("Contractor 19");
    expect(attached["1.part2.row3_col_a"]).toBeUndefined();
    expect(attached["1.part2.line19_col_h"]).toBeUndefined();
    expect(attached["1.part2.line20_col_h"]).toBe(12_002);
    expect(attached["0.part1.2a_facility_description"]).toBe("Ground-mounted solar array");
    expect(attached["0.part1.5_placed_in_service_this_year_yes"]).toBeUndefined();
    expect(attached["2.part3.row1_col_a"]).toBeUndefined();
  });

  it("a Part IV beyond 16 rows: the penalty counts every row", () => {
    const seventeen = Array.from({ length: 17 }, () => correctionRow);
    const value = { ...FACILITY, corrections: seventeen };
    const [own, attached] = copiesOf(value);
    expect(own!.cells["3.part4.line17_col_f"]).toBe(10_000);
    expect(own!.cells["3.part4.line18_col_f"]).toBe(170_000);
    expect(attached!.cells["3.part4.line18_col_f"]).toBe(10_000);
    expect(facilityPenalties(value)).toEqual({ prevailingWage: 170_000, apprenticeship: 625 });
  });
});
