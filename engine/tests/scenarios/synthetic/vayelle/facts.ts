/*
 * Synthetic: the Ostermeck family is made up (README.md). Every name, number
 * and address is invented. The Form 1095-A is in docs/ (made by
 * generate-docs.ts from the value below); each sourceNote names the made-up
 * document or answer.
 */

import {
  MARKETPLACE_MONTHS,
  PREMIUM_TAX_CREDIT_KEYS,
  SPOUSE_KEYS,
  makeDependentFactKey,
  makeMarketplaceCoverageFactKey,
  makeW2FactKey,
  type DependentFactValue,
  type MarketplaceCoverageFactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const VAYELLE_USER_ID = "vayelle-synthetic";
export const VAYELLE_TAX_YEAR = 2025;

const CREATED_AT = "2026-12-23T00:00:00Z";
const MADE_UP = "synthetic (made up for this scenario)";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: VAYELLE_USER_ID,
  taxYear: VAYELLE_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

const HOME = { line1: "718 Quillfeather Ln", city: "Yakima", state: "WA", zip: "98902" };
const TAXPAYER = { firstName: "Vayelle", lastName: "Ostermeck", ssn: "400-00-2961" };
const SPOUSE = { firstName: "Corran", lastName: "Ostermeck", ssn: "400-00-2962" };
const DAUGHTER = { firstName: "Isbet", lastName: "Ostermeck", ssn: "400-00-2963" };

const vayelleW2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Thornmere Orchard Supply",
  employerEin: "00-0000961",
  employerAddress: { line1: "40 Packhouse Rd", city: "Yakima", state: "WA", zip: "98903" },
  employee: { ...TAXPAYER, address: HOME },
  box1: 41_200,
  box2: 1_900,
  box3: 41_200,
  box4: 2_554.4,
  box5: 41_200,
  box6: 597.4,
};

const corranW2: W2FactValue = {
  owner: "spouse",
  employerName: "Lindquarry Upholstery Shop",
  employerEin: "00-0000962",
  employerAddress: { line1: "9 Tannery Ct", city: "Yakima", state: "WA", zip: "98901" },
  employee: { ...SPOUSE, address: HOME },
  box1: 26_800,
  box2: 1_300,
  box3: 26_800,
  box4: 1_661.6,
  box5: 26_800,
  box6: 388.6,
};

/* Isbet studies full time; a six-month paid placement brought her wages to $17,240. */
const isbet: DependentFactValue = {
  ...DAUGHTER,
  relationship: "Daughter",
  dob: "05/19/2005",
  monthsLivedWithYou: 12,
  livedInUs: true,
  usCitizenOrResident: true,
  fullTimeStudent: true,
  permanentlyDisabled: false,
};

const orrin: DependentFactValue = {
  firstName: "Orrin",
  lastName: "Ostermeck",
  ssn: "400-00-2964",
  relationship: "Son",
  dob: "10/02/2016",
  monthsLivedWithYou: 12,
  livedInUs: true,
  usCitizenOrResident: true,
};

/* The parents and Isbet: Orrin has the state's coverage for children. The advance payment counts on the parents' wages only. */
const MONTH = { enrollmentPremium: 1_145, slcspPremium: 1_290, advancePayment: 1_138 };
const coveredAllYear = (person: { firstName: string; lastName: string; ssn: string }) => ({
  name: `${person.firstName} ${person.lastName}`,
  ssn: person.ssn,
  startDate: "01/01/2025",
  endDate: "12/31/2025",
});

export const MARKETPLACE_COVERAGE: MarketplaceCoverageFactValue = {
  marketplaceId: "WA-0001",
  policyNumber: "0000296125",
  issuerName: "Cascadia Commons Health Plan",
  recipient: { name: "Vayelle Ostermeck", ssn: TAXPAYER.ssn },
  recipientSpouse: { name: "Corran Ostermeck", ssn: SPOUSE.ssn },
  policyStartDate: "01/01/2025",
  policyEndDate: "12/31/2025",
  address: { street: HOME.line1, city: HOME.city, state: HOME.state, zip: HOME.zip },
  coveredIndividuals: [TAXPAYER, SPOUSE, DAUGHTER].map(coveredAllYear),
  months: Array.from({ length: MARKETPLACE_MONTHS }, () => MONTH),
  annualTotals: {
    enrollmentPremium: MONTH.enrollmentPremium * MARKETPLACE_MONTHS,
    slcspPremium: MONTH.slcspPremium * MARKETPLACE_MONTHS,
    advancePayment: MONTH.advancePayment * MARKETPLACE_MONTHS,
  },
};

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: VAYELLE_USER_ID, taxYear: VAYELLE_TAX_YEAR, suffix, value });

const IDENTITY: TaxFactRow[] = [
  idFact("name.first", TAXPAYER.firstName),
  idFact("name.last", TAXPAYER.lastName),
  idFact("ssn", TAXPAYER.ssn),
  idFact("dob", "03/11/1979"),
  idFact("address.street", HOME.line1),
  idFact("address.city", HOME.city),
  idFact("address.state", HOME.state),
  idFact("address.zip", HOME.zip),
  idFact("occupation", "Warehouse clerk"),
  idFact("phone", "509-555-0162"),
  fact("identity", SPOUSE_KEYS.firstName, SPOUSE.firstName, MADE_UP),
  fact("identity", SPOUSE_KEYS.lastName, SPOUSE.lastName, MADE_UP),
  fact("identity", SPOUSE_KEYS.occupation, "Upholsterer", MADE_UP),
  fact("identity", SPOUSE_KEYS.ssn, SPOUSE.ssn, MADE_UP),
  fact("identity", SPOUSE_KEYS.dob, "08/24/1977", MADE_UP),
];

export const vayelleFacts: TaxFactRow[] = [
  ...IDENTITY,
  fact(
    "wages",
    makeW2FactKey("thornmere-orchard-supply"),
    vayelleW2,
    `W-2 from Thornmere Orchard Supply, ${MADE_UP}.`,
  ),
  fact(
    "wages",
    makeW2FactKey("lindquarry-upholstery-shop"),
    corranW2,
    `W-2 from Lindquarry Upholstery Shop, ${MADE_UP}.`,
  ),
  fact("dependents", makeDependentFactKey("isbet-ostermeck"), isbet, MADE_UP),
  fact("dependents", makeDependentFactKey("orrin-ostermeck"), orrin, MADE_UP),
  fact(
    "health_coverage",
    makeMarketplaceCoverageFactKey("wa-0001", "0000296125"),
    MARKETPLACE_COVERAGE,
    "Form 1095-A (docs/01-1095-a-cascadia-commons.pdf).",
  ),
  fact(
    "health_coverage",
    PREMIUM_TAX_CREDIT_KEYS.allocatesPolicyOrMarriageCalc,
    false,
    "Verbal: the plan covered only the three of them; married since 2003.",
  ),
  fact(
    "health_coverage",
    PREMIUM_TAX_CREDIT_KEYS.dependentsModifiedAgi,
    17_240,
    "Verbal: Isbet had to file, line 11a of her own Form 1040 is $17,240, nothing tax-exempt; Orrin had no income.",
  ),
];
