/*
 * The printed Schedules E of the return. One set for each Form 5471 copy
 * whose categories complete separate Schedule E (the chart, instructions
 * page 8, irs-5471-inst-2025::sec::schedule-a::b01): one Schedule E for each
 * separate category of income, and a TOTAL schedule when there is more than
 * one (::instructions-for-separate-schedules::b02, ::b04).
 */

import {
  getForeignCorporationScheduleEFacts,
  getForeignDisregardedEntityFacts,
  makeForeignCorporationPartFactKey,
  SCHEDULE_E_PART,
  type ForeignCorporationFilerCategory,
  type ForeignCorporationScheduleEValue,
  type ForeignDisregardedEntityFact,
  type ScheduleECategory,
} from "../../facts/index.js";
import type { ResolverInputs } from "../../resolverInputs.js";
import { unsupported, type Unsupported } from "../../types.js";
import { form5471Totals, type Form5471Copy } from "../5471/corporations.js";
import { withEntityTaxes } from "./entityTaxes.js";
import { categoryFigures, TOTAL_CODE, totalFigures, type ScheduleEFigures } from "./figures.js";
import type { CorporationTerms } from "./lines.js";

/*
 * The chart: "Separate Schedule E" is checked for Categories 1a, 1b, 1c, 4,
 * 5a, 5b and 5c, and "Schedule E-1 (included with separate Schedule E)" for
 * 1a, 1b, 4, 5a and 5b. Note 2: a related constructive U.S. shareholder
 * (1c, 5c) "only need to complete Schedule E (they can leave Schedule E-1
 * blank)". Note 1: an unrelated section 958(a) U.S. shareholder (1b, 5b) files
 * both Schedule E and Schedule E-1 "only if the filer claims deemed paid
 * foreign income taxes ... under section 960", which an individual claims on
 * Form 1118 under a section 962 election (5471-schedule-e-F1).
 */
export const SCHEDULE_E_CATEGORIES: readonly ForeignCorporationFilerCategory[] = [
  "1a",
  "1c",
  "4",
  "5a",
  "5c",
];
export const SCHEDULE_E1_CATEGORIES: readonly ForeignCorporationFilerCategory[] = ["1a", "4", "5a"];
export const SECTION_960_SCHEDULE_E_CATEGORIES: readonly ForeignCorporationFilerCategory[] = [
  "1b",
  "5b",
];

/* Valid separate category codes on Schedule E line a (irs-5471-inst-2025::sec::instructions-for-separate-schedules::b02, b04). */
export const SCHEDULE_E_CATEGORY_CODES = ["GEN", "PAS", "901j", "RBT PAS", "RBT GEN"] as const;

/* A stated line a code that Schedule E does not accept ("951A" belongs on GEN; "FB" is excluded). */
export function codeGap(code: string | undefined): Unsupported | undefined {
  if (code === undefined || code === TOTAL_CODE) return undefined;
  const known = (SCHEDULE_E_CATEGORY_CODES as readonly string[]).includes(code);
  return known
    ? undefined
    : unsupported(
        `Code "${code}" is not a valid separate category on Schedule E: do not complete a separate Schedule E for foreign branch (FB) or section 951A category income; section 951A PTEP taxes go on the GEN Schedule E (irs-5471-inst-2025::sec::instructions-for-separate-schedules::b02, b04).`,
      );
}

export interface ScheduleECopy {
  corporation: Form5471Copy;
  /* foreign_corporation.<slug>.schedule_e */
  partKey: string;
  /* Undefined while the fact is missing: the header prints, the lines stay blank. */
  answers?: ForeignCorporationScheduleEValue;
  /* Lines a to c. */
  heading?: Pick<ScheduleECategory, "code" | "sanctionedCountry" | "treatyCountry">;
  figures?: ScheduleEFigures;
  completesE1: boolean;
}

export interface Form5471ScheduleETotals {
  copies: ScheduleECopy[];
  /* The part keys of the corporations whose Schedule E still waits for an answer, and the entity facts whose Schedule J taxes wait for their Schedule E columns (entityTaxes.ts). */
  waiting: string[];
}

const hasAny = (
  categories: readonly ForeignCorporationFilerCategory[],
  wanted: readonly ForeignCorporationFilerCategory[],
) => categories.some((category) => wanted.includes(category));

/* A dormant corporation's summary filing is page 1 of Form 5471 only (::dormant-foreign-corporations::b01). */
const filesScheduleE = (copy: Form5471Copy, claimsSection960: boolean) =>
  copy.fact.dormantSummaryFiling !== true &&
  (hasAny(copy.fact.categories, SCHEDULE_E_CATEGORIES) ||
    (claimsSection960 && hasAny(copy.fact.categories, SECTION_960_SCHEDULE_E_CATEGORIES)));

function termsOf(copy: Form5471Copy, answers: ForeignCorporationScheduleEValue): CorporationTerms {
  return {
    functionalCurrency: copy.fact.functionalCurrency,
    period: { beginning: copy.fact.periodBeginning, ending: copy.fact.periodEnding },
    exchangeRateElection: answers.exchangeRateElection === true,
    exchangeRateElectionScope: answers.exchangeRateElectionScope,
  };
}

/* The copies of one corporation, and the keys whose answers are still missing. */
function corporationCopies(
  corporation: Form5471Copy,
  stated: ForeignCorporationScheduleEValue | undefined,
  claimsSection960: boolean,
  fdes: readonly ForeignDisregardedEntityFact[],
): { copies: ScheduleECopy[]; waitingOn: string[] } {
  const partKey = makeForeignCorporationPartFactKey(corporation.slug, SCHEDULE_E_PART);
  const completesE1 =
    hasAny(corporation.fact.categories, SCHEDULE_E1_CATEGORIES) ||
    (claimsSection960 && hasAny(corporation.fact.categories, SECTION_960_SCHEDULE_E_CATEGORIES));
  const base = { corporation, partKey, answers: stated, completesE1 };
  if (stated === undefined) return { copies: [base], waitingOn: [partKey] };
  const terms = termsOf(corporation, stated);
  const { answers, waitingOn } = withEntityTaxes(corporation, stated, fdes, terms);
  const categories = answers.categories;
  // While an entity's tax waits for its Schedule E columns, the lines stay blank: a total without it would be short.
  if (categories.length === 0 || waitingOn.length > 0) {
    return { copies: [{ ...base, answers }], waitingOn: [...waitingOn, partKey] };
  }
  const copies: ScheduleECopy[] = categories.map((category) => ({
    ...base,
    answers,
    heading: category,
    figures: categoryFigures(category, terms),
  }));
  if (copies.length > 1) {
    const figures = totalFigures(copies.map((copy) => copy.figures as ScheduleEFigures));
    copies.push({ ...base, answers, heading: { code: TOTAL_CODE }, figures });
  }
  const unanswered = answers.exchangeRateElection === undefined;
  const waits = unanswered || copies.some((copy) => copy.figures?.waits === true);
  return { copies, waitingOn: waits ? [partKey] : [] };
}

/* Every printed Schedule E, or undefined with no foreign corporation fact. */
export function scheduleETotals(inputs: ResolverInputs): Form5471ScheduleETotals | undefined {
  const corporations = form5471Totals(inputs);
  if (corporations === undefined) return undefined;
  const claimsSection960 = inputs.decisionByKey.get("decisions.scope.must_file_1118") === true;
  const fdes = getForeignDisregardedEntityFacts(inputs.facts);
  const answers = new Map(
    getForeignCorporationScheduleEFacts(inputs.facts).map((fact) => [fact.slug, fact.value]),
  );
  const copies: ScheduleECopy[] = [];
  const waiting: string[] = [];
  for (const corporation of corporations.copies.filter((copy) =>
    filesScheduleE(copy, claimsSection960),
  )) {
    const result = corporationCopies(
      corporation,
      answers.get(corporation.slug),
      claimsSection960,
      fdes,
    );
    copies.push(...result.copies);
    waiting.push(...result.waitingOn);
  }
  return { copies, waiting };
}
