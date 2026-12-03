/*
 * The Form 7203 answers (the fact stock_basis.<K-1 key>) that a K-1 makes the
 * basis computation wait for: an amount the K-1 prints only on a statement,
 * and the owner's figure for a line no box gives (lines 3i, 3j, 3l, 8b, 8c).
 * 0 is an answer; a field left out is not.
 */

import type { StockBasisAdjustments } from "../../facts/index.js";
import { roleOf } from "./itemTypes.js";
import type { PassThroughEntity, PassThroughItem } from "./items.js";

/* Box 17 codes whose property takes a credit that reduces stock basis (sections 50(c)(1) and (5)). */
const INVESTMENT_CREDIT_PROPERTY: ReadonlyArray<string> = [
  "qre",
  "energy_property_basis",
  "coal_property",
  "advanced_energy_property",
  "manufacturing_property",
  "clean_electricity_property",
];

const isCredit = (item: PassThroughItem) =>
  item.type === "business_credit" ||
  item.type === "credit" ||
  item.type === "undistributed_capital_gains_credit" ||
  (item.type === "other_information" && INVESTMENT_CREDIT_PROPERTY.includes(item.detail ?? ""));

const isInvestmentCreditRecapture = (item: PassThroughItem) =>
  item.type === "credit_recapture" && item.detail === "investment_credit";

/* Box 15 code C: depletion other than oil and gas (irs-1120sk1-inst-2025::sec::box-15-alternative-minimum-tax-amt-items::b02). */
const isDepletion = (item: PassThroughItem) =>
  item.type === "amt_item" && item.detail === "depletion";

/* Box 17 code R: oil and gas depletion information (irs-1120sk1-inst-2025::sec::box-17-other-information::b09). */
const isOilAndGasDepletion = (item: PassThroughItem) =>
  item.type === "other_information" && item.detail === "oil_gas_depletion";

/*
 * Each stated line a K-1 item asks for:
 * - a credit, or the property of an investment credit (box 17 codes C, D and
 *   AS to AV, for Form 3468): "Certain credits require the reduction of ...
 *   the shareholder's stock basis" (irs-7203-inst-2025::sec::line-8c::b01).
 *   Code H, the undistributed capital gains credit, is one: "Reduce the basis
 *   of your stock by this tax" (irs-1120sk1-inst-2025::sec::box-13-credits::b05);
 * - a recapture of the investment credit restores it (line 3l);
 * - box 15 code C: "the amount by which your cumulative depletion deduction
 *   exceeds your proportionate share of basis" (::line-3j::b01);
 * - box 17 code R: "the amount of oil and gas depletion claimed on your
 *   personal return up to your proportionate share of basis" (::line-8b::b01);
 * - Schedule K-3 attached (box 14): a subpart F or GILTI inclusion from a
 *   corporation-owned CFC raises stock basis under section 961(a), Notice
 *   2020-69 (::line-3i::b01, ::b02), and only the shareholder figures it.
 */
const ASKED_BY: ReadonlyArray<
  readonly [keyof StockBasisAdjustments, (item: PassThroughItem) => boolean]
> = [
  ["businessCreditReduction", isCredit],
  ["creditRecapture", isInvestmentCreditRecapture],
  ["excessDepletion", isDepletion],
  ["oilAndGasDepletion", isOilAndGasDepletion],
];

function adjustmentsMissing(entity: PassThroughEntity): boolean {
  const stated = entity.stockBasis?.adjustments;
  const fromItems = ASKED_BY.some(
    ([field, asks]) => entity.items.some(asks) && stated?.[field] === undefined,
  );
  const k3 = entity.k1.form === "1120-S" && entity.k1.scheduleK3Attached === true;
  return fromItems || (k3 && stated?.cfcInclusions === undefined);
}

/*
 * A K-1 box printed "STMT" (irs-1120sk1-inst-2025::sec::specific-instructions::b03)
 * whose amount moves stock basis: box 16 codes A to F (lines 3k, 6, 8a, Part II
 * line 19, line 46). Its amount is on the attached statement; the owner states
 * it in statementAmounts.
 */
const needsStatedAmount = (item: PassThroughItem) =>
  item.amount === undefined && item.fromPriorYear !== true && roleOf(item.type) === "basis";

const statedAmountOf = (entity: PassThroughEntity, item: PassThroughItem) =>
  entity.stockBasis?.statementAmounts?.find(
    (stated) => stated.box === item.box && stated.code === item.code,
  )?.amount;

/* A statement box whose amount the owner has not stated. */
const statementAmountsMissing = (entity: PassThroughEntity) =>
  entity.items.some(
    (item) => needsStatedAmount(item) && statedAmountOf(entity, item) === undefined,
  );

/* The Form 7203 answers fact is missing an answer a K-1 item or box 14 asks for. */
export function basisAnswersMissing(entity: PassThroughEntity): boolean {
  return adjustmentsMissing(entity) || statementAmountsMissing(entity);
}

/*
 * The entity with each statement box's amount as the owner states it, positive
 * as box 16 prints it. The stated amount is the box's total, so a second
 * "STMT" entry of the same box and code takes 0.
 */
export function withStatementAmounts(entity: PassThroughEntity): PassThroughEntity {
  const used = new Set<string>();
  const items = entity.items.map((item) => {
    if (!needsStatedAmount(item)) return item;
    const where = `${item.box}/${item.code ?? ""}`;
    const amount = used.has(where) ? 0 : statedAmountOf(entity, item);
    used.add(where);
    return amount === undefined ? item : { ...item, amount };
  });
  return { ...entity, items };
}

/*
 * Schedule K-1 Part II item I: loans from the shareholder at the start or the
 * end of the year. "You must complete this section if you have personally
 * loaned money to the corporation" (irs-7203-inst-2025::sec::part-ii::b01).
 */
export function k1ReportsLoans(entity: PassThroughEntity): boolean {
  const k1 = entity.k1;
  if (k1.form !== "1120-S") return false;
  return (k1.loansAtStart ?? 0) > 0 || (k1.loansAtEnd ?? 0) > 0;
}
