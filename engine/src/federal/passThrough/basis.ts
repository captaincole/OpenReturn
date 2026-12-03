/*
 * The S corporation shareholder's basis limit, figured the way Form 7203 does
 * (irs-7203-inst-2025::sec::basis-limitations::b01 to ::b05). The order is the
 * form's: stock basis at the start, plus contributions and income items, less
 * distributions, less nondeductible expenses (stockBasis.ts); then the losses
 * and deductions, limited to what is left, and past stock basis to debt basis
 * (debtBasis.ts). When the basis is smaller than the losses and deductions,
 * each is allowed in proportion (Part III, ::part-iii::b01, ::b02) and the
 * rest carries to next year with its character.
 *
 * figureBasis returns every Form 7203 line, so the basis stage (limits.ts) and
 * Form 7203's rules (federal/7203/) read one computation. Amounts are whole
 * dollars, the way the form prints them.
 */

import { makeStockBasisFactKey } from "../../facts/kinds/stockBasisAnswers.js";
import { basisAnswersMissing, k1ReportsLoans, withStatementAmounts } from "./basisAnswers.js";
import {
  figureLines,
  isPartIIIItem,
  type BasisFigures,
  type PartIIIRow,
} from "./basisComputation.js";
import { loanAnswersOf, type LoanAnswer, type LoanAnswers } from "./debtBasis.js";
import {
  disposalAnswersMissing,
  disposedOfAllStock,
  disposedSharesOf,
  soldSomeShares,
} from "./disposal.js";
import { isLossOrDeduction, roleOf, type ItemType } from "./itemTypes.js";
import {
  describeItem,
  entityTitle,
  hasCarriedBasisLoss,
  type PassThroughEntity,
  type PassThroughItem,
} from "./items.js";
import { INCREASE_LINES, totalOf } from "./stockBasis.js";

export { isPartIIIItem } from "./basisComputation.js";
export type { BasisFigures, PartIIILine, PartIIIRow } from "./basisComputation.js";
export type { DebtBasisLines, DebtColumn } from "./debtBasis.js";
export { soldSomeShares } from "./disposal.js";
export type { IncreaseLine, StockBasisLines } from "./stockBasis.js";

/*
 * Items whose effect on stock basis is known without a line of their own:
 * parts of another item, a loan repayment (Part II), and credits and
 * information whose effect is the owner's answer for a line (basisAnswers.ts).
 */
const NO_BASIS_EFFECT: ReadonlyArray<ItemType> = ["guaranteed_payments_total", "loan_repayment"];

/*
 * - figured: every line; gaps lists what the engine figures but cannot report
 *   (the gain of a distribution above basis or of a loan repayment), so the
 *   stage stops the K-1;
 * - waiting: a holding answer is missing;
 * - unsupported: a case the form's computation here does not handle.
 */
export type BasisOutcome =
  | { kind: "figured"; figures: BasisFigures; gaps: string[] }
  | { kind: "waiting"; factKeys: string[] }
  | { kind: "unsupported"; reason: string };

const BASIS_DECREASES: ReadonlyArray<ItemType> = ["distribution", "loan_repayment"];

/* The items the basis limit acts on: a loss, a deduction, foreign taxes, a distribution, a loan repayment. */
export const basisItems = (items: PassThroughItem[]) =>
  items.filter(
    (item) =>
      isLossOrDeduction(item.type, item.amount) ||
      isPartIIIItem(item) ||
      BASIS_DECREASES.includes(item.type),
  );

/*
 * Who files Form 7203 (irs-7203-inst-2025::sec::who-must-file::b01): a
 * shareholder "claiming a deduction for their share of an aggregate loss ...
 * (including an aggregate loss not allowed last year because of basis
 * limitations)", or who received a non-dividend distribution, disposed of
 * stock, or received a loan repayment. Any loss or deduction item counts
 * (federal/7203/QUESTIONS.md).
 */
export function needsForm7203(entity: PassThroughEntity): boolean {
  if (entity.form !== "1120-S") return false;
  return (
    basisItems(entity.items).length > 0 ||
    hasCarriedBasisLoss(entity.holding) ||
    soldSomeShares(entity) ||
    disposedOfAllStock(entity) ||
    entity.k1.finalK1 === true
  );
}

/* An item whose effect on stock basis the computation knows: Part I, Part II, Part III, or none. */
function basisEffectKnown(item: PassThroughItem): boolean {
  if (isPartIIIItem(item) || NO_BASIS_EFFECT.includes(item.type)) return true;
  if (item.type === "distribution" || item.type === "nondeductible_expenses") return true;
  if ((item.amount ?? 0) > 0 && INCREASE_LINES[item.type] !== undefined) return true;
  const role = roleOf(item.type);
  return role === "subset" || role === "information" || role === "payment" || role === "credit";
}

/*
 * The facts a missing answer belongs to: the holding (the stock basis at the
 * start, the older one-total loan answers, a disposal of stock) or the Form
 * 7203 answers (the loans, the split of a repayment, a credit's basis effect).
 */
function missingFacts(entity: PassThroughEntity, loans: LoanAnswers): string[] {
  const waitingOn = loans !== undefined && "waitingOn" in loans ? loans.waitingOn : undefined;
  const holding =
    entity.holding?.stockBasisAtStart === undefined ||
    waitingOn === "holding" ||
    disposalAnswersMissing(entity);
  const answers = waitingOn === "stockBasis" || basisAnswersMissing(entity);
  return [
    ...(holding ? [entity.holdingKey] : []),
    ...(answers ? [makeStockBasisFactKey(entity.key)] : []),
  ];
}

/* Why the computation here cannot figure this K-1's basis, or undefined. */
function basisGap(entity: PassThroughEntity): string | undefined {
  const unknown = entity.items.filter((item) => !basisEffectKnown(item));
  if (unknown.length > 0) {
    return `${entityTitle(entity)}: ${unknown.map(describeItem).join(", ")}: its effect on stock basis (Form 7203) is not modeled.`;
  }
  return undefined;
}

type Prepared = { kind: "prepared"; entity: PassThroughEntity; loans?: LoanAnswer[] };

/* The K-1 with its statement amounts, its loans, or why the computation waits or cannot run. */
function prepare(
  asReceived: PassThroughEntity,
): Prepared | Exclude<BasisOutcome, { kind: "figured" }> {
  const entity = withStatementAmounts(asReceived);
  const gap = basisGap(entity);
  if (gap) return { kind: "unsupported", reason: gap };
  const repaid = totalOf(entity.items, "loan_repayment");
  const loans = loanAnswersOf(entity, repaid, k1ReportsLoans(entity));
  const missing = missingFacts(entity, loans);
  if (missing.length > 0) return { kind: "waiting", factKeys: missing };
  if (loans !== undefined && "gap" in loans) {
    return { kind: "unsupported", reason: `${entityTitle(entity)}: ${loans.gap}` };
  }
  return { kind: "prepared", entity, loans: Array.isArray(loans) ? loans : undefined };
}

/*
 * The first Form 7203 of a disposal of part of the stock: the stock basis of
 * the shares disposed of at the date of the disposal (disposal.ts). Its
 * column (e) is empty: the year-end form allows and carries every loss.
 */
function disposedSharesFigures(entity: PassThroughEntity): BasisFigures | undefined {
  const disposal = entity.holding?.partialDisposal;
  if (disposal === undefined || disposedOfAllStock(entity) || !soldSomeShares(entity)) {
    return undefined;
  }
  const figures = figureLines(disposedSharesOf(entity, disposal), undefined);
  return { ...figures, rows: figures.rows.map((row) => ({ ...row, carriedOut: 0 })) };
}

/*
 * All of the stock gone: column (e) carries only to a spouse or former spouse
 * of a section 1041(a) transfer; after any other disposal the losses the
 * basis does not cover are lost (disposal.ts), so column (e) is empty and
 * nothing carries. The answer is asked only when a loss is above the basis.
 */
function afterDisposalOfAll(entity: PassThroughEntity, figures: BasisFigures): BasisOutcome {
  const held = figures.rows.some((row: PartIIIRow) => row.carriedOut > 0);
  const toSpouse = entity.holding?.disposedToSpouse;
  if (!disposedOfAllStock(entity) || !held || toSpouse === true) {
    return { kind: "figured", figures, gaps: reportingGaps(entity, figures) };
  }
  if (toSpouse === undefined) return { kind: "waiting", factKeys: [entity.holdingKey] };
  const lost = { ...figures, rows: figures.rows.map((row) => ({ ...row, carriedOut: 0 })) };
  return { kind: "figured", figures: lost, gaps: reportingGaps(entity, lost) };
}

/* Form 7203 for one S corporation K-1 at year end: every line, or why it waits or cannot be figured. */
export function figureBasis(asReceived: PassThroughEntity): BasisOutcome {
  const prepared = prepare(asReceived);
  if (prepared.kind !== "prepared") return prepared;
  const { entity, loans } = prepared;
  const disposed = disposedSharesFigures(entity)?.stock.line15 ?? 0;
  return afterDisposalOfAll(entity, figureLines(entity, loans, disposed));
}

/*
 * The first of the two forms of a disposal of part of the stock ("Use the
 * first to figure your stock basis at the date of sale",
 * irs-7203-inst-2025::sec::line-13::b01): Part I and Part III columns (a) and
 * (c) for the shares disposed of. Unsupported when the K-1 has no such disposal.
 */
export function figureDisposalBasis(asReceived: PassThroughEntity): BasisOutcome {
  const prepared = prepare(asReceived);
  if (prepared.kind !== "prepared") return prepared;
  const figures = disposedSharesFigures(prepared.entity);
  if (figures === undefined) {
    return { kind: "unsupported", reason: "no disposal of part of the stock this year." };
  }
  return { kind: "figured", figures, gaps: [] };
}

/*
 * What the engine figures but does not add to the return from a K-1:
 * - a distribution above stock basis is a capital gain on Form 8949 and
 *   Schedule D (irs-7203-inst-2025::sec::line-6::b01; box C or F, by holding
 *   period, irs-8949-inst-2025::sec::part-ii::b14);
 * - the gain on a loan repayment (line 34) is a capital gain on Form 8949 for
 *   a formal note and ordinary income on Form 4797 for an open account
 *   (::line-34::b01).
 */
function reportingGaps(entity: PassThroughEntity, figures: BasisFigures): string[] {
  const gaps: string[] = [];
  const title = entityTitle(entity);
  if (figures.distributionOverBasis > 0) {
    gaps.push(
      `${title}: distributions of $${figures.stock.line6} are more than the stock basis of $${figures.stock.line5}; the $${figures.distributionOverBasis} above basis is a capital gain on Form 8949 and Schedule D, which the engine does not add from a K-1.`,
    );
  }
  const gain = figures.debt?.line34 ?? 0;
  if (gain > 0) {
    gaps.push(
      `${title}: the repayment of loans with a reduced basis gives a $${gain} gain (Form 7203 line 34), a capital gain on Form 8949 for a formal note and ordinary income on Form 4797 for an open account, which the engine does not add from a K-1.`,
    );
  }
  return gaps;
}

/* An item with its amount replaced, signed the way the K-1 prints it (a loss negative). */
export function withAmount(item: PassThroughItem, amount: number): PassThroughItem {
  const sign = roleOf(item.type) === "income" ? -1 : 1;
  return { ...item, amount: sign * amount };
}
