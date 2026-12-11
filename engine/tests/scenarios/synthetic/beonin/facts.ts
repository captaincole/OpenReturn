/*
 * A made-up taxpayer (README.md): every name, number and amount is invented.
 * Beonin Talvaren, single, Austin, Texas, gave seven noncash gifts in 2025:
 * four on Form 8283 Section A and three paintings to one museum on Section B.
 * The car's Form 1098-C is in docs/ (generate-docs.ts); the other answers are hers.
 */

import {
  attachmentFactKey,
  makeNoncashGiftFactKey,
  makeW2FactKey,
  MORTGAGE_KEYS,
  type NoncashGiftAppraiser,
  type NoncashGiftDonee,
  type NoncashGiftDoneeAcknowledgment,
  type NoncashGiftFactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const BEONIN_USER_ID = "beonin-integration";
export const BEONIN_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-29T00:00:00Z";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: BEONIN_USER_ID,
  taxYear: BEONIN_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

export const BEONIN = {
  firstName: "Beonin",
  lastName: "Talvaren",
  ssn: "400-00-8283",
  street: "1902 Barton Hills Drive",
  city: "Austin",
  state: "TX",
  zip: "78704",
};

const HOME = { line1: BEONIN.street, city: BEONIN.city, state: BEONIN.state, zip: BEONIN.zip };

// W-2 from Colorado River Design Group (made up).
const w2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Colorado River Design Group LLP",
  employerEin: "00-0002830",
  employerAddress: { line1: "600 Congress Avenue", city: "Austin", state: "TX", zip: "78701" },
  employee: {
    firstName: BEONIN.firstName,
    lastName: BEONIN.lastName,
    ssn: BEONIN.ssn,
    address: HOME,
  },
  box1: 186000,
  box2: 31500,
  box3: 176100,
  box4: 10918.2,
  box5: 186000,
  box6: 2697,
};

/* Section A row A: the car. Form 1098-C (docs/) gives the gross proceeds and box 4a. */
export const CAR: NoncashGiftFactValue = {
  donee: {
    name: "Hill Country Wheels for Charity",
    street: "4410 Burnet Road",
    city: "Austin",
    state: "TX",
    zip: "78756",
  },
  propertyType: "vehicle",
  description: "2014 Subaru Outback, fair condition, 141,300 miles",
  contributionDate: "03/08/2025",
  dateAcquired: "09/20/2014",
  howAcquired: "Purchase",
  costBasis: 27900,
  fairMarketValue: 4800,
  valuationMethod: "Used vehicle pricing guide",
  vehicle: {
    vin: "4S4BRBCC0E0028301",
    acknowledgmentAttached: true,
    grossProceeds: 3100,
    fmvException: false,
  },
};

/* Section A row B: six bags of clothing and kitchenware, in good used condition. */
const clothing: NoncashGiftFactValue = {
  donee: {
    name: "Eastside Thrift Ministries",
    street: "1115 East Cesar Chavez Street",
    city: "Austin",
    state: "TX",
    zip: "78702",
  },
  propertyType: "clothing_household",
  description: "Clothing and kitchenware, 6 bags, good used condition",
  contributionDate: "05/17/2025",
  dateAcquired: "Various",
  howAcquired: "Purchase",
  costBasis: 3200,
  fairMarketValue: 900,
  valuationMethod: "Thrift shop value",
  goodUsedCondition: true,
};

/* Section A row C: listed stock held since 2019; column (g) stays blank. */
const stock: NoncashGiftFactValue = {
  donee: {
    name: "Travis County Food Alliance",
    street: "8201 South Congress Avenue",
    city: "Austin",
    state: "TX",
    zip: "78745",
  },
  propertyType: "publicly_traded_security",
  description: "120 shares Pecan Valley Instruments Inc. common stock, listed on the NYSE",
  contributionDate: "11/20/2025",
  dateAcquired: "02/11/2019",
  howAcquired: "Purchase",
  costBasis: 4000,
  fairMarketValue: 12400,
  valuationMethod: "Average of high and low price on the date of the gift",
};

/* Section A row D: pottery equipment, worth less than it cost. */
const pottery: NoncashGiftFactValue = {
  donee: {
    name: "Zilker Community Arts Center",
    street: "2100 Barton Springs Road",
    city: "Austin",
    state: "TX",
    zip: "78746",
  },
  propertyType: "equipment",
  description: "Pottery wheel and electric kiln, used, good condition",
  contributionDate: "06/28/2025",
  dateAcquired: "04/15/2016",
  howAcquired: "Purchase",
  costBasis: 3500,
  fairMarketValue: 1800,
  valuationMethod: "Comparable sales",
};

const MUSEUM: NoncashGiftDonee = {
  name: "Varrow Museum of Art",
  street: "2200 Guadalupe Street",
  city: "Austin",
  state: "TX",
  zip: "78705",
};

/* Part IV: the appraiser of all three paintings, from the appraisal and the signed Part IV. */
const APPRAISER: NoncashGiftAppraiser = {
  name: "Ilyena Marwood",
  title: "Accredited Senior Appraiser (ASA), fine art",
  street: "500 West 5th Street, Suite 1210",
  city: "Austin",
  state: "TX",
  zip: "78701",
  identifyingNumber: "00-0006283",
};

/* Part V: what the museum's signed acknowledgment says. */
const ACKNOWLEDGMENT: NoncashGiftDoneeAcknowledgment = {
  ein: "00-0001283",
  dateReceived: "10/14/2025",
  signerTitle: "Registrar",
};

const painting = (gift: Partial<NoncashGiftFactValue>): NoncashGiftFactValue => ({
  donee: MUSEUM,
  propertyType: "art",
  description: "",
  contributionDate: "10/14/2025",
  howAcquired: "Purchase",
  fairMarketValue: 0,
  valuationMethod: "Appraisal",
  similarItemsGroup: "paintings",
  appraiser: APPRAISER,
  doneeAcknowledgment: ACKNOWLEDGMENT,
  unrelatedUse: false,
  /* Verbal: she bought or was given each painting; none is her own work or a gift from its artist. */
  preparedByDonor: false,
  /* The museum keeps the paintings: none was sold or traded in 2025. */
  disposedWithoutCertification: false,
  ...gift,
});

/*
 * Section B row A: a second undivided 25% interest in one painting (the first
 * 25% went to the museum in 2023 for $22,000; the painting's value has not
 * changed). The museum may not sell it for 10 years. Columns (d)–(f)
 * describe the whole painting.
 */
const harbor = painting({
  description:
    "Oil on canvas, 'Harbor at Dusk' by Elayne Morrow, 1962, 30 x 40 in.; an undivided 25% interest",
  physicalCondition: "Very good; minor craquelure, original frame",
  dateAcquired: "05/22/2009",
  costBasis: 36000,
  fairMarketValue: 22000,
  partialInterest: {
    priorYearsDeduction: 22000,
    /* A quarter of the painting's $36,000 basis: it sells above that, so it is capital gain property. */
    contributedInterestBasis: 9000,
    valueAtInitialContribution: 22000,
    propertyLocation: "1902 Barton Hills Drive, Austin, TX 78704, three months of each year",
    personInPossession: "Beonin Talvaren (donor), three months of each year",
  },
  restrictions: {
    restrictsUseOrDisposal: true,
    rightsGivenToOthers: false,
    restrictedToParticularUse: false,
  },
});

/* Section B row B: a watercolor sold to the museum for $1,500, a bargain sale. */
const springField = painting({
  description: "Watercolor, 'Spring Field' by Tomas Arleigh, 1988, 18 x 24 in.",
  physicalCondition: "Good; light fading at the lower edge",
  dateAcquired: "08/03/2011",
  costBasis: 11000,
  fairMarketValue: 9500,
  bargainSaleAmountReceived: 1500,
});

/* Section B row C: a lithograph the appraisal values at $400 (Part III). */
const riverStones = painting({
  description: "Lithograph, 'River Stones', signed and numbered 12/50, 1975, 11 x 14 in.",
  physicalCondition: "Fair; foxing at the margins",
  dateAcquired: "06/01/2014",
  howAcquired: "Gift",
  costBasis: 150,
  fairMarketValue: 400,
});

const gift = (slug: string, value: NoncashGiftFactValue, sourceNote: string) =>
  fact("charitable", makeNoncashGiftFactKey(slug), value, sourceNote);

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: BEONIN_USER_ID, taxYear: BEONIN_TAX_YEAR, suffix, value });

export const beoninFacts: TaxFactRow[] = [
  idFact("name.first", BEONIN.firstName),
  idFact("name.last", BEONIN.lastName),
  idFact("ssn", BEONIN.ssn),
  idFact("dob", "07/09/1968"),
  idFact("address.street", BEONIN.street),
  idFact("address.city", BEONIN.city),
  idFact("address.state", BEONIN.state),
  idFact("address.zip", BEONIN.zip),
  idFact("occupation", "Architect"),
  idFact("phone", "512-555-0183"),
  fact(
    "wages",
    makeW2FactKey("colorado-river-design"),
    w2,
    "W-2 from Colorado River Design Group LLP.",
  ),
  fact(
    "mortgage",
    MORTGAGE_KEYS.interestForm1098,
    0,
    "Verbal: no mortgage; the house is paid off.",
  ),
  fact("state_local_tax", "state_local_tax.real_estate", 9200, "Travis County tax bill."),
  fact("state_local_tax", "state_local_tax.personal_property", 0, "Verbal: none."),
  fact("medical", "medical.expenses_total", 0, "Verbal: none worth listing."),
  fact(
    "charitable",
    "charitable.cash",
    2500,
    "Giving statements from her church and the food bank.",
  ),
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
  gift(
    "subaru-outback",
    CAR,
    "Form 1098-C from Hill Country Wheels for Charity; the value from a pricing guide.",
  ),
  gift("thrift-bags", clothing, "Thrift shop receipt; her values."),
  gift("pecan-valley-shares", stock, "Brokerage transfer confirmation."),
  gift("pottery-equipment", pottery, "The arts center's receipt; comparable listings."),
  gift(
    "harbor-at-dusk",
    harbor,
    "Appraisal, the museum's gift agreement and signed Form 8283 Part V.",
  ),
  gift("spring-field", springField, "Appraisal, the bill of sale and signed Form 8283 Part V."),
  gift("river-stones", riverStones, "Appraisal and signed Form 8283 Part V."),
  /*
   * The paintings are art deducted at $20,000 or more, so a copy of the signed
   * appraisal goes with the return (federal/8283/requiredAttachments.ts). The
   * fact names the stored document; the three paintings are one group, so one
   * appraisal covers them.
   */
  fact(
    "charitable",
    attachmentFactKey("form-8283.qualified-appraisal", "harbor-at-dusk"),
    { documentId: "beonin-appraisal-paintings" },
    "Uploaded: the signed appraisal of the three paintings.",
  ),
];
