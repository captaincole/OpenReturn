/*
 * Who reports a transfer on Form 926: "a U.S. citizen or resident ... must
 * complete and file Form 926 to report certain transfers of property to a
 * foreign corporation that are described in section 6038B(a)(1)(A), 367(d),
 * or 367(e)" (irs-926-inst-2025::sec::who-must-file::b01), with the rule for
 * cash (special-rules::b01), the rule for stock under a gain recognition
 * agreement (special-rules::b02) and the stock exception (exceptions-to-filing::b01–b03).
 * An answer that is missing counts toward filing: the form files and lists it.
 */

import type { ForeignCorporationTransferAnswers } from "../../facts/index.js";
import {
  CASH_OWNERSHIP_PERCENT,
  CASH_TWELVE_MONTH_LIMIT,
  STOCK_EXCEPTION_PERCENT,
} from "./lines.js";

/* Cash is reported at 10% ownership after the transfer, or with more than $100,000 in the 12 months ending on its date. */
export function cashIsReportable(
  amount: number | undefined,
  twelveMonthTotal: number | undefined,
  interestAfterPercent: number | undefined,
): boolean {
  if (amount === undefined || interestAfterPercent === undefined) return true;
  return (
    interestAfterPercent >= CASH_OWNERSHIP_PERCENT ||
    (twelveMonthTotal ?? amount) > CASH_TWELVE_MONTH_LIMIT
  );
}

/*
 * Stock and securities with no gain recognition agreement, by a transferor
 * under 5% after the transfer who recognizes no gain: the first case of
 * exception 3a (exceptions-to-filing::b02). With an agreement, "A U.S.
 * transferor must file a Form 926 with respect to a transfer of stock or
 * securities in all cases in which a GRA is filed" (special-rules::b02).
 * The other cases of exception 3 (a taxable transfer "properly reported", a
 * tax-exempt transferor, Regulations section 1.83-6(d)(1)) are not figured:
 * QUESTIONS.md, "The stock exception".
 */
export function stockIsExcepted(
  answers: ForeignCorporationTransferAnswers,
  hasAgreement: boolean,
): boolean {
  const stock = (answers.property ?? []).filter((each) => each.kind === "stock_or_securities");
  const interestAfter = answers.interestAfterPercent;
  if (hasAgreement || interestAfter === undefined) return false;
  return (
    interestAfter < STOCK_EXCEPTION_PERCENT && stock.every((each) => each.gainRecognized === 0)
  );
}

/*
 * The transfer is reported when any part of it is: property other than stock
 * (inventory, other property, an intangible) always; stock unless excepted;
 * cash under its rule. A fact with no property at all is reported, so the
 * form lists the missing rows.
 */
export function isReportable(
  answers: ForeignCorporationTransferAnswers,
  hasAgreement: boolean,
): boolean {
  const property = answers.property ?? [];
  const intangibles = answers.intangibles ?? [];
  const nothingStated = answers.cash === undefined && property.length + intangibles.length === 0;
  if (nothingStated || intangibles.length > 0) return true;
  if (property.some((each) => each.kind !== "stock_or_securities")) return true;
  const stockReported = property.length > 0 && !stockIsExcepted(answers, hasAgreement);
  const cash = answers.cash;
  const cashReported =
    cash !== undefined &&
    cashIsReportable(cash.amount, cash.twelveMonthTotal, answers.interestAfterPercent);
  return stockReported || cashReported;
}
