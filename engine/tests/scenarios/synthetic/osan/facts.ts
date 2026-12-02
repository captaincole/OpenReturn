/*
 * A made-up single filer in Texas (README.md): every name and amount is
 * invented. No input documents: the pottery studio's amounts are the
 * filer's answers from the business's books and its year-end inventory count.
 */

import { makeBusinessFactKey, type BusinessFactValue } from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const OSAN_USER_ID = "osan-synthetic";
export const OSAN_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-29T00:00:00Z";
const VERBAL = "Stated by Osan, 2026-11-29";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: OSAN_USER_ID,
  taxYear: OSAN_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

export const OSAN = {
  firstName: "Osan",
  lastName: "Thornvale",
  ssn: "400-00-0433",
  street: "2306 Kiln Hollow Road",
  city: "Wimberley",
  state: "TX",
  zip: "78676",
};

export const STUDIO_KEY = makeBusinessFactKey("thornvale-pottery");

/*
 * The pottery studio (made up): it makes stoneware and sells it at the studio,
 * at craft fairs and online. A hybrid method: inventory purchases and sales on
 * the accrual method, the other expenses when paid (line F (3)). Two
 * part-time throwers on the payroll work only on the pots, so their wages are
 * Part III labor (line 37), not line 26. Closing inventory at cost (line 33a).
 */
const studio: BusinessFactValue = {
  owner: "taxpayer",
  activity: "Stoneware pottery, made and sold",
  code: "327100",
  name: "Thornvale Pottery",
  ein: "00-0000433",
  address: { street: "418 Ranch Road 12", city: "Wimberley", state: "TX", zip: "78676" },
  accountingMethod: "other",
  otherAccountingMethod: "Hybrid",
  materiallyParticipated: true,
  startedThisYear: false,
  paymentsRequire1099: true,
  filedRequired1099: true,
  sellsGoods: true,
  grossReceipts: 148000,
  returnsAndAllowances: 2400,
  costOfGoodsSold: {
    inventoryMethods: ["cost"],
    inventoryChange: false,
    beginningInventory: 18400,
    purchases: 31250,
    personalWithdrawals: 650,
    costOfLabor: 22000,
    materialsAndSupplies: 6800,
    otherCosts: 3150,
    endingInventory: 21300,
  },
  expenses: {
    advertising: 2100,
    insurance: 1850,
    legalAndProfessional: 1200,
    office: 640,
    rentOtherProperty: 14400,
    repairs: 900,
    supplies: 1100,
    taxesAndLicenses: 480,
    utilities: 2700,
  },
  otherExpenses: [
    { description: "Craft fair booth fees", amount: 1800 },
    { description: "Website and online shop fees", amount: 360 },
  ],
  vehicles: [
    {
      placedInService: "2021-03-15",
      businessMiles: 3200,
      commutingMiles: 0,
      otherMiles: 8400,
      standardMileageRate: true,
      parkingAndTolls: 60,
      availableForPersonalUse: true,
      anotherVehicleAvailable: true,
      hasEvidence: true,
      evidenceIsWritten: true,
    },
  ],
  specifiedService: false,
  w2WagesPaid: 22000,
  qualifiedPropertyUbia: 0,
};

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: OSAN_USER_ID, taxYear: OSAN_TAX_YEAR, suffix, value });

export const osanFacts: TaxFactRow[] = [
  idFact("name.first", OSAN.firstName),
  idFact("name.last", OSAN.lastName),
  idFact("ssn", OSAN.ssn),
  idFact("dob", "04/22/1981"),
  idFact("address.street", OSAN.street),
  idFact("address.city", OSAN.city),
  idFact("address.state", OSAN.state),
  idFact("address.zip", OSAN.zip),
  idFact("occupation", "Potter"),
  idFact("phone", "512-555-0143"),
  fact(
    "self_employment",
    STUDIO_KEY,
    studio,
    `${VERBAL}: the studio's books and its year-end inventory count.`,
  ),
];
