/*
 * A made-up taxpayer (README.md): every name and amount is invented. No input
 * documents: the facts are the boxes as the documents would print them, and
 * the stated answers of Schedule 2 that no document prints.
 */

import {
  ADDITIONAL_TAX_KEYS,
  OTHER_INCOME_KEYS,
  SELF_EMPLOYMENT_TAX_KEYS,
  makeRetirementDistributionFactKey,
  makeW2FactKey,
  type AdditionalTaxAnswers,
  type RetirementDistributionFactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const NESTA_USER_ID = "nesta-integration";
export const NESTA_TAX_YEAR = 2025;

const CREATED_AT = "2026-12-02T00:00:00Z";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: NESTA_USER_ID,
  taxYear: NESTA_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

export const NESTA = {
  firstName: "Nesta",
  lastName: "Corravel",
  ssn: "400-00-6382",
  street: "915 Bluebonnet Ridge",
  city: "Austin",
  state: "TX",
  zip: "78745",
};

const address = { line1: NESTA.street, city: NESTA.city, state: NESTA.state, zip: NESTA.zip };
const employee = { firstName: NESTA.firstName, lastName: NESTA.lastName, ssn: NESTA.ssn, address };

/*
 * Her former employer, after a change in control: box 1 holds her pay, the
 * excess parachute payment ($20,000), the code Z income ($15,000) and the
 * section 457A compensation ($22,000). Code K is the 20% excise tax on the
 * excess parachute payment, withheld; codes M and N are the uncollected social
 * security and Medicare tax on group-term life insurance over $50,000 of a
 * former employee.
 */
const formerEmployer: W2FactValue = {
  owner: "taxpayer",
  employerName: "Halvard Systems Inc.",
  employerEin: "00-0006382",
  employerAddress: { line1: "1200 Congress Ave", city: "Austin", state: "TX", zip: "78701" },
  employee,
  box1: 410000,
  box2: 95000,
  box3: 176100,
  box4: 10918.2,
  box5: 410000,
  box6: 7835,
  box12: [
    { code: "K", amount: 4000 },
    { code: "Z", amount: 15000 },
    { code: "M", amount: 120.4 },
    { code: "N", amount: 28.16 },
  ],
};

/* Her pay as the minister of a congregation: box 1 only (a minister's pay is not social security wages). */
const congregation: W2FactValue = {
  owner: "taxpayer",
  employerName: "Riverside Fellowship Church",
  employerEin: "00-0006383",
  employerAddress: { line1: "48 Mill Creek Rd", city: "Austin", state: "TX", zip: "78748" },
  employee,
  box1: 38000,
  box2: 0,
};

/* The former employer's qualified plan: a normal distribution; $8,000 of it is an excess benefit to a 5% owner. */
const planDistribution: RetirementDistributionFactValue = {
  payerName: "Halvard Systems Retirement Plan",
  payerTin: "00-0006384",
  box1: 60000,
  box2a: 60000,
  box4: 12000,
  box7: "7",
  box7IraSepSimple: false,
};

const additionalTaxes: Required<
  Pick<
    AdditionalTaxAnswers,
    | "residentialLotInterest"
    | "deferredTaxObligations"
    | "fractionalInterestRecapture"
    | "section409AInterest"
    | "section457A"
    | "excessBenefits"
    | "expatriatedStockCompensation"
    | "childcareFacilityRecapture"
    | "otherTaxes"
  >
> = {
  residentialLotInterest: 412.37,
  deferredTaxObligations: [
    {
      description: "Sale of her interest in Pecan Flats Land Partners LP, 2024, installment note",
      unrecognizedGain: 6300000,
      gainKind: "long_term_capital_gain",
      yearOfSaleFaceAmount: 8000000,
    },
  ],
  fractionalInterestRecapture: { amountRecaptured: 40000, interest: 3100 },
  section409AInterest: 1180,
  section457A: { amount: 22000, interest: 950 },
  excessBenefits: 8000,
  expatriatedStockCompensation: 50000,
  childcareFacilityRecapture: 2400,
  otherTaxes: [{ type: "Section 1260(b) interest", amount: 400 }],
};

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: NESTA_USER_ID, taxYear: NESTA_TAX_YEAR, suffix, value });

const stated = (key: string, value: unknown, note: string) =>
  fact("other", key, value, `Verbal, 2026-12-02: ${note}`);

const keys = ADDITIONAL_TAX_KEYS;

export const nestaFacts: TaxFactRow[] = [
  idFact("name.first", NESTA.firstName),
  idFact("name.last", NESTA.lastName),
  idFact("ssn", NESTA.ssn),
  idFact("dob", "03/09/1960"),
  idFact("address.street", NESTA.street),
  idFact("address.city", NESTA.city),
  idFact("address.state", NESTA.state),
  idFact("address.zip", NESTA.zip),
  idFact("occupation", "Minister"),
  idFact("phone", "512-555-0163"),
  fact("wages", makeW2FactKey("halvard"), formerEmployer, "W-2 from Halvard Systems Inc."),
  fact("wages", makeW2FactKey("riverside"), congregation, "W-2 from Riverside Fellowship Church."),
  fact(
    "retirement",
    makeRetirementDistributionFactKey("halvard-plan", "1"),
    planDistribution,
    "1099-R from Halvard Systems Retirement Plan.",
  ),
  fact(
    "self_employment",
    SELF_EMPLOYMENT_TAX_KEYS.form4361Approved,
    true,
    "Verbal, 2026-12-02: the IRS approved her Form 4361 in 2019.",
  ),
  fact(
    "other",
    OTHER_INCOME_KEYS.otherItems,
    [{ description: "Recaptured charitable deduction, fractional interest", amount: 40000 }],
    "Verbal, 2026-12-02: the 2015 deduction for a quarter interest in a painting is recaptured.",
  ),
  stated(
    keys.residentialLotInterest,
    additionalTaxes.residentialLotInterest,
    "453(l)(3) interest.",
  ),
  stated(keys.deferredTaxObligations, additionalTaxes.deferredTaxObligations, "453A note."),
  stated(
    keys.fractionalInterestRecapture,
    additionalTaxes.fractionalInterestRecapture,
    "the museum never received the rest of the painting within 10 years.",
  ),
  stated(keys.section409AInterest, additionalTaxes.section409AInterest, "409A interest."),
  stated(
    keys.section457A,
    additionalTaxes.section457A,
    "deferred pay from the foreign parent's plan.",
  ),
  stated(keys.excessBenefits, additionalTaxes.excessBenefits, "excess benefit as a 5% owner."),
  stated(
    keys.expatriatedStockCompensation,
    additionalTaxes.expatriatedStockCompensation,
    "unvested stock options when Halvard became an expatriated corporation.",
  ),
  stated(
    keys.childcareFacilityRecapture,
    additionalTaxes.childcareFacilityRecapture,
    "her former consulting firm's childcare facility (Form 8882 credit, 2019) stopped operating.",
  ),
  stated(
    keys.otherTaxes,
    additionalTaxes.otherTaxes,
    "interest on a constructive ownership transaction open in earlier years.",
  ),
];
