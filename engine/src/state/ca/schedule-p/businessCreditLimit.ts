/*
 * The $5,000,000 business credit limitation across Part III (law audit
 * schedule-p-F3). "If the taxpayer is subject to the business credit
 * limitation, the total of the business credits in Part III, Sections A and
 * B, column (b) cannot exceed $5,000,000" (ca-540-sched-p-face-2025::sec::face-part-iii::b01).
 * "The total of all business credits including the carryover of any credit
 * for the taxable year may not reduce the 'net tax' by more than $5,000,000.
 * This limitation does not apply to the Low-Income Housing Credit or the PTE
 * Elective Tax Credit. The credit for prior year AMT is not subject to the
 * credit limitation" (ca-540-sched-p-inst-2025::sec::elective-tax-for-pte-and-credit-for-qualified-taxpayers::b03;
 * ca-rtc-2025::sec::s17039.4::a and ::c). So the business credits of Part III
 * are line 4 (FTB 3507), Section A2 lines 6 to 9 and Section B2 lines 16 to 19
 * except code 172. Lines 5, 10, 12 to 15, 20 and 21 hold credits the
 * limitation leaves out (::how-to-compute-the-limitation::b01). Each business
 * row takes its column (b) in line order up to what the rows before it left;
 * the part the limitation disallows stays in column (d), the carryover
 * (ca-rtc-2025::sec::s17039.4::h). Line 4 caps itself (3507/lines.ts,
 * scheduleARow), as the first business credit of Part III.
 */

import { valueOrGap } from "../../../defineForm.js";
import { atLeast, numberOrBlank } from "../../../money.js";
import type { Unsupported } from "../../../types.js";
import { scheduleCreditRow, type CreditRow } from "../3804-cr/lines.js";
import { usedWithinCap } from "../disregardedEntityCredit.js";
import { isGap } from "./gaps.js";

export const BUSINESS_CREDIT_LIMIT = 5_000_000;

/* The Low-Income Housing Credit, code 172: not a business credit (ca-rtc-2025::sec::s17039.4::c-11). */
const LOW_INCOME_HOUSING_CODE = "172";

/* Column (b) of line 4, the business credit before Section A2. */
export const BUSINESS_USED_BEFORE_A2 = ["1.part3.4_prison_inmate_labor_credit_col_b"];

/* Column (b) of line 4 and of Section A2, the business credits before Section B2. */
export const BUSINESS_USED_BEFORE_B2 = [
  ...BUSINESS_USED_BEFORE_A2,
  "2.part3.6_credit_used_col_b",
  "2.part3.7_credit_used_col_b",
  "2.part3.8_credit_used_col_b",
  "2.part3.9_credit_used_col_b",
];

/* What the limitation leaves after the business credits used on the rows before. */
export function businessCreditRoom(
  form: unknown,
  usedFields: readonly string[],
): number | Unsupported {
  let used = 0;
  for (const fieldId of usedFields) {
    const value = valueOrGap(form, fieldId);
    if (isGap(value)) return value;
    used += numberOrBlank(value) ?? 0;
  }
  return atLeast(0, BUSINESS_CREDIT_LIMIT - used);
}

/*
 * The part of one row's column (a) the limitation disallows: what the tax
 * left by the row before (the previous column (c)) would have let column (b)
 * take, less column (b). Column (c) is the previous column (c) less column
 * (b), so this is the smaller of column (a) less column (b) and column (c).
 * "Do not include credit limited by your tax": only the limitation's part can
 * be elected refundable on FTB 3870
 * (ca-3805z-booklet-2025::sec::part-ii-limitation-of-credits-for-corporations-individuals-estates-and-trusts::b03;
 * ca-3507-form-2025::sec::line-6c::b01).
 */
export const disallowedOnRow = (available: number, used: number, balance: number): number =>
  atLeast(0, Math.min(available - used, balance));

/*
 * Each credit's row in line order: column (b) is the smaller of column (a),
 * the previous column (c), the credit's own cap when it came through a
 * disregarded single member LLC (../disregardedEntityCredit.ts) and, for a
 * business credit, what the limitation still allows; column (d) is column (a)
 * less column (b).
 */
export function businessCreditRows<T extends { code: string; available: number; cap?: number }>(
  credits: readonly T[],
  balanceBefore: number,
  room: number,
): Array<{ credit: T; row: CreditRow }> {
  let balance = balanceBefore;
  let left = room;
  return credits.map((credit) => {
    const business = credit.code !== LOW_INCOME_HOUSING_CODE;
    const unlimited = scheduleCreditRow(credit.available, balance);
    const capped = usedWithinCap(unlimited.used, credit.cap);
    const used = business ? Math.min(capped, left) : capped;
    const row: CreditRow = {
      available: credit.available,
      used,
      balance: atLeast(0, balance) - used,
      carryover: credit.available - used,
    };
    balance = row.balance;
    left = business ? left - used : left;
    return { credit, row };
  });
}
