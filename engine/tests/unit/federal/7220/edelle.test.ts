/*
 * The made-up taxpayer edelle files four Forms 7220, one for each unit of a
 * fourplex that claims the increased Form 8908 credit. The golden PDF and the
 * locked values of a scenario hold only the first copy, so this test checks
 * the other three.
 */

import { describe, expect, it } from "vitest";
import { form7220Bindings } from "../../../../src/federal/7220/bindings.js";
import { resolve7220Info } from "../../../../src/federal/7220/resolveInfo.js";
import { makeResolverInputs } from "../../../../src/resolverInputs.js";
import { grueneUnitPwaKey } from "../../../scenarios/synthetic/edelle/facts.js";
import { edelleScenario as edelle } from "../../../scenarios/synthetic/edelle/index.js";

const UNITS = [1, 2, 3, 4];
const info = resolve7220Info(
  makeResolverInputs({ facts: edelle.facts, decisions: edelle.decisions }),
);
const rules = form7220Bindings();
const cell = (copyIndex: number, fieldId: string) =>
  rules[fieldId]!(undefined, { ...info, form7220CopyIndex: copyIndex });

describe("edelle's four Forms 7220", () => {
  it("files one copy for each fourplex unit, in unit order, and none waits", () => {
    expect(info.form7220Copies?.map((copy) => copy.key)).toEqual(UNITS.map(grueneUnitPwaKey));
    expect(info.form7220Copies?.every((copy) => !copy.waiting)).toBe(true);
    expect(info.missingInputs?.["form-7220"]).toEqual([]);
  });

  it.each(UNITS)("copy %i describes its own unit and names Form 8908 on line 6", (unit) => {
    const index = unit - 1;
    expect(cell(index, "0.part1.2a_facility_description")).toBe(`Fourplex dwelling unit ${unit}`);
    expect(cell(index, "0.part1.6_form_8908")).toBe(true);
    expect(cell(index, "1.part2.line20_col_h")).toBe(50_400);
  });
});
