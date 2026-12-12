/*
 * Form 1040 line 27a's outcome from the return's lines, for every form that
 * needs it: line 27a and 27c, and Schedule 8812 line 24, which must tell "no
 * EIC" (line 27a blank, counts as 0) from "EIC still waiting". Lines are read
 * by full field id, so any form's accessor works.
 */

import type { FormAccessor } from "../../defineForm.js";
import { atLeast, numberOrBlank, roundDollars, sum } from "../../money.js";
import { communityWagesInLine1a } from "../1040/communityProperty.js";
import type { Form1040FilingInfo } from "../1040/filingInfo.js";
import { form4797Files } from "../4797/receivers.js";
import type { Form8958FilingInfo } from "../8958/filingInfo.js";
import type { ScheduleEFilingInfo } from "../schedule-e/filingInfo.js";
import { filersOf, withLaterCopies } from "../schedule-se/copies.js";
import type { ScheduleSEFilingInfo, SelfEmployedPerson } from "../schedule-se/filingInfo.js";
import { earnedIncomeCredit, type EicOutcome } from "./credit.js";
import { worksheet1, type Worksheet1Info } from "./worksheet1.js";

type Lines = FormAccessor<object>;

export const COMBAT_PAY_ELECTION_GAP =
  "Nontaxable combat pay (W-2 box 12 code Q) counts in EIC earned income only by election, and no fact records the election.";
export const MEDICAID_WAIVER_CHOICE_GAP =
  "Nontaxable Medicaid waiver payments (Schedule 1 line 8s) leave earned income unless the filer chooses to include them, and no fact records the choice.";
export const STATUTORY_EMPLOYEE_GAP =
  "Worksheet B Part 3 for a statutory employee (W-2 box 13) is not modeled.";

/** The slots the outcome reads; Form 1040's and Schedule 8812's filing info both have them. */
export type EicOutcomeInfo = Pick<
  Form1040FilingInfo,
  | "mustFile"
  | "filingStatus"
  | "taxpayerSSN"
  | "spouseSSN"
  | "taxpayerDateOfBirth"
  | "spouseDateOfBirth"
  | "datesOfDeath"
  | "earnedIncomeCredit"
  | "w2NontaxableCombatPay"
  | "scheduleCNetProfit"
  | "rentalProperties"
  | "form8814Totals"
  | "passThroughTaxExemptInterest"
  | "taxableInterestWaits"
  | "taxableInterestGap"
  | "ordinaryDividendsWaits"
  | "ordinaryDividendsGap"
> &
  // MANUAL EDIT: Worksheet 1 adds Schedule E's K-1s (worksheet1.ts).
  Pick<ScheduleEFilingInfo, "passThroughEntities" | "partIInUse"> &
  // MANUAL EDIT: Worksheet B Part 2 adds the farms (Schedule SE's resolver sums them).
  Pick<
    ScheduleSEFilingInfo,
    | "farmNetProfit"
    | "farmNetProfitGap"
    | "farmNetProfitWaits"
    | "scheduleCNetProfitWaits"
    | "scheduleSEPeople"
  > &
  // Pub. 596 Worksheet 1 reads Forms 4797 and 4835 (worksheet1OtherForms.ts).
  Worksheet1Info &
  // Earned income leaves out a partner's community wages (ownLine1z).
  Pick<Form8958FilingInfo, "form8958Shares">;

/* Schedule SE line 5a of every copy: each spouse's church employee income on a joint return. */
const churchWages = (form: Lines, info: EicOutcomeInfo): number =>
  sum(withLaterCopies(form["schedule-se.0.line.5a"], info, "0.line.5a"));

/* Schedule 1 line 8s: the nontaxable Medicaid waiver payments in Form 1040 line 1a. */
const medicaidWaiver = (form: Lines): number => sum(form["schedule-1.0.line.8s"]);

/*
 * Step 5 line 5 (irs-1040-inst-2025::sec::step-5::b01): line 1z, less "the
 * Medicaid waiver payment amounts excluded from income on Schedule 1, line 8s,
 * unless you choose to include these amounts in earned income", plus
 * nontaxable combat pay if elected. No fact holds either choice, so a line 8s
 * amount or a W-2 with code Q is a gap; line 1z less line 8s, the amount
 * without either choice, is the least it can be.
 * MANUAL EDIT: church employees take off the wages "also reported on Schedule SE,
 * Part I, line 5a" (irs-1040-inst-2025::sec::definitions-and-special-rules-2::b01);
 * Worksheet B line 1b adds them back. Clergy wages on Schedule SE line 2 are not modeled.
 */
function step5EarnedIncome(form: Lines, info: EicOutcomeInfo): number | undefined {
  if (info.w2NontaxableCombatPay !== undefined || medicaidWaiver(form) > 0) return undefined;
  const line1z = ownLine1z(form, info);
  return line1z === undefined ? undefined : line1z - churchWages(form, info);
}

/*
 * Line 1z with the filer's own wages in full in place of Form 8958 column B
 * (1040/communityProperty.ts): earned income leaves out a partner's or a
 * spouse's community wages (irs-pub-596-2025::sec::income-that-is-not-earned-income::b02).
 * AGI (line 11b) keeps them.
 */
export function ownLine1z(form: Lines, info: EicOutcomeInfo): number | undefined {
  const line1z = numberOrBlank(form["form-1040.line.1z"]);
  return line1z === undefined ? undefined : line1z - communityWagesInLine1a(info);
}

type PartTwoPerson = Partial<
  Pick<
    SelfEmployedPerson,
    | "scheduleCNetProfit"
    | "scheduleCNetProfitWaits"
    | "farmNetProfit"
    | "farmNetProfitGap"
    | "farmNetProfitWaits"
  >
>;

/*
 * Part 2 for the people who file no Schedule SE: Schedule F line 34 (line 2a)
 * and Schedule C line 31 (line 2b) (::bworksheet-2025-eic-line-27a::b02).
 * Undefined while one waits; "none" with no business or farm.
 */
function partTwo(people: PartTwoPerson[]): number | "none" | undefined {
  const waits = people.some(
    (person) =>
      person.farmNetProfitWaits === true ||
      person.farmNetProfitGap !== undefined ||
      person.scheduleCNetProfitWaits === true,
  );
  if (waits) return undefined;
  const any = people.some(
    (person) => person.scheduleCNetProfit !== undefined || person.farmNetProfit !== undefined,
  );
  if (!any) return "none";
  return sum(
    ...people.map(
      (person) =>
        roundDollars(person.scheduleCNetProfit ?? 0) + roundDollars(person.farmNetProfit ?? 0),
    ),
  );
}

/*
 * Part 1 for the Schedule SE filers: SE line 3, plus lines 4b and 5a, less
 * line 13, the first copy's fields and each later copy's lines (a joint
 * return adds the spouse's). With only church employee income, Schedule SE
 * skips line 3 and enters -0- on line 4c: line 1a is 0.
 */
function partOne(form: Lines, info: EicOutcomeInfo): number | undefined {
  const seLine4c = numberOrBlank(form["schedule-se.0.line.4c"]);
  const first =
    numberOrBlank(form["schedule-se.0.line.3"]) ?? (seLine4c === undefined ? undefined : 0);
  const line1d = numberOrBlank(form["schedule-se.0.line.13"]);
  if (first === undefined || line1d === undefined) return undefined;
  const later = filersOf(info)
    .slice(1)
    .map((person) => person.lines);
  const laterLine1a = later.map((lines) => numberOrBlank(lines["0.line.3"]) ?? 0);
  const laterLine1d = later.map((lines) => numberOrBlank(lines["0.line.13"]));
  if (laterLine1d.some((value) => value === undefined)) return undefined;
  const line1c =
    sum(first, ...laterLine1a) +
    sum(withLaterCopies(form["schedule-se.0.line.4b"], info, "0.line.4b")) +
    churchWages(form, info);
  return line1c - sum(line1d, ...laterLine1d);
}

/*
 * Worksheet B line 4b (irs-1040-inst-2025::sec::bworksheet-2025-eic-line-27a::b01
 * to ::b03). Part 1 for each Schedule SE filer, Part 2 for each person with a
 * business or farm who files no Schedule SE. Schedule K-1 box 14 and
 * statutory employees (Part 3) are not modeled, so a statutory employee is a gap.
 */
function worksheetBEarnedIncome(
  form: Lines,
  info: EicOutcomeInfo,
  line4a: number | undefined,
): number | undefined {
  const seFiles = info.mustFile?.["schedule-se"]?.value;
  if (seFiles === undefined || line4a === undefined) return undefined;
  if (info.earnedIncomeCredit?.statutoryEmployee !== false) return undefined;
  // Without the people's slots, the taxpayer's own amounts; a filer's go in Part 1.
  const people: PartTwoPerson[] = info.scheduleSEPeople ?? (seFiles ? [] : [info]);
  const filers: PartTwoPerson[] = filersOf(info);
  const part2 = partTwo(people.filter((person) => !filers.includes(person)));
  if (part2 === undefined) return undefined;
  if (!seFiles) return part2 === "none" ? undefined : part2 + line4a;
  const part1 = partOne(form, info);
  if (part1 === undefined) return undefined;
  return part1 + (part2 === "none" ? 0 : part2) + line4a;
}

/* Why earned income cannot be figured: the combat pay election, the Medicaid waiver choice, or Worksheet B Part 3. */
function earnedIncomeGap(
  form: Lines,
  info: EicOutcomeInfo,
  worksheetB: boolean,
): string | undefined {
  if (info.w2NontaxableCombatPay !== undefined) return COMBAT_PAY_ELECTION_GAP;
  if (medicaidWaiver(form) > 0) return MEDICAID_WAIVER_CHOICE_GAP;
  if (worksheetB && info.earnedIncomeCredit?.statutoryEmployee === true) {
    return STATUTORY_EMPLOYEE_GAP;
  }
  return undefined;
}

/*
 * Line 27a's steps (irs-1040-inst-2025, lines 27a–27c). Step 2, question 4: a
 * Schedule E sends the filer to Pub. 596 Worksheet 1. Step 5, question 2: a
 * business, or a Schedule SE whose filing is still open, sends the filer to
 * Worksheet B.
 */
export function eicOutcome(form: Lines, info: EicOutcomeInfo): EicOutcome {
  const answers = info.earnedIncomeCredit;
  if (answers === undefined) return { kind: "waiting" };
  const worksheetB =
    answers.selfEmployed ||
    answers.statutoryEmployee ||
    info.mustFile?.["schedule-se"]?.value !== false;
  const earned = (step5: number | undefined) =>
    worksheetB ? worksheetBEarnedIncome(form, info, step5) : step5;
  const line1z = ownLine1z(form, info);
  // MANUAL EDIT: less Schedule SE line 5a, as in step5EarnedIncome, so Worksheet B line 1b does not add it twice; less line 8s (Step 5 line 2).
  const lowestStep5 =
    line1z === undefined ? undefined : line1z - churchWages(form, info) - medicaidWaiver(form);
  // Step 2: "If line 7a is a loss, enter -0-."
  const lines2And3 = sum(
    form["form-1040.line.2a"],
    form["form-1040.line.2b"],
    form["form-1040.line.3b"],
  );
  const investmentIncome = lines2And3 + atLeast(0, form["form-1040.line.7a"]);
  const investmentIncomeWaits =
    info.passThroughTaxExemptInterest?.kind === "waiting" ||
    info.taxableInterestWaits === true ||
    info.taxableInterestGap !== undefined ||
    info.ordinaryDividendsWaits === true ||
    info.ordinaryDividendsGap !== undefined;
  return earnedIncomeCredit(
    {
      filingStatus: info.filingStatus,
      agi: numberOrBlank(form["form-1040.line.11b"]),
      // Worksheet 1 line 6 can take a Form 4797 gain off line 7a.
      investmentIncome: form4797Files(info) ? lines2And3 : investmentIncome,
      investmentIncomeWaits,
      worksheet1: worksheet1(form, info, investmentIncome),
      earnedIncome: earned(step5EarnedIncome(form, info)),
      earnedIncomeAtLeast: earned(lowestStep5),
      earnedIncomeGap: earnedIncomeGap(form, info, worksheetB),
      worksheetB,
      taxpayerSsn: info.taxpayerSSN,
      spouseSsn: info.spouseSSN,
      taxpayerDob: info.taxpayerDateOfBirth,
      spouseDob: info.spouseDateOfBirth,
      taxpayerDeath: info.datesOfDeath?.taxpayer,
      spouseDeath: info.datesOfDeath?.spouse,
    },
    answers,
  );
}
