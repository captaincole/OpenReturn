/*
 * Made-up taxpayer (README.md): a single full-year California resident in San
 * Diego who gave $20,000 to the College Access Tax Credit Fund, holds a share
 * of an S corporation that gave too, carries a College Access credit from
 * 2024, worked some weeks in Colorado and owns part of an LLC that paid the
 * PTE elective tax. Every name, number and address is invented. The CEFA
 * certificate, the K-1s and the Colorado return are not in the engine: their
 * amounts are her answers, and the K-1 income is left out, so this scenario
 * tests the credits and the gift.
 */

import {
  CA_COLLEGE_ACCESS_KEYS,
  CA_MISC_DEDUCTION_KEYS,
  CA_PTE_CREDIT_CARRYOVER_KEY,
  MORTGAGE_KEYS,
  makeCaCollegeAccessPassThroughFactKey,
  makeCaPteElectiveCreditFactKey,
  makeOtherStateTaxFactKey,
  makeW2FactKey,
  type CaCollegeAccessCertificateFactValue,
  type CaCollegeAccessPassThroughFactValue,
  type CaPteElectiveCreditFactValue,
  type OtherStateTaxFactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const NARG_USER_ID = "narg-synthetic";
export const NARG_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-28T00:00:00Z";
const HOME = { line1: "4471 Tierrasanta Ridge Road", city: "San Diego", state: "CA", zip: "92124" };
const TAXPAYER = { firstName: "Narg", lastName: "Holloway", ssn: "400-00-3592" };

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: NARG_USER_ID,
  taxYear: NARG_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: NARG_USER_ID, taxYear: NARG_TAX_YEAR, suffix, value });

/* One W-2 from a San Diego employer; her weeks on a Denver project are part of box 1. */
const w2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Mesa Harbor Instruments Inc",
  employerEin: "12-3803592",
  employerAddress: {
    line1: "9200 Scripps Ranch Blvd",
    city: "San Diego",
    state: "CA",
    zip: "92131",
  },
  employee: { ...TAXPAYER, address: HOME },
  box1: 280000,
  box2: 56000,
  box3: 176100,
  box4: 10918.2,
  box5: 280000,
  box6: 4960,
  box14: [{ label: "CA SDI", amount: 3360 }],
  box15: "CA",
  box16: 280000,
  box17: 22400,
};

/* Her Colorado nonresident return (DR 0104 with DR 0104PN) for the weeks worked in Denver. */
const colorado: OtherStateTaxFactValue = {
  state: "CO",
  items: [
    {
      description: "Wages, Denver project",
      californiaAmount: 30000,
      otherStateAmount: 30000,
    },
  ],
  taxPaid: 1320,
  otherStateAdjustedGrossIncome: 30000,
};

/* Lines 1a and 1b: the CEFA certificate for her $20,000 contribution, a credit of 50%. */
const certificate: CaCollegeAccessCertificateFactValue = {
  credit: 10000,
  certificateNumber: "CATC-25-04417",
};

/* Line 2: the S corporation gave to the fund too and passed her share of its credit through. */
const passThrough: CaCollegeAccessPassThroughFactValue = {
  entityName: "Point Loma Coatings, Inc.",
  entityIdType: "ca_corporation_number",
  entityId: "4783592",
  credit: 1500,
};

const pteCredit: CaPteElectiveCreditFactValue = {
  entityName: "Otay Mesa Storage LLC",
  entityId: "202210813592",
  credit: 3000,
};

export const nargFacts: TaxFactRow[] = [
  idFact("name.first", TAXPAYER.firstName),
  idFact("name.last", TAXPAYER.lastName),
  idFact("ssn", TAXPAYER.ssn),
  idFact("dob", "03/09/1979"),
  idFact("address.street", HOME.line1),
  idFact("address.city", HOME.city),
  idFact("address.state", HOME.state),
  idFact("address.zip", HOME.zip),
  idFact("address.county", "San Diego"),
  idFact("occupation", "Optical engineer"),
  idFact("phone", "619-555-0135"),
  fact("wages", makeW2FactKey("mesa-harbor"), w2, "W-2 from Mesa Harbor Instruments Inc."),
  fact(
    "mortgage",
    MORTGAGE_KEYS.interestForm1098,
    16000,
    "Form 1098 from Cabrillo Savings Bank, box 1; no points in box 6.",
  ),
  fact(
    "mortgage",
    MORTGAGE_KEYS.outstandingPrincipalForm1098,
    540000,
    "Form 1098 from Cabrillo Savings Bank, box 2.",
  ),
  fact(
    "mortgage",
    MORTGAGE_KEYS.originationDateForm1098,
    "07/18/2020",
    "Form 1098 from Cabrillo Savings Bank, box 3.",
  ),
  fact("state_local_tax", "state_local_tax.real_estate", 7000, "San Diego County tax bill."),
  fact("state_local_tax", "state_local_tax.personal_property", 0, "Verbal: none."),
  fact("medical", "medical.expenses_total", 0, "Verbal: none worth listing."),
  fact(
    "charitable",
    "charitable.cash",
    13000,
    "Verbal: $3,000 to a food bank, and the $20,000 College Access gift less its $10,000 credit (Publication 526).",
  ),
  fact("charitable", "charitable.noncash", 0, "Verbal: none."),
  fact("charitable", "charitable.carryover", 0, "Verbal: none."),
  fact(
    "state_local_tax",
    "state_local_tax.estimated_payments",
    0,
    "Verbal: no state or local estimated tax paid in 2025.",
  ),
  fact(
    "state_local_tax",
    "state_local_tax.prior_year_balance_paid",
    0,
    "Verbal: no earlier year's state or local tax paid in 2025.",
  ),
  fact(
    "charitable",
    "charitable.all_to_fifty_percent_organizations",
    true,
    "Verbal: every gift went to a public charity, church or government unit.",
  ),
  fact("other", CA_MISC_DEDUCTION_KEYS.investmentFees, 0, "Verbal: no investment fees."),
  fact("health_coverage", "health_coverage.full_year_mec", true, "Verbal: employer plan all year."),
  fact("other", "use_tax.owed_amount", 0, "Verbal: no out-of-state purchases."),
  fact(
    "state_local_tax",
    makeOtherStateTaxFactKey("co"),
    colorado,
    "Verbal, from her 2025 Colorado DR 0104 and DR 0104PN.",
  ),
  fact(
    "state_local_tax",
    CA_COLLEGE_ACCESS_KEYS.certificate,
    certificate,
    "CEFA credit certificate for her 2025 contribution to the College Access Tax Credit Fund.",
  ),
  fact(
    "state_local_tax",
    makeCaCollegeAccessPassThroughFactKey("point-loma"),
    passThrough,
    "Schedule K-1 (100S) from Point Loma Coatings, Inc., credits line and its statement.",
  ),
  fact("other", CA_COLLEGE_ACCESS_KEYS.carryover, 2500, "Verbal, from her 2024 FTB 3592 line 7."),
  fact(
    "charitable",
    CA_COLLEGE_ACCESS_KEYS.federalCashGiftDeducted,
    10000,
    "Verbal: the College Access part of her cash gifts on Schedule A line 11.",
  ),
  fact(
    "state_local_tax",
    makeCaPteElectiveCreditFactKey("otay-mesa"),
    pteCredit,
    "Schedule K-1 (568) from Otay Mesa Storage LLC, other credits line and its statement.",
  ),
  fact("other", CA_PTE_CREDIT_CARRYOVER_KEY, 0, "Verbal: no FTB 3804-CR carryover from 2024."),
];
