/*
 * The earned income credit, Form 1040 line 27a (irs-1040-inst-2025, lines 27a,
 * 27b and 27c): the Steps 1 to 5 tests, Worksheet A or B, and the 2025 EIC
 * Table. Pure functions: the caller passes the return's lines and the answers.
 * The outcome is a credit, no credit (with the line 27c box when the steps say
 * to check it), waiting while an answer is missing, or unsupported (with the
 * reason) for a case the engine does not model.
 */

import { reachedAgeByDate } from "../../birthDate.js";
import eicTable2025 from "../../data/eic-table-2025.json" with { type: "json" };
import { filerNumberKind, type DateOfDeath } from "../../facts/index.js";
import type { FilingStatus } from "../../values.js";
import type { Form8862EicCheck } from "../8862/eicPart.js";
import { eicIncomeLimit } from "./limits.js";
import { isYoungerThan } from "./qualifyingChild.js";

// Step 2, question 2: "Is your investment income more than $11,950?"
export const INVESTMENT_INCOME_LIMIT = 11_950;
/*
 * Worksheet A line 4 (Worksheet B line 9): below these, the AGI needs no second
 * table lookup. Index 0: no qualifying children with valid SSNs; 1: one or more.
 */
const AGI_SECOND_LOOKUP = { other: [10_620, 23_350], joint: [17_730, 30_470] } as const;
// Step 4, question 2: "born after December 31, 1960, and before January 2, 2001".
const NO_CHILD_BORN_AFTER = "12/31/1960";
const NO_CHILD_BORN_BEFORE = "01/02/2001";

export const SELF_ONLY_EIC_GAP =
  "The self-only EIC for a filer whose qualifying children have no valid SSN (Pub. 596) is not modeled.";
// Step 4, question 1 (irs-1040-inst-2025::sec::filers-without-a-qualifying::b01).
export const MARRIED_HOH_GAP =
  "A married head of household with no qualifying child can't take the EIC, and no fact records that a head of household is unmarried.";

interface EicTable {
  // [at least, but less than, single/HOH/QSS 0–3 children, married filing jointly 0–3 children]
  rows: number[][];
}

const TABLE = eicTable2025 as EicTable;
const JOINT_COLUMNS_OFFSET = 4;
const FIRST_CREDIT_COLUMN = 2;

/*
 * The 2025 EIC Table (irs-1040-inst-2025::sec::line-9). At or above the
 * Step 1 limit "you can't take the credit": 0. The footnoted rows that straddle
 * a limit carry their footnote's credit for the part below it.
 */
export function eicTableCredit(amount: number, childrenWithSsn: number, joint: boolean): number {
  if (amount >= eicIncomeLimit(childrenWithSsn, joint)) return 0;
  const row = TABLE.rows.find(([atLeast, lessThan]) => amount >= atLeast! && amount < lessThan!);
  if (row === undefined) return 0;
  const column = Math.min(childrenWithSsn, 3) + (joint ? JOINT_COLUMNS_OFFSET : 0);
  return row[FIRST_CREDIT_COLUMN + column]!;
}

/*
 * Worksheet A lines 1–6, which are Worksheet B lines 6–11. 0 when the first
 * lookup is zero ("You can't take the credit. Check the box on … line 27c").
 */
export function worksheetCredit(
  earnedIncome: number,
  agi: number,
  childrenWithSsn: number,
  joint: boolean,
): number {
  const line2 = eicTableCredit(earnedIncome, childrenWithSsn, joint);
  if (line2 === 0 || agi === earnedIncome) return line2;
  const threshold = AGI_SECOND_LOOKUP[joint ? "joint" : "other"][childrenWithSsn === 0 ? 0 : 1];
  if (agi < threshold) return line2;
  return Math.min(eicTableCredit(agi, childrenWithSsn, joint), line2);
}

/** The eligibility answers and counts the resolver gathers from facts. */
export interface EicAnswers {
  /** EIC qualifying children (Schedule EIC), with or without a valid SSN. */
  qualifyingChildren: number;
  /** Qualifying children with a valid SSN: the EIC Table column. */
  childrenWithSsn: number;
  /** A dependent's qualifying-child tests still wait on an answer. */
  childrenOpen: boolean;
  nonresidentAlien?: boolean;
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
}

/** The return's lines and identity the steps read. */
export interface EicReturn {
  filingStatus?: FilingStatus;
  /** Form 1040 line 11b. */
  agi?: number;
  /** Step 2: lines 2a + 2b + 3b + 7a (a loss on 7a counts as 0). */
  investmentIncome: number;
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
 * return, have a social security number ... valid for EIC purposes? ... No. You
 * can't take the credit. Check the box on line 27c." An ITIN is not an SSN
 * (usc-26-2025::sec::s32::m). The engine cannot see a card marked "Not Valid for
 * Employment" or a number issued after the due date, so it reads every SSN as
 * valid, as the child tax credit does (facts/kinds/dependentStatus.ts).
 * Waiting while a number or the ITIN answer is missing.
 */
function filersHaveSsn(ret: EicReturn, answers: EicAnswers, joint: boolean): Step {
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
  // "Nonresident aliens": a joint return that treats the spouse as a resident goes on.
  if (answers.nonresidentAlien && !joint) return none(true);
  return undefined;
}

/*
 * Step 2's sum or Worksheet 1 line 14 over $11,950: "You can't take the credit"
 * (irs-pub-596-2025::sec::passive-activities::b01, line 15).
 */
function investmentIncomeOverLimit(ret: EicReturn): boolean {
  const line14 = ret.worksheet1?.kind === "line14" ? ret.worksheet1.amount : 0;
  return Math.max(ret.investmentIncome, line14) > INVESTMENT_INCOME_LIMIT;
}

/*
 * Step 2. Form 4797 is not modeled, so a filer over the limit stops ("No.
 * STOP"). Question 4 sends a Schedule E filer to Pub. 596 Worksheet 1, which
 * waits or is a gap until its line 14 is known.
 */
function step2(ret: EicReturn): Step {
  if (investmentIncomeOverLimit(ret)) return none(false);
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

/* Step 3, questions 2–6, for a filer with a qualifying child. */
function step3(ret: EicReturn, answers: EicAnswers): Step {
  if (answers.childrenWithSsn === 0) return gap(SELF_ONLY_EIC_GAP);
  if (ret.filingStatus === "married_filing_jointly") return undefined;
  if (ret.filingStatus === "married_filing_separately") {
    const stop = separatedSpouse(answers);
    if (stop) return stop;
  }
  // A married head of household lived apart the last 6 months: question 4 is no.
  if (answers.qualifyingChildOfAnother === undefined) return WAITING;
  return answers.qualifyingChildOfAnother ? none(true) : undefined;
}

// Pub. 596 Rule 11: "at least age 25 but under age 65".
const NO_CHILD_YOUNGEST = 25;
const NO_CHILD_OLDEST = 65;

/*
 * Step 4, question 2: at least age 25 but under 65 at the end of 2025. A person
 * who died in 2025 is tested at the date of death: "A taxpayer who died in
 * 2025 meets the age test if the taxpayer was at least age 25 but under age
 * 65 at the time of death", and a joint return meets it when the spouse who
 * died did (irs-pub-596-2025::sec::rule-11-you-must-meet-the::b01, ::b02;
 * irs-1040-inst-2025::sec::no-continue-5::b02 sends such a return there).
 * Undefined without a date of birth.
 */
export function noChildEicAge(dob: string | undefined, death?: DateOfDeath): boolean | undefined {
  if (death !== undefined) {
    const youngest = reachedAgeByDate(dob, NO_CHILD_YOUNGEST, death);
    const oldest = reachedAgeByDate(dob, NO_CHILD_OLDEST, death);
    return youngest === undefined || oldest === undefined ? undefined : youngest && !oldest;
  }
  const after = isYoungerThan(dob, NO_CHILD_BORN_AFTER);
  const before = isYoungerThan(NO_CHILD_BORN_BEFORE, dob);
  return after === undefined || before === undefined ? undefined : after && before;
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
