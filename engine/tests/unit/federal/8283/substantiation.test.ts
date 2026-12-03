/*
 * What makes Form 8283 go with the gifts the return deducts, and the gifts
 * whose deduction the law denies without it, from the law audit of Form 8283
 * (docs/law-audit/fixes/8283.md). Source: cfr-26-2025::sec::s1.170a-16::c-2,
 * ::c-4, ::f-3; usc-26-2025::sec::s170::f-11-C, ::f-12-A, ::f-16-A, ::f-16-C;
 * irs-8283-inst-2025 (who-must-file, when-to-file, qualified-vehicle-donations,
 * line-1); irs-1040sa-inst-2025::sec::line-12::b01.
 */

import { describe, expect, it } from "vitest";
import {
  CARRYOVER_FROM_FORM_8283_GIFT,
  CARRYOVER_GIFT_FACTS_NEEDED,
  makeNoncashGiftFactKey,
  NONCASH_GIFT_FACTS_NEEDED,
  type NoncashGiftFact,
  type NoncashGiftFactValue,
} from "../../../../src/facts/index.js";
import {
  form8283Plan,
  giftDeduction,
  missingColumns,
  type Form8283Row,
} from "../../../../src/federal/8283/lines.js";
import { resolve8283Info } from "../../../../src/federal/8283/resolveInfo.js";
import { resolveScheduleAInfo } from "../../../../src/federal/schedule-a/resolveInfo.js";
import { makeResolverInputs } from "../../../../src/resolverInputs.js";

type Row = { key: string; value: unknown; category: string };

const donee = { name: "Goodwill", street: "1 Main St", city: "Town", state: "TN", zip: "37922" };

const gift = (overrides: Partial<NoncashGiftFactValue> = {}): NoncashGiftFactValue => ({
  donee,
  propertyType: "clothing_household",
  description: "Sofa",
  contributionDate: "06/15/2025",
  dateAcquired: "03/01/2020",
  howAcquired: "Purchase",
  costBasis: 2000,
  fairMarketValue: 400,
  valuationMethod: "Thrift shop value",
  goodUsedCondition: true,
  fiftyPercentOrganization: true,
  ...overrides,
});

const giftRow = (slug: string, value: NoncashGiftFactValue): Row => ({
  key: makeNoncashGiftFactKey(slug),
  value,
  category: "charitable",
});

const charitable = (key: string, value: unknown): Row => ({ key, value, category: "charitable" });

const ITEMIZED = [{ decisionKey: "decisions.itemize_vs_standard", decision: "itemized" }];

const inputs = (facts: Row[]) => makeResolverInputs({ facts, decisions: ITEMIZED });

const scheduleAMissing = (facts: Row[]) =>
  resolveScheduleAInfo(inputs(facts)).missingInputs?.["schedule-a"] ?? [];

const onlyRow = (value: NoncashGiftFactValue): Form8283Row => {
  const fact: NoncashGiftFact = {
    giftSlug: "a",
    gift: value,
    factKey: makeNoncashGiftFactKey("a"),
  };
  return form8283Plan([fact]).rows[0];
};

describe("8283-F2: a single noncash total over $500", () => {
  it("$1,000 with no gift facts: Schedule A waits for each gift as its own fact", () => {
    expect(scheduleAMissing([charitable("charitable.noncash", 1000)])).toContain(
      NONCASH_GIFT_FACTS_NEEDED,
    );
  });

  it("$500 or less asks nothing more", () => {
    expect(scheduleAMissing([charitable("charitable.noncash", 450)])).not.toContain(
      NONCASH_GIFT_FACTS_NEEDED,
    );
  });

  it("with the gifts recorded, Form 8283 files and the key clears", () => {
    const facts = [
      charitable("charitable.noncash", 1000),
      giftRow("sofa", gift({ fairMarketValue: 600, costBasis: 2000 })),
      giftRow("lamp", gift({ fairMarketValue: 400, costBasis: 600 })),
    ];
    expect(scheduleAMissing(facts)).not.toContain(NONCASH_GIFT_FACTS_NEEDED);
    expect(resolve8283Info(inputs(facts)).mustFile?.["form-8283"]?.value).toBe(true);
  });
});

describe("8283-F3: a carryover year (section 170(d))", () => {
  const carryover = charitable("charitable.carryover", 2000);

  it("a carryover asks whether a gift listed on an earlier Form 8283 is in it", () => {
    expect(scheduleAMissing([carryover])).toContain(CARRYOVER_FROM_FORM_8283_GIFT);
    const no = [carryover, charitable(CARRYOVER_FROM_FORM_8283_GIFT, false)];
    expect(scheduleAMissing(no)).not.toContain(CARRYOVER_GIFT_FACTS_NEEDED);
    const yes = [carryover, charitable(CARRYOVER_FROM_FORM_8283_GIFT, true)];
    expect(scheduleAMissing(yes)).toContain(CARRYOVER_GIFT_FACTS_NEEDED);
  });

  it("a $2,000 carryover of a 2024 painting files Form 8283 and stays off line 12", () => {
    const painting = gift({
      propertyType: "art",
      description: "Painting",
      contributionDate: "05/01/2024",
      costBasis: 4000,
      fairMarketValue: 3000,
      carriedOverFromYear: 2024,
    });
    const facts = [
      carryover,
      charitable("charitable.noncash", 0),
      charitable(CARRYOVER_FROM_FORM_8283_GIFT, true),
      giftRow("painting", painting),
    ];
    const form = resolve8283Info(inputs(facts));
    expect(form.mustFile?.["form-8283"]?.value).toBe(true);
    expect(form.form8283Copies?.[0].sectionA.map((row) => row.factKey)).toEqual([
      makeNoncashGiftFactKey("painting"),
    ]);
    const scheduleA = resolveScheduleAInfo(inputs(facts));
    expect(scheduleA.giftsOtherThanCash).toBe(0);
    expect(scheduleA.giftsCarryover).toBe(2000);
    expect(scheduleA.missingInputs?.["schedule-a"]).not.toContain(CARRYOVER_GIFT_FACTS_NEEDED);
  });
});

describe("8283-F6: a blank VIN", () => {
  it.each(["", "   "])(
    "a vehicle without Form 1098-C and a VIN of %j is missing column (b)",
    (vin) => {
      const car = gift({
        propertyType: "vehicle",
        description: "2010 sedan",
        fairMarketValue: 450,
        vehicle: { vin, acknowledgmentAttached: false, fmvException: false },
      });
      expect(missingColumns(onlyRow(car))).toEqual(["b"]);
    },
  );
});

describe("8283-F11: clothing or a household item below good used condition", () => {
  it("$800 FMV, $400 basis, held 4 months: the $400 deduction is $500 or less, so $0", () => {
    const item = gift({
      goodUsedCondition: false,
      fairMarketValue: 800,
      costBasis: 400,
      dateAcquired: "02/10/2025",
      unrelatedUse: true,
    });
    expect(giftDeduction(item)).toBe(0);
    expect(form8283Plan([{ giftSlug: "a", gift: item, factKey: "k" }]).sectionBRows).toEqual([]);
  });

  it("a state tax credit that brings the deduction to $500 or less leaves $0", () => {
    const item = gift({ goodUsedCondition: false, fairMarketValue: 800, stateTaxCredit: 400 });
    expect(giftDeduction(item)).toBe(0);
  });

  it("over $500 after the reductions it deducts, in Section B with an appraisal", () => {
    const item = gift({ goodUsedCondition: false, fairMarketValue: 800 });
    expect(giftDeduction(item)).toBe(800);
    expect(form8283Plan([{ giftSlug: "a", gift: item, factKey: "k" }]).sectionBRows).toHaveLength(
      1,
    );
  });
});

describe("8283-F12: a qualified vehicle over $500 without its acknowledgment", () => {
  const car = gift({
    propertyType: "vehicle",
    description: "2015 sedan",
    fairMarketValue: 3000,
    costBasis: 20000,
    vehicle: {
      vin: "1HGCM82633A004352",
      acknowledgmentAttached: false,
      grossProceeds: 2500,
      fmvException: false,
    },
  });

  it("$3,000 FMV, $2,500 gross proceeds, no Form 1098-C: waits for the form, not $2,500", () => {
    expect(giftDeduction(car)).toBeUndefined();
    expect(missingColumns(onlyRow(car))).toContain("h");
    const facts = [giftRow("car", car)];
    expect(resolve8283Info(inputs(facts)).missingInputs?.["form-8283"]).toEqual([
      makeNoncashGiftFactKey("car"),
    ]);
  });

  it("with Form 1098-C attached it deducts the gross proceeds, $2,500", () => {
    const attached = { ...car.vehicle!, acknowledgmentAttached: true };
    expect(giftDeduction({ ...car, vehicle: attached })).toBe(2500);
  });

  it("a vehicle of $500 or less deducts without it", () => {
    expect(giftDeduction({ ...car, fairMarketValue: 450 })).toBe(450);
  });
});

describe("8283-F21: a Section B gift waits for its appraisal", () => {
  it("a $10,000 painting with no appraiser or acknowledgment: Form 8283 waits for them", () => {
    const painting = gift({
      propertyType: "art",
      description: "Painting",
      costBasis: 12000,
      fairMarketValue: 10000,
      physicalCondition: "Good",
      unrelatedUse: false,
    });
    const facts = [giftRow("painting", painting)];
    expect(resolve8283Info(inputs(facts)).missingInputs?.["form-8283"]).toEqual([
      makeNoncashGiftFactKey("painting"),
    ]);
  });

  it("an $800 household item below good used condition with no appraiser waits too", () => {
    const item = gift({
      goodUsedCondition: false,
      fairMarketValue: 800,
      physicalCondition: "Poor",
    });
    const facts = [giftRow("sofa", item)];
    expect(resolve8283Info(inputs(facts)).missingInputs?.["form-8283"]).toEqual([
      makeNoncashGiftFactKey("sofa"),
    ]);
  });
});
