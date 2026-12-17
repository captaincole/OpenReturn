/*
 * A made-up single filer (README.md): every name and amount is invented. The
 * facility, election and certification facts are what Talene states from her
 * facility's meters, her EPA filings, her contracts and her elections; no
 * information return holds them.
 */

import {
  makeBusinessFactKey,
  makeCarbonOxideElectionFactKey,
  makeCarbonOxideFacilityFactKey,
  makeCarbonOxideOperatorFactKey,
  makeCarbonOxideStorageOwnerFactKey,
  makePwaFacilityFactKey,
  makeW2FactKey,
  type BusinessFactValue,
  type CarbonOxideElectionFactValue,
  type CarbonOxideFacilityFactValue,
  type CarbonOxideOperatorFactValue,
  type CarbonOxideStorageOwnerFactValue,
  type PwaFacilityFactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const TALENE_USER_ID = "talene-synthetic";
export const TALENE_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-28T00:00:00Z";
const VERBAL = "Verbal, 2026-11-28";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: TALENE_USER_ID,
  taxYear: TALENE_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

export const TALENE = {
  firstName: "Talene",
  lastName: "Marwick",
  ssn: "400-00-8933",
  street: "2207 Mockingbird Draw",
  city: "Midland",
  state: "TX",
  zip: "79705",
};

const address = { line1: TALENE.street, city: TALENE.city, state: TALENE.state, zip: TALENE.zip };

// Talene's W-2 from a reservoir engineering firm (made up).
const taleneW2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Spraberry Reservoir Engineering Inc",
  employerEin: "00-0008931",
  employerAddress: { line1: "600 West Wall Street", city: "Midland", state: "TX", zip: "79701" },
  employee: { firstName: TALENE.firstName, lastName: TALENE.lastName, ssn: TALENE.ssn, address },
  box1: 520000,
  box2: 150000,
  box3: 176100,
  box4: 10918.2,
  box5: 520000,
  box6: 9290,
  box13: { retirementPlan: false },
};

export const BUSINESS_KEY = makeBusinessFactKey("marwick-air-capture");
export const LLC_NAME = "Marwick Air Capture LLC";
export const LLC_EIN = "00-0089330";
const LLC_ADDRESS = "4100 County Road 1250, Midland, TX 79706";

/* Her single-member LLC sells the captured carbon dioxide to the EOR operator and the algae grower. */
const airCapture: BusinessFactValue = {
  owner: "taxpayer",
  activity: "Direct air capture and storage of carbon dioxide",
  code: "562000",
  name: LLC_NAME,
  address: { street: "4100 County Road 1250", city: "Midland", state: "TX", zip: "79706" },
  accountingMethod: "accrual",
  materiallyParticipated: true,
  startedThisYear: false,
  paymentsRequire1099: false,
  sellsGoods: false,
  grossReceipts: 90000,
  expenses: { insurance: 12000, repairs: 26000, utilities: 22000 },
  specifiedService: false,
  w2WagesPaid: 0,
  qualifiedPropertyUbia: 0,
};

export const FACILITY_KEY = makeCarbonOxideFacilityFactKey("marwick-dac-unit-1");

/*
 * A direct air capture facility placed in service in 2024 (construction began
 * after January 28, 2023, so the increased amount needs the prevailing wage
 * and apprenticeship requirements, which she meets). It stores carbon dioxide
 * in her own saline well, sells some to an EOR project and to an algae grower,
 * and a small tax-exempt bond issue financed it. She sold $100,000 of the
 * credit under section 6418.
 */
export const dacFacility: CarbonOxideFacilityFactValue = {
  eggrtIds: "1018933",
  address: LLC_ADDRESS,
  constructionBegan: "2023-04-03",
  placedInService: "2024-06-01",
  directAirCapture: true,
  ownsEquipment: true,
  captureCapacity: 2000,
  captured: { total: 1650, carbonDioxide: 1650, carbonMonoxide: 0 },
  contractingParties: true,
  section45QB3Election: false,
  section45QF6Election: false,
  section45QF9Election: false,
  prevailingWageAndApprenticeship: true,
  disposal: { measured: 1250, byYou: 900, byAnother: 300 },
  injection: { measured: 210, byYou: 0, byAnother: 200 },
  utilization: { measured: 160, byYou: 0, byAnother: 150, displacementFactor: 0.85 },
  financing: { bondProceeds: 200000, capitalAccountAdditions: 2000000 },
  passive: false,
  transfer: { direction: "sold", amount: 100000, registrationNumber: "T25-8933-0001" },
};

export const FACILITY_PWA_KEY = makePwaFacilityFactKey("marwick-dac-unit-1");
const EIN_MAINTENANCE = "00-0089331";

/*
 * Form 7220 for the facility's increased credit on Form 8933: the yearly form
 * for a facility placed in service in an earlier year (line 5 No, so no Parts
 * III and V). A contractor repaired the capture units during the year (line
 * 10 Yes, Part II), at prevailing rates with no corrections (line 8 No, no
 * penalty).
 */
export const facilityPwa: PwaFacilityFactValue = {
  creditFactKey: FACILITY_KEY,
  claimedOn: "8933",
  registrationNumber: "T25-8933-0001",
  description: "Direct air capture facility, Marwick DAC Unit 1",
  address: LLC_ADDRESS,
  constructionBegan: "2023-04-03",
  placedInService: "2024-06-01",
  projectLaborAgreement: false,
  alterationsOrRepairs: true,
  wages: [
    {
      employer: "Basin Compression Services LLC",
      ein: EIN_MAINTENANCE,
      classification: "Millwright",
      workers: 2,
      hours: 640,
      wages: 32000,
      fringeBenefits: 9600,
    },
  ],
  corrections: [],
};

const llcAsElector = {
  name: LLC_NAME,
  tin: LLC_EIN,
  address: LLC_ADDRESS,
};

export const SALINE_ELECTION_KEY = makeCarbonOxideElectionFactKey("permian-saline");
export const ALGAE_ELECTION_KEY = makeCarbonOxideElectionFactKey("greenfold-algae");

/* She allows the other disposal site 100 of the 300 tons it stored. */
export const salineElection: CarbonOxideElectionFactValue = {
  role: "made",
  facilityKey: FACILITY_KEY,
  electingTaxpayer: llcAsElector,
  creditClaimant: {
    name: "Permian Saline Partners LLC",
    tin: "00-0089331",
    address: "18 Seminole Highway, Andrews, TX 79714",
  },
  claimantNotSubcontractor: true,
  path: "disposal",
  disposalSite: { location: "Andrews County, TX", eggrtIds: "1018934" },
  claimantTons: 300,
  tonsAllowed: 100,
};

/* She allows the algae grower 50 of the 150 tons it utilized. */
export const algaeElection: CarbonOxideElectionFactValue = {
  role: "made",
  facilityKey: FACILITY_KEY,
  electingTaxpayer: llcAsElector,
  creditClaimant: {
    name: "Greenfold Algae Co",
    tin: "00-0089332",
    address: "75 Greenhouse Road, Odessa, TX 79763",
  },
  claimantNotSubcontractor: true,
  path: "utilization",
  claimantTons: 150,
  tonsAllowed: 50,
};

const SITE_NAME = "Marwick Saline Storage Site, Midland County, TX";

/* Schedule A: she owns her saline storage site and supplies it herself; 40 tons of nonqualified carbon dioxide also came in. */
export const storageOwner: CarbonOxideStorageOwnerFactValue = {
  site: "geological_disposal",
  owner: { name: LLC_NAME, tin: LLC_EIN, address: LLC_ADDRESS },
  supplier: {
    name: LLC_NAME,
    ein: LLC_EIN,
    facilityNameAndLocation: "Marwick DAC Unit 1, Midland County, TX",
    industrialFacilityType: "Direct air capture facility",
  },
  ownerWasSupplier: true,
  qualifiedReceived: 910,
  qualifiedStored: 900,
  nonqualifiedReceived: 40,
  nonqualifiedStored: 40,
};

/* Schedule B: she also operates the site. */
export const siteOperator: CarbonOxideOperatorFactValue = {
  site: "geological_disposal",
  owners: [
    {
      name: LLC_NAME,
      address: LLC_ADDRESS,
      ein: LLC_EIN,
      operatingInterestPercent: 100,
      deliveries: [{ delivered: 910, used: 900 }],
      nonqualified: { delivered: 40, used: 40 },
    },
  ],
  nameAndLocation: SITE_NAME,
  operator: { name: LLC_NAME, ein: LLC_EIN },
  registrationNumbers: "GEO-25-0089330",
  eggrtIds: "1018935",
  injectionBegan: "2024-07",
  attestsConformity: true,
  consistentWithMrv: true,
  suppliers: [
    {
      name: LLC_NAME,
      ein: LLC_EIN,
      captureFacilityNameAndLocation: "Marwick DAC Unit 1, Midland County, TX",
      eggrtId: "1018933",
      suppliedNonqualified: false,
    },
  ],
};

export const STORAGE_OWNER_KEY = makeCarbonOxideStorageOwnerFactKey("marwick-saline-own-supply");
export const SITE_OPERATOR_KEY = makeCarbonOxideOperatorFactKey("marwick-saline-site");

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: TALENE_USER_ID, taxYear: TALENE_TAX_YEAR, suffix, value });

const FACILITY_NOTE = `${VERBAL}: the facility's meters, its EPA subpart RR report and its DOE LCA letter.`;
const ELECTION_NOTE = `${VERBAL}: the signed section 45Q(f)(3)(B) election and the claimant's contract.`;

export const taleneFacts: TaxFactRow[] = [
  idFact("name.first", TALENE.firstName),
  idFact("name.last", TALENE.lastName),
  idFact("ssn", TALENE.ssn),
  idFact("dob", "09/14/1981"),
  idFact("address.street", TALENE.street),
  idFact("address.city", TALENE.city),
  idFact("address.state", TALENE.state),
  idFact("address.zip", TALENE.zip),
  idFact("occupation", "Reservoir engineer"),
  idFact("phone", "432-555-0193"),
  fact(
    "wages",
    makeW2FactKey("spraberry-reservoir"),
    taleneW2,
    "W-2 from Spraberry Reservoir Engineering.",
  ),
  fact("self_employment", BUSINESS_KEY, airCapture, `${VERBAL}: the LLC's books.`),
  fact("other", FACILITY_KEY, dacFacility, FACILITY_NOTE),
  fact("other", FACILITY_PWA_KEY, facilityPwa, `${VERBAL}: the contractor's certified payrolls.`),
  fact("other", SALINE_ELECTION_KEY, salineElection, ELECTION_NOTE),
  fact("other", ALGAE_ELECTION_KEY, algaeElection, ELECTION_NOTE),
  fact("other", STORAGE_OWNER_KEY, storageOwner, `${VERBAL}: the site's injection records.`),
  fact("other", SITE_OPERATOR_KEY, siteOperator, `${VERBAL}: the site's EPA subpart RR report.`),
];
