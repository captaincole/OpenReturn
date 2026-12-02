/*
 * Gabrelle Tamberlin, a made-up single filer in Austin, Texas (README.md).
 * Every name, number and amount here is invented; no document or return
 * stands behind it.
 */

import {
  HSA_COVERAGE_KEYS,
  makeEarlyDistributionExceptionKey,
  makeRetirementDistributionFactKey,
  makeRothIraFactKey,
  makeTaxFavoredAccountsFactKey,
  makeTraditionalIraFactKey,
  makeW2FactKey,
  type RetirementDistributionFactValue,
  type RothIraFactValue,
  type TaxFavoredAccountsFactValue,
  type TraditionalIraFactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const GABRELLE_USER_ID = "gabrelle-integration";
export const GABRELLE_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-29T00:00:00Z";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: GABRELLE_USER_ID,
  taxYear: GABRELLE_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

const GABRELLE = {
  firstName: "Gabrelle",
  lastName: "Tamberlin",
  ssn: "900-55-5329",
  street: "2210 Mesquite Bend Dr",
  city: "Austin",
  state: "TX",
  zip: "78704",
};
const address = {
  line1: GABRELLE.street,
  city: GABRELLE.city,
  state: GABRELLE.state,
  zip: GABRELLE.zip,
};

/* No retirement plan at work (box 13 clear), so the whole IRA deduction is allowed. Texas has no income tax. */
const lanternW2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Lantern Bay Design Co.",
  employerEin: "00-0005329",
  employerAddress: { line1: "900 Congress Ave", city: "Austin", state: "TX", zip: "78701" },
  employee: {
    firstName: GABRELLE.firstName,
    lastName: GABRELLE.lastName,
    ssn: GABRELLE.ssn,
    address,
  },
  box1: 180000,
  box2: 32000,
  box3: 176100,
  box4: 10918.2,
  box5: 180000,
  box6: 2610,
  box13: { retirementPlan: false },
};

/* An early traditional IRA distribution (code 1) that paid tuition: exception 08 covers $500 of it. */
export const BLUEBONNET_PAYER = "bluebonnet-ira";
const earlyIra: RetirementDistributionFactValue = {
  payerName: "Bluebonnet Brokerage IRA Custodian",
  payerTin: "00-0005340",
  owner: "taxpayer",
  box1: 2000,
  box2a: 2000,
  box4: 200,
  box7: "1",
  box7IraSepSimple: true,
};

/* The 2025 distributions from an IRA inherited from her father (code 4): $200 and $1,000 of the required amounts. */
export const LIVE_OAK_PAYER = "live-oak-inherited-ira";
const inheritedIra: RetirementDistributionFactValue = {
  payerName: "Live Oak Trust Company",
  payerTin: "00-0005341",
  owner: "taxpayer",
  box1: 1200,
  box2a: 1200,
  box4: 120,
  box7: "4",
  box7IraSepSimple: true,
};

/* A Roth IRA distribution that is not qualified (code J), within her $10,000 of regular contributions. */
export const PECAN_PAYER = "pecan-street-roth";
const rothDistribution: RetirementDistributionFactValue = {
  payerName: "Pecan Street Investments",
  payerTin: "00-0005342",
  owner: "taxpayer",
  box1: 600,
  box2a: 0,
  box2b: { taxableAmountNotDetermined: true },
  box7: "J",
  box7IraSepSimple: true,
};

const traditionalIra: TraditionalIraFactValue = { contributions: 1500, rolledOver: 0 };
const rothIra: RothIraFactValue = { contributionBasis: 10000, conversionAndRolloverBasis: 0 };

/* Form 5329 Parts III–IX: the 2024 Form 5329 lines, the year-end values, the stated contributions and the RMDs. */
const accounts: TaxFavoredAccountsFactValue = {
  traditionalIraPriorExcess: 8000,
  traditionalIraPriorExcessReturned: 0,
  traditionalIraYearEndValue: 30000,
  rothIraContributions: 2000,
  rothIraPriorExcess: 1500,
  rothIraYearEndValue: 12000,
  coverdellPriorExcess: 500,
  coverdellContributions: 0,
  coverdellContributorsMaximum: 0,
  coverdellDistributions: 200,
  coverdellYearEndValue: 2600,
  archerMsaPriorExcess: 400,
  archerMsaYearEndValue: 3000,
  hsaPriorExcess: 300,
  hsaYearEndValue: 9000,
  ableContributions: 21000,
  ableEmployedBeneficiaryAmount: 0,
  ableYearEndValue: 25000,
  minimumRequiredCorrected: 1200,
  distributedCorrected: 200,
  minimumRequiredOther: 3000,
  distributedOther: 1000,
  waivedOther: 500,
  waiverExplanation:
    "The custodian's notice of the inherited IRA's required amount arrived after December 31, 2025; $500 of the shortfall was paid out in January 2026 and the rest follows by April.",
};

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: GABRELLE_USER_ID, taxYear: GABRELLE_TAX_YEAR, suffix, value });

export const gabrelleFacts: TaxFactRow[] = [
  idFact("name.first", GABRELLE.firstName),
  idFact("name.last", GABRELLE.lastName),
  idFact("ssn", GABRELLE.ssn),
  idFact("dob", "03/09/1985"),
  idFact("address.street", GABRELLE.street),
  idFact("address.city", GABRELLE.city),
  idFact("address.state", GABRELLE.state),
  idFact("address.zip", GABRELLE.zip),
  idFact("occupation", "Product designer"),
  idFact("phone", "512-555-0129"),
  fact("wages", makeW2FactKey("lantern-bay"), lanternW2, "W-2 from Lantern Bay Design Co."),
  fact(
    "retirement",
    makeRetirementDistributionFactKey(BLUEBONNET_PAYER, "r-1"),
    earlyIra,
    "1099-R from Bluebonnet Brokerage (traditional IRA).",
  ),
  fact(
    "retirement",
    makeEarlyDistributionExceptionKey(BLUEBONNET_PAYER, "r-1"),
    { number: "08", amount: 500 },
    "Verbal: $500 of the IRA distribution paid her 2025 graduate tuition (exception 08).",
  ),
  fact(
    "retirement",
    makeRetirementDistributionFactKey(LIVE_OAK_PAYER, "r-1"),
    inheritedIra,
    "1099-R from Live Oak Trust Company (inherited IRA).",
  ),
  fact(
    "retirement",
    makeRetirementDistributionFactKey(PECAN_PAYER, "r-1"),
    rothDistribution,
    "1099-R from Pecan Street Investments (Roth IRA).",
  ),
  fact(
    "retirement",
    makeTraditionalIraFactKey("taxpayer"),
    traditionalIra,
    "Verbal: $1,500 contributed to her traditional IRA for 2025; nothing rolled over.",
  ),
  fact(
    "retirement",
    makeRothIraFactKey("taxpayer"),
    rothIra,
    "Verbal, from her records: $10,000 of regular Roth IRA contributions before 2025, no conversions.",
  ),
  fact("hsa", HSA_COVERAGE_KEYS.coverageType, "self-only", "Verbal: self-only HDHP all of 2025."),
  fact("hsa", HSA_COVERAGE_KEYS.coverageMonths, 12, "Verbal: covered all 12 months."),
  fact("hsa", HSA_COVERAGE_KEYS.ownContributions, 5000, "Verbal: $5,000 put in her HSA for 2025."),
  fact(
    "retirement",
    makeTaxFavoredAccountsFactKey("taxpayer"),
    accounts,
    "Verbal, from her 2024 Form 5329, the December 31 statements and the inherited IRA notice.",
  ),
];
