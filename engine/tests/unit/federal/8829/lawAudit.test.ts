/*
 * Law audit findings of Form 8829 (docs/law-audit/forms/8829.md).
 */

import { beforeAll, describe, expect, it } from "vitest";
import { loadFromFixtures, type Catalog } from "../../../../src/catalog.js";
import { evaluateForm } from "../../../../src/engine.js";
import type { BusinessFactValue } from "../../../../src/facts/index.js";
import { form8829Figures, homeOfficeActualOpen } from "../../../../src/federal/8829/lines.js";
import { resolveFilingInfo } from "../../../../src/filingInfo.js";
import { getFormSpec } from "../../../../src/registry.js";
import { makeDecisionsView, makeFactsView } from "../../../../src/types.js";
import { catalogPath } from "../../../helpers/formPaths.js";
import { berishaScenario as base } from "../../../scenarios/synthetic/berisha/index.js";

const spec = getFormSpec("form-8829");
let catalog: Catalog;

beforeAll(async () => {
  spec.register?.();
  catalog = await loadFromFixtures([catalogPath(spec)]);
});

/* Form 8829 of the base, with the filing info changed. */
function form8829(change: (info: Record<string, unknown>) => Record<string, unknown>) {
  const filingInfo = resolveFilingInfo({
    facts: base.facts.map(({ key, value, category }) => ({ key, value, category })),
    decisions: base.decisions.map(({ decisionKey, decision }) => ({ decisionKey, decision })),
  });
  const form = evaluateForm(
    spec.formId,
    {
      taxYear: base.taxYear,
      facts: makeFactsView(base.facts),
      decisions: makeDecisionsView(base.decisions),
      filingInfo: change(
        (spec.copies?.select(filingInfo, 0) ?? filingInfo) as unknown as Record<string, unknown>,
      ) as unknown as typeof filingInfo,
    },
    catalog,
  );
  return new Map(
    form.fields.map((each) => [each.fieldId, each.result.ok ? each.result.value : undefined]),
  );
}

describe("8829-F4: the header of a spouse's business on a joint return", () => {
  /*
   * "Name(s) of proprietor(s)" and "Your social security number"
   * (irs-8829-face-2025::sec::face-header::b01): the copy goes with the
   * spouse's Schedule C, so it names the spouse, as Schedule C does.
   */
  it("names the spouse who owns the business", () => {
    const form = form8829((info) => {
      const businesses = info.form8829Businesses as BusinessFactValue[];
      return {
        ...info,
        spouseFirstName: "Mira",
        spouseLastName: "Berisha",
        spouseSSN: "400008829",
        form8829Businesses: businesses.map((each) => ({ ...each, owner: "spouse" })),
      };
    });
    expect(form.get("form-8829.0.header.name")).toBe("Mira Berisha");
    expect(form.get("form-8829.0.header.ssn")).toBe("400-00-8829");
  });
});

describe("8829-F6: a casualty loss in last year's carryover (line 31)", () => {
  /*
   * Line 35 is the casualty part of lines 28 and 33, and "Enter this amount on
   * Form 4684, line 27" (irs-8829-inst-2025::sec::line-35::b01); line 31 is
   * last year's line 44, excess casualty losses and depreciation
   * (::line-31::b01). A renter with $2,000 on line 27 and a $4,000 carryover
   * that is all casualty loss: line 36 is $2,000, not $6,000.
   */
  const renter = {
    homeSquareFeet: 1000,
    businessSquareFeet: 200,
    allGrossIncomeFromHome: true,
    ownsHome: false,
    indirect: { rent: 10000 },
    casualtyAndDepreciationCarryover: 4000,
  };

  it("takes the casualty part of the carryover out of line 36", () => {
    const figures = form8829Figures({ ...renter, casualtyCarryover: 4000 }, 50000);
    expect([figures.line33, figures.line35, figures.line36]).toEqual([4000, 4000, 2000]);
    const depreciationOnly = form8829Figures({ ...renter, casualtyCarryover: 0 }, 50000);
    expect([depreciationOnly.line35, depreciationOnly.line36]).toEqual([undefined, 6000]);
  });

  it("asks for the casualty part while it is not stated", () => {
    expect(homeOfficeActualOpen(renter)).toBe(true);
    expect(homeOfficeActualOpen({ ...renter, casualtyCarryover: 0 })).toBe(false);
  });
});
