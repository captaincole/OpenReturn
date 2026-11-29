/*
 * A made-up taxpayer (README.md): every name and amount is invented. No input
 * documents beyond the W-2: the timber answers have no official document, so
 * each is a stated answer, as the taxpayer's forestry records would give it.
 */

import {
  makeBusinessPropertySaleFactKey,
  makeTimberAccountFactKey,
  makeTimberAcquisitionFactKey,
  makeTimberLandAccountFactKey,
  makeTimberSaleFactKey,
  makeTimberStandFactKey,
  makeW2FactKey,
  NO_BUSINESS,
  SECTION_1231_KEYS,
  TIMBER_ADDITIONAL_INFORMATION_KEY,
  type BusinessPropertySaleFactValue,
  type TimberAccountFactValue,
  type TimberAcquisitionFactValue,
  type TimberLandAccountFactValue,
  type TimberSaleFactValue,
  type TimberStandFactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const FAGER_USER_ID = "fager-synthetic";
export const FAGER_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-29T00:00:00Z";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: FAGER_USER_ID,
  taxYear: FAGER_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

export const FAGER = {
  firstName: "Fager",
  lastName: "Thornbury",
  ssn: "400-00-0117",
  street: "6120 Delphi Road SW",
  city: "Olympia",
  state: "WA",
  zip: "98512",
};

const address = { line1: FAGER.street, city: FAGER.city, state: FAGER.state, zip: FAGER.zip };

const w2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Budd Inlet Port Services",
  employerEin: "00-0000117",
  employerAddress: { line1: "915 Marine Drive NE", city: "Olympia", state: "WA", zip: "98501" },
  employee: { firstName: FAGER.firstName, lastName: FAGER.lastName, ssn: FAGER.ssn, address },
  box1: 82000,
  box2: 9800,
  box3: 82000,
  box4: 5084,
  box5: 82000,
  box6: 1189,
};

const HOME_BLOCK = "Home block, Thornbury Tree Farm";

/* Part I: an adjoining tract bought in March; its timber joins the home block. */
const acquisition: TimberAcquisitionFactValue = {
  account: HOME_BLOCK,
  location: "NW 1/4 Sec. 14, T17N, R2W, W.M., Thurston County, WA",
  seller: "Skookum Creek Land Co., 410 Ridge Road, Shelton, WA 98584",
  dateAcquired: "2025-03-14",
  method: "purchase",
  paid: { cash: 150000, interestBearingNotes: 60000, nonInterestBearingNotes: 10000 },
  otherConsideration: 12000,
  otherConsiderationExplanation: [
    "A 2018 farm tractor traded to the seller,",
    "valued at the dealer's written trade-in offer.",
  ],
  legalExpenses: 2400,
  acquisitionExpenses: 3600,
  allocation: {
    forestedLand: { acres: 70, basis: 84000 },
    otherLand: { acres: 8, basis: 6400 },
    improvedLand: { acres: 2, basis: 9600, description: ["Cabin site, well and septic"] },
    merchantableTimber: [
      { unit: "MBF", quantity: 600, basis: 108000, timberAccount: "home-block" },
      { unit: "MBF", quantity: 150, basis: 15000, timberAccount: "home-block" },
    ],
    premerchantableTimber: [{ unit: "Acre", quantity: 25, basis: 5000 }],
    improvements: [
      { description: "Gravel logging road", unit: "Mile", quantity: 1.2, basis: 6000 },
    ],
    mineralRights: { unit: "Acre", quantity: 80, basis: 4000 },
  },
  landAccount: "tree-farm",
};

/* Part II: the home block, which the taxpayer depletes on a block basis. */
const account: TimberAccountFactValue = {
  name: HOME_BLOCK,
  unitOfMeasure: ["MBF, Scribner Decimal C log rule"],
  priorYearEnd: { quantity: 2430, basis: 261000 },
  quantityCorrection: 60,
  growth: { years: 3, quantity: 90 },
  premerchantableTransfers: { quantity: 50, basis: 2500 },
  deferredReforestationTransfers: { quantity: 20, basis: 3000 },
  additionToCapital: 1500,
  quantityLost: 40,
  casualtyFmvDecrease: 6500,
  section631aElection: false,
};

/* Part III: an outright lump-sum sale of standing timber from the home block. */
const sale: TimberSaleFactValue = {
  account: HOME_BLOCK,
  location: "S 1/2 Sec. 11, T17N, R2W, W.M., Thurston County, WA",
  purchaser: "Cascade Plywood and Lumber Co., 88 Mill Street, Tumwater, WA 98501",
  dateOfSale: "2025-08-22",
  received: { cash: 140000, interestBearingNotes: 20000 },
  basis: {
    merchantableTimber: [
      { unit: "MBF", quantity: 300, timberAccount: "home-block" },
      { unit: "MBF", quantity: 100, timberAccount: "home-block" },
    ],
  },
  timberEstimateDetails: [
    "Row 1, Douglas-fir 300 MBF: 12-16 in. DBH 90,",
    "16-24 in. DBH 150, 24 in. and over 60.",
    "Row 2, western hemlock 100 MBF: 12-20 in. DBH.",
    "Scribner Decimal C log rule, 32-foot logs.",
  ],
  directSaleExpenses: 4800,
  section631bOutrightSale: true,
  occasionalSale: false,
};

/* Part IV: two qualified timber properties held for investment. */
const replanting: TimberStandFactValue = {
  standId: "THF-QTP-2025-01",
  heldFor: "investment",
  activities: [
    { kind: "Site preparation, herbicide", acres: 18, expenditures: 2700, reforestation: true },
    { kind: "Planting, Douglas-fir seedlings", acres: 18, expenditures: 5400, reforestation: true },
  ],
  elects194bDeduction: true,
  elects194aAmortization: true,
};

const interplanting: TimberStandFactValue = {
  standId: "THF-QTP-2025-02",
  heldFor: "investment",
  activities: [
    { kind: "Interplanting, western redcedar", acres: 6, expenditures: 1500, reforestation: true },
    { kind: "Precommercial thinning", acres: 22, expenditures: 3300, reforestation: false },
  ],
  elects194bDeduction: true,
  elects194aAmortization: true,
};

/* Part V: the tree farm's land account. */
const landAccount: TimberLandAccountFactValue = {
  name: "Thornbury Tree Farm, Thurston County",
  beginning: { acres: 320, basis: 256000 },
  otherChanges: { acres: -2, basis: -1600 },
};

/* The section 631(b) sale on Form 4797, as the taxpayer states it from the Part III figures. */
const stumpageSale: BusinessPropertySaleFactValue = {
  description: "400 MBF standing timber, home block (sec. 631(b))",
  kind: "land",
  dateAcquired: "2011-06-01",
  dateSold: "2025-08-22",
  grossSalesPrice: 160000,
  costOrOtherBasis: 46000,
  expenseOfSale: 4800,
  businessId: NO_BUSINESS,
};

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: FAGER_USER_ID, taxYear: FAGER_TAX_YEAR, suffix, value });

const VERBAL = "Verbal, 2026-11-29: from the tree farm's timber records";

export const fagerFacts: TaxFactRow[] = [
  idFact("name.first", FAGER.firstName),
  idFact("name.last", FAGER.lastName),
  idFact("ssn", FAGER.ssn),
  idFact("dob", "04/09/1979"),
  idFact("address.street", FAGER.street),
  idFact("address.city", FAGER.city),
  idFact("address.state", FAGER.state),
  idFact("address.zip", FAGER.zip),
  idFact("occupation", "Harbor pilot dispatcher"),
  idFact("phone", "360-555-0117"),
  fact("wages", makeW2FactKey("budd-inlet"), w2, "W-2 from Budd Inlet Port Services."),
  fact(
    "other",
    makeTimberAcquisitionFactKey("skookum-creek"),
    acquisition,
    `${VERBAL} and the closing statement.`,
  ),
  fact("other", makeTimberAccountFactKey("home-block"), account, `${VERBAL} (depletion schedule).`),
  fact(
    "other",
    makeTimberSaleFactKey("cascade-stumpage"),
    sale,
    `${VERBAL} and the timber sale contract.`,
  ),
  fact(
    "other",
    makeTimberStandFactKey("qtp-2025-01"),
    replanting,
    `${VERBAL} (reforestation invoices).`,
  ),
  fact(
    "other",
    makeTimberStandFactKey("qtp-2025-02"),
    interplanting,
    `${VERBAL} (reforestation invoices).`,
  ),
  fact("other", makeTimberLandAccountFactKey("tree-farm"), landAccount, `${VERBAL} (land ledger).`),
  fact(
    "other",
    TIMBER_ADDITIONAL_INFORMATION_KEY,
    [
      "Part II line 3: a January 2025 re-cruise of the home block found 60 MBF more.",
      "Part II line 13: 40 MBF burned in the July 2025 Delphi Road fire.",
      "Part V line 5: 2 acres deeded to Thurston County for a road right-of-way.",
    ],
    VERBAL,
  ),
  fact(
    "other",
    makeBusinessPropertySaleFactKey("cascade-stumpage"),
    stumpageSale,
    "Verbal, 2026-11-29: the timber sale contract and Form T Part III.",
  ),
  fact(
    "other",
    SECTION_1231_KEYS.nonrecapturedLosses,
    0,
    "Verbal, 2026-11-29: no net section 1231 loss in 2020 through 2024.",
  ),
];
