/*
 * Form 8582 line 6 (irs-8582-inst-2025::sec::line-6::b01, ::b02): modified AGI
 * leaves out passive income and loss, but includes net income recharacterized
 * as nonpassive, such as a self-rental's (irs-pub-925-2025::sec::rental-of-property-to::b01).
 */

import { describe, expect, it } from "vitest";
import type { FormAccessor } from "../../../../src/defineForm.js";
import {
  makeAdoptionChildFactKey,
  type AdoptionChildFactValue,
  type RentalFactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import type { Form2555Filer } from "../../../../src/federal/2555/person.js";
import type { Form8582FilingInfo } from "../../../../src/federal/8582/filingInfo.js";
import { modifiedAgi } from "../../../../src/federal/8582/magi.js";
import type { Form8582 } from "../../../../src/federal/8582/types.js";
import type { RentalProperty } from "../../../../src/federal/schedule-e/filingInfo.js";
import { evaluateScenario } from "../../../../src/index.js";
import { arramScenario as arram } from "../../../scenarios/synthetic/arram/index.js";
import { tcbUs009Scenario as scenario } from "../../../scenarios/tcb-us-009/index.js";

const selfRental: RentalFactValue = {
  propertyType: "self_rental",
  address: { street: "2 Elm St", city: "Tampa", state: "FL", zip: "33601" },
  fairRentalDays: 365,
  personalUseDays: 0,
  rentsReceived: 10000,
  activeParticipation: true,
  allInvestmentAtRisk: true,
  priorYearUnallowedLoss: 0,
};

const property = (value: Partial<RentalFactValue>, passive = true): RentalProperty => ({
  factKey: "rental.property.2-elm",
  column: "a",
  value: { ...selfRental, ...value },
  passive,
});

const line6 = (line21: number, rental: RentalProperty) =>
  modifiedAgi(
    {
      "form-1040.line.1z": 120000,
      "schedule-e.0.line.21_income_or_loss_a": line21,
    } as unknown as FormAccessor<Form8582>,
    { rentalProperties: [rental] } as Form8582FilingInfo,
  );

describe("Form 8582 line 6 with a self-rental", () => {
  it("includes a self-rental's net income", () => {
    expect(line6(10000, property({}))).toBe(130000);
  });

  it("leaves out a self-rental's net loss", () => {
    expect(line6(-4000, property({}))).toBe(120000);
  });

  it("leaves out a self-rental's income below its prior-year loss (a net loss)", () => {
    expect(line6(10000, property({ priorYearUnallowedLoss: 12000 }))).toBe(120000);
  });

  it("leaves out a passive rental's income that is not a self-rental", () => {
    expect(line6(10000, property({ propertyType: "single_family" }))).toBe(120000);
  });
});

/*
 * Line 6 lists no foreign earned income or housing exclusion among the items
 * left out (irs-8582-inst-2025::sec::line-6::b01), so Form 2555 line 45 stays
 * subtracted through Schedule 1 line 9.
 */
describe("Form 8582 line 6 with Form 2555", () => {
  const filer = {
    key: "foreign_earned_income.taxpayer",
    owner: "taxpayer",
    answers: {},
    usBusinessIncome: [],
    days: 365,
    exclusion: {
      line27: 130000,
      claimsHousing: false,
      line43: 130000,
      relatedDeductions: 0,
      selfEmployment: "none",
    },
  } as unknown as Form2555Filer;

  it("keeps the excluded wages out: $10,000 of interest is the whole line", () => {
    const magi = modifiedAgi(
      {
        "form-1040.line.1z": 130000,
        "form-1040.line.2b": 10000,
        "schedule-1.0.line.9": -130000,
      } as unknown as FormAccessor<Form8582>,
      {
        filingStatus: "single",
        mustFile: { "form-2555": { ok: true, value: true } },
        form2555Filers: [filer],
      } as unknown as Form8582FilingInfo,
    );
    expect(magi).toBe(10000);
  });
});

/* tcb-us-009 as a single filer with $120,000 of wages: a $25,000 allowance applies. */
describe("Form 8582 Part II with a self-rental's income", () => {
  const facts: TaxFactRow[] = scenario.facts.map((fact) =>
    fact.category === "wages"
      ? { ...fact, value: { ...(fact.value as W2FactValue), box1: 120000 } }
      : fact,
  );
  const decisions = scenario.decisions.map((decision) =>
    decision.decisionKey === "decisions.scope.filing_status"
      ? { ...decision, decision: "single" }
      : decision,
  );
  const form = evaluateScenario({
    filing: { id: "form-8582-magi-test", taxYear: scenario.taxYear },
    facts,
    decisions,
    authEmail: null,
  }).forms.get("form-8582");
  const value = (fieldId: string) => {
    const field = form?.fields.find((each) => each.fieldId === `form-8582.0.${fieldId}`);
    return field?.result.ok ? field.result.value : undefined;
  };

  it("counts the income in line 6 and allows the loss from it", () => {
    expect(
      [
        "line.6_modified_agi",
        "line.7_line5_minus_line6",
        "line.9_special_allowance",
        "line.11_total_losses_allowed",
      ].map(value),
    ).toEqual([132100, 17900, 8950, 10950]);
  });
});

describe("Form 8582 line 6 and Form 8815", () => {
  /*
   * "adjusted gross income shall be determined without regard to— ... (ii) the
   * amounts excludable from gross income under sections 85(c), 135, and 137"
   * (usc-26-2025::sec::s469::i-3-E): the educator expenses before Schedule 1
   * line 11 subtracts Form 8815 line 14.
   */
  it("subtracts the educator expenses before the savings bond exclusion, not line 11", () => {
    const magi = modifiedAgi(
      {
        "form-1040.line.1z": 120000,
        "schedule-1.1.line.11": 100,
      } as unknown as FormAccessor<Form8582>,
      { rentalProperties: [], educatorExpenses: 300 } as Form8582FilingInfo,
    );
    expect(magi).toBe(120000 - 300);
  });
});

/*
 * Law audit 8582-F5: line 6 does not take into account "the exclusion of
 * amounts received under an employer's adoption assistance program"
 * (irs-8582-inst-2025::sec::line-6::b01; usc-26-2025::sec::s469::i-3-E): every
 * W-2 box 12 code T benefit counts, and line 1f (Form 8839 line 31) is not read.
 */
describe("8582-F5: line 6 with employer adoption benefits", () => {
  const rental = property({ propertyType: "single_family" });
  const fields = {
    "form-1040.line.1a": 120000,
    "form-1040.line.1f": 1000,
    "form-1040.line.1z": 121000,
    "schedule-e.0.line.21_income_or_loss_a": -8000,
  } as unknown as FormAccessor<Form8582>;

  it("adds all $5,000 of code T benefits to the wages without line 1f", () => {
    const info = {
      rentalProperties: [rental],
      adoptionBenefits: 5000,
      mustFile: { "form-8839": { ok: true, value: true } },
    } as unknown as Form8582FilingInfo;
    expect(modifiedAgi(fields, info)).toBe(125000);
  });

  it("figures line 6 on arram's return: wages plus the benefits", () => {
    const scenario = arram;
    const w2 = scenario.facts.find((fact) => fact.category === "wages")!;
    const value = w2.value as W2FactValue;
    const withBenefits: TaxFactRow = {
      ...w2,
      value: { ...value, box12: [...(value.box12 ?? []), { code: "T", amount: 5000 }] },
    };
    const run = (facts: TaxFactRow[]) =>
      evaluateScenario({
        filing: { id: "8582-adoption", taxYear: scenario.taxYear },
        facts,
        decisions: scenario.decisions,
        authEmail: null,
      }).forms.get("form-8582");
    const line6 = (facts: TaxFactRow[]) =>
      run(facts)?.fields.find((field) => field.fieldId === "form-8582.0.line.6_modified_agi")
        ?.result;
    const child: TaxFactRow = {
      ...w2,
      category: "dependents",
      key: makeAdoptionChildFactKey("kit"),
      value: {
        firstName: "Kit",
        lastName: "Rowan",
        birthYear: 2022,
        tin: "400-00-8841",
        finalYear: 2025,
        expensesPaid2025: 5000,
        employerBenefits2025: 5000,
      } satisfies AdoptionChildFactValue,
    };
    const before = line6(scenario.facts);
    const after = line6([
      ...scenario.facts.map((fact) => (fact === w2 ? withBenefits : fact)),
      child,
    ]);
    expect(before).toMatchObject({ ok: true });
    expect(after).toMatchObject({ ok: true });
    if (before?.ok && after?.ok) expect(after.value).toBe((before.value as number) + 5000);
  });
});

/*
 * A Form 4835 farm rental a real estate professional materially participated
 * in is not passive (irs-4835-inst-2025::sec::line-34::b01). Line 6 combines
 * the amounts of AGI except "any rental real estate loss allowed to real
 * estate professionals" (irs-8582-inst-2025::sec::line-6::b01): its income
 * counts, its loss does not. A passive one's amounts stay out.
 */
describe("Form 8582 line 6 with a Form 4835 farm rental", () => {
  const withFarm = (net: number | undefined, nonpassive: boolean | undefined) =>
    modifiedAgi(
      {
        "form-1040.line.1z": 120000,
        "schedule-e.1.line.40_net_farm_rental_income": net,
      } as unknown as FormAccessor<Form8582>,
      { farmRentals: [{ factKey: "farm_rental.north", net, nonpassive }] } as Form8582FilingInfo,
    );

  it("counts a real estate professional's farm rental income", () => {
    expect(withFarm(8000, true)).toBe(128000);
  });

  it("leaves out a real estate professional's farm rental loss", () => {
    expect(withFarm(-5000, true)).toBe(120000);
  });

  it("leaves out a passive farm rental", () => {
    expect(withFarm(8000, false)).toBe(120000);
  });

  it("waits while the farm rental's net or its passive answer waits", () => {
    expect(withFarm(undefined, true)).toBeUndefined();
    expect(withFarm(8000, undefined)).toBeUndefined();
  });
});
