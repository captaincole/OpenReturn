/*
 * Form 7220, Prevailing Wage and Apprenticeship (PWA) Verification and
 * Corrections. "Use Form 7220 to report information for each facility that
 * you're claiming increased credit or deduction amounts for satisfying certain
 * PWA requirements ... file a separate Form 7220 for each facility"
 * (irs-7220-inst-2025::sec::purpose-of-form::b01): one facility fact is one
 * Form 7220, with its Part I answers and the rows of Parts II to V. The
 * taxpayer states every answer from the payroll records of the taxpayer and
 * its contractors; no information return reports them.
 *
 * "Facility" also means a property, project, technology, equipment or
 * residence (the same block). The engine figures the columns the form
 * computes: Part II column (h), Part III column (i), Part IV columns (f) and
 * (g)(iii), and every total.
 */

type FactRow = { key: string; value: unknown; category: string };

/* Line 6: the form that claims the increased amount (irs-7220-face-2025::sec::face-part-i::b01). */
export const PWA_CREDIT_FORMS = [
  "3468_part_iii",
  "3468_part_v",
  "3468_part_vi",
  "7205",
  "7210",
  "7211",
  "7213_part_ii",
  "7218",
  "8835",
  "8908",
  "8911_schedule_a_part_ii",
  "8933",
] as const;
export type PwaCreditForm = (typeof PWA_CREDIT_FORMS)[number];

/* The first three columns of every table: who employs the workers, and their Davis-Bacon classification. */
export interface PwaEmployer {
  /* Column (a): the entity that directly employs them (the taxpayer, a contractor or a subcontractor). */
  employer: string;
  /* Column (b): its EIN, "12-3456789". */
  ein: string;
  /* Column (c): the labor or work classification ("Electrician"). */
  classification: string;
}

/* Part II: one classification of laborers and mechanics (irs-7220-inst-2025::sec::column-a::b01). */
export interface PwaWageRow extends PwaEmployer {
  /* Column (d): the number of laborers and mechanics. */
  workers: number;
  /* Column (e): the total hours they worked, apprentices included, in whole hours. */
  hours: number;
  /* Column (f): the total hourly wages paid to them, dollars. */
  wages: number;
  /* Column (g): the total bona fide fringe benefits paid to them, dollars. */
  fringeBenefits: number;
}

/* Part III: one classification of qualified apprentices (irs-7220-inst-2025::sec::column-a-2::b01). */
export interface PwaApprenticeRow extends PwaEmployer {
  /* Column (d): the number of qualified apprentices. */
  apprentices: number;
  /* Column (e): the total labor hours they worked. */
  hours: number;
  /* Column (f): the total hourly wages paid to them, dollars. */
  wages: number;
  /* Column (g): the total bona fide fringe benefits paid to them, dollars. */
  fringeBenefits: number;
  /*
   * Column (h): the labor hours for which the labor hours requirement or the
   * participation requirement was not met; 0 when both were met. Asked on every
   * row: the engine does not figure it.
   */
  hoursShort: number;
}

/* Part IV: one classification with prevailing wage correction payments (irs-7220-inst-2025::sec::column-a-3::b01). */
export interface PwaCorrectionRow extends PwaEmployer {
  /* Column (d): the workers for whom the penalty waiver of Regulations section 1.45-7(c)(6) is relied on; absent: none. */
  workersUnderWaiver?: number;
  /* Column (e): the workers for whom a $5,000 penalty is paid; absent: none. */
  workersWithPenalty?: number;
  /* Column (g)(i): the correction payments (wages owed less wages paid), dollars. */
  correctionPayments: number;
  /* Column (g)(ii): the interest paid on them, dollars. */
  interest: number;
}

/* Part V: one request for qualified apprentices (irs-7220-inst-2025::sec::column-a-4::b01). */
export interface PwaGoodFaithRow extends PwaEmployer {
  /* Column (d): the apprentices requested from the registered apprenticeship program. */
  apprenticesRequested: number;
  /* Column (e): the hours needed to meet the labor hours requirement. */
  hoursNeeded: number;
  /* Column (f): the hours for which apprentices were requested and denied. */
  hoursDenied: number;
  /* Column (g) "denied" (in whole or in part) or column (h) "no_response" (deemed denial). */
  response: "denied" | "no_response";
}

export interface PwaFacilityFactValue {
  /*
   * The fact of the credit this Form 7220 supports, when the engine has one
   * ("investment_credit.property.<slug>" for a Form 3468 property). Form 3468
   * finds its Form 7220 by this key.
   */
  creditFactKey?: string;
  /* Line 6: the form that claims the increased amount. Printed only for a facility placed in service this year. */
  claimedOn: PwaCreditForm;
  /* Line 1: the IRS registration number, with an elective payment or transfer election only. */
  registrationNumber?: string;
  /* Line 2a. */
  description: string;
  /* Line 2b, if the facility has one. */
  address?: string;
  /* Line 2c: decimal degrees, north and east positive. */
  coordinates?: { latitude: number; longitude: number };
  /* Line 3, YYYY-MM-DD: the beginning of construction. */
  constructionBegan: string;
  /* Line 4, YYYY-MM-DD: the date originally placed in service (45L: the date the home was acquired). Line 5 follows from it. */
  placedInService: string;
  /* Line 7: the work was done under a qualifying project labor agreement. */
  projectLaborAgreement: boolean;
  /*
   * Asked only with line 7 Yes and correction payments (line 8 Yes): every
   * correction payment was paid on or before the date the increased amount is
   * claimed (irs-7220-inst-2025::sec::project-labor-agreements-plas::b01).
   */
  correctionsPaidByClaimDate?: boolean;
  /* Line 10: alterations or repairs were done during the tax year. No needs a signed statement (attachment). */
  alterationsOrRepairs: boolean;
  /* Part II rows. Needed when the facility was placed in service this year or line 10 is Yes. */
  wages?: PwaWageRow[];
  /* Part III rows. Needed when the facility was placed in service this year (not for Form 8908 or Form 7213). */
  apprentices?: PwaApprenticeRow[];
  /* Line 8 and Part IV: the correction payments made; an empty list means line 8 No. */
  corrections?: PwaCorrectionRow[];
  /*
   * Line 9 and Part V: the requests for which the Good Faith Effort Exception
   * is relied on; an empty list means line 9 No. Asked only for a facility
   * placed in service this year (not for Form 8908 or Form 7213).
   */
  goodFaithRequests?: PwaGoodFaithRow[];
}

export interface PwaFacilityFact {
  key: string;
  value: PwaFacilityFactValue;
}

const CATEGORY = "other";
const PREFIX = "pwa.facility.";

/* The explicit decision whether Form 7220 files; false keeps it off the return with facility facts stated. */
export const MUST_FILE_7220_DECISION = "decisions.scope.must_file_7220";

export const makePwaFacilityFactKey = (slug: string): string => `${PREFIX}${slug}`;

export const isPwaFacilityFactKey = (key: string): boolean =>
  key.startsWith(PREFIX) && key.length > PREFIX.length && !key.slice(PREFIX.length).includes(".");

/* The slug of a facility key: "pwa.facility.mesa-solar" → "mesa-solar". */
export const pwaFacilitySlug = (key: string): string => key.slice(PREFIX.length);

/* Every facility fact, the last row of each key, in the order first recorded: the order of the Forms 7220. */
export function getPwaFacilityFacts(facts: ReadonlyArray<FactRow>): PwaFacilityFact[] {
  const byKey = new Map<string, FactRow>();
  for (const row of facts) {
    if (row.category === CATEGORY && isPwaFacilityFactKey(row.key)) byKey.set(row.key, row);
  }
  return [...byKey.values()].map((row) => ({
    key: row.key,
    value: row.value as PwaFacilityFactValue,
  }));
}

/*
 * The Form 7220 fact a credit fact waits for, by its slug:
 * "investment_credit.property.mesa-solar" → "pwa.facility.mesa-solar".
 */
export const pwaFacilityKeyFor = (creditFactKey: string): string =>
  makePwaFacilityFactKey(creditFactKey.slice(creditFactKey.lastIndexOf(".") + 1));

/*
 * A Form 7220 covers a credit fact when it names it (creditFactKey), or names
 * none and has the key the credit fact waits for (pwaFacilityKeyFor).
 */
export const pwaCovers = (facility: PwaFacilityFact, creditFactKey: string): boolean =>
  facility.value.creditFactKey === creditFactKey ||
  (facility.value.creditFactKey === undefined && facility.key === pwaFacilityKeyFor(creditFactKey));

/* The Forms 7220 that cover a credit fact. */
export const pwaFacilitiesFor = (
  facilities: ReadonlyArray<PwaFacilityFact>,
  creditFactKey: string,
): PwaFacilityFact[] => facilities.filter((facility) => pwaCovers(facility, creditFactKey));

/* Line 6 for a Form 3468 property, by the part that figures its credit (irs-3468-inst-2025::sec::what-s-new::b01). */
export const PWA_CLAIM_OF_INVESTMENT_PART: Readonly<Record<string, PwaCreditForm>> = {
  advanced_energy: "3468_part_iii",
  clean_electricity: "3468_part_v",
  energy: "3468_part_vi",
};
