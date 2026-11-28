/*
 * FTB 3504's resolver on a joint return (one copy per member), and the
 * Schedule CA (540) Part II lines that a member with exempt military pay
 * refigures (ftb-pub-1001-2025::sec::item-differences-between-federal::b02).
 */

import { describe, expect, it } from "vitest";
import {
  CA_TRIBAL_MEMBER_CATEGORY,
  CA_TRIBAL_MEMBER_KEYS,
  type CaTribalMemberFactValue,
} from "../../../../../src/facts/index.js";
import { makeResolverInputs } from "../../../../../src/resolverInputs.js";
import { resolve3504Info } from "../../../../../src/state/ca/3504/resolveInfo.js";
import { withTribalExemption } from "../../../../../src/state/ca/schedule-ca/tribalExemption.js";

const certification = (value: Partial<CaTribalMemberFactValue> = {}): CaTribalMemberFactValue => ({
  tribeName: "Made-up Band",
  enrollmentNumber: "MB-1",
  federallyRecognizedCaliforniaTribe: true,
  residesInOwnTribesIndianCountry: true,
  residences: [{ reservation: "Made-up Rancheria", from: "2025-01-01", to: "2025-12-31" }],
  designee: { name: "A Designee", title: "Officer" },
  exemptIncome: [{ source: "Tribal office", type: "wages", amount: 1000 }],
  propertiesOutsideIndianCountry: [],
  ...value,
});

const inputs = (facts: Array<[string, CaTribalMemberFactValue]>, filingStatus: string) =>
  makeResolverInputs({
    facts: facts.map(([key, value]) => ({ key, value, category: CA_TRIBAL_MEMBER_CATEGORY })),
    decisions: [{ decisionKey: "decisions.scope.filing_status", decision: filingStatus }],
  });

describe("FTB 3504 resolver on a joint return", () => {
  it("makes one copy per member, the taxpayer first, and adds both members' amounts", () => {
    const military = certification({
      exemptIncome: [{ source: "U.S. Navy", type: "military", amount: 30000 }],
    });
    const info = resolve3504Info(
      inputs(
        [
          [CA_TRIBAL_MEMBER_KEYS.spouse, military],
          [CA_TRIBAL_MEMBER_KEYS.taxpayer, certification()],
        ],
        "married_filing_jointly",
      ),
    );
    expect(info.form3504Copies?.map((copy) => copy.person)).toEqual(["taxpayer", "spouse"]);
    expect(info.tribalExemptIncome).toEqual({
      kind: "figured",
      amounts: { line1a: 31000, military: 30000, line8z: 0, line8zFederal: 0, other: 0 },
    });
    expect(info.missingInputs?.["form-3504"]).toEqual([]);
  });

  it("lists only the member whose certification is not complete", () => {
    const info = resolve3504Info(
      inputs(
        [
          [CA_TRIBAL_MEMBER_KEYS.taxpayer, certification()],
          [CA_TRIBAL_MEMBER_KEYS.spouse, certification({ residences: [] })],
        ],
        "married_filing_jointly",
      ),
    );
    expect(info.missingInputs?.["form-3504"]).toEqual([CA_TRIBAL_MEMBER_KEYS.spouse]);
  });

  it("asks again for a property with a start date and no end date", () => {
    const property = { address: "1 Main St", usage: "Rental", whoResided: "Tenants" };
    const info = resolve3504Info(
      inputs(
        [
          [
            CA_TRIBAL_MEMBER_KEYS.taxpayer,
            certification({
              propertiesOutsideIndianCountry: [{ ...property, from: "2025-01-01" }],
            }),
          ],
        ],
        "single",
      ),
    );
    expect(info.missingInputs?.["form-3504"]).toEqual([CA_TRIBAL_MEMBER_KEYS.taxpayer]);
    expect(info.form3504Copies?.[0]?.properties).toEqual([]);
  });
});

describe("Schedule CA Part II with exempt military pay", () => {
  const LINE_24 = "5.page2.job_expenses_24_threshold";
  const LINE_29 = "5.page2.total_itemized_29";
  const bindings = withTribalExemption({ [LINE_24]: () => 900, [LINE_29]: () => 20000 });
  const figured = (military: number) => ({
    filingStatus: "single" as const,
    mustFile: { "form-3504": { decisionKey: "k", value: true, derivation: undefined } },
    tribalExemptIncome: {
      kind: "figured" as const,
      amounts: { line1a: military, military, line8z: 0, line8zFederal: 0, other: 0 },
    },
  });
  const form = (agi: number) => ({ "form-1040.line.11b": agi }) as never;
  const run = (key: typeof LINE_24 | typeof LINE_29, agi: number, military: number) =>
    (bindings[key] as (f: never, i: never) => unknown)(form(agi), figured(military) as never);

  it("is a gap on line 24 (2% of federal AGI) with military pay", () => {
    expect(run(LINE_24, 80000, 30000)).toMatchObject({ unsupported: true });
    expect(run(LINE_24, 80000, 0)).toBe(900);
  });

  it("is a gap on line 29 only above the federal AGI threshold", () => {
    expect(run(LINE_29, 300000, 30000)).toMatchObject({ unsupported: true });
    expect(run(LINE_29, 100000, 30000)).toBe(20000);
    expect(run(LINE_29, 300000, 0)).toBe(20000);
  });
});
