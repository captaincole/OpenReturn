/*
 * A made-up taxpayer (README.md): every name and amount is invented. Davram
 * files his own return with one W-2. The return also carries the stated totals
 * of a partnership he manages, so that its Schedule D (Form 1065) prints; they
 * are the partnership's sales, not his, and reach none of his own forms.
 */

import {
  makePartnershipCapitalGainsFactKey,
  makeW2FactKey,
  type PartnershipCapitalGainsFactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const DAVRAM_USER_ID = "davram-integration";
export const DAVRAM_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-28T00:00:00Z";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: DAVRAM_USER_ID,
  taxYear: DAVRAM_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

export const DAVRAM = {
  firstName: "Davram",
  lastName: "Thornquist",
  ssn: "400-00-1065",
  street: "2210 West Riverside Avenue",
  city: "Spokane",
  state: "WA",
  zip: "99201",
};

const address = { line1: DAVRAM.street, city: DAVRAM.city, state: DAVRAM.state, zip: DAVRAM.zip };

// Davram's W-2 from Inland Empire Fund Services (made up).
const davramW2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Inland Empire Fund Services LLC",
  employerEin: "00-0001064",
  employerAddress: { line1: "505 West Main Avenue", city: "Spokane", state: "WA", zip: "99201" },
  employee: { firstName: DAVRAM.firstName, lastName: DAVRAM.lastName, ssn: DAVRAM.ssn, address },
  box1: 96000,
  box2: 12900,
  box3: 96000,
  box4: 5952,
  box5: 96000,
  box6: 1392,
};

/*
 * The partnership's own 2025 totals (made up), as its Forms 8949, 6252 and
 * 8824, its brokers' Forms 1099-B and the Schedules K-1 it received state them.
 * Several amounts keep cents, so the schedule's rounding shows.
 */
const kestrelRidge: PartnershipCapitalGainsFactValue = {
  partnershipName: "Kestrel Ridge Partners LP",
  ein: "00-0001065",
  disposedQofInvestment: true,
  shortTerm: {
    basisReported: { proceeds: 48250.4, cost: 41100.75 },
    boxAOrG: { proceeds: 22400, cost: 25150.6, adjustments: 1320 },
    boxBOrH: { proceeds: 9800.49, cost: 6200, adjustments: -450 },
    boxCOrI: { proceeds: 5000, cost: 7250, adjustments: 300 },
    installmentSaleGain: 2412.5,
    likeKindExchange: -830,
    otherPartnershipsShare: 1275.55,
  },
  longTerm: {
    basisReported: { proceeds: 120500, cost: 84300.25 },
    boxDOrJ: { proceeds: 64000, cost: 70500, adjustments: 2100 },
    boxEOrK: { proceeds: 18750.5, cost: 11200, adjustments: -600 },
    boxFOrL: { proceeds: 31000, cost: 12400, adjustments: -2500 },
    installmentSaleGain: 8640,
    likeKindExchange: 15300,
    otherPartnershipsShare: -2180,
    capitalGainDistributions: 3425.8,
  },
};

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: DAVRAM_USER_ID, taxYear: DAVRAM_TAX_YEAR, suffix, value });

export const davramFacts: TaxFactRow[] = [
  idFact("name.first", DAVRAM.firstName),
  idFact("name.last", DAVRAM.lastName),
  idFact("ssn", DAVRAM.ssn),
  idFact("dob", "07/14/1979"),
  idFact("address.street", DAVRAM.street),
  idFact("address.city", DAVRAM.city),
  idFact("address.state", DAVRAM.state),
  idFact("address.zip", DAVRAM.zip),
  idFact("occupation", "Fund manager"),
  idFact("phone", "509-555-0165"),
  fact(
    "wages",
    makeW2FactKey("inland-empire-fund"),
    davramW2,
    "W-2 from Inland Empire Fund Services.",
  ),
  fact(
    "other",
    makePartnershipCapitalGainsFactKey("kestrel-ridge"),
    kestrelRidge,
    "Stated by Davram from Kestrel Ridge Partners' 2025 Forms 8949, 6252, 8824, 1099-B and K-1s.",
  ),
];
