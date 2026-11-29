/*
 * A made-up taxpayer (README.md): every name and amount is invented. No input
 * documents: the facts are the boxes as the W-2 and the two Schedules K-1
 * (Form 1065) would print them, each partnership's statement of the property
 * it distributed, and his answers.
 */

import {
  makeK1HoldingFactKey,
  makePartnershipK1FactKey,
  makePropertyDistributionFactKey,
  makeW2FactKey,
  type K1HoldingFactValue,
  type PartnershipK1FactValue,
  type PropertyDistributionFactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const FURYK_USER_ID = "furyk-integration";
export const FURYK_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-28T00:00:00Z";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: FURYK_USER_ID,
  taxYear: FURYK_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

export const FURYK = {
  taxpayer: { firstName: "Furyk", lastName: "Hallowmere", ssn: "400-00-7217" },
  street: "88 Juniper Ridge Road",
  city: "Reno",
  state: "NV",
  zip: "89509",
};

const address = { line1: FURYK.street, city: FURYK.city, state: FURYK.state, zip: FURYK.zip };

const furykW2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Truckee Valley Surveyors",
  employerEin: "00-0007217",
  employerAddress: address,
  employee: { ...FURYK.taxpayer, address },
  box1: 85000,
  box2: 9800,
  box3: 85000,
  box4: 5270,
  box5: 85000,
  box6: 1232.5,
};

const ORCHARD_ID = "high-desert-orchard";
const TIMBER_ID = "sierra-timber";
const ORCHARD_KEY = makePartnershipK1FactKey(ORCHARD_ID);
const TIMBER_KEY = makePartnershipK1FactKey(TIMBER_ID);

/* An orchard partnership he works in: income, cash, and property it handed him in March; he stays a partner. */
const orchardK1: PartnershipK1FactValue = {
  form: "1065",
  entityName: "High Desert Orchard Partners",
  entityEin: "00-0001217",
  finalK1: false,
  amendedK1: false,
  publiclyTraded: false,
  partnerType: "general",
  profitPercent: 20,
  lossPercent: 20,
  capitalPercent: 20,
  boxes: [
    { box: "1", amount: 6000 },
    { box: "19", code: "A", amount: 4000 },
    { box: "19", code: "C", amount: 36000 },
  ],
};

/* A timber partnership that bought out his whole interest in October with cash and property: his final K-1. */
const timberK1: PartnershipK1FactValue = {
  form: "1065",
  entityName: "Sierra Timber Holdings LLC",
  entityEin: "00-0002217",
  finalK1: true,
  amendedK1: false,
  publiclyTraded: false,
  partnerType: "general",
  profitPercent: 0,
  lossPercent: 0,
  capitalPercent: 0,
  boxes: [
    { box: "1", amount: 2000 },
    { box: "19", code: "A", amount: 5000 },
    { box: "19", code: "C", amount: 24000 },
  ],
};

/* His answers: he works in both businesses; his basis at the start of 2025 from his 2024 worksheets. */
const orchardHolding: K1HoldingFactValue = {
  owner: "taxpayer",
  materiallyParticipated: true,
  allInvestmentAtRisk: true,
  partnershipBasisAtStart: 30000,
};

const timberHolding: K1HoldingFactValue = {
  owner: "taxpayer",
  materiallyParticipated: true,
  allInvestmentAtRisk: true,
  partnershipBasisAtStart: 48000,
};

/* The orchard's statement for March 14: not a liquidation; the property is worth less than his basis allows. */
const orchardDistribution: PropertyDistributionFactValue = {
  k1Key: ORCHARD_KEY,
  date: "2025-03-14",
  completeLiquidation: false,
  section751bSale: false,
  money: 4000,
  properties: [
    {
      description: "Dried fruit inventory",
      kind: "inventory",
      partnershipBasis: 3000,
      fairMarketValue: 5000,
    },
    {
      description: "Orchard land parcel 7, Washoe County",
      kind: "other",
      partnershipBasis: 18000,
      fairMarketValue: 25000,
      section743bAdjustment: true,
    },
    {
      description: "Packing line equipment (asset class 01.1)",
      kind: "other",
      partnershipBasis: 15000,
      fairMarketValue: 13000,
    },
  ],
};

/* The timber company's statement for October 20: in complete liquidation of his interest. */
const timberDistribution: PropertyDistributionFactValue = {
  k1Key: TIMBER_KEY,
  date: "2025-10-20",
  completeLiquidation: true,
  section751bSale: false,
  money: 5000,
  properties: [
    {
      description: "Customer receivables (cash method)",
      kind: "unrealized_receivable",
      partnershipBasis: 0,
      fairMarketValue: 4000,
    },
    {
      description: "Milled lumber inventory",
      kind: "inventory",
      partnershipBasis: 6000,
      fairMarketValue: 7500,
      section732dAdjustment: true,
    },
    {
      description: "Timber lot, Nevada County, CA",
      kind: "other",
      partnershipBasis: 10000,
      fairMarketValue: 30000,
    },
    {
      description: "Log truck (asset class 00.241)",
      kind: "other",
      partnershipBasis: 8000,
      fairMarketValue: 8000,
      section734bAdjustment: true,
    },
  ],
};

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: FURYK_USER_ID, taxYear: FURYK_TAX_YEAR, suffix, value });

const VERBAL = "Verbal, 2026-11-28";

export const furykFacts: TaxFactRow[] = [
  idFact("name.first", FURYK.taxpayer.firstName),
  idFact("name.last", FURYK.taxpayer.lastName),
  idFact("ssn", FURYK.taxpayer.ssn),
  idFact("dob", "06/11/1974"),
  idFact("address.street", FURYK.street),
  idFact("address.city", FURYK.city),
  idFact("address.state", FURYK.state),
  idFact("address.zip", FURYK.zip),
  idFact("occupation", "Land surveyor"),
  idFact("phone", "775-555-0172"),
  fact("wages", makeW2FactKey("truckee-valley"), furykW2, "W-2 from Truckee Valley Surveyors."),
  fact("k1", ORCHARD_KEY, orchardK1, "Schedule K-1 (Form 1065) from High Desert Orchard Partners."),
  fact(
    "k1",
    TIMBER_KEY,
    timberK1,
    "Final Schedule K-1 (Form 1065) from Sierra Timber Holdings LLC.",
  ),
  fact(
    "k1",
    makeK1HoldingFactKey(ORCHARD_ID),
    orchardHolding,
    `${VERBAL}: basis from his 2024 basis worksheet.`,
  ),
  fact(
    "k1",
    makeK1HoldingFactKey(TIMBER_ID),
    timberHolding,
    `${VERBAL}: basis from his 2024 basis worksheet.`,
  ),
  fact(
    "k1",
    makePropertyDistributionFactKey("high-desert-orchard-2025-03-14"),
    orchardDistribution,
    "Statement attached to the K-1, box 19 code C: property distributed March 14, 2025.",
  ),
  fact(
    "k1",
    makePropertyDistributionFactKey("sierra-timber-2025-10-20"),
    timberDistribution,
    "Statement attached to the final K-1, box 19 code C: property distributed in liquidation October 20, 2025.",
  ),
];
