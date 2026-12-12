/*
 * Form 8594 from the acquisition facts (facts/kinds/assetAcquisition.ts), and
 * what the allocation does on the rest of the return. This file reads only
 * facts, so the facts layer can call it (facts/kinds/activitiesOnReturn.ts).
 *
 * The purchaser: Classes VI and VII become one Form 4562 line 42 cost of the
 * business the fact names, so the allocation is stated once. Classes IV and V
 * (inventory, and the depreciable and other property) set the basis of each
 * asset, and the engine has no path from a class total to an asset: that
 * business's line 13 depreciation is a named gap. Classes I to III change no
 * line of the 2025 return.
 *
 * The seller: each class's amount is the amount realized for the assets in
 * it, reported asset by asset on Form 4797, Form 8949 or Schedule C. The
 * engine does not carry a class total to an asset, so Form 4797's summary
 * lines are a named gap (federal/4797/resolveInfo.ts).
 */

import {
  readAssetAcquisitionFacts,
  type AssetAcquisitionFact,
  type AssetClass,
} from "../../facts/kinds/assetAcquisition.js";
import { makeBusinessFactKey, type BusinessFactValue } from "../../facts/kinds/business.js";
import type { AmortizedCost, ScopedDepreciation } from "../../facts/kinds/depreciation.js";
import { sum } from "../../money.js";
import {
  CONSIDERATION_BELOW_CLASS_I,
  DECREASE_BELOW_ZERO,
  originalStatementLines,
  reasonRows,
  supplementalStatementLines,
  type OriginalStatementLines,
  type SupplementalStatementLines,
} from "./lines.js";

type FactRow = { key: string; value: unknown; category: string };

const TAX_YEAR = "2025";

/*
 * Section 197 intangibles "must be amortized over 15 years (180 months)
 * starting with the later of (a) the month the intangibles were acquired, or
 * (b) the month the trade or business ... begins" (irs-4562-inst-2025::sec::line-42::b07):
 * Form 4562 line 42 with code section 197. The business buys a going business,
 * so both months are the month of the purchase unless the fact states a later
 * start (businessBeganOn). Class VI holds section 197 intangibles; Class VII
 * holds goodwill and going concern value "whether or not [they qualify] as a
 * section 197 intangible" (irs-8594-inst-2025::sec::when-to-file::b05, ::b07):
 * the part the anti-churning rules exclude (antiChurningExcluded,
 * usc-26-2025::sec::s197::f-9-A) is not amortized.
 */
export const SECTION_197_MONTHS = 180;
export const SECTION_197_CODE = "197";
export const INTANGIBLES_DESCRIPTION = "Section 197 intangibles (Form 8594, Classes VI and VII)";

const yearOf = (date: string) => date.slice(0, 4);

/* One Form 8594: its fact and its figured lines, or why they cannot be figured. */
export interface Form8594Statement {
  key: string;
  fact: AssetAcquisitionFact["value"];
  original?: OriginalStatementLines;
  supplemental?: SupplementalStatementLines;
  /* Line 9's rows. */
  reasonRows?: string[];
  /* Why Part II or Part III cannot be figured. */
  gap?: string;
}

function yearGap(fact: AssetAcquisitionFact["value"]): string | undefined {
  const year = yearOf(fact.dateOfSale);
  if (year > TAX_YEAR) return `The date of sale, ${fact.dateOfSale}, is after 2025.`;
  if (fact.supplemental === undefined && year !== TAX_YEAR) {
    return `The original statement goes with the return of the year of the sale (irs-8594-inst-2025::sec::when-to-file::b01), and this sale is in ${year}.`;
  }
  if (fact.supplemental !== undefined && year === TAX_YEAR) {
    return "An increase or decrease in the year of the sale is taken to occur on the purchase date (irs-8594-inst-2025::sec::when-to-file::b09): it is part of line 3 of the original statement, not a supplemental statement.";
  }
  return undefined;
}

export function form8594Statement({ key, value }: AssetAcquisitionFact): Form8594Statement {
  const base = { key, fact: value };
  const gap = yearGap(value);
  if (gap !== undefined) return { ...base, gap };
  if (value.supplemental === undefined) {
    const original = originalStatementLines(value.totalConsideration, value.fairMarketValues);
    return original === undefined
      ? { ...base, gap: CONSIDERATION_BELOW_CLASS_I }
      : { ...base, original };
  }
  const { considerationChange, previouslyReported, reasons } = value.supplemental;
  const supplemental = supplementalStatementLines(
    considerationChange,
    previouslyReported,
    value.fairMarketValues,
  );
  return supplemental === undefined
    ? { ...base, gap: DECREASE_BELOW_ZERO }
    : { ...base, supplemental, reasonRows: reasonRows(reasons) };
}

/* One statement per acquisition fact, in the order recorded, and the malformed keys. */
export function form8594Statements(facts: ReadonlyArray<FactRow>) {
  const { acquisitions, malformedKeys } = readAssetAcquisitionFacts(facts);
  return { statements: acquisitions.map(form8594Statement), malformedKeys };
}

/* The amount of each class that changes the basis of the assets: the allocation, or the change of a supplemental statement. */
function classAmounts(statement: Form8594Statement): Record<AssetClass, number> | undefined {
  return statement.original?.classAllocation ?? statement.supplemental?.classChange;
}

const anyIn = (amounts: Record<AssetClass, number>, classes: AssetClass[]) =>
  classes.some((each) => amounts[each] !== 0);

const BASIS_GAP =
  "Form 8594 (the purchaser): Classes IV and V set the basis of each inventory item and each depreciable or other asset bought (irs-8594-inst-2025::sec::when-to-file::b07), and the engine does not carry a class total to the assets of Form 4562 or to the cost of goods sold.";
const LATER_CHANGE_GAP =
  "Form 8594 Part III (the purchaser): a later change of the consideration changes the basis of assets already depreciated or amortized, which is taken into account under the principles of tax law for such a payment (irs-8594-inst-2025::sec::when-to-file::b10, ::b11); the engine does not figure it.";
const STATED_DEPRECIATION_GAP =
  "Form 8594 (the purchaser): the Classes VI and VII amortization begins in 2025 and needs Form 4562 (line 42), and the business states its depreciation as one amount, not as Form 4562 answers.";
const STATED_TWICE_GAP =
  "Form 8594 (the purchaser): the business states its own section 197 amortization beginning on the date of sale, and Classes VI and VII of Form 8594 give the same cost; the allocation would be counted twice.";

const EXCLUDED_ABOVE_ALLOCATION =
  "Form 8594 (the purchaser): the amount the anti-churning rules exclude from amortization is more than the Classes VI and VII allocation, so the fact cannot be right; Cade asks for it again.";

/* "The later of (a) the month the intangibles were acquired, or (b) the month the trade or business ... begins" (line-42::b07). */
function amortizationStart(fact: AssetAcquisitionFact["value"]): string {
  const began = fact.businessBeganOn;
  return began !== undefined && began.slice(0, 7) > fact.dateOfSale.slice(0, 7)
    ? began
    : fact.dateOfSale;
}

/* What one purchaser statement does to its business: a line 42 cost, a gap, or nothing. */
function purchaserEffect(statement: Form8594Statement) {
  if (statement.gap !== undefined) return { gap: `Form 8594: ${statement.gap}` };
  const amounts = classAmounts(statement);
  if (amounts === undefined) return {};
  if (statement.supplemental !== undefined) {
    return anyIn(amounts, ["IV", "V", "VI", "VII"]) ? { gap: LATER_CHANGE_GAP } : {};
  }
  if (anyIn(amounts, ["IV", "V"])) return { gap: BASIS_GAP };
  const allocated = sum(amounts.VI, amounts.VII);
  const excluded = statement.fact.antiChurningExcluded;
  /* The answer waits (resolveInfo.ts asks the fact again), as the business does: no cost yet. */
  if (allocated > 0 && excluded === undefined) return {};
  if (excluded !== undefined && excluded > allocated) return { gap: EXCLUDED_ABOVE_ALLOCATION };
  const intangibles = allocated - (excluded ?? 0);
  if (intangibles <= 0) return {};
  const cost: AmortizedCost = {
    description: INTANGIBLES_DESCRIPTION,
    beginsOn: amortizationStart(statement.fact),
    amount: intangibles,
    codeSection: SECTION_197_CODE,
    periodMonths: SECTION_197_MONTHS,
  };
  return { cost };
}

/* The purchaser statements of each business on the return that names one, by business fact key. */
function purchasesByBusiness(facts: ReadonlyArray<FactRow>) {
  const byBusiness = new Map<string, Form8594Statement[]>();
  for (const statement of form8594Statements(facts).statements) {
    const { role, businessId } = statement.fact;
    if (role !== "purchaser" || businessId === undefined) continue;
    const key = makeBusinessFactKey(businessId);
    byBusiness.set(key, [...(byBusiness.get(key) ?? []), statement]);
  }
  return byBusiness;
}

const statesSection197On = (depreciation: ScopedDepreciation | undefined, date: string) =>
  (depreciation?.amortizedCosts ?? []).some(
    (cost) => cost.codeSection.trim() === SECTION_197_CODE && cost.beginsOn === date,
  );

/* One business with its purchases' line 42 costs added, or the gap that its line 13 carries. */
function withPurchases(
  value: BusinessFactValue,
  statements: Form8594Statement[],
): BusinessFactValue {
  const effects = statements.map(purchaserEffect);
  const costs = effects.flatMap((effect) => ("cost" in effect && effect.cost ? [effect.cost] : []));
  const twice = statements.some((each) =>
    statesSection197On(value.depreciation, each.fact.dateOfSale),
  );
  const stated =
    costs.length > 0 && value.expenses?.depreciation !== undefined && !value.depreciation;
  const gap =
    effects.map((effect) => ("gap" in effect ? effect.gap : undefined)).find(Boolean) ??
    (costs.length > 0 && twice ? STATED_TWICE_GAP : undefined) ??
    (stated ? STATED_DEPRECIATION_GAP : undefined);
  if (gap === undefined && costs.length === 0) return value;
  const before = value.depreciation ?? {};
  const depreciation: ScopedDepreciation =
    gap === undefined
      ? { ...before, amortizedCosts: [...(before.amortizedCosts ?? []), ...costs] }
      : { ...before, acquisitionGap: gap };
  return { ...value, depreciation };
}

/*
 * Each business with what its Forms 8594 as the purchaser add: the Classes VI
 * and VII cost on Form 4562 line 42, or the gap of Form 4562 line 22 and
 * Schedule C line 13 when the engine cannot carry the allocation.
 */
export function withAssetAcquisitions<T extends { key: string; value: BusinessFactValue }>(
  businesses: T[],
  facts: ReadonlyArray<FactRow>,
): T[] {
  const purchases = purchasesByBusiness(facts);
  if (purchases.size === 0) return businesses;
  return businesses.map((business) => {
    const statements = purchases.get(business.key);
    return statements === undefined
      ? business
      : { ...business, value: withPurchases(business.value, statements) };
  });
}

/*
 * A purchaser's supplemental statement whose Class II or III change reaches
 * an asset already disposed of: "any amount allocated to that asset by the
 * purchaser must be properly taken into account under principles of tax law
 * applicable when part of the cost of an asset (not previously reflected in
 * its basis) is paid after the asset has been disposed of"
 * (irs-8594-inst-2025::sec::when-to-file::b10, ::b11; 26 CFR 1.338-7(d)): a
 * 2025 gain, loss or income item whose character follows the earlier
 * disposition (1.338-7(e), Example 1: a capital loss for stock sold).
 * Classes IV to VII are LATER_CHANGE_GAP on the business's line 13.
 */
export function purchaserDisposedChange(statement: Form8594Statement): boolean {
  const { fact } = statement;
  const amounts = statement.supplemental?.classChange;
  return (
    fact.role === "purchaser" &&
    amounts !== undefined &&
    !anyIn(amounts, ["IV", "V", "VI", "VII"]) &&
    anyIn(amounts, ["II", "III"]) &&
    fact.supplemental?.disposedBeforeChange === true
  );
}

/*
 * Such a change is on the return when the facts the statement names report it
 * (disposedChangeReportedIn): each asset's part goes on the line of that
 * asset's earlier disposition, with its character, which only the taxpayer's
 * records hold. Until every named fact exists, Form 4797 carries the gap.
 */
function disposedChangeUnreported(statement: Form8594Statement, keys: Set<string>): boolean {
  if (!purchaserDisposedChange(statement)) return false;
  const named = statement.fact.supplemental?.disposedChangeReportedIn ?? [];
  return named.length === 0 || named.some((key) => !keys.has(key));
}

function sellerSold(statement: Form8594Statement): boolean {
  if (statement.fact.role !== "seller") return false;
  const amounts = classAmounts(statement);
  return amounts === undefined || anyIn(amounts, ["II", "III", "IV", "V", "VI", "VII"]);
}

const partyNames = (statements: Form8594Statement[]) =>
  statements.map((each) => each.fact.otherParty.name).join(", ");

/*
 * The statements that put an amount on a disposition line of the 2025 return
 * (Form 4797, Form 8949 or Schedule C), and the gap Form 4797 carries for
 * them; undefined with none. The seller's classes II to VII hold the amount
 * realized for each asset (Class I, the cash, has no gain); a purchaser's
 * later change to an asset already disposed of is the second kind.
 */
export function sellerSaleGap(facts: ReadonlyArray<FactRow>) {
  const statements = form8594Statements(facts).statements;
  const sold = statements.filter(sellerSold);
  const factKeys = new Set(facts.map((row) => row.key));
  const disposed = statements.filter((statement) => disposedChangeUnreported(statement, factKeys));
  if (sold.length === 0 && disposed.length === 0) return undefined;
  const sellerGap = `Form 8594 (the seller): the allocation is the amount realized for each asset of the business sold (irs-8594-inst-2025::sec::when-to-file::b07), reported asset by asset on Form 4797, Form 8949 or Schedule C, and the engine does not carry a class total to them (${partyNames(sold)}).`;
  const purchaserGap = `Form 8594 Part III (the purchaser): the Class II or III change reaches an asset disposed of before it, so its part is a 2025 gain, loss or income item whose character follows the earlier disposition (irs-8594-inst-2025::sec::when-to-file::b10, ::b11; 26 CFR 1.338-7(d)), and no fact named by the statement reports it on the line of that disposition yet (${partyNames(disposed)}).`;
  return {
    keys: [...sold, ...disposed].map((statement) => statement.key),
    gap: sold.length > 0 ? sellerGap : purchaserGap,
  };
}
