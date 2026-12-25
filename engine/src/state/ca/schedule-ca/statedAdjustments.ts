/*
 * The Schedule CA (540) answers the taxpayer states (facts/kinds/caScheduleCaAdjustments.ts,
 * the line 19 and 20 amounts of caMiscellaneousDeductions.ts), and the 1099-INT
 * box 3 total that line 2 column B starts from. Each is optional: absent means
 * no California difference, so none is a missing input
 * (tests/integration/optionalInputs/ca-schedule-ca.ts), but for line 2 column
 * C on a return with tax-exempt interest.
 */

import {
  CA_MISC_DEDUCTION_KEYS,
  CA_SCHEDULE_CA_TEXT_KEYS,
  caCaliforniaAmountKey,
  caScheduleCaAdditionKey,
  isInterestFactKey,
  readCaCaliforniaAmounts,
  readCaInterestAnswer,
  readCaScheduleCaLine27,
  readCaScheduleCaStatedAmounts,
  type CaScheduleCaAdditionLine,
  type CaScheduleCaStatedAmounts,
  type CaScheduleCaSubtractionLine,
} from "../../../facts/index.js";
import { interestSlots } from "../../../federal/1040/investmentSlots.js";
import { documentTaxExemptInterest } from "../../../federal/1040/taxExemptInterest.js";
import { k1ItemsWithRoute } from "../../../federal/passThrough/receipts.js";
import { exchangeRateGap, waitsForExchangeRate } from "../../../incomeInDollars.js";
import { roundDollars, roundToPlaces, sum } from "../../../money.js";
import { factsInCategory, num, text, type ResolverInputs } from "../../../resolverInputs.js";
import { hsaInterestAddition, resolveHsaEarnings } from "./hsaEarnings.js";

export interface ScheduleCaStatedInfo {
  /** Columns B and C as stated, by line; absent lines have no California difference. */
  caStatedAmounts?: CaScheduleCaStatedAmounts;
  /** Line 2 column B: 1099-INT box 3 in total; "waits" while a 1099-INT waits for its exchange rate. */
  caTreasuryInterest?: number | "waits";
  /** Form 1040 line 2a before whole-dollar rounding, for an answer recorded now. */
  caExemptInterestTotal?: number;
  /** Line 2 column C waits: no answer says how much of the tax-exempt interest California taxes. */
  caExemptInterestWaits?: boolean;
  /** Line 19b: the last name of the person paid alimony. */
  caAlimonyRecipientLastName?: string;
  /** Lines 1h and 24z: the type of a stated item. */
  caLine1hDescription?: string;
  caLine24zDescription?: string;
  /** Part II line 27: the signed amount and its type. */
  caLine27Amount?: number;
  caLine27Description?: string;
  /** Part II lines 19 and 20. */
  caUnreimbursedEmployeeExpenses?: number;
  caTaxPreparationFees?: number;
  /** Part II line 21: the other expenses besides the investment fees (misc_deductions.other_expenses). */
  caOtherExpenses?: number;
}

/* The box 3 total of every 1099-INT, in dollars. */
function treasuryInterest(inputs: ResolverInputs): number | "waits" {
  const rows = factsInCategory(inputs, "investment_income").filter((row) =>
    isInterestFactKey(row.key),
  );
  const waits = rows.some(
    (row) => waitsForExchangeRate(row.value) || exchangeRateGap(row.value) !== undefined,
  );
  if (waits) return "waits";
  return sum(...rows.map((row) => (row.value as { box3?: unknown }).box3));
}

/*
 * The line 2 column C answer, asked of a return with "tax-exempt interest on
 * your federal Form 1040 or 1040-SR, line 2a": California taxes the part from
 * other states' bonds, and from a mutual fund with less than half its assets in
 * U.S. and California obligations
 * (ca-540-sched-ca-inst-2025::sec::line-2-taxable-interest::b02, ::b03; R&TC
 * sections 17143 and 17145(a), ca-rtc-2025::sec::s17143::text, ::s17145::a). No
 * box of a Form 1099 or a Schedule K-1 says which part that is. 0 is an answer.
 */
export function interestAdjustments(inputs: ResolverInputs) {
  /*
   * The K-1 route is a basis item unaffected by loss limits. Keep cents
   * across the whole sum so even an edit under a dollar is visible.
   */
  const items = k1ItemsWithRoute(inputs, "form_1040_line_2a");
  const total = roundToPlaces(
    sum(documentTaxExemptInterest(inputs), ...items.map((item) => item.amount)),
    2,
  );
  const stated = readCaScheduleCaStatedAmounts(inputs.facts, total);
  return {
    caExemptInterestTotal: total,
    caStatedAmounts: stated,
    caExemptInterestWaits: total > 0 && stated.additions["2b"] === undefined,
  };
}

/*
 * A bond-only allocation cannot exceed C. Leave room for the rest of line
 * 2b on a mixed return, including ordinary interest from a K-1 and HSA
 * earnings. This is an upper bound, not a second calculation of column D.
 */
function interestLimit(inputs: ResolverInputs, addition: number) {
  return sum(
    roundDollars(addition),
    roundDollars(
      sum(
        interestSlots(inputs).taxableInterestTotal,
        ...k1ItemsWithRoute(inputs, "interest_list").map((item) => item.amount),
      ),
    ),
    hsaInterestAddition(resolveHsaEarnings(inputs).caHsaEarnings),
  );
}

/*
 * 540NR asks about California sources before the decision to file, then
 * prints the same answer in column E. Neither may count a stale allocation.
 * Keep ordinary interest answers on returns with no bond question.
 */
export function californiaAmounts(inputs: ResolverInputs, interest = interestAdjustments(inputs)) {
  const amounts = readCaCaliforniaAmounts(inputs.facts);
  const total = interest.caExemptInterestTotal;
  if (total <= 0 && !inputs.factByKey.has(caScheduleCaAdditionKey("2b"))) return amounts;
  delete amounts["2b"];
  if (!interest.caExemptInterestWaits) {
    const addition = interest.caStatedAmounts.additions["2b"] ?? 0;
    const share = readCaInterestAnswer(inputs.facts, caCaliforniaAmountKey("2b"), total, addition);
    if (share !== undefined && roundDollars(share) <= interestLimit(inputs, addition))
      amounts["2b"] = share;
  }
  return amounts;
}

export function resolveStatedAdjustments(inputs: ResolverInputs): ScheduleCaStatedInfo {
  return {
    ...interestAdjustments(inputs),
    caTreasuryInterest: treasuryInterest(inputs),
    caAlimonyRecipientLastName: text(inputs, CA_SCHEDULE_CA_TEXT_KEYS.alimonyRecipientLastName),
    caLine1hDescription: text(inputs, CA_SCHEDULE_CA_TEXT_KEYS.line1hDescription),
    caLine24zDescription: text(inputs, CA_SCHEDULE_CA_TEXT_KEYS.line24zDescription),
    caLine27Amount: readCaScheduleCaLine27(inputs.facts),
    caLine27Description: text(inputs, CA_SCHEDULE_CA_TEXT_KEYS.line27Description),
    caUnreimbursedEmployeeExpenses: num(
      inputs,
      CA_MISC_DEDUCTION_KEYS.unreimbursedEmployeeExpenses,
    ),
    caTaxPreparationFees: num(inputs, CA_MISC_DEDUCTION_KEYS.taxPreparationFees),
    caOtherExpenses: num(inputs, CA_MISC_DEDUCTION_KEYS.otherExpenses),
  };
}

/* A stated column B amount, rounded; blank when not stated or 0. */
export function statedSubtraction(
  info: ScheduleCaStatedInfo,
  line: CaScheduleCaSubtractionLine,
): number | undefined {
  const amount = info.caStatedAmounts?.subtractions[line];
  return amount === undefined || amount === 0 ? undefined : roundDollars(amount);
}

/* A stated column C amount, rounded; blank when not stated or 0. */
export function statedAddition(
  info: ScheduleCaStatedInfo,
  line: CaScheduleCaAdditionLine,
): number | undefined {
  const amount = info.caStatedAmounts?.additions[line];
  return amount === undefined || amount === 0 ? undefined : roundDollars(amount);
}
