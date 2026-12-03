/*
 * Form 6251 Part III: who completes it, and the amounts lines 13, 14, 15, 20 and
 * 27 take from the regular tax worksheets. Read by full field id, so a reader on
 * another form (amtGap) gets the same answer.
 */

import { atLeast, numberOrBlank } from "../../money.js";
import { unsupported, type Unsupported } from "../../types.js";
import type { FilingStatus } from "../../values.js";
import { computeQdcg } from "../../worksheets/qdcg.js";
import { qdcgInputsFromReturn, scheduleDWorksheet } from "../1040/qdcgInputs.js";
import type { AmtInfo } from "./adjustments.js";

type Accessor = { readonly [fieldId: string]: unknown };

const LINE_6 = "form-6251.0.line.6_amti_less_exemption";
const SCHEDULE_D_LINE_19 = "schedule-d.1.line.19_unrecaptured_sec1250_gain";

const isPositive = (value: unknown): boolean => (numberOrBlank(value) ?? 0) > 0;

/*
 * Line 7 sends a filer to Part III for capital gain distributions reported
 * directly on 1040 line 7a, qualified dividends on line 3a, or a gain on both
 * Schedule D lines 15 and 16 (irs-6251-inst-2025::sec::line-7::b01). Line 6: "If
 * zero or less, enter -0- here and on lines 7, 9, and 11, and go to line 10."
 */
export function completesPartIII(form: Accessor): boolean {
  if (!isPositive(form[LINE_6])) return false;
  return (
    isPositive(form["form-1040.line.3a"]) ||
    (form["form-1040.line.7b_schedule_d_not_required"] === true &&
      isPositive(form["form-1040.line.7a"])) ||
    (isPositive(form["schedule-d.0.line.15_net_long_term_gain_loss"]) &&
      isPositive(form["schedule-d.1.line.16_combined_gain_loss"]))
  );
}

const AMT_GAINS_DIFFER =
  "Line 2k has an amount: a gain or loss differs for the AMT (statement 1 of irs-6251-inst-2025::sec::part-iii-tax-computation-using::b01), so lines 13 to 15 need an AMT Form 8949, Schedule D and tax worksheet, which the engine does not figure.";
const TRUST_PART_III =
  "A Schedule K-1 (Form 1041) has an amount in box 12 code B, C, D, E or F (statement 3 of irs-6251-inst-2025::sec::part-iii-tax-computation-using::b01): lines 13 to 15 need the AMT worksheets those codes change, which the engine does not figure.";

/*
 * Statements 1 and 3 of ::part-iii-tax-computation-using::b01 send the filer to
 * the AMT versions of Form 8949, Schedule D and the tax worksheets. The engine
 * does not figure them, so lines 13 to 15 are a gap then. With neither, "the
 * AMT versions ... will be the same as those you used for regular tax purposes"
 * (::b02). Statement 2 (a zero 1040 line 15) needs only the worksheet, which the
 * regular worksheet figures at zero.
 */
export function partIIIGap(form: Accessor, info: AmtInfo): Unsupported | undefined {
  if (!completesPartIII(form)) return undefined;
  if ((info.amtAdjustments?.dispositionOfProperty ?? 0) !== 0) return unsupported(AMT_GAINS_DIFFER);
  const trust = info.trustAmtItems;
  return trust?.kind === "received" && trust.partIIIAmounts
    ? unsupported(TRUST_PART_III)
    : undefined;
}

/* What lines 13, 15, 20 and 27 take from the worksheet the regular tax used. */
export interface WorksheetAmounts {
  line13: number;
  line15: number;
  line20: number;
  line27: number;
}

/*
 * The regular tax worksheet as Form 1040 line 16 figures it (1040/qdcgInputs.ts):
 * the Schedule D Tax Worksheet when Schedule D line 19 has an amount, else the
 * Qualified Dividends and Capital Gain Tax Worksheet. Line 13 is QDCG line 4 or
 * SDTW line 13; line 15 is line 13, or with the SDTW the smaller of lines 13 + 14
 * and SDTW line 10; line 20 is QDCG line 5 or SDTW line 14; line 27 is QDCG line
 * 5 or SDTW line 21 (form face, irs-6251-face-2025::sec::face-part-iii::b01–b04).
 * With Form 2555, line 7 is a gap before Part III is read (bindings.ts).
 * Undefined when Part III is not completed or a line it reads waits.
 */
export function regularWorksheet(
  form: Accessor,
  status: FilingStatus | undefined,
): WorksheetAmounts | undefined {
  if (status === undefined || !completesPartIII(form)) return undefined;
  const taxable = numberOrBlank(form["form-1040.line.15"]);
  if (taxable === undefined) return undefined;
  const qualifiedDividends = numberOrBlank(form["form-1040.line.3a"]) ?? 0;
  try {
    const sdtw = scheduleDWorksheet(form, taxable, qualifiedDividends, status)?.breakdown;
    if (sdtw !== undefined) {
      // lines1To22 of worksheets/scheduleDTax.ts always sets lines 10, 13, 14 and 21.
      const line = (name: `line${number}`) => sdtw[name] ?? 0;
      const line14 = atLeast(0, form[SCHEDULE_D_LINE_19]);
      const line15 = Math.min(line("line13") + line14, line("line10"));
      return { line13: line("line13"), line15, line20: line("line14"), line27: line("line21") };
    }
    const qdcg = computeQdcg(
      qdcgInputsFromReturn(form, taxable, qualifiedDividends, status),
    ).breakdown;
    return { line13: qdcg.line4, line15: qdcg.line4, line20: qdcg.line5, line27: qdcg.line5 };
  } catch {
    return undefined;
  }
}
