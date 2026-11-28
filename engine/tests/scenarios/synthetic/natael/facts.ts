/*
 * A made-up single filer (README.md): every name and amount is invented. The
 * election, certification and recapture facts are what Natael states from
 * the supplier's Schedule E copy, his project's EPA and ISO 27916 records and
 * his earlier Schedules C; no information return holds them. The Schedule
 * K-1 (Form 1065) is a made PDF in docs/ (generate-docs.ts).
 */

import {
  makeBusinessFactKey,
  makeCarbonOxideElectionFactKey,
  makeCarbonOxideOperatorFactKey,
  makeCarbonOxideRecaptureFactKey,
  makeCarbonOxideStorageOwnerFactKey,
  makeCreditRecaptureLineFactKey,
  makeK1HoldingFactKey,
  makePartnershipK1FactKey,
  type BusinessFactValue,
  type CarbonOxideElectionFactValue,
  type CarbonOxideOperatorFactValue,
  type CarbonOxideRecaptureFactValue,
  type CarbonOxideStorageOwnerFactValue,
  type CreditRecaptureLineFactValue,
  type K1HoldingFactValue,
  type PartnershipK1FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const NATAEL_USER_ID = "natael-synthetic";
export const NATAEL_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-28T00:00:00Z";
const VERBAL = "Verbal, 2026-11-28";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: NATAEL_USER_ID,
  taxYear: NATAEL_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

export const NATAEL = {
  firstName: "Natael",
  lastName: "Brennock",
  ssn: "400-00-8934",
  street: "1410 Antelope Valley Drive",
  city: "Gillette",
  state: "WY",
  zip: "82718",
};

export const BUSINESS_KEY = makeBusinessFactKey("brennock-petroleum");
export const LLC_NAME = "Brennock Petroleum LLC";
export const LLC_EIN = "00-0089341";
const LLC_ADDRESS = "55 Rawhide Road, Gillette, WY 82716";
const PROJECT = "North Brennock Unit, Campbell County, WY";

/* His single-member LLC owns and operates a small EOR project and sells its oil. */
const petroleum: BusinessFactValue = {
  owner: "taxpayer",
  activity: "Crude petroleum extraction",
  code: "211120",
  name: LLC_NAME,
  address: { street: "55 Rawhide Road", city: "Gillette", state: "WY", zip: "82716" },
  accountingMethod: "accrual",
  materiallyParticipated: true,
  startedThisYear: false,
  paymentsRequire1099: false,
  sellsGoods: false,
  grossReceipts: 900000,
  expenses: { repairs: 210000, supplies: 140000, utilities: 90000, taxesAndLicenses: 110000 },
  specifiedService: false,
  w2WagesPaid: 0,
  qualifiedPropertyUbia: 0,
};

const ETHANOL = {
  name: "Powder River Ethanol LLC",
  ein: "00-0089340",
  facility: "Powder River Ethanol Plant, Campbell County, WY",
  type: "Ethanol production",
};

export const ELECTION_KEY = makeCarbonOxideElectionFactKey("powder-river-ethanol");

/* The ethanol plant (equipment placed in service in 2021) allows him the credit for 2,000 of the 5,000 tons he injected. */
export const receivedElection: CarbonOxideElectionFactValue = {
  role: "received",
  electingTaxpayer: {
    name: ETHANOL.name,
    tin: ETHANOL.ein,
    address: "900 Distillery Lane, Gillette, WY 82716",
  },
  electingFacility: {
    captureFacilityLocation: "Campbell County, WY",
    placedInService: "2021-09-15",
    industrialFacilityType: ETHANOL.type,
    eggrtIds: "1028933",
    directAirCapture: false,
    section45QB3Election: false,
  },
  creditClaimant: { name: LLC_NAME, tin: LLC_EIN, address: LLC_ADDRESS },
  claimantNotSubcontractor: true,
  path: "injection",
  disposalSite: { location: PROJECT, registrationNumber: "EOR-25-0089341", eggrtIds: "1028934" },
  claimantTons: 5000,
  tonsAllowed: 2000,
  passive: false,
};

const ethanolSupplier = {
  name: ETHANOL.name,
  ein: ETHANOL.ein,
  facilityNameAndLocation: ETHANOL.facility,
  industrialFacilityType: ETHANOL.type,
};

/* Schedule A: he owns the EOR project; the ethanol plant is his one supplier. */
export const storageOwner: CarbonOxideStorageOwnerFactValue = {
  site: "enhanced_oil_recovery",
  owner: { name: LLC_NAME, tin: LLC_EIN, address: LLC_ADDRESS },
  supplier: ethanolSupplier,
  ownerWasSupplier: false,
  bindingContract: { attested: true, date: "2021-08-02" },
  qualifiedReceived: 5100,
  qualifiedStored: 5000,
  nonqualifiedReceived: 300,
  nonqualifiedStored: 300,
};

/* Schedule C: he also operates it; storage is shown under ISO 27916. */
export const projectOperator: CarbonOxideOperatorFactValue = {
  site: "enhanced_oil_recovery",
  owners: [
    {
      name: LLC_NAME,
      address: LLC_ADDRESS,
      ein: LLC_EIN,
      operatingInterestPercent: 100,
      deliveries: [{ delivered: 5100, used: 5000 }],
      nonqualified: { delivered: 300, used: 300 },
    },
  ],
  nameAndLocation: PROJECT,
  operator: { name: LLC_NAME, ein: LLC_EIN },
  otherOperators: "Thunder Basin Field Services Inc, contract well operations",
  registrationNumbers: "EOR-25-0089341",
  eggrtIds: "1028934",
  injectionBegan: "2021-10",
  attestsConformity: true,
  section43: {
    projectName: "North Brennock Unit Tertiary Project",
    certificationDate: "2021-09-30",
  },
  naturalGasRecovery: false,
  wellsPermitted: true,
  storageBasis: { method: "iso_27916" },
  suppliers: [
    {
      name: ETHANOL.name,
      ein: ETHANOL.ein,
      captureFacilityName: "Powder River Ethanol Plant",
      captureFacilityLocation: "Campbell County, WY",
      providedQualified: true,
      suppliedNonqualified: false,
    },
  ],
};

const owner = { name: LLC_NAME, ein: LLC_EIN, address: LLC_ADDRESS, operatingInterestPercent: 100 };

/* Schedule D: 6,200 tons that will migrate leaked in 2025 and only 5,000 were stored, so 1,200 tons are recaptured from 2024. */
export const recapture: CarbonOxideRecaptureFactValue = {
  owners: [[owner, owner, owner, owner]],
  project: {
    site: "enhanced_oil_recovery",
    nameAndLocation: PROJECT,
    eorOperator: { name: LLC_NAME, ein: LLC_EIN },
    registrationNumbers: "EOR-25-0089341",
    eggrtIds: "1028934",
    injectionBegan: "2021-10",
    section43: {
      projectName: "North Brennock Unit Tertiary Project",
      certificationDate: "2021-09",
    },
    naturalGasRecovery: false,
  },
  storedThisYear: 5000,
  leaked: 6500,
  leakedWillMigrate: 6200,
  regulatoryAgencies: "EPA Region 8; Wyoming Oil and Gas Conservation Commission",
  priorYearsStored: [4000, 3500, 3000],
  allocations: [{ name: LLC_NAME, ein: LLC_EIN, qualified: true, tons: [1200, 0, 0] }],
  allocationNotProRata: false,
  owner: { name: LLC_NAME, tin: LLC_EIN, address: LLC_ADDRESS },
  suppliers: [
    {
      ...ethanolSupplier,
      years: [
        { yourTons: 1200, rate: 32.04, electedTons: 1200 },
        { yourTons: 0, rate: 31.06, electedTons: 0 },
        { yourTons: 0, rate: 29.63, electedTons: 0 },
      ],
    },
  ],
};

/* Form 4255 line 2a: the 2024 credit the recapture comes from, and Schedule D's figure. */
const form4255Line2a: CreditRecaptureLineFactValue = {
  creditClaimed: 64080,
  nonElectiveCreditAppliedToTax: 64080,
  otherRecapture: { source: "Form 8933, Schedule D", increaseInTax: 38448 },
};

export const BIGHORN_ID = "bighorn-carbon-partners";
export const BIGHORN_EIN = "00-0089342";

/* A partnership that captures carbon dioxide at a gas plant; its only K-1 item is box 15 code AW. */
export const bighornK1: PartnershipK1FactValue = {
  form: "1065",
  entityName: "Bighorn Carbon Partners LP",
  entityEin: BIGHORN_EIN,
  finalK1: false,
  amendedK1: false,
  publiclyTraded: false,
  partnerType: "general",
  profitPercent: 1,
  lossPercent: 1,
  capitalPercent: 1,
  boxes: [{ box: "15", code: "AW", amount: 4000 }],
};

const bighornHolding: K1HoldingFactValue = {
  owner: "taxpayer",
  materiallyParticipated: true,
  allInvestmentAtRisk: true,
  partnershipBasisAtStart: 25000,
};

export const STORAGE_OWNER_KEY = makeCarbonOxideStorageOwnerFactKey("north-brennock-ethanol");
export const OPERATOR_KEY = makeCarbonOxideOperatorFactKey("north-brennock-unit");
export const RECAPTURE_KEY = makeCarbonOxideRecaptureFactKey("north-brennock-2025-leak");

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: NATAEL_USER_ID, taxYear: NATAEL_TAX_YEAR, suffix, value });

const PROJECT_NOTE = `${VERBAL}: the project's ISO 27916 report and injection records.`;

export const nataelFacts: TaxFactRow[] = [
  idFact("name.first", NATAEL.firstName),
  idFact("name.last", NATAEL.lastName),
  idFact("ssn", NATAEL.ssn),
  idFact("dob", "03/22/1977"),
  idFact("address.street", NATAEL.street),
  idFact("address.city", NATAEL.city),
  idFact("address.state", NATAEL.state),
  idFact("address.zip", NATAEL.zip),
  idFact("occupation", "Oil producer"),
  idFact("phone", "307-555-0148"),
  fact("self_employment", BUSINESS_KEY, petroleum, `${VERBAL}: the LLC's books.`),
  fact(
    "other",
    ELECTION_KEY,
    receivedElection,
    `${VERBAL}: Powder River Ethanol's Schedule E (Form 8933) copy.`,
  ),
  fact("other", STORAGE_OWNER_KEY, storageOwner, PROJECT_NOTE),
  fact("other", OPERATOR_KEY, projectOperator, PROJECT_NOTE),
  fact(
    "other",
    RECAPTURE_KEY,
    recapture,
    `${VERBAL}: the project's 2025 leak report and the 2022–2024 Schedules C.`,
  ),
  fact(
    "other",
    makeCreditRecaptureLineFactKey("2a"),
    form4255Line2a,
    `${VERBAL}: the 2024 Form 8933 and Form 3800.`,
  ),
  fact(
    "k1",
    makePartnershipK1FactKey(BIGHORN_ID),
    bighornK1,
    "Schedule K-1 (Form 1065) (docs/01-schedule-k1-bighorn-carbon-partners.pdf).",
  ),
  fact("k1", makeK1HoldingFactKey(BIGHORN_ID), bighornHolding, VERBAL),
];
