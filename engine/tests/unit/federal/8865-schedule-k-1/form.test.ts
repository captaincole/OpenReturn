/*
 * Schedule K-1 (Form 8865) as the form the filer completes: who gets a K-1
 * (irs-8865-inst-2025::sec::schedule-k-1::b01, ::b03), the relief for a
 * partnership that files Form 1065 (relief-for-category-1-and-2-filers-when-the::b02),
 * and Part III box by box. The synthetic bruan scenario is the base: a
 * Category 1 filer and U.S. transferor whose partnership files no Form 1065,
 * with a related foreign partner, his brother.
 */

import { describe, expect, it } from "vitest";
import {
  makeForeignPartnershipFactKey,
  makeForeignPartnershipK1FactKey,
  makeForeignPartnershipPartnerK1sKey,
  type ForeignPartnershipFactValue,
  type K1Box,
  type PartnerK1Share,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import type { Form8865ScheduleK1FilingInfo } from "../../../../src/federal/8865-schedule-k-1/filingInfo.js";
import { partIIIBindings } from "../../../../src/federal/8865-schedule-k-1/partIII.js";
import { resolve8865ScheduleK1Info } from "../../../../src/federal/8865-schedule-k-1/resolveInfo.js";
import { makeResolverInputs } from "../../../../src/resolverInputs.js";
import { bruanScenario as base } from "../../../scenarios/synthetic/bruan/index.js";

const PARTNERSHIP_KEY = makeForeignPartnershipFactKey("halvren");
const PARTNER_K1S_KEY = makeForeignPartnershipPartnerK1sKey("halvren");
const OWN_K1_KEY = makeForeignPartnershipK1FactKey("halvren");
const template = base.facts.find((fact) => fact.key === PARTNERSHIP_KEY)!;
const baseValue = template.value as ForeignPartnershipFactValue;
const without = (facts: TaxFactRow[], key: string) => facts.filter((fact) => fact.key !== key);

const withPartnership = (value: Partial<ForeignPartnershipFactValue>): TaxFactRow[] => [
  ...without(base.facts, PARTNERSHIP_KEY),
  { ...template, value: { ...baseValue, ...value } },
];

const resolve = (facts: TaxFactRow[]) =>
  resolve8865ScheduleK1Info(makeResolverInputs({ facts, decisions: base.decisions }));

const missing = (info: Form8865ScheduleK1FilingInfo) =>
  info.missingInputs?.["form-8865-schedule-k-1"] ?? [];

describe("who gets a Schedule K-1 (Form 8865)", () => {
  it("the filer's own and the related foreign partner's, with no Form 1065 filed (schedule-k-1::b01, ::b03)", () => {
    const info = resolve(base.facts);
    expect(info.mustFile?.["form-8865-schedule-k-1"]?.value).toBe(true);
    const partners = info.form8865ScheduleK1Copies!.map((copy) => copy.partner);
    expect(partners).toEqual([
      { kind: "filer", owner: baseValue.owner },
      { kind: "other", name: "Kaelen Vessant", address: "Lobdergraben 9, Jena, Germany" },
    ]);
    expect(missing(info)).toEqual([]);
  });

  it("waits on the partner K-1s fact while it is not recorded", () => {
    const info = resolve(without(base.facts, PARTNER_K1S_KEY));
    expect(info.form8865ScheduleK1Copies![1].waitsOn).toBe(PARTNER_K1S_KEY);
    expect(JSON.stringify(missing(info))).toContain(PARTNER_K1S_KEY);
  });

  it("waits on the filer's own K-1 fact while it is not recorded", () => {
    const info = resolve(without(base.facts, OWN_K1_KEY));
    expect(info.form8865ScheduleK1Copies![0].waitsOn).toBe(OWN_K1_KEY);
  });

  it("a Category 1 filer also completes one for each U.S. person with a 10% direct interest (schedule-k-1::b01)", () => {
    const usPartner = { name: "Odessa Varn", address: "4 Elm Street, Reno, NV 89501" };
    const facts = withPartnership({
      tenPercentPartners: [...(baseValue.tenPercentPartners ?? []), usPartner],
    });
    const names = resolve(facts).form8865ScheduleK1Copies!.map((copy) =>
      copy.partner.kind === "other" ? copy.partner.name : "filer",
    );
    expect(names).toEqual(["filer", "Odessa Varn", "Kaelen Vessant"]);
  });

  it("no copy prints when the partnership files Form 1065 and the filer attaches its Form 1065 K-1s (relief::b02)", () => {
    const facts = withPartnership({
      partnershipFiles: { ...baseValue.partnershipFiles, form1065: true },
      k1Key: "k1.partnership.halvren",
    });
    expect(resolve(facts).mustFile?.["form-8865-schedule-k-1"]?.value).toBe(false);
  });

  it("a Category 1 or 2 filer with no direct interest completes none for himself", () => {
    const facts = withPartnership({
      interest: { ...baseValue.interest, ownsDirectInterest: false },
    });
    const partners = resolve(facts).form8865ScheduleK1Copies!.map((copy) => copy.partner.kind);
    expect(partners).toEqual(["other"]);
  });
});

/* A filing info with one copy holding these boxes. */
function infoWith(
  boxes: K1Box[],
  extra: Partial<PartnerK1Share> = {},
): Form8865ScheduleK1FilingInfo {
  return {
    mustFile: {},
    form8865ScheduleK1Copies: [
      { slug: "x", partnership: baseValue, partner: { kind: "filer" }, k1: { boxes, ...extra } },
    ],
  } as unknown as Form8865ScheduleK1FilingInfo;
}

const field = (fieldId: string, info: Form8865ScheduleK1FilingInfo) =>
  partIIIBindings[`0.part3.${fieldId}`](undefined, info);

describe("Part III, box by box", () => {
  it("prints a plain box in whole dollars and a coded box row by row", () => {
    const info = infoWith([
      { box: "1", amount: 1234.56 },
      { box: "13", code: "A", amount: 500 },
      { box: "13", code: "H", amount: 75 },
    ]);
    expect(field("box_1", info)).toBe(1235);
    expect(field("box_13_row_1_code", info)).toBe("A");
    expect(field("box_13_row_2_amount", info)).toBe(75);
    expect(field("box_13_row_3_code", info)).toBeUndefined();
  });

  it("is a gap for an item reported only on a statement, or more coded items than rows (item-a2::b02, ::b03)", () => {
    const statement = infoWith([{ box: "20", code: "Z" }]);
    expect(field("box_20_row_1_code", statement)).toBe("Z");
    expect(field("box_20_row_1_amount", statement)).toMatchObject({ ok: false });
    const crowded = infoWith(["A", "B", "C"].map((code) => ({ box: "19", code, amount: 10 })));
    expect(field("box_19_row_1_amount", crowded)).toMatchObject({ ok: false });
  });

  it("names Schedule K-3 as a gap when box 16 says it is attached", () => {
    expect(field("box_16_k3_attached", infoWith([], { scheduleK3Attached: true }))).toMatchObject({
      ok: false,
    });
    expect(field("box_16_k3_attached", infoWith([]))).toBeUndefined();
  });
});
