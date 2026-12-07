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
import { roundDollars } from "../../money.js";
import type { ResolverInputs } from "../../resolverInputs.js";
import { unsupported, type Unsupported } from "../../types.js";
import { digitsOf } from "../5471/copy.js";
import { form5471Totals, type Form5471Copy } from "../5471/corporations.js";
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
  /* Set when a CFC-owned Form 8858 Schedule J reports nonzero income taxes not accounted for in directTaxes (5471-schedule-e-F11). */
  unaccountedFdeTaxGap?: Unsupported;
}

export interface Form5471ScheduleETotals {
  copies: ScheduleECopy[];
  /* The part keys of the corporations whose Schedule E still waits for an answer. */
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

const normalizedId = (value: string | undefined) => (value ?? "").trim().toUpperCase();
const normalizedDigits = (value: string | undefined) =>
  value === undefined ? "" : digitsOf(value);

function fdeOwnedByCorporation(
  fde: ForeignDisregardedEntityFact,
  corporation: Form5471Copy,
): boolean {
  if ((fde.value.owner ?? "taxpayer") !== corporation.fact.owner) return false;
  if (fde.value.taxOwner.kind !== "cfc") return false;
  const party = fde.value.taxOwner.party;
  const corpEin = normalizedDigits(corporation.fact.ein);
  const partyEin = normalizedDigits(party.usIdentifyingNumber);
  if (corpEin !== "" && partyEin !== "" && corpEin === partyEin) return true;
  const corpRef = normalizedId(corporation.fact.referenceId);
  const partyRef = normalizedId(party.referenceId);
  return corpRef !== "" && partyRef !== "" && corpRef === partyRef;
}

function fdeAccountedInScheduleE(
  fde: ForeignDisregardedEntityFact,
  answers: ForeignCorporationScheduleEValue,
): boolean {
  const fdeEin = normalizedDigits(fde.value.ein);
  const fdeRef = normalizedId(fde.value.referenceId);
  const fdeName = fde.value.nameAndAddress.trim().toLowerCase();
  const rows = answers.categories.flatMap((category) => category.directTaxes ?? []);
  return rows.some((row) => {
    const payorDigits = normalizedDigits(row.payorId);
    if (fdeEin !== "" && payorDigits !== "" && fdeEin === payorDigits) return true;
    const payorRef = normalizedId(row.payorId);
    if (fdeRef !== "" && payorRef !== "" && fdeRef === payorRef) return true;
    const payorName = row.payorName.trim().toLowerCase();
    return payorName !== "" && fdeName.startsWith(payorName);
  });
}

function unaccountedFdeTaxGapOf(
  corporation: Form5471Copy,
  answers: ForeignCorporationScheduleEValue | undefined,
  fdes: readonly ForeignDisregardedEntityFact[],
): Unsupported | undefined {
  if (answers === undefined) return undefined;
  const missing = fdes.find(
    (fde) =>
      fdeOwnedByCorporation(fde, corporation) &&
      (fde.value.incomeTaxes ?? []).some((tax) => roundDollars(tax.amount) !== 0) &&
      !fdeAccountedInScheduleE(fde, answers),
  );
  return missing === undefined
    ? undefined
    : unsupported(
        `CFC-owned Form 8858 for ${missing.value.nameAndAddress} reports Schedule J foreign income taxes that are not accounted for in ${corporation.fact.name}'s Schedule E directTaxes (irs-5471-inst-2025::sec::question-3a::b01; 26 CFR 1.901-2(f)(4)(ii)). Include those FDE/FB taxes on Schedule E with their tax base and income group.`,
      );
}

/* The copies of one corporation, and whether an answer is still missing. */
function corporationCopies(
  corporation: Form5471Copy,
  answers: ForeignCorporationScheduleEValue | undefined,
  claimsSection960: boolean,
  fdes: readonly ForeignDisregardedEntityFact[],
): { copies: ScheduleECopy[]; waits: boolean } {
  const partKey = makeForeignCorporationPartFactKey(corporation.slug, SCHEDULE_E_PART);
  const completesE1 =
    hasAny(corporation.fact.categories, SCHEDULE_E1_CATEGORIES) ||
    (claimsSection960 && hasAny(corporation.fact.categories, SECTION_960_SCHEDULE_E_CATEGORIES));
  const unaccountedFdeTaxGap = unaccountedFdeTaxGapOf(corporation, answers, fdes);
  const base = { corporation, partKey, answers, completesE1, unaccountedFdeTaxGap };
  const categories = answers?.categories ?? [];
  if (answers === undefined || categories.length === 0) return { copies: [base], waits: true };
  const terms = termsOf(corporation, answers);
  const copies: ScheduleECopy[] = categories.map((category) => ({
    ...base,
    heading: category,
    figures: categoryFigures(category, terms),
  }));
  if (copies.length > 1) {
    const figures = totalFigures(copies.map((copy) => copy.figures as ScheduleEFigures));
    copies.push({ ...base, heading: { code: TOTAL_CODE }, figures });
  }
  const unanswered = answers.exchangeRateElection === undefined;
  return { copies, waits: unanswered || copies.some((copy) => copy.figures?.waits === true) };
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
    if (result.waits) waiting.push(result.copies[0]!.partKey);
  }
  return { copies, waiting };
}
