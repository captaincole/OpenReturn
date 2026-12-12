/*
 * A made-up taxpayer (README.md): every name, number, country item and amount
 * is invented. No input documents: the W-2 fact holds the boxes as a W-2
 * would print them, and the boycott facts are his stated answers.
 */

import {
  INTERNATIONAL_BOYCOTT_ATTRIBUTED_KEY,
  INTERNATIONAL_BOYCOTT_METHOD_KEY,
  INTERNATIONAL_BOYCOTT_REPORT_KEY,
  INTERNATIONAL_BOYCOTT_TAX_EFFECT_KEY,
  makeW2FactKey,
  type BoycottLossMethod,
  type InternationalBoycottAttributedValue,
  type InternationalBoycottReportValue,
  type InternationalBoycottTaxEffectValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const MELLAR_USER_ID = "mellar-synthetic";
export const MELLAR_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-29T00:00:00Z";

export const MELLAR = {
  firstName: "Mellar",
  lastName: "Ostrander",
  ssn: "400-00-5714",
  street: "77 Quarry Ridge Lane",
  city: "Austin",
  state: "TX",
  zip: "78746",
};

const address = { line1: MELLAR.street, city: MELLAR.city, state: MELLAR.state, zip: MELLAR.zip };

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: MELLAR_USER_ID,
  taxYear: MELLAR_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

const w2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Brightwater Pump Systems Inc",
  employerEin: "00-0005714",
  employerAddress: { line1: "4400 Riverside Drive", city: "Austin", state: "TX", zip: "78741" },
  employee: { firstName: MELLAR.firstName, lastName: MELLAR.lastName, ssn: MELLAR.ssn, address },
  box1: 186000,
  box2: 32500,
  box3: 176100,
  box4: 10918.2,
  box5: 186000,
  box6: 2697,
};

/*
 * The boycott report. His own engineering work, a foreign corporation he
 * controls (a CFC) and a partnership he is a partner in have the operations;
 * he made one boycott agreement in Kuwait. He owns IC-DISC stock.
 */
export const mellarReport: InternationalBoycottReportValue = {
  serviceCenter: "e-file",
  ownsIcDiscStock: true,
  icDiscDeferralShare: 12400,
  controlsCorporation: false,
  cfcEarningsShare: 61250,
  entities: [
    {
      id: "saltmarsh",
      kind: "foreign_corporation",
      name: "Saltmarsh Fluid Controls Ltd",
      identifyingNumber: "98-0005714",
      controlledForeignCorporation: true,
    },
    {
      id: "redcliff",
      kind: "partnership",
      name: "Redcliff Water Projects LP",
      identifyingNumber: "00-0025714",
    },
  ],
  operations: [
    {
      id: "own-kw-consulting",
      table: "listed_israel",
      country: "Kuwait",
      person: "taxpayer",
      activityCode: "541330",
      activityDescription: "Engineering services",
    },
    {
      id: "saltmarsh-sa-sales",
      table: "listed_israel",
      country: "Saudi Arabia",
      person: "taxpayer",
      entityId: "saltmarsh",
      activityCode: "423830",
      activityDescription: "Industrial pump wholesale",
    },
    {
      id: "saltmarsh-qa-service",
      table: "listed_israel",
      country: "Qatar",
      person: "taxpayer",
      entityId: "saltmarsh",
      activityCode: "423830",
      activityDescription: "Industrial pump wholesale",
    },
    {
      id: "own-iq-exports",
      table: "listed_israel",
      country: "Iraq",
      person: "taxpayer",
      activityCode: "423830",
      activityDescription: "Pump exports through an IC-DISC",
    },
    {
      id: "redcliff-om-project",
      table: "nonlisted_israel",
      country: "Oman",
      person: "taxpayer",
      entityId: "redcliff",
      activityCode: "237110",
      activityDescription: "Water and sewer line construction",
    },
    {
      id: "saltmarsh-az-sales",
      table: "other_boycott",
      country: "Azerbaijan",
      person: "taxpayer",
      entityId: "saltmarsh",
      activityCode: "423830",
      activityDescription: "Industrial pump wholesale",
    },
    {
      id: "own-az-design",
      table: "other_boycott",
      country: "Azerbaijan",
      person: "taxpayer",
      activityCode: "541330",
      activityDescription: "Engineering services",
    },
  ],
  requests: [
    {
      country: "Kuwait",
      person: "taxpayer",
      activityCode: "541330",
      activityDescription: "Engineering services",
      code: "01",
      requests: 2,
      agreements: 1,
    },
    {
      country: "Saudi Arabia",
      person: "taxpayer",
      entityId: "saltmarsh",
      activityCode: "423830",
      activityDescription: "Industrial pump wholesale",
      code: "05",
      requests: 1,
      agreements: 0,
    },
  ],
};

/* He figures the loss of tax benefits by specifically attributing taxes and income. */
const method: BoycottLossMethod = "specific_attribution";

/*
 * The taxes and income of each operation. The Qatar service operation is
 * separate from the boycott (he rebuts the presumption), so it is not on
 * Schedule B.
 */
export const mellarAttributed: InternationalBoycottAttributedValue = {
  operations: [
    { operationId: "own-kw-consulting", boycottOperation: true, foreignTaxes: 4200 },
    { operationId: "saltmarsh-sa-sales", boycottOperation: true, subpartFIncome: 23500 },
    { operationId: "saltmarsh-qa-service", boycottOperation: false },
    {
      operationId: "own-iq-exports",
      boycottOperation: true,
      icDisc: { taxableIncome: 48000, scheduleJLine7Portion: 6400, proRataShare: 0.25 },
    },
    { operationId: "redcliff-om-project", boycottOperation: true, foreignTaxes: 1275.4 },
    {
      operationId: "saltmarsh-az-sales",
      boycottOperation: true,
      boycottedCountry: "Armenia",
      subpartFIncome: 6820.55,
    },
    {
      operationId: "own-az-design",
      boycottOperation: true,
      boycottedCountry: "Armenia",
      foreignTaxes: 880,
    },
  ],
};

/*
 * The IC-DISC's tax year differs from the common tax year of its controlled
 * group and it does not amend its return, so it does not include the boycott
 * income in its deemed distribution: Mellar reports Schedule C (Form 5713)
 * line 4b himself (irs-5713-schc-form-2025::sec::other-requirements::b01).
 */
const taxEffect: InternationalBoycottTaxEffectValue = { icDiscReportsBoycottIncome: false };

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: MELLAR_USER_ID, taxYear: MELLAR_TAX_YEAR, suffix, value });

export const mellarFacts: TaxFactRow[] = [
  idFact("name.first", MELLAR.firstName),
  idFact("name.last", MELLAR.lastName),
  idFact("ssn", MELLAR.ssn),
  idFact("dob", "03/22/1974"),
  idFact("address.street", MELLAR.street),
  idFact("address.city", MELLAR.city),
  idFact("address.state", MELLAR.state),
  idFact("address.zip", MELLAR.zip),
  idFact("occupation", "Water systems engineer"),
  idFact("phone", "512-555-0144"),
  fact("wages", makeW2FactKey("brightwater"), w2, "W-2 from Brightwater Pump Systems."),
  fact(
    "foreign",
    INTERNATIONAL_BOYCOTT_REPORT_KEY,
    mellarReport,
    "Stated by Mellar: his own, Saltmarsh's and Redcliff's operations, requests and agreements in 2025.",
  ),
  fact(
    "foreign",
    INTERNATIONAL_BOYCOTT_METHOD_KEY,
    method,
    "Stated by Mellar: he specifically attributes taxes and income (Schedule B, Form 5713).",
  ),
  fact(
    "foreign",
    INTERNATIONAL_BOYCOTT_ATTRIBUTED_KEY,
    mellarAttributed,
    "Stated by Mellar: the foreign taxes and income of each boycott operation, from his records and the entities' statements.",
  ),
  fact(
    "foreign",
    INTERNATIONAL_BOYCOTT_TAX_EFFECT_KEY,
    taxEffect,
    "Stated by Mellar: the IC-DISC does not include the boycott income in its deemed distribution to him (its tax year differs from the group's).",
  ),
];
