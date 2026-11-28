/*
 * A made-up single filer (README.md): every name and amount is invented. The
 * W-2 fact is the boxes as the document would print them; the photography
 * studio's amounts are what Doesine states from her books. The two installer
 * invoices are in docs/ (made by generate-docs.ts from the values below); the
 * location, the census tract, the permit, the use and the PWA answer are her
 * answers.
 */

import {
  makeBusinessFactKey,
  makeRefuelingPropertyFactKey,
  makeW2FactKey,
  type BusinessFactValue,
  type RefuelingPropertyFactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const DOESINE_USER_ID = "doesine-synthetic";
export const DOESINE_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-28T00:00:00Z";
const MADE_UP = "synthetic (made up for this scenario)";
const VERBAL = "Verbal, 2026-11-28";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: DOESINE_USER_ID,
  taxYear: DOESINE_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

export const DOESINE = {
  firstName: "Doesine",
  lastName: "Tallmoor",
  ssn: "400-00-8916",
  street: "1418 West Riverside Ridge Drive",
  city: "Spokane",
  state: "WA",
  zip: "99201",
};

export const STUDIO = {
  name: "Tallmoor Studio",
  street: "905 East Sprague Avenue",
  city: "Spokane",
  state: "WA",
  zip: "99202",
};

const address = {
  line1: DOESINE.street,
  city: DOESINE.city,
  state: DOESINE.state,
  zip: DOESINE.zip,
};

// Her W-2 from Inland Basin Health (made up).
const w2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Inland Basin Health",
  employerEin: "00-0008916",
  employerAddress: {
    line1: "300 North Division Street",
    city: "Spokane",
    state: "WA",
    zip: "99202",
  },
  employee: { firstName: DOESINE.firstName, lastName: DOESINE.lastName, ssn: DOESINE.ssn, address },
  box1: 104000,
  box2: 17500,
  box3: 104000,
  box4: 6448,
  box5: 104000,
  box6: 1508,
};

/* Her portrait and event photography studio (Schedule C), with an electric van for shoots on location. */
const studio: BusinessFactValue = {
  owner: "taxpayer",
  activity: "Portrait and event photography",
  code: "541920",
  name: STUDIO.name,
  address: { street: STUDIO.street, city: STUDIO.city, state: STUDIO.state, zip: STUDIO.zip },
  accountingMethod: "cash",
  materiallyParticipated: true,
  startedThisYear: false,
  paymentsRequire1099: false,
  sellsGoods: false,
  grossReceipts: 52000,
  expenses: {
    advertising: 1900,
    carAndTruck: 3100,
    insurance: 1450,
    rentOtherProperty: 9600,
    supplies: 2800,
    utilities: 1350,
  },
  specifiedService: false,
  w2WagesPaid: 0,
  qualifiedPropertyUbia: 0,
};

/*
 * The home charger: one port in the garage, $6,250 with its circuit and
 * labor. The van charges there for studio work 40% of the time, so the
 * charger has both parts: 6% of $2,500 (no PWA) and 30% of $3,750, which
 * reaches the $1,000 limit.
 */
export const HOME_CHARGER: RefuelingPropertyFactValue = {
  description: "Level 2 charger, one port, home garage",
  address: `${DOESINE.street}, ${DOESINE.city}, ${DOESINE.state} ${DOESINE.zip}`,
  latitude: "47.659214",
  longitude: "-117.438205",
  constructionBeganDate: "2025-05-12",
  placedInServiceDate: "2025-05-16",
  eligibleCensusTract: true,
  censusTractGeoid: "53063002500",
  permitNumber: "SPK-TEST-25-0512",
  cost: 6250,
  businessUsePercent: 40,
  meetsPwaRequirements: false,
  mainHome: true,
};

/*
 * The studio's fast charger: one port in its lot, used only for the business.
 * Work began on December 5, 2022, before January 29, 2023, so line 13 is
 * "Yes" with no PWA test: 30% of $21,400.
 */
export const STUDIO_CHARGER: RefuelingPropertyFactValue = {
  description: "DC fast charger, one port, studio parking lot",
  address: `${STUDIO.street}, ${STUDIO.city}, ${STUDIO.state} ${STUDIO.zip}`,
  latitude: "47.65671",
  longitude: "-117.39598",
  constructionBeganDate: "2022-12-05",
  placedInServiceDate: "2025-03-18",
  eligibleCensusTract: true,
  censusTractGeoid: "53063003500",
  permitNumber: "SPK-TEST-22-1205",
  cost: 21400,
  businessUsePercent: 100,
};

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: DOESINE_USER_ID, taxYear: DOESINE_TAX_YEAR, suffix, value });

export const doesineFacts: TaxFactRow[] = [
  idFact("name.first", DOESINE.firstName),
  idFact("name.last", DOESINE.lastName),
  idFact("ssn", DOESINE.ssn),
  idFact("dob", "10/09/1986"),
  idFact("address.street", DOESINE.street),
  idFact("address.city", DOESINE.city),
  idFact("address.state", DOESINE.state),
  idFact("address.zip", DOESINE.zip),
  idFact("occupation", "Pharmacist and photographer"),
  idFact("phone", "509-555-0186"),
  fact("wages", makeW2FactKey("inland-basin-health"), w2, `W-2, ${MADE_UP}.`),
  fact(
    "self_employment",
    makeBusinessFactKey("tallmoor-studio"),
    studio,
    `${VERBAL}: the studio's books.`,
  ),
  fact(
    "other",
    makeRefuelingPropertyFactKey("home-charger"),
    HOME_CHARGER,
    "Installer's invoice (docs/01-invoice-home-charger.pdf); location, census tract, permit, use, PWA and main home stated by Doesine.",
  ),
  fact(
    "other",
    makeRefuelingPropertyFactKey("studio-charger"),
    STUDIO_CHARGER,
    "Installer's invoice (docs/02-invoice-studio-charger.pdf); location, census tract, permit and use stated by Doesine.",
  ),
];
