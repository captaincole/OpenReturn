/*
 * Form 8283 as printed: each copy's fields from the bindings, for the cases the
 * beonin scenario's first form does not show: more forms, a pass-through
 * entity's gifts, a certified historic structure, and the cases the engine
 * leaves to a statement. Source: irs-8283-inst-2025.
 */

import { beforeAll, describe, expect, it } from "vitest";
import { loadFromFixtures, type Catalog } from "../../../../src/catalog.js";
import { evaluateForm } from "../../../../src/engine.js";
import {
  makeNoncashGiftFactKey,
  type NoncashGiftFactValue,
  type NoncashGiftPassThrough,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { resolveFilingInfo } from "../../../../src/filingInfo.js";
import { getFormSpec } from "../../../../src/registry.js";
import { makeDecisionsView, makeFactsView } from "../../../../src/types.js";
import { catalogPath } from "../../../helpers/formPaths.js";

const spec = getFormSpec("form-8283");
let catalog: Catalog;

beforeAll(async () => {
  spec.register?.();
  catalog = await loadFromFixtures([catalogPath(spec)]);
});

const donee = (name: string) => ({
  name,
  street: "1 Main St",
  city: "Town",
  state: "TN",
  zip: "37922",
});
const appraiser = (name: string) => ({
  name,
  title: "ASA",
  street: "2 Elm St",
  city: "Town",
  state: "TN",
  zip: "37922",
  identifyingNumber: "00-0000001",
});

const gift = (overrides: Partial<NoncashGiftFactValue> = {}): NoncashGiftFactValue => ({
  donee: donee("City Museum"),
  propertyType: "art",
  description: "Painting",
  contributionDate: "06/15/2025",
  dateAcquired: "03/01/2010",
  howAcquired: "Purchase",
  costBasis: 1000,
  fairMarketValue: 8000,
  valuationMethod: "Appraisal",
  physicalCondition: "Good",
  appraiser: appraiser("A. Appraiser"),
  doneeAcknowledgment: { ein: "00-0000002", dateReceived: "06/15/2025", signerTitle: "Registrar" },
  unrelatedUse: false,
  preparedByDonor: false,
  disposedWithoutCertification: false,
  fiftyPercentOrganization: true,
  ...overrides,
});

const small = (fairMarketValue: number) =>
  gift({ propertyType: "other", description: "Books", fairMarketValue, donee: donee("Library") });

const rows = (gifts: NoncashGiftFactValue[]): TaxFactRow[] =>
  gifts.map((value, index) => ({
    id: `f-${index}`,
    userId: "u",
    taxYear: 2025,
    category: "charitable",
    key: makeNoncashGiftFactKey(`gift-${index + 1}`),
    value,
    sourceNote: "test",
    createdAt: "2026-11-29T00:00:00Z",
  }));

function evaluate(gifts: NoncashGiftFactValue[]) {
  const facts = rows(gifts);
  const filingInfo = resolveFilingInfo({
    facts: facts.map(({ key, value, category }) => ({ key, value, category })),
    decisions: [],
  });
  const ctx = {
    taxYear: 2025,
    facts: makeFactsView(facts),
    decisions: makeDecisionsView([]),
    filingInfo,
  };
  const copy = (index: number) => {
    const form = evaluateForm(
      spec.formId,
      { ...ctx, filingInfo: spec.copies?.select(filingInfo, index) },
      catalog,
    );
    return new Map(
      form.fields.map((field) => [field.fieldId.slice("form-8283.".length), field.result]),
    );
  };
  const value = (index: number, field: string) => {
    const result = copy(index).get(field);
    return result?.ok
      ? result.value
      : result && "unsupported" in result
        ? "unsupported"
        : undefined;
  };
  return { filingInfo, count: spec.copies?.count(filingInfo) ?? 1, value };
}

const entity = (overrides: Partial<NoncashGiftPassThrough> = {}): NoncashGiftPassThrough => ({
  entityName: "Ridge Partners LP",
  identifyingNumber: "00-0000003",
  familyPassThroughEntity: true,
  entitySection: "B",
  totalAppraisedValue: 400000,
  ...overrides,
});

describe("Form 8283 copies", () => {
  it("five Section A gifts and two Section B items make two forms, each with one Section B item (8283-1)", () => {
    const run = evaluate([
      ...[600, 700, 800, 900, 1000].map(small),
      gift({ description: "Oil painting" }),
      gift({ description: "Bronze sculpture", propertyType: "art", fairMarketValue: 25000 }),
    ]);
    expect(run.count).toBe(2);
    expect(run.value(0, "0.line.1_row_d_col_h_fair_market_value")).toBe(900);
    expect(run.value(0, "0.line.3_row_a_col_a_property_description")).toBe("Oil painting");
    expect(run.value(0, "0.line.2c_art_less_than_20000")).toBe(true);
    expect(run.value(1, "0.line.1_row_a_col_h_fair_market_value")).toBe(1000);
    expect(run.value(1, "0.line.1_row_b_col_h_fair_market_value")).toBeUndefined();
    expect(run.value(1, "0.line.3_row_a_col_a_property_description")).toBe("Bronze sculpture");
    expect(run.value(1, "0.line.2a_art_20000_or_more")).toBe(true);
  });

  it("a form with no Section B leaves line 2 and pages 2's parts blank", () => {
    const run = evaluate([small(900)]);
    expect(run.value(0, "0.line.2a_art_20000_or_more")).toBeUndefined();
    expect(run.value(0, "1.part4.appraiser_name")).toBeUndefined();
    expect(run.value(0, "1.line.5a_restriction_on_donee_use_yes")).toBeUndefined();
  });

  it("with no gift facts the form does not file", () => {
    expect(evaluate([]).filingInfo.mustFile?.["form-8283"]?.value).toBe(false);
  });
});

describe("a pass-through entity's gift (business-entities::b02–b03)", () => {
  const easement = gift({
    propertyType: "conservation",
    description: "Conservation easement on 120 acres",
    fairMarketValue: 30000,
    costBasis: 9000,
    doneeAcknowledgment: undefined,
    unrelatedUse: undefined,
    passThrough: entity(),
  });

  it("takes its own form after the taxpayer's own, and names the entity", () => {
    const run = evaluate([easement, small(900)]);
    expect(run.count).toBe(2);
    expect(run.value(0, "0.header.original_entity_name")).toBeUndefined();
    expect(run.value(0, "0.line.1_row_a_col_h_fair_market_value")).toBe(900);
    expect(run.value(1, "0.header.original_entity_name")).toBe("Ridge Partners LP");
    expect(run.value(1, "0.header.original_entity_identifying_number")).toBe("00-0000003");
    expect(run.value(1, "0.header.family_pass_through_entity")).toBe(true);
  });

  it("columns (c), (h) and (i): the total appraised FMV, the relevant basis, the member's share", () => {
    const withBasis = {
      ...easement,
      passThrough: entity({ familyPassThroughEntity: false, relevantBasis: 14000 }),
    };
    const run = evaluate([withBasis]);
    expect(run.value(0, "0.line.2b_qualified_conservation_contribution")).toBe(true);
    expect(run.value(0, "0.line.3_row_a_col_c_appraised_value")).toBe(400000);
    expect(run.value(0, "0.line.3_row_a_col_h_conservation_relevant_basis")).toBe(14000);
    expect(run.value(0, "0.line.3_row_a_col_i_deduction_claimed")).toBe(30000);
    expect(run.value(0, "0.header.family_pass_through_entity")).toBe(false);
    expect(run.filingInfo.missingInputs?.["form-8283"]).toEqual([]);
  });

  it("leaves Part V to the entity's form (part-v-donee-acknowledgment::b02)", () => {
    const run = evaluate([easement]);
    expect(run.value(0, "1.part5.donee_name")).toBeUndefined();
    expect(run.value(0, "1.part5.unrelated_use_no")).toBeUndefined();
    expect(run.value(0, "1.part4.appraiser_name")).toBe("A. Appraiser");
  });

  it("the taxpayer's own gift prints no column (h) or (i)", () => {
    const run = evaluate([gift()]);
    expect(run.value(0, "0.line.3_row_a_col_h_conservation_relevant_basis")).toBeUndefined();
    expect(run.value(0, "0.line.3_row_a_col_i_deduction_claimed")).toBeUndefined();
    expect(run.value(0, "0.header.family_pass_through_entity")).toBeUndefined();
  });
});

describe("Section B cases", () => {
  it("a certified historic structure checks b and b(1) and prints the NPS number (deduction-for-donation-of-inventory::b11)", () => {
    const facade = gift({
      propertyType: "conservation",
      description: "Facade easement",
      fairMarketValue: 90000,
      certifiedHistoricStructureNpsNumber: "00000",
    });
    const run = evaluate([facade]);
    expect(run.value(0, "0.line.2b_qualified_conservation_contribution")).toBe(true);
    expect(run.value(0, "0.line.2b1_certified_historic_structure")).toBe(true);
    expect(run.value(0, "0.line.2b1_nps_number")).toBe("00000");
  });

  it("Part II for two properties of one form is a gap: the instructions ask for a statement", () => {
    const share = { priorYearsDeduction: 0, propertyLocation: "Home" };
    const run = evaluate([
      gift({ similarItemsGroup: "paintings", partialInterest: share }),
      gift({ similarItemsGroup: "paintings", partialInterest: share }),
    ]);
    expect(run.value(0, "1.line.4a_partial_interest_property_letter")).toBe("unsupported");
    expect(run.value(0, "1.line.5a_restriction_on_donee_use_yes")).toBeUndefined();
  });

  it("two appraisers on one form are a gap: Part IV has room for one", () => {
    const run = evaluate([
      gift({ similarItemsGroup: "paintings" }),
      gift({ similarItemsGroup: "paintings", appraiser: appraiser("B. Appraiser") }),
    ]);
    expect(run.value(0, "1.part4.appraiser_name")).toBe("unsupported");
  });

  it("line 4c names a prior year's other donee", () => {
    const share = {
      priorYearsDeduction: 15000,
      priorYearDonee: {
        name: "County Museum",
        street: "9 Oak St",
        city: "Ville",
        state: "TN",
        zip: "37000",
      },
      propertyLocation: "Home",
    };
    const run = evaluate([gift({ partialInterest: share })]);
    expect(run.value(0, "1.line.4b_2_deduction_prior_tax_years")).toBe(15000);
    expect(run.value(0, "1.line.4c_prior_year_donee_name")).toBe("County Museum");
    expect(run.value(0, "1.line.4c_prior_year_donee_city_state_zip")).toBe("Ville, TN 37000");
    expect(run.value(0, "1.line.4e_person_with_possession")).toBeUndefined();
  });
});
