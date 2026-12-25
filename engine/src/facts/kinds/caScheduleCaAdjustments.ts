/*
 * Schedule CA (540) columns B and C that the taxpayer states: the California
 * differences the engine cannot figure from the documents. "Use these columns
 * to enter subtractions and additions to the federal amounts in column A that
 * are necessary because of differences between California and federal law.
 * Enter all amounts as positive numbers unless instructed otherwise"
 * (ca-540-sched-ca-inst-2025::sec::column-b-and-column-c-subtractions-and-additions::b01).
 *
 * One answer per line and column, as for Schedule CA (540NR) column E
 * (caCaliforniaAmounts.ts): the line's instruction names the items, and the
 * column holds "the total of all individual items"
 * (ca-540-sched-ca-inst-2025::sec::h-other-earned-income::b01). Each value is
 * a positive number in dollars. Absent means no California difference: "If
 * you did not receive any of the following types of income, make no entry"
 * (ca-540-sched-ca-inst-2025::sec::line-1a-through-line-1i-and-line-1z::b01).
 * The engine adds a stated amount to the part it figures itself (line 2
 * column B adds the 1099-INT box 3 interest), never in place of it.
 */

import { numberOrBlank, roundDollars } from "../../money.js";

type FactRow = { key: string; value: unknown; category: string };

/*
 * The lines whose column B the taxpayer states, as the catalog names them.
 * Part II lines start "p2_". Each line's items are in its instruction:
 * - 1b to 1h: tribal earnings beyond W-2 wages, FICA or RRTA sick pay, IHSS
 *   supplementary payments (1d), ridesharing benefits and a CQSO (1h)
 *   (::line-1a-through-line-1i-and-line-1z::b02, ::b03,
 *   ::d-medicaid-waiver-payments-not-reported-on-federal-form-s-w-2::b01,
 *   ::h-other-earned-income::b01).
 * - 2b: other U.S. obligations than 1099-INT box 3, such as K-1 interest from
 *   Treasury bonds (::line-2-taxable-interest::b01). 3b, 4b: FTB 3803
 *   dividends, the IRA basis difference (::line-3-ordinary-dividends::b01,
 *   ::line-4a-and-line-4b-ira-distributions::b01).
 * - b8b: California lottery winnings; b8v: digital asset income California
 *   treats otherwise; c20: the 408 election; c24b, c24f, c24g, c24z: the
 *   difference the line names; c24d: reforestation of non-California timber
 *   property (::line-8-other-income::b01, ::line-11-through-line-25::b04 to b07).
 * - p2_6: foreign income taxes and generation-skipping transfer tax in
 *   Schedule A line 6; p2_13: an expired conservation carryover or pre-2002
 *   appreciated stock; p2_15: the federal casualty loss over California's;
 *   p2_16: California lottery losses, federal estate tax on income in respect
 *   of a decedent, a Social Security repayment, a claim of right taken as a
 *   credit for California (Part II instructions for each line).
 */
export const CA_SCHEDULE_CA_STATED_SUBTRACTIONS = [
  "1b",
  "1c",
  "1d",
  "1e",
  "1f",
  "1g",
  "1h",
  "2b",
  "3b",
  "4b",
  "b8b",
  "b8v",
  "c20",
  "c24b",
  "c24d",
  "c24f",
  "c24g",
  "c24z",
  "p2_6",
  "p2_13",
  "p2_15",
  "p2_16",
] as const;

/*
 * The lines whose column C the taxpayer states:
 * - 1b to 1i: treaty-exempt earnings (1b to 1h), combat pay excluded for the
 *   Sinai Peninsula (1i), other earned income California taxes (1h)
 *   (::line-1a-through-line-1i-and-line-1z::b02, ::i-nontaxable-combat-pay-election::b01).
 * - 2b: tax-exempt interest California taxes: non-California state and
 *   municipal bonds (::line-2-taxable-interest::b03). Asked, with 0 an answer,
 *   of a return with tax-exempt interest (schedule-ca/statedAdjustments.ts).
 *   3b: CFC dividends, RIC gains, pre-1987 S corporation earnings
 *   (::line-3-ordinary-dividends::b01). The HSA's interest and dividends are
 *   their own answer (caHsaEarnings.ts), which the engine adds to these two
 *   lines: a stated 2b or 3b amount must not include them, or they count
 *   twice. 4b, 5b: the IRA basis difference, the
 *   three-year rule annuity (::line-5a-and-line-5b-pensions-and-annuities::b01).
 * - b8e: an Archer MSA rolled over to an HSA; b8k: stock option income
 *   California taxes otherwise; b8v; c20; c24b, c24f, c24g, c24z
 *   (::line-8-other-income::b01, ::line-11-through-line-25::b04 to b07).
 * - p2_6: foreign property taxes; p2_8b, p2_8c: interest and points over the
 *   federal limit; p2_13: a California carryover larger than the federal;
 *   p2_15: the California casualty loss over the federal; p2_16: a claim of
 *   right deducted for California and taken as a federal credit, or the
 *   California Form 2106 over the federal (Part II instructions).
 */
export const CA_SCHEDULE_CA_STATED_ADDITIONS = [
  "1b",
  "1c",
  "1d",
  "1e",
  "1f",
  "1g",
  "1h",
  "1i",
  "2b",
  "3b",
  "4b",
  "5b",
  "b8e",
  "b8k",
  "b8v",
  "c20",
  "c24b",
  "c24f",
  "c24g",
  "c24z",
  "p2_6",
  "p2_8b",
  "p2_8c",
  "p2_13",
  "p2_15",
  "p2_16",
] as const;

export type CaScheduleCaSubtractionLine = (typeof CA_SCHEDULE_CA_STATED_SUBTRACTIONS)[number];
export type CaScheduleCaAdditionLine = (typeof CA_SCHEDULE_CA_STATED_ADDITIONS)[number];

const CATEGORY = "state_local_tax";
const SUBTRACTION_PREFIX = "ca_540.schedule_ca.subtraction.";
const ADDITION_PREFIX = "ca_540.schedule_ca.addition.";

export function caScheduleCaSubtractionKey(line: CaScheduleCaSubtractionLine): string {
  return `${SUBTRACTION_PREFIX}${line}`;
}

export function caScheduleCaAdditionKey(line: CaScheduleCaAdditionLine): string {
  return `${ADDITION_PREFIX}${line}`;
}

/*
 * The other stated answers of the schedule, each optional:
 * - Line 19b: the last name of the person paid alimony. Federal Schedule 1
 *   asks only the SSN; "Enter on line 19b the social security number (SSN) or
 *   individual taxpayer identification number (ITIN) and last name of the
 *   person to whom you paid alimony"
 *   (ca-540-sched-ca-inst-2025::sec::line-19a-line-19b-and-line-19c::b01).
 * - Lines 1h and 24z: the type of the stated item when the federal line names
 *   none ("Identify the type of other earned income reported in the space
 *   provided", ::h-other-earned-income::b01).
 * - Part II line 27: the other adjustments, a signed amount (adoption cost
 *   credit, expenses of income California does not tax and the state
 *   legislator's travel below 0; expenses of income only California taxes and
 *   interest on a utility company loan above 0), and their type
 *   (::line-27-other-adjustments::b01, ::b02).
 */
export const CA_SCHEDULE_CA_TEXT_KEYS = {
  alimonyRecipientLastName: "ca_540.schedule_ca.alimony_recipient_last_name",
  line1hDescription: "ca_540.schedule_ca.line_1h_description",
  line24zDescription: "ca_540.schedule_ca.line_24z_description",
  line27Description: "ca_540.schedule_ca.line_27_description",
} as const;

export const CA_SCHEDULE_CA_LINE_27_KEY = "ca_540.schedule_ca.line_27_amount";

export interface CaScheduleCaStatedAmounts {
  subtractions: Partial<Record<CaScheduleCaSubtractionLine, number>>;
  additions: Partial<Record<CaScheduleCaAdditionLine, number>>;
}

const amountOf = (facts: ReadonlyArray<FactRow>, key: string): number | undefined => {
  const row = facts.find((fact) => fact.category === CATEGORY && fact.key === key);
  return typeof row?.value === "number" && Number.isFinite(row.value) ? row.value : undefined;
};

/*
 * One answer for the whole return. Cade records the tax-exempt interest it
 * covers, and for 540NR column E also the part added in C. An old number
 * without that total needs confirmation once, even if it was zero.
 */
export interface CaInterestAnswer {
  amount: number;
  taxExemptInterest: number;
  addition?: number;
}

export function readCaInterestAnswer(
  facts: ReadonlyArray<FactRow>,
  key: string,
  taxExemptInterest: number,
  addition?: number,
): number | undefined {
  const value = facts.find((fact) => fact.category === CATEGORY && fact.key === key)?.value;
  if (!value || typeof value !== "object") return undefined;
  const answer = value as Partial<CaInterestAnswer>;
  if (answer.taxExemptInterest !== taxExemptInterest || answer.addition !== addition)
    return undefined;
  const amount = numberOrBlank(answer.amount);
  if (amount === undefined || amount < 0) return undefined;
  // Only column C is a share of line 2a. Column E can also include ordinary interest.
  if (
    addition === undefined &&
    amount > taxExemptInterest &&
    amount !== roundDollars(taxExemptInterest)
  )
    return undefined;
  return amount;
}

/* Without a current interest total, no line 2b addition can be counted. */
export function readCaScheduleCaStatedAmounts(
  facts: ReadonlyArray<FactRow>,
  taxExemptInterest = 0,
): CaScheduleCaStatedAmounts {
  const subtractions: CaScheduleCaStatedAmounts["subtractions"] = {};
  const additions: CaScheduleCaStatedAmounts["additions"] = {};
  for (const line of CA_SCHEDULE_CA_STATED_SUBTRACTIONS) {
    const amount = amountOf(facts, caScheduleCaSubtractionKey(line));
    if (amount !== undefined) subtractions[line] = amount;
  }
  for (const line of CA_SCHEDULE_CA_STATED_ADDITIONS) {
    const key = caScheduleCaAdditionKey(line);
    if (line === "2b" && taxExemptInterest <= 0) continue;
    const amount =
      line === "2b" ? readCaInterestAnswer(facts, key, taxExemptInterest) : amountOf(facts, key);
    if (amount !== undefined) additions[line] = amount;
  }
  return { subtractions, additions };
}

/* Part II line 27, the signed amount; undefined when not stated. */
export function readCaScheduleCaLine27(facts: ReadonlyArray<FactRow>): number | undefined {
  return amountOf(facts, CA_SCHEDULE_CA_LINE_27_KEY);
}
