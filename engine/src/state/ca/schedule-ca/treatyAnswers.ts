/*
 * Schedule CA (540) line 8z column C and a treaty exemption: "If you are
 * claiming a tax treaty exemption on federal Schedule 1 (Form 1040), enter
 * that amount on line 8z, column C as a positive number, unless it is
 * specifically exempted for state purposes"
 * (ca-540-sched-ca-inst-2025::sec::line-8-other-income::b15). Each treaty
 * item states whether California exempts it too (californiaExempt on the
 * line 8z item, facts/kinds/otherIncome.ts); while one does not, the line
 * waits and the return asks for the line 8z items (schedule-ca-F29).
 */

import {
  OTHER_INCOME_KEYS,
  readOtherIncomeItems,
  type OtherIncomeItem,
} from "../../../facts/index.js";
import type { ResolverInputs } from "../../../resolverInputs.js";

/* The treaty exemptions on Schedule 1 line 8z: items marked as one, below 0. */
export const treatyItems = (items: ReadonlyArray<OtherIncomeItem> | undefined) =>
  (items ?? []).filter((item) => item.treatyExempt === true && item.amount < 0);

/* A treaty exemption whose California answer is not stated. */
export const treatyAnswerMissing = (items: ReadonlyArray<OtherIncomeItem> | undefined): boolean =>
  treatyItems(items).some((item) => item.californiaExempt === undefined);

/* The line 8z items key while a treaty item lacks its California answer; [] otherwise. */
export function treatyMissingInputs(inputs: ResolverInputs): string[] {
  const items = readOtherIncomeItems(inputs.factByKey.get(OTHER_INCOME_KEYS.otherItems));
  return treatyAnswerMissing(items) ? [OTHER_INCOME_KEYS.otherItems] : [];
}
