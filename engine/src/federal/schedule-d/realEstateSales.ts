/*
 * A sale of real estate held as a capital asset (facts/kinds/realEstateSale.ts)
 * as a Form 8949 row, box C or F: no Form 1099-B
 * (irs-1040sd-inst-2025::sec::capital-assets-held-for::b01, b02).
 *
 * Column (d): "If you received a ... Form 1099-S ... enter in column (d) the
 * proceeds shown on the form", with code E and the selling expenses not on it
 * as a negative amount in column (g); with no form, "the net proceeds"
 * (irs-8949-inst-2025::sec::part-ii::b17, b18, b33). A main home's excluded
 * gain is code H, a negative amount in column (g) (part-ii::b34; the example
 * of part-ii::b29, b30: "EH", ($220,000)). A loss on property held for
 * personal use is not deductible: code L, the loss as a positive amount in
 * column (g) (part-ii::b34; irs-1040sd-inst-2025::sec::capital-assets-held-for::b02, b03).
 */

import {
  getForm1099SFacts,
  getRealEstateSaleFacts,
  isRealEstateSale,
  makeForm8949BoxDecisionKey,
  makeTradeFactKey,
  realEstateSaleKeyForForm,
  type MainHomeExclusion,
  type RealEstateSaleFactValue,
  type TradeFactValue,
} from "../../facts/index.js";
import { atLeast, sum } from "../../money.js";
import { termOfDates } from "../8949/term.js";
import { noDocumentSales, type DocumentSales } from "./distributionSales.js";

type FactRow = { key: string; value: unknown; category: string };

const MAXIMUM_EXCLUSION = 250000;
const MAXIMUM_EXCLUSION_JOINT = 500000;

/* What the sales add: rows, and the sales whose depreciation no line takes yet. */
export interface RealEstateSales extends DocumentSales {
  depreciationGaps: string[];
}

/*
 * The largest exclusion: "up to $250,000 of gain. If both you and your spouse
 * meet these tests and you file a joint return, you can exclude up to
 * $500,000" (irs-1040sd-inst-2025::sec::sale-of-your-home::b01); a partial
 * exclusion when the test is not met (irs-pub-523-2025::sec::how-much-is-taxable::b01).
 */
function maximumExclusion(answers: MainHomeExclusion, joint: boolean): number {
  if (!answers.meetsEligibilityTest) return answers.reducedMaximumExclusion ?? 0;
  return joint && answers.bothSpousesQualify === true ? MAXIMUM_EXCLUSION_JOINT : MAXIMUM_EXCLUSION;
}

/* The excluded gain: the gain no exclusion covers stays taxable (Pub. 523). */
function excludedGain(sale: RealEstateSaleFactValue, gain: number, joint: boolean): number {
  const answers = sale.mainHome;
  if (sale.use !== "main_home" || answers === undefined || gain <= 0) return 0;
  const notExcludable = sum(answers.nonqualifiedUseGain, answers.depreciationAfterMay1997);
  return Math.min(atLeast(0, gain - notExcludable), maximumExclusion(answers, joint));
}

/* Columns (f) and (g) of the row: codes in alphabetical order, the net amount (part-ii::b29). */
function adjustment(
  parts: Array<[string, number]>,
): Pick<TradeFactValue, "adjustmentCode" | "adjustmentAmount"> {
  const used = parts.filter(([, amount]) => amount !== 0);
  if (used.length === 0) return {};
  return {
    adjustmentCode: used.map(([code]) => code).join(""),
    adjustmentAmount: sum(...used.map(([, amount]) => amount)),
  };
}

/* The row, or undefined when the sale is not reported (part-ii::b34; sale-of-your-home::b01). */
function rowOf(
  sale: RealEstateSaleFactValue,
  formProceeds: number | undefined,
  joint: boolean,
): Omit<TradeFactValue, "tradeId"> | undefined {
  const hasForm = formProceeds !== undefined;
  const expenses = sale.sellingExpenses ?? 0;
  const gross = formProceeds ?? sale.grossProceeds ?? 0;
  const gain = gross - expenses - sale.basis;
  const excluded = excludedGain(sale, gain, joint);
  const personalLoss = sale.use !== "investment" && gain < 0 ? -gain : 0;
  const taxableGain = gain - excluded;
  const reported = hasForm || sale.use === "investment" || taxableGain > 0;
  if (!reported) return undefined;
  return {
    description: sale.description,
    noShareCount: true,
    dateAcquired: sale.dateAcquired,
    dateSold: sale.dateSold,
    proceeds: hasForm ? gross : gross - expenses,
    costBasis: sale.basis,
    ...adjustment([
      ["E", hasForm ? -expenses : 0],
      ["H", -excluded],
      ["L", personalLoss],
    ]),
  };
}

const slugOf = (key: string): string => key.split(".")[1] ?? "";

const isJoint = (decisionByKey: ReadonlyMap<string, unknown>): boolean =>
  decisionByKey.get("decisions.scope.filing_status") === "married_filing_jointly";

function addSale(
  out: RealEstateSales,
  key: string,
  sale: RealEstateSaleFactValue,
  formProceeds: number | undefined,
  joint: boolean,
): void {
  if ((sale.mainHome?.depreciationAfterMay1997 ?? 0) > 0) out.depreciationGaps.push(key);
  const row = rowOf(sale, formProceeds, joint);
  if (row === undefined) return;
  const tradeId = `real-estate-${slugOf(key)}`;
  const trade: TradeFactValue = { ...row, tradeId };
  out.rows.push({
    key: makeTradeFactKey("real-estate", tradeId),
    value: trade,
    category: "investment_income",
  });
  const term = termOfDates(trade.dateAcquired, trade.dateSold);
  if (term !== undefined) {
    const box = term === "long" ? "partII.boxF" : "partI.boxC";
    out.boxes.push([makeForm8949BoxDecisionKey(tradeId), box]);
  }
}

/*
 * Every sale's row. A sale fact that lacks an answer waits on its own key, and
 * a Form 1099-S that no fact names waits for its sale (realEstateSaleKeyForForm),
 * unless a business property sale, an installment sale or an exchange names it.
 */
export function realEstateSales(
  facts: ReadonlyArray<FactRow>,
  decisionByKey: ReadonlyMap<string, unknown> = new Map(),
): RealEstateSales {
  const out: RealEstateSales = { ...noDocumentSales(), depreciationGaps: [] };
  const forms = getForm1099SFacts(facts);
  const joint = isJoint(decisionByKey);
  for (const row of getRealEstateSaleFacts(facts)) {
    if (!isRealEstateSale(row.value)) {
      out.waitingFor.push(row.key);
      out.waitingForms.push(row.key);
      continue;
    }
    const formKey = row.value.form1099SKey;
    const formProceeds =
      formKey === undefined ? undefined : (forms.get(formKey)?.box2 ?? row.value.grossProceeds);
    if (formKey !== undefined && formProceeds === undefined) {
      out.waitingFor.push(row.key);
      out.waitingForms.push(row.key);
      continue;
    }
    addSale(out, row.key, row.value, formProceeds, joint);
  }
  return out;
}

/* A fact names a Form 1099-S by its form1099SKey field (businessPropertySale.ts and others). */
function namesForm(row: FactRow, formKey: string): boolean {
  const value = row.value as { form1099SKey?: unknown } | null;
  return typeof value === "object" && value?.form1099SKey === formKey;
}

/* The Forms 1099-S that no fact names, and the sale keys the engine asks for them. */
export function unnamedForms1099S(facts: ReadonlyArray<FactRow>): Array<[string, string]> {
  return [...getForm1099SFacts(facts).keys()]
    .filter((formKey) => !facts.some((row) => namesForm(row, formKey)))
    .map((formKey) => [formKey, realEstateSaleKeyForForm(formKey)]);
}
