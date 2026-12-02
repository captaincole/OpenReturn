/*
 * A made-up taxpayer (README.md): Kerene Ostravel, single, a full-year
 * California resident in Sacramento. Every name, number and address is
 * invented. The facts are the boxes of a W-2, two 1099-Rs and a 1099-SA as the
 * documents would print them, and the answers she states. No document is in
 * docs/: these document types already have readers and generators.
 */

import {
  ARCHER_MSA_KEYS,
  CA_EDUCATION_ABLE_DISTRIBUTION_KEYS,
  makeEarlyDistributionExceptionKey,
  makeHsaDistributionFactKey,
  makeRetirementDistributionFactKey,
  makeW2FactKey,
  type EarlyDistributionExceptionFactValue,
  type HsaDistributionFactValue,
  type RetirementDistributionFactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const KERENE_USER_ID = "kerene-synthetic";
export const KERENE_TAX_YEAR = 2025;

const CREATED_AT = "2026-12-01T00:00:00Z";
const HOME = { line1: "2219 Riverbend Court", city: "Sacramento", state: "CA", zip: "95818" };
const TAXPAYER = { firstName: "Kerene", lastName: "Ostravel", ssn: "400-00-3805" };

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: KERENE_USER_ID,
  taxYear: KERENE_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: KERENE_USER_ID, taxYear: KERENE_TAX_YEAR, suffix, value });

/* Her W-2 from a made-up survey firm. */
const w2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Delta Meridian Surveying Inc",
  employerEin: "12-3805001",
  employerAddress: { line1: "600 Capitol Mall", city: "Sacramento", state: "CA", zip: "95814" },
  employee: { ...TAXPAYER, address: HOME },
  box1: 84000,
  box2: 9800,
  box3: 84000,
  box4: 5208,
  box5: 84000,
  box6: 1218,
  box14: [{ label: "CA SDI", amount: 1008 }],
  box15: "CA",
  box16: 84000,
  box17: 3900,
};

/* A 401(k) of a former employer, cashed out at 44: code 1, no known exception. */
const plan401k: RetirementDistributionFactValue = {
  payerName: "Granite Peak Retirement Services",
  planName: "Foothill Labs 401(k) Plan",
  box1: 10000,
  box2a: 10000,
  box4: 2000,
  box7: "1",
  box7IraSepSimple: false,
  box14: 500,
  box15: "CA",
  box16: 10000,
};

/*
 * Exception 05 for part of the 401(k) payout: unreimbursed medical expenses
 * above 7.5% of AGI (ca-3805p-inst-2025::sec::line-2-early-distributions-not-subject-to-additional-tax::b02).
 */
const medicalException: EarlyDistributionExceptionFactValue = { number: "05", amount: 1800 };

/* A SIMPLE IRA she joined in 2024, paid out within two years: code S (6% in California). */
const simpleIra: RetirementDistributionFactValue = {
  payerName: "Tule Fog Savings Bank",
  box1: 3000,
  box2a: 3000,
  box4: 300,
  box7: "S",
  box7IraSepSimple: true,
};

/* An Archer MSA from an earlier job: $2,500 paid out, $900 of it for medical care. */
const archer: HsaDistributionFactValue = {
  payerName: "Sutter Basin Health Trust",
  box1: 2500,
  box3: "1",
  box5: "Archer MSA",
  owner: "taxpayer",
};

export const KERENE = { ...TAXPAYER, home: HOME };

export const kereneFacts: TaxFactRow[] = [
  idFact("name.first", TAXPAYER.firstName),
  idFact("name.last", TAXPAYER.lastName),
  idFact("ssn", TAXPAYER.ssn),
  idFact("dob", "04/17/1981"),
  idFact("address.street", HOME.line1),
  idFact("address.city", HOME.city),
  idFact("address.state", HOME.state),
  idFact("address.zip", HOME.zip),
  idFact("address.county", "Sacramento"),
  idFact("occupation", "Land surveyor"),
  idFact("phone", "916-555-0138"),
  fact("wages", makeW2FactKey("delta-meridian"), w2, "W-2 from Delta Meridian Surveying."),
  fact(
    "retirement",
    makeRetirementDistributionFactKey("granite-peak", "r1"),
    plan401k,
    "1099-R from Granite Peak Retirement Services.",
  ),
  fact(
    "retirement",
    makeEarlyDistributionExceptionKey("granite-peak", "r1"),
    medicalException,
    "Verbal: $1,800 of the payout went to medical bills above 7.5% of AGI.",
  ),
  fact(
    "retirement",
    makeRetirementDistributionFactKey("tule-fog", "r1"),
    simpleIra,
    "1099-R from Tule Fog Savings Bank.",
  ),
  fact(
    "hsa",
    makeHsaDistributionFactKey("sutter-basin", "sa1"),
    archer,
    "1099-SA from Sutter Basin Health Trust.",
  ),
  fact("hsa", ARCHER_MSA_KEYS.qualifiedMedicalExpenses, 900, "Verbal: receipts for $900."),
  fact("health_coverage", "health_coverage.full_year_mec", true, "Verbal: employer plan all year."),
  fact("use_tax", "use_tax.owed_amount", 0, "Verbal: no out-of-state purchases."),
  fact(
    "education",
    CA_EDUCATION_ABLE_DISTRIBUTION_KEYS.taxpayer,
    false,
    "Verbal: no Coverdell ESA, 529 plan or ABLE account payout in 2025.",
  ),
];
