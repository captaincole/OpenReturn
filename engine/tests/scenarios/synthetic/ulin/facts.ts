/*
 * A made-up taxpayer (README.md): every name and amount is invented. The
 * documents (W-2, 1099-INT, Form 1098, a Schedule K-1 (Form 1041)) are facts as
 * the forms would print them. The Form 6251 adjustments are Ulin's own AMT
 * figures (AMT_ADJUSTMENT_KEYS): no official document reports them.
 */

import {
  AMT_ADJUSTMENT_KEYS,
  MORTGAGE_KEYS,
  NOL_KEYS,
  OTHER_INCOME_KEYS,
  makeInterestFactKey,
  makeK1HoldingFactKey,
  makeTrustK1FactKey,
  makeW2FactKey,
  type AmtWellGroup,
  type InterestFactValue,
  type K1HoldingFactValue,
  type NolCarryoverRow,
  type TrustK1FactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const ULIN_USER_ID = "ulin-synthetic";
export const ULIN_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-29T00:00:00Z";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: ULIN_USER_ID,
  taxYear: ULIN_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

export const ULIN = {
  firstName: "Ulin",
  lastName: "Marrowfield",
  ssn: "400-00-6251",
  street: "2207 Westlake Terrace Apt 5",
  city: "Seattle",
  state: "WA",
  zip: "98109",
};

const address = { line1: ULIN.street, city: ULIN.city, state: ULIN.state, zip: ULIN.zip };

const TRUST_ID = "marrowfield-heritage-trust";

/* W-2 from the engineering firm where Ulin works (made up). */
const w2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Cascade Geoworks Engineering LLC",
  employerEin: "00-0006251",
  employerAddress: { line1: "1400 Eastlake Avenue E", city: "Seattle", state: "WA", zip: "98102" },
  employee: { firstName: ULIN.firstName, lastName: ULIN.lastName, ssn: ULIN.ssn, address },
  box1: 195000,
  box2: 38000,
  box3: 176100,
  box4: 10918.2,
  box5: 195000,
  box6: 2827.5,
};

/* 1099-INT from the brokerage: taxable interest, and tax-exempt bonds of which part are private activity bonds. */
const brokerageInterest: InterestFactValue = {
  payerName: "Elliott Bay Securities LLC",
  payerTin: "00-0062519",
  box1: 3400,
  box8: 9000,
  box9: 6000,
};

/* The trust's K-1: interest, the AMT adjustment (box 12 code A) and exclusion items (code J). */
const trustK1: TrustK1FactValue = {
  form: "1041",
  entityName: "Marrowfield Heritage Trust",
  entityEin: "00-0001041",
  finalK1: false,
  amendedK1: false,
  isEstate: false,
  boxes: [
    { box: "1", amount: 2500 },
    { box: "12", code: "A", amount: 4200 },
    { box: "12", code: "J", amount: 900 },
  ],
};

const trustHolding: K1HoldingFactValue = { owner: "taxpayer" };

/* The rest of a 2016 business loss (made up): pre-2018, so no 80% limit. */
const nolCarryovers: NolCarryoverRow[] = [{ yearOfLoss: 2016, carryoverTo2025: 9000 }];

/* Line 2t: Ulin's interests in drilling programs, AMT amounts (made up). */
const oilGasWells: AmtWellGroup = { excessIdc: 20000, grossIncome: 40000, deductions: 30000 };
const geothermalWells: AmtWellGroup = { excessIdc: 30000, grossIncome: 50000, deductions: 45000 };

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: ULIN_USER_ID, taxYear: ULIN_TAX_YEAR, suffix, value });

const VERBAL = "Verbal, 2026-11-29";
const AMT_RECORDS = `${VERBAL}: from Ulin's AMT records`;

/* The Form 6251 adjustments Ulin states, each with what it is. */
const statedAdjustments: TaxFactRow[] = [
  fact(
    "other",
    AMT_ADJUSTMENT_KEYS.taxRefundsOnLine8z,
    600,
    `${VERBAL}: the 2024 watercraft excise tax refund on Schedule 1 line 8z.`,
  ),
  fact("other", AMT_ADJUSTMENT_KEYS.depletion, 2100, `${AMT_RECORDS} (royalty depletion).`),
  fact("other", AMT_ADJUSTMENT_KEYS.atnolCarryover, 7500, `${AMT_RECORDS} (2016 ATNOL).`),
  fact("other", AMT_ADJUSTMENT_KEYS.dispositionOfProperty, 2800, `${AMT_RECORDS}.`),
  fact("other", AMT_ADJUSTMENT_KEYS.postDepreciation1986, 15400, `${AMT_RECORDS}.`),
  fact("other", AMT_ADJUSTMENT_KEYS.passiveActivities, -1700, `${AMT_RECORDS}.`),
  fact("other", AMT_ADJUSTMENT_KEYS.lossLimitations, 1200, `${AMT_RECORDS}.`),
  fact("other", AMT_ADJUSTMENT_KEYS.circulationCosts, 3300, `${AMT_RECORDS}.`),
  fact("other", AMT_ADJUSTMENT_KEYS.longTermContracts, 16000, `${AMT_RECORDS}.`),
  fact("other", AMT_ADJUSTMENT_KEYS.miningCosts, 2500, `${AMT_RECORDS}.`),
  fact("other", AMT_ADJUSTMENT_KEYS.researchCosts, 4000, `${AMT_RECORDS}.`),
  fact(
    "other",
    AMT_ADJUSTMENT_KEYS.oilGasWells,
    oilGasWells,
    `${AMT_RECORDS} (drilling programs).`,
  ),
  fact(
    "other",
    AMT_ADJUSTMENT_KEYS.geothermalWells,
    geothermalWells,
    `${AMT_RECORDS} (drilling programs).`,
  ),
  fact("other", AMT_ADJUSTMENT_KEYS.independentProducer, true, `${VERBAL}: not a refiner.`),
  fact(
    "other",
    AMT_ADJUSTMENT_KEYS.mortgageInterestNotQualified,
    18000,
    `${VERBAL}: the Form 1098 loan is on the houseboat, a second home.`,
  ),
  fact(
    "other",
    AMT_ADJUSTMENT_KEYS.otherAdjustments,
    1100,
    `${AMT_RECORDS} (related adjustments).`,
  ),
];

export const ulinFacts: TaxFactRow[] = [
  idFact("name.first", ULIN.firstName),
  idFact("name.last", ULIN.lastName),
  idFact("ssn", ULIN.ssn),
  idFact("dob", "09/17/1979"),
  idFact("address.street", ULIN.street),
  idFact("address.city", ULIN.city),
  idFact("address.state", ULIN.state),
  idFact("address.zip", ULIN.zip),
  idFact("occupation", "Geothermal engineer"),
  idFact("phone", "206-555-0162"),
  fact("wages", makeW2FactKey("cascade-geoworks"), w2, "W-2 from Cascade Geoworks Engineering."),
  fact(
    "investment_income",
    makeInterestFactKey("elliott-bay"),
    brokerageInterest,
    "1099-INT from Elliott Bay Securities.",
  ),
  fact(
    "k1",
    makeTrustK1FactKey(TRUST_ID),
    trustK1,
    "Schedule K-1 (Form 1041) from the Marrowfield Heritage Trust.",
  ),
  fact("k1", makeK1HoldingFactKey(TRUST_ID), trustHolding, `${VERBAL}: Ulin's own K-1.`),
  fact(
    "mortgage",
    MORTGAGE_KEYS.interestForm1098,
    18000,
    "Form 1098 from Salmon Bay Marine Credit, box 1; no points in box 6.",
  ),
  fact(
    "mortgage",
    MORTGAGE_KEYS.outstandingPrincipalForm1098,
    380000,
    "Form 1098 from Salmon Bay Marine Credit, box 2.",
  ),
  fact(
    "mortgage",
    MORTGAGE_KEYS.originationDateForm1098,
    "05/12/2020",
    "Form 1098 from Salmon Bay Marine Credit, box 3.",
  ),
  fact("state_local_tax", "state_local_tax.real_estate", 0, `${VERBAL}: none.`),
  fact(
    "state_local_tax",
    "state_local_tax.personal_property",
    1400,
    "Washington watercraft excise tax notice.",
  ),
  fact(
    "state_local_tax",
    "state_local_tax.allocable_to_investment_income",
    0,
    `${VERBAL}: none (Form 8960 line 9b).`,
  ),
  fact("medical", "medical.expenses_total", 0, `${VERBAL}: none worth listing.`),
  fact("charitable", "charitable.cash", 9000, "Food bank giving statement."),
  fact("charitable", "charitable.noncash", 0, `${VERBAL}: none.`),
  fact("charitable", "charitable.carryover", 0, `${VERBAL}: none.`),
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
  fact(
    "other",
    OTHER_INCOME_KEYS.otherItems,
    [{ description: "Refund of 2024 watercraft excise tax", amount: 600 }],
    `${VERBAL}: deducted on the 2024 Schedule A.`,
  ),
  fact("other", NOL_KEYS.carryovers, nolCarryovers, `${VERBAL}: the 2024 carryover statement.`),
  ...statedAdjustments,
];
