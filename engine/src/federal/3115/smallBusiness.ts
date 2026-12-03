/*
 * The small business taxpayer test of a change: the changes that only a
 * taxpayer that meets the section 448(c) gross receipts test, and is not a
 * tax shelter, may make. A change that fails it, or lacks an answer it
 * needs, is a missing answer of the form (answers.ts), so its adjustment
 * waits and Cade asks again.
 */

import type { AccountingMethodChangeFactValue } from "../../facts/kinds/accountingMethodChange.js";
import { formatDollars, sum } from "../../money.js";
import { GROSS_RECEIPTS_TEST_2025 } from "../8990/lines.js";

/*
 * The DCNs the List of Automatic Changes gives "for a qualifying applicant
 * with average annual gross receipts of $25 million or less (adjusted for
 * inflation)" (irs-3115-inst-2025::sec::list-of-dcns::b90, b92, b94, b111,
 * b113): 233, 234, 235, 236 and 259 to 263.
 */
export const SMALL_BUSINESS_DCNS: ReadonlyArray<string> = [
  "233",
  "234",
  "235",
  "236",
  "259",
  "260",
  "261",
  "262",
  "263",
];

/* Section 448(c)(1): the average of "the 3-taxable-year period ending with the taxable year which precedes" the year of change, lines 19a. */
const TEST_YEARS = 3;

const hasInventory = (change: AccountingMethodChangeFactValue) =>
  (change.overallMethod?.inventoryOnHand ?? 0) !== 0 || change.inventories !== undefined;

/*
 * The change needs the gross receipts test: a small business DCN, or a
 * change to the overall cash method with inventory. "Use of the cash method
 * is also limited for a taxpayer that is required to maintain an inventory
 * ... see sections 448(c) and 471(c)" for the exception of a small business
 * taxpayer (irs-3115-inst-2025::sec::part-ii-change-to-the-cash-method-for::b02);
 * cfr-26-2025::sec::s1.446-1::c-2-i: with an inventory "the accrual method of
 * accounting must be used with regard to purchases and sales unless" the
 * taxpayer is a small business taxpayer under section 471(c).
 */
function needsReceiptsTest(change: AccountingMethodChangeFactValue): boolean {
  const dcns = change.automatic ? (change.dcns ?? []) : [];
  if (dcns.some((dcn) => SMALL_BUSINESS_DCNS.includes(dcn))) return true;
  return change.overallMethod?.proposedMethod === "cash" && hasInventory(change);
}

/*
 * The change uses the cash method from 2025: "Tax shelters are also
 * precluded from using the cash method" (part-ii-change-to-the-cash-method-for::b01;
 * usc-26-2025::sec::s448::a, paragraph (3)).
 */
const usesCashMethod = (change: AccountingMethodChangeFactValue) =>
  change.overallMethod?.proposedMethod === "cash" ||
  change.overallMethod?.proposedMethod === "hybrid";

/* Whether the change asks the tax shelter answer. */
export function asksTaxShelter(change: AccountingMethodChangeFactValue): boolean {
  return needsReceiptsTest(change) || usesCashMethod(change);
}

/* Whether the change asks the gross receipts of lines 19a for the test. */
export const asksReceiptsForTest = needsReceiptsTest;

/*
 * usc-26-2025::sec::s471::c-1: a taxpayer "(other than a tax shelter
 * prohibited from using the cash receipts and disbursements method of
 * accounting under section 448(a)(3)) which meets the gross receipts test of
 * section 448(c)"; for 2025 the test is average annual gross receipts of $31
 * million or less for the 3 prior tax years (irs-8990-inst-2025::sec::who-must-file::b07).
 * usc-26-2025::sec::s471::c-3 applies the test to an individual's trade or
 * business as if it were a corporation: the applicant's receipts of lines 19a.
 */
export function smallBusinessGaps(change: AccountingMethodChangeFactValue): string[] {
  if (!asksTaxShelter(change)) return [];
  if (change.taxShelter === undefined) return ["tax shelter (section 448(a)(3))"];
  if (change.taxShelter)
    return [
      "a small business change or the cash method: a tax shelter may use neither (sections 448(a)(3), 471(c)(1))",
    ];
  const receipts = (change.grossReceipts ?? []).slice(0, TEST_YEARS);
  if (!needsReceiptsTest(change) || receipts.length < TEST_YEARS) return [];
  const meetsTest = sum(...receipts) <= GROSS_RECEIPTS_TEST_2025 * TEST_YEARS;
  return meetsTest
    ? []
    : [
        `a small business change: average annual gross receipts on lines 19a are more than $${formatDollars(GROSS_RECEIPTS_TEST_2025)} (section 448(c))`,
      ];
}
