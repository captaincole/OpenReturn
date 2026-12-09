/*
 * Law audit of Form 8990 (docs/law-audit/forms/8990.md), the findings about
 * Schedules A and B and the partnership amounts in Part I. Each case starts
 * from the synthetic colinda scenario (colindaCase.ts): Juniper allocates
 * excess business interest expense, Mesquite excess taxable income and
 * excess business interest income, Pecos is an S corporation.
 */

import { describe, expect, it } from "vitest";
import type { PartnershipK1FactValue } from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { MESQUITE_K1_KEY } from "../../../scenarios/synthetic/colinda/facts.js";
import { baseAnswers, evaluate, LINE, withAnswers, withoutAnswers } from "./colindaCase.js";

const ROW2_H = "2.line.43_partnership_row2_excess_expense_treated_paid_col_h";
const TOTAL_H = "2.line.44_partnership_total_excess_expense_treated_paid_col_h";

/* Mesquite's K-1 with box 20 code AE (or another code) printed STMT (no amount). */
const mesquiteStatement =
  (code = "AE") =>
  (fact: TaxFactRow): TaxFactRow => {
    if (fact.key !== MESQUITE_K1_KEY) return fact;
    const k1 = fact.value as PartnershipK1FactValue;
    const boxes = k1.boxes.map((box) =>
      box.box === "20" && box.code === code ? { box: "20", code } : box,
    );
    return { ...fact, value: { ...k1, boxes } };
  };
const mesquiteCarried = [
  ...(baseAnswers.partnershipCarryforwards ?? []),
  { k1Key: MESQUITE_K1_KEY, amount: 20_000 },
];

describe("8990-F19: a section 163(j) box printed STMT", () => {
  it("a small business partner's line 30 and column (h) are a gap, not $15,000", () => {
    const { gap } = evaluate([
      ...withoutAnswers.map(mesquiteStatement()),
      withAnswers({
        averageAnnualGrossReceipts: 20_000_000,
        priorYearCarryforward: undefined,
        partnershipCarryforwards: mesquiteCarried,
      }),
    ]);
    expect(gap("form-8990", LINE[30])).toContain("STMT");
    expect(gap("form-8990", ROW2_H)).toContain("STMT");
    expect(gap("form-8990", TOTAL_H)).toContain("STMT");
    expect(gap("schedule-e", "1.line.28_row_b_col_k_nonpassive_income")).toBeDefined();
  });

  it("a partner subject to the limit: lines 3 and 5 are a gap too", () => {
    const { gap, value } = evaluate([
      ...withoutAnswers.map(mesquiteStatement()),
      withAnswers({ partnershipCarryforwards: mesquiteCarried }),
    ]);
    for (const line of [LINE[3], LINE[5]]) expect(gap("form-8990", line), line).toContain("STMT");
    expect(value("form-8990", LINE[24])).toBe(15_000 + 10_000);
  });

  it("excess business interest income printed STMT: lines 24, 25 and 27 are a gap", () => {
    const { gap } = evaluate([...withoutAnswers.map(mesquiteStatement("AF")), withAnswers({})]);
    for (const line of [LINE[24], LINE[25], LINE[27]])
      expect(gap("form-8990", line), line).toContain("STMT");
  });
});
