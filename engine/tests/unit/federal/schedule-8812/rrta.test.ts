/*
 * Schedule 8812 line 21 and Credit Limit Worksheet B line 7 with tier 1
 * railroad retirement taxes: lines 8 to 15 of the Additional Medicare Tax and
 * RRTA Tax Worksheet (irs-1040s8-inst-2025::sec::additional-medicare-tax-and-rrta-tax-worksheet::b02,
 * ::b03; usc-26-2025::sec::s24::d-2). Law audit schedule-8812-F2.
 */

import { describe, expect, it } from "vitest";
import {
  RAILROAD_EMPLOYEE_REPRESENTATIVE_KEY,
  makeDependentFactKey,
  makeW2FactKey,
  type DependentFactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import { resolveSchedule8812Info } from "../../../../src/federal/schedule-8812/resolveInfo.js";
import { SPLIT_LINE_17_GAP } from "../../../../src/federal/schedule-8812/rrta.js";
import { withheldSocialSecurityAndMedicare } from "../../../../src/federal/schedule-8812/worksheetB.js";
import { makeResolverInputs } from "../../../../src/resolverInputs.js";

const child = (index: number): DependentFactValue => ({
  firstName: `Child${index}`,
  lastName: "Rail",
  ssn: `400-00-000${index}`,
  relationship: "Son",
  dob: "05/01/2015",
  monthsLivedWithYou: 12,
  livedInUs: true,
  usCitizenOrResident: true,
});

/* A railroad W-2: $4,000 of pay, $306 of tier 1 tax, $58 of Medicare tax, and tier 2 tax left out. */
const railroadW2: W2FactValue = {
  employerName: "Plains Short Line",
  employerEin: "12-3456789",
  box1: 4000,
  box2: 0,
  box14: [
    { label: "RRTA compensation", amount: 4000 },
    { label: "Tier 1 tax", amount: 306 },
    { label: "Tier 2 tax", amount: 196 },
    { label: "Medicare tax", amount: 58 },
  ],
};

const facts = (extra: Array<{ key: string; category: string; value: unknown }>, children = 3) => [
  { key: "identity.dob", category: "identity", value: "01/01/1980" },
  { key: "identity.ssn", category: "identity", value: "400-00-0001" },
  ...Array.from({ length: children }, (_, index) => ({
    key: makeDependentFactKey(`child-${index + 1}`),
    category: "dependents",
    value: child(index + 2),
  })),
  ...extra,
];

const resolve = (extra: Array<{ key: string; category: string; value: unknown }>, children = 3) =>
  resolveSchedule8812Info(makeResolverInputs({ facts: facts(extra, children), decisions: [] }));

const w2Row = { key: makeW2FactKey("plains"), category: "wages", value: railroadW2 };

describe("the tier 1 railroad taxes on line 21", () => {
  it("a railroad employee adds the tier 1 tax and Medicare tax of W-2 box 14 (lines 8 and 9)", () => {
    const info = resolve([w2Row]);
    expect(withheldSocialSecurityAndMedicare({}, info)).toBe(364);
  });

  it("adds Form 8959 line 17 on line 10", () => {
    const info = resolve([w2Row]);
    const form = { "form-8959.0.line.17_additional_medicare_tax_rrta": 90 };
    expect(withheldSocialSecurityAndMedicare(form, info)).toBe(454);
  });

  it("an employee representative adds half of the Form CT-2 tier 1 taxes (lines 12 and 13)", () => {
    const ct2 = { compensation: 40_000, tier1Tax: 4960, tier1MedicareTax: 1160 };
    const info = resolve([
      { key: RAILROAD_EMPLOYEE_REPRESENTATIVE_KEY, category: "other", value: ct2 },
    ]);
    expect(withheldSocialSecurityAndMedicare({}, info)).toBe(3060);
    expect(info.missingInputs?.["schedule-8812"]).toEqual([]);
  });

  it("asks the Form CT-2 tier 1 taxes only when Part II-B can count them", () => {
    const ct2 = {
      key: RAILROAD_EMPLOYEE_REPRESENTATIVE_KEY,
      category: "other",
      value: { compensation: 40_000 },
    };
    const three = resolve([ct2]);
    expect(three.missingInputs?.["schedule-8812"]).toEqual([RAILROAD_EMPLOYEE_REPRESENTATIVE_KEY]);
    expect(withheldSocialSecurityAndMedicare({}, three)).toBeUndefined();
    expect(resolve([ct2], 2).missingInputs?.["schedule-8812"]).toEqual([]);
  });

  it("Form 8959 line 17 from both a W-2 and Form CT-2 has no split: a gap", () => {
    const ct2 = { compensation: 40_000, tier1Tax: 4960, tier1MedicareTax: 1160 };
    const info = resolve([
      w2Row,
      { key: RAILROAD_EMPLOYEE_REPRESENTATIVE_KEY, category: "other", value: ct2 },
    ]);
    const form = { "form-8959.0.line.17_additional_medicare_tax_rrta": 90 };
    expect(withheldSocialSecurityAndMedicare(form, info)).toEqual(
      expect.objectContaining({ unsupported: true, reason: SPLIT_LINE_17_GAP }),
    );
  });

  it("no railroad W-2: boxes 4 and 6 only", () => {
    const office = { ...railroadW2, box4: 248, box6: 58, box14: [] };
    const info = resolve([{ ...w2Row, value: office }]);
    expect(info.schedule8812RailroadTier1).toBeUndefined();
    expect(withheldSocialSecurityAndMedicare({}, info)).toBe(306);
  });
});
