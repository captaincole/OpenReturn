/*
 * Made-up taxpayer (README.md): a single full-year California resident in
 * Nevada City who gave 40 acres of oak woodland to a local open space
 * district. The Wildlife Conservation Board approved the gift, so she claims
 * the natural heritage preservation credit (FTB 3503). She also has a credit
 * a partnership passed through and a carryover from 2024. Every name, number
 * and address is invented. The WCB certificate and the K-1 are not in the
 * engine: their entries are her answers, and the K-1 income is left out, so
 * this scenario tests the credit alone.
 */

import {
  CA_MISC_DEDUCTION_KEYS,
  CA_NATURAL_HERITAGE_KEYS,
  MORTGAGE_KEYS,
  makeCaNaturalHeritageContributionFactKey,
  makeCaNaturalHeritagePassThroughFactKey,
  makeNoncashGiftFactKey,
  makeW2FactKey,
  type CaNaturalHeritageContributionFactValue,
  type CaNaturalHeritagePassThroughFactValue,
  type NoncashGiftFactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const KARI_USER_ID = "kari-synthetic";
export const KARI_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-28T00:00:00Z";
const HOME = { line1: "412 Coyote Street", city: "Nevada City", state: "CA", zip: "95959" };
const TAXPAYER = { firstName: "Kari", lastName: "Ashwell", ssn: "400-00-3503" };

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: KARI_USER_ID,
  taxYear: KARI_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: KARI_USER_ID, taxYear: KARI_TAX_YEAR, suffix, value });

/* One W-2 from a Grass Valley employer. */
const w2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Sierra Foothill Instruments Inc",
  employerEin: "12-3503503",
  employerAddress: {
    line1: "150 Idaho Maryland Road",
    city: "Grass Valley",
    state: "CA",
    zip: "95945",
  },
  employee: { ...TAXPAYER, address: HOME },
  box1: 320000,
  box2: 62000,
  box3: 176100,
  box4: 10918.2,
  box5: 320000,
  box6: 5720,
  box14: [{ label: "CA SDI", amount: 3840 }],
  box15: "CA",
  box16: 320000,
  box17: 25500,
};

const GIFT_KEY = makeNoncashGiftFactKey("deer-creek-parcel");

/*
 * The land on her federal Schedule A (Form 8283 Section B: real property over
 * $5,000, appraised). The credit she expects, 55% of $150,000, is above 15% of
 * the value, so it reduces the federal deduction (Pub. 526).
 */
const parcel: NoncashGiftFactValue = {
  donee: {
    name: "Deer Creek Open Space District",
    street: "88 Broad Street",
    city: "Nevada City",
    state: "CA",
    zip: "95959",
  },
  propertyType: "real_estate",
  description: "40 acres of oak woodland on Deer Creek, fee title",
  contributionDate: "08/19/2025",
  dateAcquired: "06/14/2012",
  howAcquired: "Purchase",
  costBasis: 60000,
  fairMarketValue: 150000,
  valuationMethod: "Appraisal",
  stateTaxCredit: 82500,
  /* Bare land, never depreciated: no ordinary income from depreciation. */
  depreciationRecapture: 0,
  /* Form 8283 Section B: the appraisal, the appraiser and the district's signed Part V. */
  physicalCondition: "Undeveloped oak woodland, good condition, no structures",
  appraiser: {
    name: "Teodora Vance",
    title: "Certified General Real Estate Appraiser",
    street: "214 Commercial Street, Suite 3",
    city: "Grass Valley",
    state: "CA",
    zip: "95945",
    identifyingNumber: "00-0003503",
  },
  doneeAcknowledgment: {
    ein: "00-0008283",
    dateReceived: "08/19/2025",
    signerTitle: "General Manager",
  },
  unrelatedUse: false,
};

/* Part I, from the WCB certificate. */
const contribution: CaNaturalHeritageContributionFactValue = {
  donorName: "Kari Ashwell",
  propertyType: "Fee title, 40 acres of oak woodland",
  acceptedDate: "08/19/2025",
  fairMarketValue: 150000,
  projectName: "Deer Creek Oak Woodland",
  wcbId: "WCB-2025-0417",
  federalGiftFactKey: GIFT_KEY,
};

/* Line 3: a partnership she invests in gave a conservation easement in 2025. */
const passThrough: CaNaturalHeritagePassThroughFactValue = {
  entityName: "Bear River Ranch Partners LP",
  entityId: "202010415503",
  credit: 4400.55,
};

export const kariFacts: TaxFactRow[] = [
  idFact("name.first", TAXPAYER.firstName),
  idFact("name.last", TAXPAYER.lastName),
  idFact("ssn", TAXPAYER.ssn),
  idFact("dob", "03/02/1979"),
  idFact("address.street", HOME.line1),
  idFact("address.city", HOME.city),
  idFact("address.state", HOME.state),
  idFact("address.zip", HOME.zip),
  idFact("address.county", "Nevada"),
  idFact("occupation", "Hydrologist"),
  idFact("phone", "530-555-0135"),
  fact("wages", makeW2FactKey("sierra-foothill"), w2, "W-2 from Sierra Foothill Instruments Inc."),
  fact(
    "mortgage",
    MORTGAGE_KEYS.interestForm1098,
    16800,
    "Form 1098 from Gold Country Bank, box 1; no points in box 6.",
  ),
  fact(
    "mortgage",
    MORTGAGE_KEYS.outstandingPrincipalForm1098,
    540000,
    "Form 1098 from Gold Country Bank, box 2.",
  ),
  fact(
    "mortgage",
    MORTGAGE_KEYS.originationDateForm1098,
    "04/11/2018",
    "Form 1098 from Gold Country Bank, box 3.",
  ),
  fact("state_local_tax", "state_local_tax.real_estate", 8600, "Nevada County tax bill."),
  fact("state_local_tax", "state_local_tax.personal_property", 0, "Verbal: none."),
  fact("medical", "medical.expenses_total", 0, "Verbal: none worth listing."),
  fact("charitable", "charitable.cash", 3000, "Watershed council giving statement."),
  fact("charitable", GIFT_KEY, parcel, "Appraisal and the district's acknowledgment letter."),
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
    "charitable",
    makeCaNaturalHeritageContributionFactKey("deer-creek"),
    contribution,
    "Wildlife Conservation Board certificate for the Deer Creek Oak Woodland project.",
  ),
  fact(
    "state_local_tax",
    makeCaNaturalHeritagePassThroughFactKey("bear-river"),
    passThrough,
    "Schedule K-1 (565) from Bear River Ranch Partners LP, credits line and its statement.",
  ),
  fact(
    "other",
    CA_NATURAL_HERITAGE_KEYS.carryover,
    6250,
    "Verbal, from her 2024 FTB 3503 line 8 (a 2023 easement gift).",
  ),
];
