/*
 * The earned income credit, Form 1040 line 27a (irs-1040-inst-2025, lines 27a,
 * 27b and 27c): the Steps 1 to 5 tests, Worksheet A or B, and the 2025 EIC
 * Table. Pure functions: the caller passes the return's lines and the answers.
 * The outcome is a credit, no credit (with the line 27c box when the steps say
 * to check it), waiting while an answer is missing, or unsupported (with the
 * reason) for a case the engine does not model.
 */

import { filerNumberKind, type DateOfDeath } from "../../facts/index.js";
import type { FilingStatus } from "../../values.js";
import type { Form8862EicCheck } from "../8862/eicPart.js";
import { EIC_INVESTMENT_LIMIT_2025 } from "./core.js";
import { eicIncomeLimit } from "./limits.js";
import { noChildEicAge } from "./noChildAge.js";
import { eicTableCredit, worksheetCredit } from "./table.js";

export { eicTableCredit, worksheetCredit };

// Step 2, question 2: "Is your investment income more than $11,950?"
export const INVESTMENT_INCOME_LIMIT = EIC_INVESTMENT_LIMIT_2025;

// Step 4, question 1 (irs-1040-inst-2025::sec::filers-without-a-qualifying::b01).
export const MARRIED_HOH_GAP =
  "A married head of household with no qualifying child can't take the EIC, and no fact records that a head of household is unmarried.";

/** The eligibility answers and counts the resolver gathers from facts. */
export interface EicAnswers {
  /** EIC qualifying children (Schedule EIC), with or without a valid SSN. */
  qualifyingChildren: number;
  /** Qualifying children with a valid SSN: the EIC Table column. */
  childrenWithSsn: number;
  /** A dependent's qualifying-child tests still wait on an answer. */
  childrenOpen: boolean;
  nonresidentAlien?: boolean;
  /** MFJ with a nonresident alien spouse: a section 6013(g) or (h) election is in effect (header checkbox). */
  nonresidentSpouseElection?: boolean;
  qualifyingChildOfAnother?: boolean;
  mainHomeInUs?: boolean;
  claimableAsDependent?: boolean;
  deniedInEarlierYear?: boolean;
  barredByIrs?: boolean;
  /** What Form 8862 Part II still needs once an earlier denial is stated (federal/8862/eicPart.ts). */
  form8862?: Form8862EicCheck;
  /** MFS: lived apart from the spouse for the last 6 months, or all year (Step 3, question 4: "No"). */
  livedApartLastSixMonths?: boolean;
  /** MFS: legally separated and apart at the end of 2025 (Step 3, question 5). */
  legallySeparatedApartAtYearEnd?: boolean;
  /** Step 1, question 3: "Are you filing Form 2555?" Yes: "You can't take the credit." */
  filesForm2555?: boolean;
  /** Step 1, question 2: the taxpayer's number is an ITIN (FILER_ITIN_KEYS), asked for a number that starts with 9. */
  taxpayerItin?: boolean;
  /** The same for the spouse on a joint return. */
  spouseItin?: boolean;
  /** Step 1, question 2: the taxpayer's SSN is not valid for employment or was issued after the due date (FILER_SSN_NOT_VALID_KEYS). */
  taxpayerSsnNotValid?: boolean;
  /** The same for the spouse on a joint return. */
  spouseSsnNotValid?: boolean;
}

/** The return's lines and identity the steps read. */
export interface EicReturn {
  filingStatus?: FilingStatus;
  /** Form 1040 line 11b. */
  agi?: number;
  /**
   * The least the investment income can be: Step 2's lines 2a + 2b + 3b + 7a
   * (a loss on 7a counts as 0), or with Form 4797 lines 2a + 2b + 3b, since
   * Worksheet 1 line 6 can take line 7a's amount off.
   */
  investmentIncome: number;
  /** Step 2: a line in investment income (line 2a, 2b or 3b) still waits for an answer or exchange rate. */
  investmentIncomeWaits?: boolean;
  /** Step 2, question 4: Pub. 596 Worksheet 1 (worksheet1.ts); undefined when the answer is no. */
  worksheet1?: Worksheet1;
  /** Step 5 line 5, or Worksheet B line 4b for a self-employed filer. */
  earnedIncome?: number;
  /** The least earnedIncome can be while it waits on the combat pay election. */
  earnedIncomeAtLeast?: number;
  /** Why earnedIncome cannot be figured (an engine gap); undefined when it only waits. */
  earnedIncomeGap?: string;
  /** Step 5, question 2: Worksheet B, whose line 5 checks the box on 27c. */
  worksheetB: boolean;
  taxpayerSsn?: string;
  spouseSsn?: string;
  taxpayerDob?: string;
  spouseDob?: string;
  /** A date of death in 2025 (Pub. 596 Rule 11): the age test is at that date. */
  taxpayerDeath?: DateOfDeath;
  spouseDeath?: DateOfDeath;
}

export type EicOutcome =
  | { kind: "credit"; amount: number }
  | { kind: "none"; checkLine27c: boolean }
  | { kind: "waiting" }
  | { kind: "unsupported"; reason: string };

/** Pub. 596 Worksheet 1 line 14, or why it waits or is not modeled. */
export type Worksheet1 =
  { kind: "line14"; amount: number } | Extract<EicOutcome, { kind: "waiting" | "unsupported" }>;

const WAITING: EicOutcome = { kind: "waiting" };
const none = (checkLine27c: boolean): EicOutcome => ({ kind: "none", checkLine27c });
const gap = (reason: string): EicOutcome => ({ kind: "unsupported", reason });

/* Undefined when every answer is in and none stops the credit; else the outcome. */
type Step = EicOutcome | undefined;

/*
 * Step 1, question 2 (irs-1040-inst-2025::sec::yes-continue-no-stop-8::b01,
 * ::yes-continue-no-stop-9::b01): "Do you, and your spouse if filing a joint
 * return, have a social security number issued on or before the due date of
 * your 2025 return (including extensions) that allows you to work and is valid
 * for EIC purposes ...? ... No. You can't take the credit. Check the box on line
 * 27c." An ITIN is not an SSN (usc-26-2025::sec::s32::m), and neither is an SSN
 * the filer's answer marks not valid for employment or issued after the due
 * date (FILER_SSN_NOT_VALID_KEYS, facts-2).
 *
 * DECISION (2026-12-10, by the author, schedule-eic-2): the answer stops the
 * credit. Step 1 asks for a number "that allows you to work" (::yes-continue-no-stop-8::b01);
 * the definition says "a valid SSN is a number issued by the Social Security
 * Administration unless 'Not Valid for Employment' is printed on the social
 * security card and the number was issued solely to allow the recipient of the
 * SSN to apply for or receive a federally funded benefit"
 * (irs-1040-inst-2025::sec::definitions-and-special-rules-2::b11; section 32(m)).
 * The engine follows the step's question: the one answer (facts-2) does not
 * say why a card was marked, and a number not valid for work for another
 * reason is rare. Waiting while a number or the ITIN answer is missing.
 */
function filersHaveSsn(ret: EicReturn, answers: EicAnswers, joint: boolean): Step {
  const notValid = [answers.taxpayerSsnNotValid, ...(joint ? [answers.spouseSsnNotValid] : [])];
  if (notValid.includes(true)) return none(true);
  const numbers = [
    filerNumberKind(ret.taxpayerSsn, answers.taxpayerItin),
    ...(joint ? [filerNumberKind(ret.spouseSsn, answers.spouseItin)] : []),
  ];
  if (numbers.includes("itin")) return none(true);
  return numbers.every((kind) => kind === "ssn") ? undefined : WAITING;
}

/*
 * Step 1, questions 1 to 4. Question 3 (irs-1040-inst-2025::sec::yes-continue-no-stop-9::b01):
 * "Are you filing Form 2555 (relating to foreign earned income)? Yes. STOP You
 * can't take the credit."
 */
function step1(ret: EicReturn, answers: EicAnswers, joint: boolean): Step {
  if (answers.filesForm2555 === true) return none(false);
  if (ret.agi === undefined) return WAITING;
  // A dependent still open could add a child: only the largest limit decides then.
  const children = answers.childrenOpen ? 3 : answers.childrenWithSsn;
  if (ret.agi >= eicIncomeLimit(children, joint)) return none(false);
  if (answers.childrenOpen) return WAITING;
  const numbers = filersHaveSsn(ret, answers, joint);
  if (numbers) return numbers;
  if (answers.nonresidentAlien === undefined) return WAITING;
  // "Nonresident aliens" (section 32(c)(1)(D)): a joint return goes on only with a section 6013(g) or (h) election.
  if (answers.nonresidentAlien && !(joint && answers.nonresidentSpouseElection === true)) {
    return none(true);
  }
  return undefined;
}

/*
 * Worksheet 1 line 14 over $11,950 once it is known: "You can't take the
 * credit" (irs-pub-596-2025::sec::passive-activities::b01, line 15); before,
 * the least the investment income can be.
 */
function investmentIncomeOverLimit(ret: EicReturn): boolean {
  const known = ret.worksheet1?.kind === "line14" ? ret.worksheet1.amount : ret.investmentIncome;
  return known > INVESTMENT_INCOME_LIMIT;
}

/*
 * Step 2. Over the limit, question 3 sends a Form 4797 filer to Pub. 596
 * Worksheet 1 and stops any other ("No. STOP"); question 4 sends a Schedule E
 * or Form 8814 filer there too (irs-1040-inst-2025::sec::line-2a-2::b01,
 * ::yes-see-form-4797::b01). The worksheet waits or is a gap until its line
 * 14 is known; with no Form 4797 line 14 is never less than Step 2's sum.
 */
function step2(ret: EicReturn): Step {
  if (investmentIncomeOverLimit(ret)) return none(false);
  if (ret.investmentIncomeWaits === true) return WAITING;
  return ret.worksheet1?.kind === "line14" ? undefined : ret.worksheet1;
}

/*
 * Step 3, questions 4 and 5 for MFS (irs-1040-inst-2025::sec::no-continue-4::b01):
 * living apart the last 6 months skips question 5; else legal separation and
 * living apart at the end of 2025 go on, and "No. STOP" stops the credit.
 */
function separatedSpouse(answers: EicAnswers): Step {
  if (answers.livedApartLastSixMonths === undefined) return WAITING;
  if (answers.livedApartLastSixMonths) return undefined;
  if (answers.legallySeparatedApartAtYearEnd === undefined) return WAITING;
  return answers.legallySeparatedApartAtYearEnd ? undefined : none(false);
}

/*
 * Step 3, questions 2–6, for a filer with a qualifying child. A filer whose
 * qualifying children have no valid SSN takes the self-only EIC: "If you have
 * a child who meets the conditions to be your qualifying child for purposes of
 * claiming the EIC, but that child doesn't have an SSN ... and you are
 * otherwise eligible, you can claim the self-only EIC"
 * (irs-1040seic-face-2025::sec::qualifying-child-information-child-1-child-2-child-3::b03).
 * Step 5 then reads the column for "No qualifying children who have valid
 * SSNs" (irs-1040-inst-2025::sec::no-continue-7::b01).
 *
 * DECISION (2026-12-10, by the author, schedule-eic-3): such a filer goes
 * through Step 3 and skips Step 4, the age test of a filer without a
 * qualifying child. Step 3, question 1 asks "Do you have at least one child
 * who meets the conditions to be your qualifying child for the purpose of
 * claiming the EIC?" and its later questions say "Skip Step 4"
 * (irs-1040-inst-2025::sec::step-2-2::b03, ::yes-continue-no-stop-10::b01);
 * Pub. 596 sends a filer whose child goes to another person under the
 * tiebreaker rules to "the rules in chapter 3 for taxpayers who don't have a
 * qualifying child" (irs-pub-596-2025::sec::what-s-new-for-2025::b03), and
 * says only "otherwise eligible" for a child with no valid SSN. The engine
 * follows the steps: the child still meets the conditions, and section
 * 32(c)(3)(D) only keeps the child out of the credit amount.
 */
function step3(ret: EicReturn, answers: EicAnswers): Step {
  if (ret.filingStatus === "married_filing_jointly") return undefined;
  if (ret.filingStatus === "married_filing_separately") {
    const stop = separatedSpouse(answers);
    if (stop) return stop;
  }
  // A married head of household lived apart the last 6 months: question 4 is no.
  if (answers.qualifyingChildOfAnother === undefined) return WAITING;
  return answers.qualifyingChildOfAnother ? none(true) : undefined;
}

/*
 * Step 4, question 1: "a married taxpayer whose filing status is married filing
 * separately or head of household". A head of household who lived apart from a
 * spouse the last 6 months (the 1040 page 1 box) is married; no fact says one
 * is unmarried, so the others are a gap.
 */
function step4Question1(ret: EicReturn, answers: EicAnswers): Step {
  if (ret.filingStatus === "married_filing_separately") return none(false);
  if (ret.filingStatus !== "head_of_household") return undefined;
  return answers.livedApartLastSixMonths === true ? none(false) : gap(MARRIED_HOH_GAP);
}

/* Step 4, question 2 for the taxpayer, or either spouse on a joint return. */
function step4Ages(ret: EicReturn, joint: boolean): Array<boolean | undefined> {
  return [
    noChildEicAge(ret.taxpayerDob, ret.taxpayerDeath),
    ...(joint ? [noChildEicAge(ret.spouseDob, ret.spouseDeath)] : []),
  ];
}

/* Step 4, for a filer without a qualifying child. */
function step4(ret: EicReturn, answers: EicAnswers, joint: boolean): Step {
  const question1 = step4Question1(ret, answers);
  if (question1) return question1;
  const ages = step4Ages(ret, joint);
  if (!ages.includes(true)) return ages.includes(undefined) ? WAITING : none(false);
  if (answers.mainHomeInUs === undefined) return WAITING;
  if (!answers.mainHomeInUs) return none(true);
  if (joint) return undefined;
  if (answers.qualifyingChildOfAnother === undefined) return WAITING;
  if (answers.qualifyingChildOfAnother) return none(true);
  if (answers.claimableAsDependent === undefined) return WAITING;
  return answers.claimableAsDependent ? none(false) : undefined;
}

/*
 * "Form 8862, who must file" (irs-1040-inst-2025::sec::definitions-and-special-rules-2::b04):
 * a ban stops the credit ("don't file Form 8862 or take the credit"). After an
 * earlier denial the credit goes on only with a completed Form 8862 ("you
 * claim the EIC without attaching a completed Form 8862, your claim will be
 * automatically denied", irs-pub-596-2025::sec::form-8862::b04): it waits for
 * Part II's answers, and is a gap when they disagree with the EIC's own.
 */
function earlierDenial(answers: EicAnswers): Step {
  if (answers.barredByIrs === undefined || answers.deniedInEarlierYear === undefined) {
    return WAITING;
  }
  if (answers.barredByIrs) return none(false);
  if (!answers.deniedInEarlierYear) return undefined;
  const check = answers.form8862;
  if (check === undefined || check.kind === "waiting") return WAITING;
  return check.kind === "conflict" ? gap(check.reason) : undefined;
}

/* Step 5, question 3 or Worksheet B line 5, then Worksheet A or B. */
function step5(ret: EicReturn, answers: EicAnswers, joint: boolean): EicOutcome {
  const earned = ret.earnedIncome;
  if (ret.agi === undefined) return WAITING;
  if (earned === undefined) return ret.earnedIncomeGap ? gap(ret.earnedIncomeGap) : WAITING;
  // Worksheet B: "If line 4b is zero or less, … Check the box on … line 27c."
  if (ret.worksheetB && earned <= 0) return none(true);
  // Only Worksheet B's line 5 says to check the box; Step 5 says "STOP".
  if (earned >= eicIncomeLimit(answers.childrenWithSsn, joint)) return none(ret.worksheetB);
  // Worksheet A line 2: "If line 2 is zero, You can't take the credit. Check the box".
  if (eicTableCredit(earned, answers.childrenWithSsn, joint) === 0) return none(true);
  const credit = worksheetCredit(earned, ret.agi, answers.childrenWithSsn, joint);
  return credit > 0 ? { kind: "credit", amount: credit } : none(false);
}

/*
 * Step 5, question 3 or Worksheet B line 5 stops the credit at the limit
 * whatever the answers are (irs-1040-inst-2025::sec::no-continue-7::b01,
 * ::bworksheet-2025-eic-line-27a::b03), so a step that waits on an answer
 * stops there instead. Only Worksheet B's line 5 checks the box on line 27c.
 */
function earnedIncomeStop(ret: EicReturn, answers: EicAnswers, joint: boolean): Step {
  const earned = ret.earnedIncome ?? ret.earnedIncomeAtLeast;
  if (earned === undefined || ret.agi === undefined) return undefined;
  // A dependent still open could add a child: only the largest limit decides then.
  const children = answers.childrenOpen ? 3 : answers.childrenWithSsn;
  return earned >= eicIncomeLimit(children, joint) ? none(ret.worksheetB) : undefined;
}

/* AGI and earned income (or its gap) are known: a gap no answer settles can decide. */
function linesKnown(ret: EicReturn): boolean {
  const earnedKnown =
    (ret.earnedIncome ?? ret.earnedIncomeAtLeast) !== undefined ||
    ret.earnedIncomeGap !== undefined;
  return ret.agi !== undefined && earnedKnown;
}

/*
 * Step 4 without a qualifying child, from data alone: question 1 stops MFS and a
 * married head of household, and question 2 stops a filer (and spouse) outside
 * ages 25–64. Else a head of household not known to be married is the gap
 * once the lines are known: a wait would be on answers no one asks.
 */
function noChildStop(ret: EicReturn, answers: EicAnswers, joint: boolean): Step {
  if (answers.qualifyingChildren > 0 || answers.childrenOpen) return undefined;
  const question1 = step4Question1(ret, answers);
  if (question1?.kind === "none") return question1;
  const ages = step4Ages(ret, joint);
  if (!ages.includes(true) && !ages.includes(undefined)) return none(false);
  // A gap in earned income comes at Step 5, after this one.
  return linesKnown(ret) ? question1 : undefined;
}

/*
 * The stops the steps reach whatever the missing answers are, in step order:
 * Step 2's investment income (or Worksheet 1 line 14), Step 4 without a child,
 * and Step 5's earned income at the limit or zero or less (Worksheet A line 2
 * or Worksheet B line 4b checks line 27c). Else a gap no answer settles
 * decides once the lines are known: Worksheet 1's, then Step 4's.
 */
function definiteStop(ret: EicReturn, answers: EicAnswers, joint: boolean): Step {
  if (investmentIncomeOverLimit(ret)) return none(false);
  // Step 3, questions 4–5 for MFS: failing the separated-spouse test stops EIC even when Schedule EIC answers are not asked.
  if (
    ret.filingStatus === "married_filing_separately" &&
    separatedSpouse(answers)?.kind === "none"
  ) {
    return none(false);
  }
  const noChild = noChildStop(ret, answers, joint);
  if (noChild?.kind === "none") return noChild;
  const atLimit = earnedIncomeStop(ret, answers, joint);
  if (atLimit) return atLimit;
  if (ret.earnedIncome !== undefined && ret.earnedIncome <= 0) return none(true);
  const { worksheet1 } = ret;
  // Step 2's gap comes before Step 4's.
  return worksheet1?.kind === "unsupported" && linesKnown(ret) ? worksheet1 : noChild;
}

/*
 * Line 27a's steps in order; the first that stops, waits or is not modeled
 * decides, and a stop that needs no missing answer stops a wait or a gap.
 */
export function earnedIncomeCredit(ret: EicReturn, answers: EicAnswers): EicOutcome {
  const joint = ret.filingStatus === "married_filing_jointly";
  if (ret.filingStatus === undefined) return WAITING;
  const outcome =
    step1(ret, answers, joint) ??
    step2(ret) ??
    (answers.qualifyingChildren > 0 ? step3(ret, answers) : step4(ret, answers, joint)) ??
    earlierDenial(answers) ??
    step5(ret, answers, joint);
  if (outcome.kind === "credit" || outcome.kind === "none") return outcome;
  return definiteStop(ret, answers, joint) ?? outcome;
}
