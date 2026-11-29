/*
 * Made-up taxpayer (README.md): a single full-year California resident in
 * Sacramento, a partner in a limited partnership that rehabilitated a
 * certified historic brick warehouse into lofts in 2023 and passed her a
 * State Historic Rehabilitation Tax Credit, which her 2023 return used in
 * full. The partnership sold the building in 2025, so part of the credit is
 * recaptured. Every name, number and address is invented. The Schedule K-1
 * (565) is not in the engine: its credit, recapture and dates are her
 * answers, and its income is left out, so this scenario tests the recapture.
 */

import {
  CA_HISTORIC_REHAB_KEYS,
  makeW2FactKey,
  type CaHistoricRehabAllocationFactValue,
  type CaHistoricRehabRecaptureFactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const MYRELLE_USER_ID = "myrelle-synthetic";
export const MYRELLE_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-28T00:00:00Z";
const HOME = { line1: "2207 Capitol Grove Way", city: "Sacramento", state: "CA", zip: "95816" };
const TAXPAYER = { firstName: "Myrelle", lastName: "Ostrander", ssn: "400-00-3836" };

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: MYRELLE_USER_ID,
  taxYear: MYRELLE_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: MYRELLE_USER_ID, taxYear: MYRELLE_TAX_YEAR, suffix, value });

/* One W-2 from a Sacramento employer. */
const w2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Rivergate Water Engineering Inc",
  employerEin: "12-3803836",
  employerAddress: { line1: "500 Capitol Mall", city: "Sacramento", state: "CA", zip: "95814" },
  employee: { ...TAXPAYER, address: HOME },
  box1: 240000,
  box2: 48000,
  box3: 176100,
  box4: 10918.2,
  box5: 240000,
  box6: 3480,
  box14: [{ label: "CA SDI", amount: 2880 }],
  box15: "CA",
  box16: 240000,
  box17: 19000,
};

/*
 * The confirmation number the partnership's K-1 reports. The credit was
 * first claimed on her 2023 return, so 2025 has no current credit.
 */
const allocation: CaHistoricRehabAllocationFactValue = {
  confirmationNumber: "SHRTC-23-0112",
  generatedBy: "pass_through_entity",
  entityName: "Delta Brickworks Lofts LP",
  entityIdType: "fein",
  entityId: "123403835",
  currentYearCredit: 0,
  qualifiedResidence: false,
};

/* The building was placed in service on June 15, 2023 and sold on September 30, 2025. */
const recapture: CaHistoricRehabRecaptureFactValue = {
  event: "disposition",
  creditAllowed: 40000,
  placedInService: "2023-06-15",
  eventDate: "2025-09-30",
};

export const myrelleFacts: TaxFactRow[] = [
  idFact("name.first", TAXPAYER.firstName),
  idFact("name.last", TAXPAYER.lastName),
  idFact("ssn", TAXPAYER.ssn),
  idFact("dob", "11/02/1977"),
  idFact("address.street", HOME.line1),
  idFact("address.city", HOME.city),
  idFact("address.state", HOME.state),
  idFact("address.zip", HOME.zip),
  idFact("address.county", "Sacramento"),
  idFact("occupation", "Hydrologist"),
  idFact("phone", "916-555-0129"),
  fact("wages", makeW2FactKey("rivergate"), w2, "W-2 from Rivergate Water Engineering Inc."),
  fact("health_coverage", "health_coverage.full_year_mec", true, "Verbal: employer plan all year."),
  fact("other", "use_tax.owed_amount", 0, "Verbal: no out-of-state purchases."),
  fact(
    "state_local_tax",
    CA_HISTORIC_REHAB_KEYS.allocation,
    allocation,
    "Schedule K-1 (565) from Delta Brickworks Lofts LP, credits statement.",
  ),
  fact(
    "other",
    CA_HISTORIC_REHAB_KEYS.carryover,
    0,
    "Verbal: her 2023 return used the whole credit.",
  ),
  fact(
    "state_local_tax",
    CA_HISTORIC_REHAB_KEYS.recapture,
    recapture,
    "Schedule K-1 (565) from Delta Brickworks Lofts LP, line 20c statement; her 2023 FTB 3835 line 5a.",
  ),
];
