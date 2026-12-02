/*
 * A made-up taxpayer (README.md): every name, number and address is invented.
 * Kwamesa closed her produce business in 2024. In 2025 she sold its van,
 * collected on the 2023 installment sale of its orchard parcel, and traded two
 * business properties in like-kind exchanges. California's basis differs on
 * the van (no special allowance), the orchard parcel and one exchanged lot, so
 * Schedule D-1 files and takes FTB 3805E (lines 4 and 15) and Form 8824 with
 * California amounts (lines 5 and 16). Every amount is a stated answer: closing
 * statements, the sale contract and depreciation records have no official form.
 */

import {
  SECTION_1231_KEYS,
  makeBusinessPropertySaleFactKey,
  makeCaLikeKindExchangeFactKey,
  makeInstallmentSaleFactKey,
  makeLikeKindExchangeFactKey,
  makeW2FactKey,
  type BusinessPropertySaleFactValue,
  type CaLikeKindExchangeFactValue,
  type InstallmentSaleFactValue,
  type LikeKindExchangeFactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const KWAMESA_USER_ID = "kwamesa-synthetic";
export const KWAMESA_TAX_YEAR = 2025;

const CREATED_AT = "2026-12-01T00:00:00Z";

export const KWAMESA = {
  firstName: "Kwamesa",
  lastName: "Tallowford",
  ssn: "400-00-0841",
  street: "1418 Mangrove Ave",
  city: "Chico",
  state: "CA",
  zip: "95926",
};

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: KWAMESA_USER_ID,
  taxYear: KWAMESA_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

/* W-2 from a farm cooperative (made up). */
const w2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Butte Valley Growers Cooperative",
  employerEin: "00-0084101",
  employerAddress: { line1: "2600 Esplanade", city: "Chico", state: "CA", zip: "95973" },
  employee: {
    firstName: KWAMESA.firstName,
    lastName: KWAMESA.lastName,
    ssn: KWAMESA.ssn,
    address: { line1: KWAMESA.street, city: KWAMESA.city, state: KWAMESA.state, zip: KWAMESA.zip },
  },
  box1: 68000,
  box2: 7400,
  box3: 68000,
  box4: 4216,
  box5: 68000,
  box6: 986,
  box14: [{ label: "CA SDI", amount: 816 }],
  box15: "CA",
  box16: 68000,
  box17: 2900,
};

/*
 * The van: the federal schedule took the special allowance (all $40,000);
 * California allows none, so its depreciation was $25,000. Sold above cost, so
 * Part III has a section 1231 gain past the recapture.
 */
const van: BusinessPropertySaleFactValue = {
  description: "Refrigerated delivery van",
  kind: "section_1245",
  dateAcquired: "2022-04-01",
  dateSold: "2025-06-10",
  grossSalesPrice: 41000,
  costOrOtherBasis: 40000,
  depreciationAllowed: 40000,
  californiaDepreciationAllowed: 25000,
};

/*
 * The orchard parcel, sold in 2023 on installments, in the 7th year after she
 * acquired it. Section 1252 recapture applies only to farmland sold before the
 * 10th year ("Skip line 27 if you dispose of such farmland during the 10th or
 * later year after you acquired it.", irs-4797-inst-2025::sec::line-27::b01).
 * Its soil and water conservation expenses leave $6,000 of that recapture (60%
 * in the 7th year) to report as payments come in. Its California basis is
 * $10,000 lower (a 2017 exchange whose California deferred gain was larger).
 */
export const orchard: InstallmentSaleFactValue = {
  description: "Orchard parcel, 22 acres, Durham CA",
  propertyCode: 3,
  dateAcquired: "2017-02-01",
  dateSold: "2023-09-15",
  use: "business",
  nonSection1411TradeOrBusiness: false,
  sellingPriceDeterminable: true,
  sellingPrice: 200000,
  costOrOtherBasis: 80000,
  expensesOfSale: 8000,
  recaptureIncome: 0,
  paymentsThisYear: 20000,
  paymentsPriorYears: 50000,
  remainingRecapture: 6000,
  california: { costOrOtherBasis: 70000 },
};

/* Exchange A: a business lot for a lot and cash. California's basis is $12,000 higher. */
export const ridgeLot: LikeKindExchangeFactValue = {
  givenUp: {
    description: "Storage yard lot, 300 Ridge Rd, Oroville CA",
    dateAcquired: "2016-08-01",
    dateTransferred: "2025-04-15",
    use: "business_or_rental",
    adjustedBasis: 100000,
  },
  received: {
    description: "Vacant commercial lot, 44 Cohasset Rd, Chico CA",
    dateIdentified: "2025-05-01",
    dateReceived: "2025-06-20",
    fairMarketValue: 110000,
  },
  cashReceived: 15000,
};

/* Exchange B: a packing shed site whose bins are section 1245 real property. Same basis on both returns. */
export const shedSite: LikeKindExchangeFactValue = {
  givenUp: {
    description: "Packing shed site with fixed bins, 9 Midway, Durham CA",
    dateAcquired: "2014-06-02",
    dateTransferred: "2025-03-18",
    use: "business_or_rental",
    adjustedBasis: 60000,
    recapture: { section1245Depreciation: 18000 },
  },
  received: {
    description: "Light industrial lot with a building, 12 Railroad Ave, Gridley CA",
    dateIdentified: "2025-04-10",
    dateReceived: "2025-07-01",
    fairMarketValue: 260000,
    section1250Value: 180000,
    section1245Value: 50000,
    intangibleValue: 10000,
  },
  cashReceived: 30000,
  exchangeExpenses: 4000,
};

const place = (address: string) => ({
  inCalifornia: true,
  ownershipPercent: 100,
  address,
  state: "CA",
});

const californiaExchange = (
  givenUp: string,
  received: string,
  californiaAdjustedBasis?: number,
): CaLikeKindExchangeFactValue => ({
  givenUp: { ...place(givenUp), priorDeferredExchange: false, californiaAdjustedBasis },
  received: place(received),
  recognizedIn2025: false,
});

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: KWAMESA_USER_ID, taxYear: KWAMESA_TAX_YEAR, suffix, value });

export const kwamesaFacts: TaxFactRow[] = [
  idFact("name.first", KWAMESA.firstName),
  idFact("name.last", KWAMESA.lastName),
  idFact("ssn", KWAMESA.ssn),
  idFact("dob", "03/09/1979"),
  idFact("address.street", KWAMESA.street),
  idFact("address.city", KWAMESA.city),
  idFact("address.state", KWAMESA.state),
  idFact("address.zip", KWAMESA.zip),
  idFact("address.county", "Butte"),
  idFact("occupation", "Orchard manager"),
  idFact("phone", "530-555-0184"),
  fact("wages", makeW2FactKey("butte-valley-growers"), w2, "W-2 from Butte Valley Growers."),
  fact(
    "other",
    makeBusinessPropertySaleFactKey("delivery-van"),
    van,
    "Stated by Kwamesa: bill of sale and her federal and California depreciation schedules.",
  ),
  fact(
    "capital_gains",
    makeInstallmentSaleFactKey("orchard-parcel"),
    orchard,
    "Stated by Kwamesa: the 2023 sale contract, her payment record and her California basis record.",
  ),
  fact(
    "other",
    makeLikeKindExchangeFactKey("ridge-lot"),
    ridgeLot,
    "Stated by Kwamesa: the exchange closing statement and her depreciation records.",
  ),
  fact(
    "other",
    makeCaLikeKindExchangeFactKey("ridge-lot"),
    californiaExchange("300 Ridge Rd, Oroville", "44 Cohasset Rd, Chico", 112000),
    "Stated by Kwamesa: both lots are in California; the California basis is from her 2016 California records.",
  ),
  fact(
    "other",
    makeLikeKindExchangeFactKey("shed-site"),
    shedSite,
    "Stated by Kwamesa: the exchange closing statement and her depreciation records.",
  ),
  fact(
    "other",
    makeCaLikeKindExchangeFactKey("shed-site"),
    californiaExchange("9 Midway, Durham", "12 Railroad Ave, Gridley"),
    "Stated by Kwamesa: both properties are in California; same basis on both returns.",
  ),
  fact(
    "other",
    SECTION_1231_KEYS.nonrecapturedLosses,
    0,
    "Stated by Kwamesa: no net section 1231 loss in 2020 through 2024.",
  ),
  fact("health_coverage", "health_coverage.full_year_mec", true, "Stated by Kwamesa."),
  fact("use_tax", "use_tax.owed_amount", 0, "Stated by Kwamesa: no out-of-state purchases."),
];
