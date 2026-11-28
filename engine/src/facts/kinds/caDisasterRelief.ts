/*
 * FTB 3872: an impacted taxpayer asks the Franchise Tax Board for an
 * additional relief period, because California's postponement of a disaster's
 * tax deadlines ends before the federal one (ca-3872-inst-2025::sec::b-who-must-file::b01).
 * The taxpayer states every answer: the disaster, the address during it, both
 * postponement periods and the kinds of supporting documentation. No answer
 * comes from an official FTB document, and the documentation itself is given
 * to the FTB only "upon request" (::part-ii-supporting-documentation::b01).
 * One fact for each disaster: Part I has room for one, so each request is its
 * own copy of the form (state/ca/index.ts).
 */

type FactRow = { key: string; value: unknown; category: string };

/* Part II line 1, boxes a to g (ca-3872-inst-2025::sec::part-ii-supporting-documentation and its parts). */
export const CA_DISASTER_DOCUMENTATION = [
  "fema_approval_letter",
  "insurance_claim",
  "relief_assistance_verification",
  "records_in_disaster_area",
  "sba_loan_award_letter",
  "law_enforcement_report",
  "other",
] as const;

export type CaDisasterDocumentation = (typeof CA_DISASTER_DOCUMENTATION)[number];

/*
 * Part I line 3. DECISION (2026-11-28, by the author): the form face names
 * the line "Location of the disaster (address, city, county, state, and zip
 * code)" (ca-3872-face-2025::sec::face-part-i::b01), and the instruction says "Enter
 * the address during disaster, must be your principal residence or principal
 * place of business during the disaster"
 * (ca-3872-inst-2025::sec::line-3-location-of-the-disaster::b01). The fact
 * holds the address of the instruction: a form's own instructions decide how
 * the form is filled. It is not the home address at filing, which can differ.
 */
export interface CaDisasterLocation {
  street: string;
  city: string;
  county: string;
  /* Two letters. */
  state: string;
  zip: string;
}

export interface CaDisasterReliefFactValue {
  /* Part I line 1: the disaster's name, its FEMA number, or both (::line-1-…::b01). */
  disasterName?: string;
  femaNumber?: string;
  /* Part I line 2: the date the disaster began, YYYY-MM-DD (::line-2-date-of-disaster::b01). */
  dateBegan?: string;
  /* Part I line 3: the principal residence or principal place of business during the disaster. */
  location?: CaDisasterLocation;
  /*
   * The last day of the federal postponement period (26 CFR 301.7508A-1(d)(3)),
   * YYYY-MM-DD; null when the IRS postponed nothing for the taxpayer. Absent: not stated.
   */
  federalPostponementEnds?: string | null;
  /*
   * The last day of the state postponement period that the Director of Finance
   * set, YYYY-MM-DD; null when there is none ("if any", ::b-who-must-file::b01).
   * Absent: not stated.
   */
  statePostponementEnds?: string | null;
  /* Part II line 1: each kind of documentation the taxpayer will give the FTB on request. */
  documentation?: CaDisasterDocumentation[];
  /* Part II line 2: why the taxpayer is entitled to relief; required with box g (::g-other::b01). */
  explanation?: string;
  /* Part III: the spouse's telephone, for a joint request filed without the return. */
  spousePhone?: string;
}

export const CA_DISASTER_RELIEF_CATEGORY = "other";

/* One fact for each disaster: `ca_disaster_relief.<slug>`. */
const DISASTER_RELIEF_PREFIX = "ca_disaster_relief.";

export function makeCaDisasterReliefFactKey(disasterSlug: string): string {
  return `${DISASTER_RELIEF_PREFIX}${disasterSlug}`;
}

export function isCaDisasterReliefFactKey(key: string): boolean {
  const parts = key.split(".");
  return parts.length === 2 && `${parts[0]}.` === DISASTER_RELIEF_PREFIX && parts[1] !== "";
}

/* The key of a return's one request, and the one asked for when the form files with none stated. */
export const CA_DISASTER_RELIEF_KEY = makeCaDisasterReliefFactKey("request");

export interface CaDisasterReliefFact {
  key: string;
  value: Partial<CaDisasterReliefFactValue>;
}

/* Each request, as stated, in fact order; a value that is not an object is no request. */
export function getCaDisasterReliefRequests(facts: ReadonlyArray<FactRow>): CaDisasterReliefFact[] {
  return facts
    .filter((row) => isCaDisasterReliefFactKey(row.key))
    .filter(
      (row) => typeof row.value === "object" && row.value !== null && !Array.isArray(row.value),
    )
    .map((row) => ({ key: row.key, value: row.value as Partial<CaDisasterReliefFactValue> }));
}
