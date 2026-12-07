/*
 * FTB 3596's `filesWhenItsLines` (spec.ts; the mechanism is filesWhenItsLines.ts
 * at the engine's root). "Only paid preparers have to complete this form. If you
 * were paid to complete a tax return for any taxpayer claiming the EITC, attach
 * the completed form FTB 3596 to the original or amended Form 540 or Form 540
 * 2EZ ... or Form 540NR" (ca-3596-inst-2025::sec::purpose::b01); the form does
 * not apply to the YCTC or FYTC alone.
 *
 * A paid-prepared California return (resolveInfo.ts, form3596MayFile) therefore
 * files FTB 3596 when FTB 3514 line 20 (Form 540 / 540 2EZ) or line 22 (Form
 * 540NR) holds an EITC above 0, when either line (or Form 540NR line 85 when
 * FTB 3514 has not yet filed on Form 540NR) is a gap, or while FTB 3514 waits
 * on an upstream answer and FTB 3596 has due-diligence answers of its own to
 * ask. It does not file when FTB 3514 settles with no EITC (e.g. YCTC-only at
 * zero earned income, or high income). FTB 3596 changes no other form's lines.
 */

import type { LineLookup, LinesVerdict } from "../../../filesWhenItsLines.js";
import type { DerivationResult } from "../../../types.js";
import { caEitcOutcome } from "../3514/credit.js";
import type { Lines } from "../3514/lines.js";
import type { Form3596FilingInfo } from "./filingInfo.js";

export const FTB_3514_EITC_LINE = "form-3514.1.line.20_ca_eitc";
export const FTB_3514_PART_YEAR_EITC_LINE = "form-3514.2.line.22_part_year_resident_eitc";
const FORM_540NR_EITC_LINE = "form-540nr.2.line.85_eitc";

const isGap = (result: DerivationResult<unknown> | undefined): boolean =>
  result !== undefined && !result.ok && (result.unsupported === true || !!result.behindGap);

const amountOf = (result: DerivationResult<unknown> | undefined): number | undefined =>
  result?.ok && typeof result.value === "number" ? result.value : undefined;

/* The settled lines as an accessor for caEitcOutcome: a non-ok line reads as blank. */
function accessorOf(lines: LineLookup): Lines {
  return new Proxy(
    {},
    {
      get: (_, fieldId) => {
        const result = typeof fieldId === "string" ? lines(fieldId) : undefined;
        return result?.ok ? result.value : undefined;
      },
    },
  ) as Lines;
}

export function form3596LinesVerdict(lines: LineLookup, info: Form3596FilingInfo): LinesVerdict {
  if (info.form3596MayFile !== true) return "does_not_file";
  if (info.mustFile?.["form-3514"]?.value !== true) {
    // On Form 540NR, FTB 3514 does not yet file on its own; Form 540NR line 85 carries the gap when EITC may apply.
    return info.mustFile?.["form-540nr"]?.value === true && isGap(lines(FORM_540NR_EITC_LINE))
      ? "gap"
      : "does_not_file";
  }
  const line20 = lines(FTB_3514_EITC_LINE);
  const line22 = lines(FTB_3514_PART_YEAR_EITC_LINE);
  if (isGap(line20) || isGap(line22)) return "gap";
  const partYearAmount = amountOf(line22);
  if (partYearAmount !== undefined) return partYearAmount > 0 ? "files" : "does_not_file";
  const fullYearAmount = amountOf(line20);
  if (fullYearAmount !== undefined) return fullYearAmount > 0 ? "files" : "does_not_file";
  // creditLine blanks both NONE and WAITING; caEitcOutcome distinguishes them so waits stay visible while YCTC-only stays off.
  const outcome = caEitcOutcome(accessorOf(lines), info);
  if (outcome.kind === "credit") return outcome.amount > 0 ? "files" : "does_not_file";
  if (outcome.kind === "unsupported") return "gap";
  return outcome.kind === "waiting" ? "waits" : "does_not_file";
}
