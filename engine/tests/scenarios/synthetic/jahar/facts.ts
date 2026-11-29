/*
 * A made-up single filer (README.md): every name and amount is invented. No
 * input documents: the W-2 fact holds the boxes as the form would print them,
 * and the two section 338 facts hold what Jahar states from the share purchase
 * agreements, the Forms 8023 and the targets' appraisals; no official form
 * holds them.
 */

import {
  makeSection338AllocationFactKey,
  makeW2FactKey,
  type Section338AllocationFactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const JAHAR_USER_ID = "jahar-synthetic";
export const JAHAR_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-29T00:00:00Z";
const VERBAL = "Verbal, 2026-11-29";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: JAHAR_USER_ID,
  taxYear: JAHAR_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

export const JAHAR = {
  firstName: "Jahar",
  lastName: "Velkaran",
  ssn: "400-00-8883",
  street: "5830 Cypress Hollow Drive",
  city: "Houston",
  state: "TX",
  zip: "77057",
};

const address = { line1: JAHAR.street, city: JAHAR.city, state: JAHAR.state, zip: JAHAR.zip };

/* W-2 from a made-up engineering firm. */
const w2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Gulfline Process Engineering LLC",
  employerEin: "00-0018883",
  employerAddress: { line1: "1200 Post Oak Boulevard", city: "Houston", state: "TX", zip: "77056" },
  employee: { firstName: JAHAR.firstName, lastName: JAHAR.lastName, ssn: JAHAR.ssn, address },
  box1: 190000,
  box2: 36000,
  box3: 176100,
  box4: 10918.2,
  box5: 190000,
  box6: 2755,
};

export const BRENMOOR_KEY = makeSection338AllocationFactKey("brenmoor-old-target");

/*
 * Old target. Velkaran Holdings Ltd, a foreign corporation of which Jahar is a
 * U.S. shareholder, sold 85% of Brenmoor Instruments GmbH to Halvard
 * Technologies Inc on June 30, 2025 (60% that day, 25% in March); Halvard made
 * a section 338(g) election. A copy goes with Jahar's last Form 5471 for the
 * old target. Liabilities include the deemed sale's tax. Goodwill has no
 * appraised value: it takes what is left.
 */
export const brenmoor: Section338AllocationFactValue = {
  targetRole: "old_target",
  form8023Filed: true,
  form8023DateFiled: "2026-02-17",
  otherParty: {
    name: "Halvard Technologies Inc",
    identifyingNumber: "00-0028883",
    address: "900 Riverfront Plaza, Suite 1400",
    cityStateZip: "Pittsburgh, PA 15222",
  },
  target: {
    name: "Brenmoor Instruments GmbH",
    address: "Industriestrasse 14, 70565 Stuttgart, Germany",
    ein: "98-0008883",
    stateOrCountry: "Germany (Baden-Wurttemberg)",
  },
  acquisitionDate: "2025-06-30",
  percentPurchasedInPeriod: 85,
  percentPurchasedOnAcquisitionDate: 60,
  stockPrice: 6800000,
  acquisitionOrSellingCosts: 120000,
  targetLiabilities: 1450000,
  recentlyPurchasedPercent: 85,
  filerInAffiliatedGroup: false,
  targetInAffiliatedGroup: true,
  controlledForeignCorporation: true,
  effectivelyConnectedForeignCorporation: false,
  qualifyingForeignTarget: false,
  electingUnder1504dOr953d: false,
  domesticInternationalSalesCorporation: false,
  passiveForeignInvestmentCompany: false,
  fairMarketValues: { I: 410000, II: 260000, III: 1140000, IV: 1720000, V: 3950000, VI: 980000 },
};

export const KESTREL_KEY = makeSection338AllocationFactKey("kestrel-earn-out");

/*
 * New target, a supplemental statement. Orsolan Holdings BV, a foreign
 * corporation of which Jahar is a U.S. shareholder, bought 90% of Kestrel
 * Optics Ltd on March 31, 2023 for $2,400,000, already holding 10% bought in
 * 2019, and made a section 338(g) election with a gain recognition election.
 * The 2023 agreement's earn-out added $300,000 in 2025. Lines 5a to 5c hold
 * the amounts as redetermined; the basis of the 10% after the gain recognition
 * election is $2,700,000 × 90/90 × 10/90 = $300,000
 * (cfr-26-2025::sec::s1.338-5::d-3-i, ::b-2-ii).
 */
export const kestrel: Section338AllocationFactValue = {
  targetRole: "new_target",
  form8023Filed: true,
  form8023DateFiled: "2023-11-20",
  otherParty: {
    name: "Ardmoyle Capital Partners Ltd",
    identifyingNumber: "98-0038883",
    address: "22 Merrion Square North",
    cityStateZip: "Dublin 2, D02 X285, Ireland",
  },
  target: {
    name: "Kestrel Optics Ltd",
    address: "Unit 7, Eastgate Business Park, Little Island, Cork, Ireland",
    ein: "98-0048883",
    stateOrCountry: "Ireland (County Cork)",
  },
  acquisitionDate: "2023-03-31",
  percentPurchasedInPeriod: 90,
  percentPurchasedOnAcquisitionDate: 55,
  stockPrice: 2700000,
  acquisitionOrSellingCosts: 45000,
  targetLiabilities: 600000,
  recentlyPurchasedPercent: 90,
  nonrecentlyPurchasedPercent: 10,
  nonrecentlyPurchasedBasis: 300000,
  filerInAffiliatedGroup: false,
  targetInAffiliatedGroup: false,
  controlledForeignCorporation: false,
  controlledForeignCorporationInPrecedingFiveYears: true,
  effectivelyConnectedForeignCorporation: false,
  qualifyingForeignTarget: false,
  electingUnder1504dOr953d: false,
  domesticInternationalSalesCorporation: false,
  passiveForeignInvestmentCompany: true,
  pedigreedQualifiedElectingFund: false,
  fairMarketValues: { I: 95000, II: 50000, III: 430000, IV: 610000, V: 1500000, VI: 700000 },
  supplemental: {
    originalReturns: "2023 Form 1040",
    // The 2023 AGUB, $3,311,666.67, as reported: Class VI took the rest after Class V.
    previouslyReported: { I: 95000, II: 50000, III: 430000, IV: 610000, V: 1500000, VI: 626667 },
    reasons:
      "Earn-out: Orsolan paid $300,000 more for the Kestrel shares on April 30, 2025, and the gain recognition basis of its earlier shares rose with it.",
  },
};

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: JAHAR_USER_ID, taxYear: JAHAR_TAX_YEAR, suffix, value });

export const jaharFacts: TaxFactRow[] = [
  idFact("name.first", JAHAR.firstName),
  idFact("name.last", JAHAR.lastName),
  idFact("ssn", JAHAR.ssn),
  idFact("dob", "03/09/1981"),
  idFact("address.street", JAHAR.street),
  idFact("address.city", JAHAR.city),
  idFact("address.state", JAHAR.state),
  idFact("address.zip", JAHAR.zip),
  idFact("occupation", "Process engineer"),
  idFact("phone", "713-555-0188"),
  fact("wages", makeW2FactKey("gulfline"), w2, "W-2 from Gulfline Process Engineering LLC."),
  fact(
    "other",
    BRENMOOR_KEY,
    brenmoor,
    `${VERBAL}: the Brenmoor share purchase agreement, Halvard's Form 8023 and the appraisal.`,
  ),
  fact(
    "other",
    KESTREL_KEY,
    kestrel,
    `${VERBAL}: the 2023 Kestrel agreement, the 2023 Form 8883 and the 2025 earn-out payment.`,
  ),
];
