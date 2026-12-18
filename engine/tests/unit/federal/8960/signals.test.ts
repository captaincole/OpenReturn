/*
 * Who Must File's investment income signs for two kinds of rent the MAGI
 * upper bound already counts: a Form 4835 farm rental (Schedule E line 40,
 * then Schedule 1 line 5 and Form 8960 line 4a) and the rental of personal
 * property on Schedule 1 line 8l. Rents are net investment income
 * (cfr-26-2025::sec::s1.1411-4::a, (a)(1)(i)); the deductions of section
 * 62(a)(4) allocable to them are taken into account (::f-2-i). Line 8l is on
 * no line 1 to 6, so it goes on line 7: "Use line 7 to report additional NII
 * ... that aren't otherwise specified on lines 1–6"
 * (irs-8960-inst-2025::sec::line-7-other-modifications-to-investment-income::b01).
 */

import { describe, expect, it } from "vitest";
import type { FormAccessor } from "../../../../src/defineForm.js";
import {
  isFarmRentalFactKey,
  makeW2FactKey,
  OTHER_INCOME_KEYS,
} from "../../../../src/facts/index.js";
import { line7 } from "../../../../src/federal/8960/modifications.js";
import { resolve8960Info } from "../../../../src/federal/8960/resolveInfo.js";
import type { Form8960 } from "../../../../src/federal/8960/types.js";
import { makeResolverInputs } from "../../../../src/resolverInputs.js";
import { jasinFacts } from "../../../scenarios/synthetic/jasin/facts.js";

type Fact = { key: string; category: string; value: unknown };

const wages: Fact = {
  key: makeW2FactKey("acme"),
  category: "wages",
  value: { employerName: "Acme", employerEin: "00-0000001", box1: 300000, box2: 0 },
};

const files8960 = (facts: Fact[]) =>
  resolve8960Info(
    makeResolverInputs({
      facts,
      decisions: [{ decisionKey: "decisions.scope.filing_status", decision: "single" }],
    }),
  ).mustFile?.["form-8960"]?.value;

describe("Form 8960 who files: farm rentals and personal property rent", () => {
  it("files for a Form 4835 farm rental alone", () => {
    const farm = jasinFacts.find((fact) => isFarmRentalFactKey(fact.key))!;
    expect(files8960([wages])).toBe(false);
    expect(files8960([wages, farm])).toBe(true);
  });

  it("files for rent of personal property (Schedule 1 line 8l)", () => {
    const rent: Fact = {
      key: OTHER_INCOME_KEYS.personalPropertyRental,
      category: "other",
      value: 6000,
    };
    expect(files8960([wages, rent])).toBe(true);
  });
});

describe("Form 8960 line 7 and personal property rent", () => {
  const form = (values: Record<string, number>) => values as unknown as FormAccessor<Form8960>;

  it("adds line 8l less its line 24b deductions", () => {
    const lines = { "schedule-1.0.line.8l": 6000, "schedule-1.1.line.24b": 1500 };
    expect(line7(form(lines), {})).toBe(4500);
  });

  it("is blank with no such rent", () => {
    expect(line7(form({}), {})).toBeUndefined();
  });
});
