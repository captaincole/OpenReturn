/*
 * Who reports a transfer on Form 926: "a U.S. citizen or resident ... must
 * complete and file Form 926 to report certain transfers of property to a
 * foreign corporation that are described in section 6038B(a)(1)(A), 367(d),
 * or 367(e)" (irs-926-inst-2025::sec::who-must-file::b01), with the rule for
 * cash (special-rules::b01), the rule for stock under a gain recognition
 * agreement (special-rules::b02) and the stock exception (exceptions-to-filing::b01–b03).
 * An answer that is missing counts toward filing: the form files and lists it.
 */

import type { ForeignCorporationTransferAnswers, TransferredProperty } from "../../facts/index.js";
import { sum } from "../../money.js";
import {
  CASH_OWNERSHIP_PERCENT,
  CASH_TWELVE_MONTH_LIMIT,
  SECTION_83_FMV_LIMIT,
  STOCK_EXCEPTION_PERCENT,
  hasBuiltInLoss,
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

/* Built-in-loss stock may omit gainRecognized (answers.ts); treat it as zero recognized gain. */
function stockGainRecognized(item: Partial<TransferredProperty>): number | undefined {
  if (item.gainRecognized !== undefined) return item.gainRecognized;
  if (item.basis !== undefined && item.fairMarketValue !== undefined) {
    return hasBuiltInLoss({ basis: item.basis, fairMarketValue: item.fairMarketValue })
      ? 0
      : undefined;
  }
  return undefined;
}

/* Regulations section 1.83-6(d)(1): every stock item must have a defined FMV, totaling <= $100,000. */
function stockFmvAtMostLimit(stock: Array<Partial<TransferredProperty>>): boolean {
  if (!stock.every((each) => each.fairMarketValue !== undefined)) return false;
  return sum(...stock.map((each) => each.fairMarketValue)) <= SECTION_83_FMV_LIMIT;
}

/*
 * Stock and securities filing exceptions (exceptions-to-filing::b01–b03;
 * 26 CFR 1.6038B-1(b)(1)(i), (b)(2)(i)). With a gain recognition agreement,
 * "A U.S. transferor must file a Form 926 with respect to a transfer of stock
 * or securities in all cases in which a GRA is filed" (special-rules::b02;
 * 26 CFR 1.6038B-1(b)(2)(iv)). Otherwise stock is excepted under:
 *   1. Exception 1: section 354/356 recapitalization under section 368(a)(1)(E)
 *      or non-indirect asset reorganization under section 368(a)(1)(C)/(D)/(F);
 *   2. Exception 3a/3b: taxable stock transfer whose income is properly
 *      reported on a timely filed (including extensions) federal return;
 *   3. Exception 3 (Reg. § 1.83-6(d)(1)): deemed transfer solely by reason of
 *      Regulations section 1.83-6(d)(1) with total FMV <= $100,000; or
 *   4. Exception 3a (<5% nonrecognition): transferor owns under 5% after the
 *      transfer and recognizes no gain (including built-in-loss stock).
 */
export function stockIsExcepted(
  answers: ForeignCorporationTransferAnswers,
  hasAgreement: boolean,
): boolean {
  const stock = (answers.property ?? []).filter((each) => each.kind === "stock_or_securities");
  if (hasAgreement || stock.length === 0) return false;
  if (answers.section354Or356ReorganizationException === true) return true;
  if (answers.taxableStockTransferProperlyReported === true) return true;
  if (answers.section83DeemedTransfer === true && stockFmvAtMostLimit(stock)) return true;
  const interestAfter = answers.interestAfterPercent;
  return (
    interestAfter !== undefined &&
    interestAfter < STOCK_EXCEPTION_PERCENT &&
    stock.every((each) => stockGainRecognized(each) === 0)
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
