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
  type Form1099SFactValue,
  type RealEstateSaleFactValue,
  type TradeFactValue,
} from "../../facts/index.js";
import { sum } from "../../money.js";
import { termOfDates } from "../8949/term.js";
import { noDocumentSales, type DocumentSales } from "./distributionSales.js";
import { californiaHomeGap, homeExclusion, type HomeExclusion } from "./homeExclusion.js";

type FactRow = { key: string; value: unknown; category: string };

/*
 * Column (h) of the rows of real estate held for personal use (a main home, a
 * vacation home), by holding period: property not held for investment, which
 * Form 4952 line 4d takes out of Schedule D (federal/4952/lines.ts). A row the
 * engine cannot figure names its gap.
 */
export interface PersonalUseGains {
  shortTerm: number;
  longTerm: number;
  gap?: string;
}

/* What the sales add: rows, the sales whose depreciation no line takes yet, California's gaps. */
export interface RealEstateSales extends DocumentSales {
  depreciationGaps: string[];
  californiaGaps: string[];
  personalUse: PersonalUseGains;
}

type Row = Omit<TradeFactValue, "tradeId">;

/* Columns (f) and (g) of the row: codes in alphabetical order, the net amount (part-ii::b29). */
function adjustment(
  parts: Array<[string, number]>,
): Pick<Row, "adjustmentCode" | "adjustmentAmount"> {
  const used = parts.filter(([, amount]) => amount !== 0);
  if (used.length === 0) return {};
  return {
    adjustmentCode: used.map(([code]) => code).join(""),
    adjustmentAmount: sum(...used.map(([, amount]) => amount)),
  };
}

/* The gain before any exclusion, and the main home's exclusion (none for other real estate). */
function gainOf(sale: RealEstateSaleFactValue, gross: number, joint: boolean) {
  const gain = gross - (sale.sellingExpenses ?? 0) - sale.basis;
  const exclusion: HomeExclusion =
    sale.use === "main_home" && sale.mainHome !== undefined
      ? homeExclusion(sale.mainHome, gain, joint)
      : { kind: "excluded", amount: 0 };
  return { gain, exclusion };
}

/*
 * The row, or undefined when the sale is not reported: a main home "if: You
 * can't exclude all of your gain from income, or You received a Form 1099-S"
 * (sale-of-your-home::b01), a personal-use loss only with a Form 1099-S
 * (capital-assets-held-for::b02). A sale the engine cannot figure is a row
 * whose columns (f) to (h) are the gap.
 */
function rowOf(
  sale: RealEstateSaleFactValue,
  gross: number,
  hasForm: boolean,
  exclusion: Exclude<HomeExclusion, { kind: "waits" }>,
  gain: number,
): Row | undefined {
  const expenses = sale.sellingExpenses ?? 0;
  const columns = {
    description: sale.description,
    noShareCount: true,
    dateAcquired: sale.dateAcquired,
    dateSold: sale.dateSold,
    proceeds: hasForm ? gross : gross - expenses,
    costBasis: sale.basis,
  };
  if (exclusion.kind === "gap") return { ...columns, adjustmentGap: exclusion.reason };
  const personalLoss = sale.use !== "investment" && gain < 0 ? -gain : 0;
  const reported = hasForm || sale.use === "investment" || gain - exclusion.amount > 0;
  if (!reported) return undefined;
  return {
    ...columns,
    ...adjustment([
      ["E", hasForm ? -expenses : 0],
      ["H", -exclusion.amount],
      ["L", personalLoss],
    ]),
  };
}

const slugOf = (key: string): string => key.split(".")[1] ?? "";

/* A personal-use row's column (h) goes to its holding period's part (PersonalUseGains). */
function addPersonalUse(out: RealEstateSales, row: Row, longTerm: boolean): void {
  if (row.adjustmentGap !== undefined) {
    out.personalUse.gap ??= row.adjustmentGap;
    return;
  }
  const gain = sum(row.proceeds, -(row.costBasis ?? 0), row.adjustmentAmount);
  if (longTerm) out.personalUse.longTerm = sum(out.personalUse.longTerm, gain);
  else out.personalUse.shortTerm = sum(out.personalUse.shortTerm, gain);
}

/*
 * DECISION (2026-12-10, by the author, schedule-d-3): the row's part follows
 * the holding period, box C or F. Form 8949 says code H goes "on Part II of
 * Form 8949" (irs-8949-inst-2025::sec::part-ii::b34); Schedule D says "If the
 * gain or loss is short term, report it in Part I of Form 8949 with box C"
 * (irs-1040sd-inst-2025::sec::how-to-report-the-sale-of-your::b01). The engine
 * follows Schedule D: section 1222 sets the term by the holding period alone.
 */
function addRow(out: RealEstateSales, key: string, row: Row, personal: boolean): void {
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
  if (personal) addPersonalUse(out, row, term === "long");
}

const waitFor = (out: RealEstateSales, key: string): void => {
  out.waitingFor.push(key);
  out.waitingForms.push(key);
};

function addSale(
  out: RealEstateSales,
  key: string,
  sale: RealEstateSaleFactValue,
  proceeds: { gross: number; hasForm: boolean },
  joint: boolean,
): void {
  const { gain, exclusion } = gainOf(sale, proceeds.gross, joint);
  if (exclusion.kind === "waits") return waitFor(out, key);
  const home = sale.use === "main_home" ? sale.mainHome : undefined;
  if (gain > 0 && (home?.depreciationAfterMay1997 ?? 0) > 0) out.depreciationGaps.push(key);
  const california = home === undefined ? undefined : californiaHomeGap(home, gain, joint);
  if (california !== undefined) out.californiaGaps.push(`${key}: ${california}`);
  const row = rowOf(sale, proceeds.gross, proceeds.hasForm, exclusion, gain);
  if (row !== undefined) addRow(out, key, row, sale.use !== "investment");
}

/*
 * Column (d): the proceeds shown on the Form 1099-S, or the stated proceeds
 * with no form. "If the proceeds you received were more than shown on ... Form
 * 1099-S ... enter the correct proceeds in column (d). This might happen if,
 * for example, box 4 on Form 1099-S is checked" (irs-8949-inst-2025::sec::part-ii::b18):
 * with box 4 the stated proceeds are needed. Undefined while they are missing.
 */
function proceedsOf(
  sale: RealEstateSaleFactValue,
  forms: ReadonlyMap<string, Form1099SFactValue>,
): { gross: number; hasForm: boolean } | undefined {
  if (sale.form1099SKey === undefined) {
    return sale.grossProceeds === undefined
      ? undefined
      : { gross: sale.grossProceeds, hasForm: false };
  }
  const form = forms.get(sale.form1099SKey);
  const gross = form?.box4 === true || form === undefined ? sale.grossProceeds : form.box2;
  return gross === undefined ? undefined : { gross, hasForm: true };
}

/*
 * Every sale's row. A sale fact that lacks an answer waits on its own key, and
 * a Form 1099-S that no fact names waits for its sale (realEstateSaleKeyForForm),
 * unless a business property sale, an installment sale or an exchange names it.
 */
export function realEstateSales(facts: ReadonlyArray<FactRow>, joint: boolean): RealEstateSales {
  const out: RealEstateSales = {
    ...noDocumentSales(),
    depreciationGaps: [],
    californiaGaps: [],
    personalUse: { shortTerm: 0, longTerm: 0 },
  };
  const forms = getForm1099SFacts(facts);
  for (const row of getRealEstateSaleFacts(facts)) {
    const proceeds = isRealEstateSale(row.value) ? proceedsOf(row.value, forms) : undefined;
    if (!isRealEstateSale(row.value) || proceeds === undefined) {
      waitFor(out, row.key);
      continue;
    }
    addSale(out, row.key, row.value, proceeds, joint);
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
