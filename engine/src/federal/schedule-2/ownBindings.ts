/*
 * The bindings of the lines that read facts only: the header name, line 4's
 * exemption boxes, lines 13, 14, 15, 17g to 17k, 17m and 17o (resolveInfo.ts,
 * lines.ts). Each is blank with nothing to report.
 */

import type { BindingFn } from "../../defineForm.js";
import { unsupported, type Unsupported } from "../../types.js";
import { namesOnReturn } from "../returnNames.js";
import type { Schedule2FilingInfo } from "./filingInfo.js";
import type { Schedule2StatedLines } from "./resolveInfo.js";
import type { Schedule2 } from "./types.js";

type Bindings = Partial<{
  [K in keyof Schedule2]: BindingFn<Schedule2, Schedule2FilingInfo, K>;
}>;

const NOTARY_ON_SCHEDULE_SE =
  "A notary public's net profit next to other self-employment earnings: Schedule SE line 3 must subtract it (irs-1040sse-inst-2025::sec::income-and-losses-not-included-in-net::b01), and the engine's Schedule SE does not.";

/*
 * Line 4 and line 21 are a gap when a notary's fees sit next to a Schedule SE
 * that files (lineFour.ts): Schedule SE line 12 would tax the fees.
 */
export function lineFourGap(info: Schedule2FilingInfo): Unsupported | undefined {
  return info.schedule2LineFour?.notaryOnScheduleSE === true
    ? unsupported(NOTARY_ON_SCHEDULE_SE)
    : undefined;
}

type NumericLine = {
  [K in keyof Schedule2StatedLines]-?: Schedule2StatedLines[K] extends number | undefined
    ? K
    : never;
}[keyof Schedule2StatedLines];

const statedLine =
  (line: NumericLine) =>
  (_: unknown, info: Schedule2FilingInfo): number | undefined =>
    info.schedule2StatedLines?.[line];

export const ownBindings: Bindings = {
  // "Name(s) shown on Form 1040, 1040-SR, or 1040-NR": both names on a joint return.
  "0.header.taxpayer_name": (_, info) => namesOnReturn(info),
  /*
   * Line 4 boxes (irs-1040-inst-2025::sec::line-4-3::b01, ::b02; lineFour.ts):
   * box 1, an approved Form 4361 and no Schedule SE; box 2, an approved Form
   * 4029; box 3 with "EAS", "ECI" or "EN". An unchecked box is blank.
   */
  "0.line.4_se_tax_exemption_4361": (_, info) => info.schedule2LineFour?.form4361,
  "0.line.4_se_tax_exemption_4029": (_, info) => info.schedule2LineFour?.form4029,
  "0.line.4_se_tax_exemption_other": (_, info) => info.schedule2LineFour?.other,
  "0.line.4_se_tax_exemption_other_form_number": (_, info) => info.schedule2LineFour?.otherText,
  // Line 13: W-2 box 12 codes A, B, M and N (irs-1040-inst-2025::sec::line-13-2::b01).
  "0.line.13_uncollected_ss_medicare_rrta_tax_w2": statedLine("line13"),
  // Line 14: the stated section 453(l)(3) interest (irs-1040-inst-2025::sec::line-14-2::b01).
  "0.line.14_interest_tax_installment_residential_lots": statedLine("line14"),
  // Line 15: the section 453A(c) interest (irs-1040-inst-2025::sec::line-15-2::b01; lines.ts).
  "0.line.15_interest_deferred_tax_installment_sales": statedLine("line15"),
  // Line 17g: 10% of the recaptured deduction and its interest (irs-1040-inst-2025::sec::line-17g::b01).
  "1.line.17g_recapture_charitable_contribution_fractional_interest": statedLine("line17g"),
  // Line 17h: 20% of W-2 code Z and 1099-MISC box 15, plus interest (irs-1040-inst-2025::sec::line-17h::b01).
  "1.line.17h_income_nonqualified_deferred_compensation_409a": statedLine("line17h"),
  // Line 17i: 20% of the section 457A compensation, plus interest (irs-1040-inst-2025::sec::line-17i::b01).
  "1.line.17i_compensation_nonqualified_deferred_compensation_457a": statedLine("line17i"),
  // Line 17j: 10% of the excess benefit (irs-1040-inst-2025::sec::line-17j::b01).
  "1.line.17j_section_72m5_excess_benefits_tax": statedLine("line17j"),
  // Line 17k: W-2 code K and 20% of 1099-NEC box 3 (irs-1040-inst-2025::sec::line-17k::b01).
  "1.line.17k_golden_parachute_payments": statedLine("line17k"),
  // Line 17m: 20% of the specified stock compensation (irs-1040-inst-2025::sec::line-17m::b01).
  "1.line.17m_excise_tax_insider_stock_compensation_expatriated_corp": statedLine("line17m"),
  // Line 17o: the Form 1040-NR Schedule NEC tax (irs-1040-inst-2025::sec::line-17o::b01).
  "1.line.17o_tax_non_effectively_connected_income_nonresident_alien": statedLine("line17o"),
};
