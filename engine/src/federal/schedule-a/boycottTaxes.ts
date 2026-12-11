/*
 * Line 6's part from a boycott: the foreign income taxes that a boycott
 * participation denies credit (Schedule C (Form 5713) line 2b). "Section
 * 275(a)(4) and section 78 shall not apply to any amount of taxes denied
 * credit under subsection (a)" (usc-26-2025::sec::s908::b), so "A deduction
 * may be allowed under section 164(a)(3) for foreign income tax for which a
 * credit is disallowed under any Code section and to which section 275 does
 * not apply. See, for example, ... 908(b)" (cfr-26-2025::sec::s1.901-1::c-2).
 * Line 6 takes "income taxes you paid to a foreign country"
 * (irs-1040sa-inst-2025::sec::line-6-2::b01). The stated other taxes are the
 * line's other part (bindings.ts).
 */

import type { PartAmount } from "../../lineAmount.js";
import { roundDollars } from "../../money.js";
import { unsupported } from "../../types.js";
import type { ScheduleAFilingInfo } from "./filingInfo.js";

/* Line 6 lists each tax by type (irs-1040sa-inst-2025::sec::line-6-2::b01). */
export const BOYCOTT_TAXES_DESCRIPTION = "Foreign income taxes denied credit (section 908(b))";

const FACTOR_METHOD_GAP =
  "Foreign income taxes denied credit by the international boycott factor (Form 1116 line 34) are deductible on line 6 (usc-26-2025::sec::s908::b; cfr-26-2025::sec::s1.901-1::c-2), but the amount is the credit after the Form 1116 line 20 limit times the factor, and that limit reads the taxable income this deduction lowers: the instructions give no way to settle the circle, so the engine does not figure it. With specifically attributable taxes (Schedule B (Form 5713)) the amount is known.";

/* The return claims the foreign tax credit: Form 1116, or the election without it. */
const claimsCredit = (info: ScheduleAFilingInfo) =>
  info.foreignTax?.election === true || info.mustFile?.["form-1116"]?.value === true;

/*
 * The taxes denied credit: with specific attribution, Schedule C (Form 5713)
 * line 2b, the taxes taken off Form 1116 line 12 (or the election's taxes),
 * the parts of every category added. "none" with no reduction; blank while
 * the reduction waits for its answers; a gap when the reduction is one, or
 * when the factor method reduces a credit with taxes (FACTOR_METHOD_GAP).
 */
export function boycottTaxesPart(info: ScheduleAFilingInfo): PartAmount {
  const foreignTax = info.foreignTax;
  if (foreignTax === undefined || !claimsCredit(info)) return "none";
  if (foreignTax.boycottWaitingFor !== undefined) return undefined;
  if (foreignTax.boycottGap !== undefined) return unsupported(foreignTax.boycottGap);
  const reduction = foreignTax.boycottReduction;
  if (reduction === undefined) return "none";
  if (reduction.method === "boycott_factor") {
    const hasTaxes =
      foreignTax.sources.some((source) => source.foreignTaxPaid > 0) ||
      foreignTax.categories.some((category) =>
        typeof category.carryover === "number"
          ? category.carryover > 0
          : category.carryover !== undefined,
      );
    return reduction.factor > 0 && hasTaxes ? unsupported(FACTOR_METHOD_GAP) : "none";
  }
  const attributed = roundDollars(reduction.taxes.passive + reduction.taxes.general);
  return attributed > 0 ? attributed : "none";
}

/* Line 6's description: the stated one, then the boycott's when it has an amount. */
export function line6Description(info: ScheduleAFilingInfo): string | undefined {
  const boycott = boycottTaxesPart(info);
  const stated = info.otherTaxes ? info.otherTaxesDescription : undefined;
  if (typeof boycott !== "number") return stated;
  return stated === undefined
    ? BOYCOTT_TAXES_DESCRIPTION
    : `${stated}; ${BOYCOTT_TAXES_DESCRIPTION}`;
}
