/*
 * What Form 1040 line 27a reads from facts: the EIC answers (eic.* keys), the
 * qualifying-child counts, and whether the filer is self-employed (Step 5,
 * question 2). eicQuestions lists the answers to ask, only while the EIC is
 * still possible, so a filer over the income limit is never asked.
 */

import {
  DATE_OF_DEATH_KEYS,
  EIC_KEYS,
  FILER_ITIN_KEYS,
  NET_INVESTMENT_INCOME_KEYS,
  RENTAL_KEYS,
  SPOUSE_KEYS,
  businessesOnReturn,
  farmsOnReturn,
  filerNumberKind,
  filerSsnNotValid,
  getFarmRentalFacts,
  isNonresidentSpouseElection,
  isW2FactKey,
  readDateOfDeath,
  type Decedent,
  type W2FactValue,
} from "../../facts/index.js";
import {
  factsInCategory,
  filingStatusOf,
  text,
  type ResolverInputs,
} from "../../resolverInputs.js";
import { resolve2555Info } from "../2555/resolveInfo.js";
import { form8862EicPart } from "../8862/eicPart.js";
import type { EicAnswers } from "./credit.js";
import { noChildEicAge } from "./noChildAge.js";
import { eicMayApply } from "./possible.js";
import { eicQualifyingChildren } from "./qualifyingChild.js";

export interface EicLineInfo extends EicAnswers {
  /** A business on the return: Step 5, question 2 sends the filer to Worksheet B. */
  selfEmployed: boolean;
  /** A W-2 with box 13 "Statutory employee" checked: Worksheet B Part 3, not modeled. */
  statutoryEmployee: boolean;
  /** The dependent facts whose qualifying-child test waits on an answer. */
  openDependentKeys: string[];
}

/** Line 27a's slot, filled by the 1040 resolver; Schedule 8812 line 24 reads it too. */
export interface EicLineSlot {
  earnedIncomeCredit?: EicLineInfo;
}

const answer = (inputs: ResolverInputs, key: string) =>
  inputs.factByKey.get(key) as boolean | undefined;

export function resolveEicLineInfo(inputs: ResolverInputs): EicLineInfo {
  const joint = filingStatusOf(inputs) === "married_filing_jointly";
  const { children, withSsn, open, childrenOpen } = eicQualifyingChildren(inputs);
  const w2s = factsInCategory(inputs, "wages")
    .filter((row) => isW2FactKey(row.key))
    .map((row) => row.value as W2FactValue);
  return {
    qualifyingChildren: children.length,
    childrenWithSsn: withSsn.length,
    childrenOpen,
    nonresidentAlien: answer(inputs, EIC_KEYS.nonresidentAlien),
    nonresidentSpouseElection:
      joint &&
      isNonresidentSpouseElection(
        inputs.factByKey.get(NET_INVESTMENT_INCOME_KEYS.nonresidentSpouseElection),
      ),
    qualifyingChildOfAnother: answer(inputs, EIC_KEYS.qualifyingChildOfAnother),
    mainHomeInUs: answer(inputs, EIC_KEYS.mainHomeInUs),
    claimableAsDependent: answer(inputs, EIC_KEYS.claimableAsDependent),
    deniedInEarlierYear: answer(inputs, EIC_KEYS.deniedInEarlierYear),
    barredByIrs: answer(inputs, EIC_KEYS.barredByIrs),
    form8862: form8862EicPart(inputs).check,
    // Living apart all year covers the last 6 months; the 1040 then skips that question.
    livedApartLastSixMonths:
      answer(inputs, SPOUSE_KEYS.livedApartAllYear) === true
        ? true
        : answer(inputs, SPOUSE_KEYS.livedApartLastSixMonths),
    legallySeparatedApartAtYearEnd: answer(inputs, SPOUSE_KEYS.legallySeparatedApartAtYearEnd),
    filesForm2555: resolve2555Info(inputs).mustFile?.["form-2555"]?.value === true,
    taxpayerItin: answer(inputs, FILER_ITIN_KEYS.taxpayer),
    spouseItin: joint ? answer(inputs, FILER_ITIN_KEYS.spouse) : undefined,
    taxpayerSsnNotValid: filerSsnNotValid(inputs.factByKey, "taxpayer"),
    spouseSsnNotValid: joint && filerSsnNotValid(inputs.factByKey, "spouse"),
    // MANUAL EDIT: a farm is self-employment too (Worksheet B line 2a, Schedule F line 34).
    selfEmployed:
      businessesOnReturn(inputs.facts, joint).businesses.length > 0 ||
      farmsOnReturn(inputs.facts, joint).farms.length > 0,
    statutoryEmployee: w2s.some((w2) => w2.box13?.statutoryEmployee === true),
    openDependentKeys: open.map((dependent) => dependent.sourceFact.key),
  };
}

/*
 * Step 4, question 2 for the taxpayer, or either spouse on a joint return, at
 * a 2025 date of death for one who died (noChildEicAge); false while a date is missing.
 */
function noChildAgeInRange(inputs: ResolverInputs, joint: boolean): boolean {
  const people: Array<[string, Decedent]> = [
    ["identity.dob", "taxpayer"],
    ...(joint ? [[SPOUSE_KEYS.dob, "spouse"] as [string, Decedent]] : []),
  ];
  return people.some(
    ([dobKey, person]) =>
      noChildEicAge(
        text(inputs, dobKey),
        readDateOfDeath(inputs.factByKey.get(DATE_OF_DEATH_KEYS[person])),
      ) === true,
  );
}

/*
 * Step 3, questions 4 and 5 for MFS (irs-1040-inst-2025::sec::no-continue-4::b01):
 * the 1040 page 1 asks the same two keys, so Cade asks them once.
 */
function separatedSpouseQuestions(info: EicLineInfo): Record<string, unknown> {
  return {
    [SPOUSE_KEYS.livedApartLastSixMonths]: info.livedApartLastSixMonths,
    ...(info.livedApartLastSixMonths === false
      ? { [SPOUSE_KEYS.legallySeparatedApartAtYearEnd]: info.legallySeparatedApartAtYearEnd }
      : {}),
  };
}

// Step 1, question 1: three or more children set the largest limit.
const MOST_CHILDREN = 3;

/*
 * A dependent whose qualifying-child test waits on its residency, student or
 * disability answer holds Step 1 while the largest limit can be met. Schedule
 * 8812 asks only the answers its own credits need, so line 27a asks again.
 */
function openDependentQuestions(info: EicLineInfo): Record<string, unknown> {
  if (!info.childrenOpen) return {};
  return Object.fromEntries(info.openDependentKeys.map((key) => [key, undefined]));
}

/*
 * The EIC is still possible (eicMayApply) for this filer: with an open
 * dependent at the largest limit; with a qualifying child at its count; with
 * none, for a single, surviving spouse or joint filer of the right age (a
 * head of household or MFS filer without one stops at Step 4, question 1, or
 * is a gap).
 */
function eicStillPossible(inputs: ResolverInputs, info: EicLineInfo): boolean {
  if (info.filesForm2555 === true) return false;
  if (info.childrenOpen) return eicMayApply(inputs, MOST_CHILDREN);
  if (info.qualifyingChildren > 0) return eicMayApply(inputs, info.childrenWithSsn);
  const status = filingStatusOf(inputs);
  const joint = status === "married_filing_jointly";
  return (
    (status === "single" || status === "qualifying_surviving_spouse" || joint) &&
    eicMayApply(inputs, 0) &&
    noChildAgeInRange(inputs, joint)
  );
}

/*
 * Step 1, question 2 (irs-1040-inst-2025::sec::yes-continue-no-stop-8::b01):
 * each filer's number, the spouse's on a joint return, and for a number that
 * starts with 9 the answer that says whether it is an ITIN (FILER_ITIN_KEYS).
 */
function filerNumberQuestions(inputs: ResolverInputs): Record<string, unknown> {
  const joint = filingStatusOf(inputs) === "married_filing_jointly";
  const filers: Array<[string, string]> = [
    ["identity.ssn", FILER_ITIN_KEYS.taxpayer],
    ...(joint ? [[SPOUSE_KEYS.ssn, FILER_ITIN_KEYS.spouse] as [string, string]] : []),
  ];
  return Object.fromEntries(
    filers.flatMap(([numberKey, itinKey]): Array<[string, undefined]> => {
      const kind = filerNumberKind(text(inputs, numberKey), answer(inputs, itinKey));
      if (kind === undefined) return [[numberKey, undefined]];
      return kind === "ask" ? [[itinKey, undefined]] : [];
    }),
  );
}

/*
 * The no-child answers (Step 1 question 4, Step 4 questions 3, 5 and 6,
 * Form 8862) for a filer for whom the EIC is still possible. A filer with a
 * qualifying child is asked by Schedule EIC's resolver; an MFS filer with one
 * is asked Step 3's questions 4 and 5.
 */
function answerQuestions(inputs: ResolverInputs, info: EicLineInfo): Record<string, unknown> {
  const status = filingStatusOf(inputs);
  const joint = status === "married_filing_jointly";
  if (info.qualifyingChildren > 0) {
    return status === "married_filing_separately" && eicMayApply(inputs, info.childrenWithSsn)
      ? separatedSpouseQuestions(info)
      : {};
  }
  if (info.childrenOpen) return {};
  return {
    [EIC_KEYS.nonresidentAlien]: info.nonresidentAlien,
    [EIC_KEYS.mainHomeInUs]: info.mainHomeInUs,
    ...(joint
      ? {}
      : {
          [EIC_KEYS.qualifyingChildOfAnother]: info.qualifyingChildOfAnother,
          [EIC_KEYS.claimableAsDependent]: info.claimableAsDependent,
        }),
    [EIC_KEYS.deniedInEarlierYear]: info.deniedInEarlierYear,
    [EIC_KEYS.barredByIrs]: info.barredByIrs,
  };
}

/*
 * Pub. 596 Worksheet 1 lines 11 and 12 take a passive farm rental's Schedule E
 * line 40 amount (worksheet1OtherForms.ts). A farm rental is passive unless a
 * real estate professional materially participated (irs-4835-inst-2025::sec::line-34::b01);
 * Form 4835 asks the first answer only when its own lines need it, and asks
 * the farm's material participation once the answer is yes.
 */
function farmRentalQuestions(inputs: ResolverInputs): Record<string, unknown> {
  if (getFarmRentalFacts(inputs.facts).length === 0) return {};
  const key = RENTAL_KEYS.realEstateProfessional;
  return { [key]: inputs.factByKey.get(key) };
}

/* The EIC answers line 27a waits on, asked only while the EIC is still possible. */
export function eicQuestions(inputs: ResolverInputs, info: EicLineInfo): Record<string, unknown> {
  if (!eicStillPossible(inputs, info)) return {};
  return {
    ...openDependentQuestions(info),
    ...filerNumberQuestions(inputs),
    ...farmRentalQuestions(inputs),
    ...answerQuestions(inputs, info),
  };
}
