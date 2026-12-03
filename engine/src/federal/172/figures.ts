/*
 * Form 172's figures from the return: Part I's lines and Part II's columns,
 * so every field reads one computation.
 */

import { numberOrBlank } from "../../money.js";
import { unsupported, type Unsupported } from "../../types.js";
import { carrybackYearComplete } from "./answers.js";
import { farmingLossOf } from "./farming.js";
import type { Form172Figures } from "./filingInfo.js";
import { isGap, nolAmount, partI, type PartIInputs, type PartILines } from "./lines.js";
import { carrybackYearGap } from "./marital.js";
import { carrybackColumns, type CarrybackColumns } from "./partII.js";
import {
  capitalInputs,
  nolDeductionOtherYears,
  nonbusinessDeductions,
  nonbusinessIncome,
  type Info,
  type Read,
} from "./reads.js";

export const FARMING_LOSS_GAP =
  "A farming loss is the NOL figured with only the income and deductions of farming businesses (irs-172-inst-2025::sec::when-to-use-an-nol::b02); with a Schedule K-1 or a Form 4797 on the return the engine cannot tell their farming items apart.";

export const NOL_BOUND_GAP =
  "The wages were at least the business losses and $3,000, so the engine did not ask for the farming loss carryback answers, yet line 24 shows an NOL: a business deduction outside that bound (wagesRuleOutNol) made it.";

/* Part I needs nothing else when line 1 is zero or more. */
const NO_LOSS_INPUTS: Omit<PartIInputs, "agi" | "deduction"> = {
  nonbusinessCapitalLosses: 0,
  nonbusinessCapitalGains: 0,
  nonbusinessDeductions: 0,
  nonbusinessIncome: 0,
  businessCapitalLosses: 0,
  businessCapitalGains: 0,
  scheduleDLoss: 0,
  section1202Exclusion: 0,
  marriedFilingSeparately: false,
  nolDeductionOtherYears: 0,
};

/*
 * Part I; undefined when the form does not file or while a line waits. Line
 * 17 is 0: the engine claims no section 1202 exclusion (Form 8949 column (g)
 * is not modeled), so the return has none.
 */
export function partILinesOf(form: Read, info: Info): PartILines | undefined {
  if (info.form172 === undefined) return undefined;
  const agi = numberOrBlank(form["form-1040.line.11a"]);
  const deduction = numberOrBlank(form["form-1040.line.12e"]);
  if (agi === undefined || deduction === undefined) return undefined;
  if (agi - deduction >= 0) return partI({ agi, deduction, ...NO_LOSS_INPUTS });
  const capital = capitalInputs(form, info);
  const line23 = nolDeductionOtherYears(form, info);
  if (capital === undefined || line23 === undefined) return undefined;
  return partI({
    agi,
    deduction,
    ...capital,
    nonbusinessDeductions: nonbusinessDeductions(form, info, deduction),
    nonbusinessIncome: nonbusinessIncome(form),
    section1202Exclusion: 0,
    marriedFilingSeparately: info.filingStatus === "married_filing_separately",
    nolDeductionOtherYears: line23,
  });
}

/* The farming loss (farming.ts); the gap when a K-1 or Form 4797 is on the return. */
function farmingLoss(form: Read, info: Info, nol: number): number | Unsupported | undefined {
  if (info.form172?.passThroughOnReturn || info.mustFile?.["form-4797"]?.value === true) {
    return unsupported(FARMING_LOSS_GAP);
  }
  return farmingLossOf(form, info, nol);
}

/*
 * Part II: "none" when nothing is carried back (no farm loss, no NOL, or the
 * carryback waived); the gap; undefined while an answer or a line waits.
 */
export function carrybackOf(
  form: Read,
  info: Info,
): CarrybackColumns | Unsupported | "none" | undefined {
  const figures = info.form172;
  if (figures === undefined) return undefined;
  if (!figures.farmLoss || figures.waivesFarmingCarryback === true) return "none";
  const lines = partILinesOf(form, info);
  if (lines === undefined) return undefined;
  const nol = nolAmount(lines);
  if (isGap(nol)) return nol;
  if (nol === 0) return "none";
  const loss = farmingLoss(form, info, nol);
  if (loss === undefined || isGap(loss)) return loss;
  if (loss === 0) return "none";
  const columns = columnsOf(figures, info, loss);
  // A wait with nothing asked: the wages ruled an NOL out (the resolver), and the bound missed this one.
  if (columns === undefined && figures.nolRuledOut) return unsupported(NOL_BOUND_GAP);
  return columns;
}

/*
 * Both columns from the stated answers; undefined while the waiver or a year's
 * amounts wait. A year whose filing status or marriage differs is a gap (marital.ts).
 */
function columnsOf(
  figures: Form172Figures,
  info: Info,
  farmingLoss: number,
): CarrybackColumns | Unsupported | undefined {
  if (figures.waivesFarmingCarryback === undefined) return undefined;
  const complete = (year: typeof figures.carryback2023) =>
    carrybackYearComplete(year) ? year : undefined;
  const gapOf = (year: typeof figures.carryback2023) => {
    const reason =
      year && carrybackYearGap(info.filingStatus, info.nolSpousesMarriedAllYears, year);
    return reason ? unsupported(reason) : undefined;
  };
  const year2023 = complete(figures.carryback2023);
  const gap2023 = gapOf(year2023);
  if (gap2023) return gap2023;
  const year2024 = complete(figures.carryback2024);
  const columns = carrybackColumns(farmingLoss, year2023, year2024);
  const gap2024 = gapOf(year2024);
  if (columns?.firstPreceding === undefined || gap2024 === undefined) return columns;
  return { secondPreceding: columns.secondPreceding, firstPrecedingGap: gap2024 };
}
