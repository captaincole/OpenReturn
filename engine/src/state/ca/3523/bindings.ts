/*
 * FTB 3523, Research Credit (2025), for a Form 540 individual. Section A (the
 * regular credit) or Section B (the alternative simplified credit) figures
 * the taxpayer's own credit from the Schedule C business's California
 * research (figures.ts, lines.ts); Section C adds the K-1 credits, the
 * passive credit FTB 3801-CR allows and the carryover (sectionC.ts); Part II
 * carries the rest over. Lines 1 to 4 and 18 to 21 are a corporation's, and
 * Part III is for combined report filers only: blank on an individual's return.
 */

import { defineForm, type BindingFn, type FormAccessor } from "../../../defineForm.js";
import { namesOnCaliforniaReturn } from "../../../federal/returnNames.js";
import { unsupported } from "../../../types.js";
import { withRdpPartnerGaps } from "../schedule-rdp/rdpFiling.js";
import type { CaOwnResearchCredit } from "./filingInfo.js";
import { fixedBaseText, type RegularCreditLines, type SimplifiedCreditLines } from "./lines.js";
import type { Info } from "./sectionC.js";
import * as sectionC from "./sectionC.js";
import type { Form3523 } from "./types.js";

type Form = FormAccessor<Form3523>;
type Bindings = Partial<{ [K in keyof Form3523]: BindingFn<Form3523, Info, K> }>;

const reader = (form: Form) => (fieldId: string) => form[fieldId];

/* The own credit, or undefined while it waits or with none. */
const ownOf = (info: Info): CaOwnResearchCredit | undefined => {
  const own = info.caResearch?.own;
  return own === "waits" ? undefined : own;
};

/* Section A lines; a gap when its fixed-base percentage cannot be figured. */
function sectionA<T>(pick: (lines: RegularCreditLines) => T) {
  return (_: Form, info: Info) => {
    const own = ownOf(info);
    if (own?.method !== "regular") return undefined;
    if (own.regular === undefined) return own.creditGap ? unsupported(own.creditGap) : undefined;
    return pick(own.regular);
  };
}

/* Lines 17a and 17b: a gap for a controlled group or a business not on the return. */
function sectionACredit(pick: (lines: RegularCreditLines) => number | undefined) {
  return (form: Form, info: Info) => {
    const own = ownOf(info);
    if (own?.method === "regular" && own.creditGap !== undefined) {
      return unsupported(own.creditGap);
    }
    return sectionA(pick)(form, info);
  };
}

function sectionB<T>(pick: (lines: SimplifiedCreditLines) => T) {
  return (_: Form, info: Info) => {
    const own = ownOf(info);
    return own?.method === "alternative_simplified" && own.simplified
      ? pick(own.simplified)
      : undefined;
  };
}

function sectionBCredit(pick: (lines: SimplifiedCreditLines) => number | undefined) {
  return (form: Form, info: Info) => {
    const own = ownOf(info);
    if (own?.method === "alternative_simplified" && own.creditGap !== undefined) {
      return unsupported(own.creditGap);
    }
    return sectionB(pick)(form, info);
  };
}

/* "Line 1 through line 4 are to be completed only by corporations" (ca-3523-face-2025::sec::face-part-i::b01). */
const corporationOnly = () => undefined;

const sectionALines: Bindings = {
  "0.line.1_basic_research_payments": corporationOnly,
  "0.line.2_base_period_amount": corporationOnly,
  "0.line.3_excess_basic_research_payments": corporationOnly,
  "0.line.4_basic_research_credit": corporationOnly,
  "0.line.5_wages_qualified_services": sectionA((lines) => lines.expenses.wages),
  "0.line.6_cost_of_supplies": sectionA((lines) => lines.expenses.supplies),
  "0.line.7_computer_rental_lease_costs": sectionA((lines) => lines.expenses.computerRental),
  "0.line.8_contract_research_expenses": sectionA((lines) => lines.expenses.contractResearch),
  "0.line.9_total_qualified_research_expenses": sectionA((lines) => lines.expenses.total),
  "0.line.10_fixed_base_percentage": sectionA((lines) => fixedBaseText(lines.line10)),
  "0.line.11_average_annual_gross_receipts": sectionA((lines) => lines.line11),
  "0.line.12_base_amount": sectionA((lines) => lines.line12),
  "0.line.13_qre_over_base_amount": sectionA((lines) => lines.line13),
  "0.line.14_half_of_qre": sectionA((lines) => lines.line14),
  "0.line.15_smaller_of_13_or_14": sectionA((lines) => lines.line15),
  "0.line.16_incremental_qre_credit": sectionA((lines) => lines.line16),
  "0.line.17a_regular_credit": sectionACredit((lines) => lines.line17a),
  "0.line.17b_reduced_regular_credit_280c": sectionACredit((lines) => lines.line17b),
};

/* "Line 18 through line 21 are to be completed only by corporations" (face-part-i::b03). */
const sectionBLines: Bindings = {
  "1.line.18_basic_research_payments": corporationOnly,
  "1.line.19_base_period_amount": corporationOnly,
  "1.line.20_net_basic_research_payments": corporationOnly,
  "1.line.21_basic_research_credit_24pct": corporationOnly,
  "1.line.22_wages_qualified_services": sectionB((lines) => lines.expenses.wages),
  "1.line.23_cost_of_supplies": sectionB((lines) => lines.expenses.supplies),
  "1.line.24_computer_rental_lease_costs": sectionB((lines) => lines.expenses.computerRental),
  "1.line.25_contract_research_expenses": sectionB((lines) => lines.expenses.contractResearch),
  "1.line.26_total_qualified_research_expenses": sectionB((lines) => lines.expenses.total),
  "1.line.27_prior_3_years_qre": sectionB((lines) => lines.line27),
  "1.line.28_prior_qre_divided_by_6": sectionB((lines) => lines.line28),
  "1.line.29_excess_qre_over_base": sectionB((lines) => lines.line29),
  "1.line.30_qre_credit_3pct": sectionB((lines) => lines.line30),
  "1.line.31a_alternative_simplified_credit": sectionBCredit((lines) => lines.line31a),
  "1.line.31b_reduced_alternative_simplified_credit": sectionBCredit((lines) => lines.line31b),
};

type SectionCLine = (read: (fieldId: string) => unknown, info: Info) => sectionC.Cell;
const cell = (line: SectionCLine) => (form: Form, info: Info) => line(reader(form), info);

const sectionCLines: Bindings = {
  "1.line.32_pass_through_research_credits": cell(sectionC.line32),
  "1.line.33_current_year_research_credit": cell(sectionC.line33),
  "1.line.34_passive_activity_credit": cell(sectionC.line34),
  "1.line.35_non_passive_credit": cell(sectionC.line35Cell),
  "1.line.36_allowable_passive_credit": cell(sectionC.line36),
  "1.line.37_non_passive_carryover_prior_year": cell(sectionC.line37),
  "1.line.38_total_research_credit": cell(sectionC.line38Cell),
  "1.line.39_credit_claimed": cell(sectionC.line39),
  "1.line.40_total_credit_assigned": cell(sectionC.line40),
  "1.line.41_credit_elected_refundable": cell(sectionC.line41),
  "1.line.42_credit_carryover_future_years": cell(sectionC.line42Cell),
};

/*
 * Part III: "Complete this part for taxpayers with multiple members in a
 * combined return with research credits"
 * (ca-3523-inst-2025::sec::part-iii-credit-allocation-and-carryover-per-entity-for-combined-report-filers::b01):
 * corporations only, so every cell is blank on an individual's return.
 */
const PART_III_ROWS = [1, 2, 3, 4, 5, 6, 7] as const;
const PART_III_COLUMNS = [
  "corporation_col_a",
  "corporation_id_col_b",
  "credit_generated_col_c",
  "prior_year_carryover_col_d",
  "total_available_credit_col_e",
  "credit_claimed_col_f",
  "credit_assigned_3544_col_g",
  "carryover_future_years_col_h",
] as const;
const PART_III_TOTALS = [
  "total_credit_generated_col_c",
  "total_prior_year_carryover_col_d",
  "total_available_credit_col_e",
  "total_credit_claimed_col_f",
  "total_credit_assigned_3544_col_g",
  "total_carryover_future_years_col_h",
] as const;
const partIII: Bindings = Object.fromEntries([
  ...PART_III_ROWS.flatMap((row) =>
    PART_III_COLUMNS.map((column) => [`2.part3.row${row}_${column}`, corporationOnly]),
  ),
  ...PART_III_TOTALS.map((column) => [`2.part3.${column}`, corporationOnly]),
]) as Bindings;

/*
 * The header. An individual files with an SSN or ITIN; the Secretary of State
 * file number is for an LLC or a corporation, so it is blank. "A taxpayer and
 * spouse/RDP may claim only one credit" (ca-3523-inst-2025::sec::c-limitations::b01):
 * one form with the names on the return.
 */
const header: Bindings = {
  "0.header.id_number_type": () => "ssn_or_itin",
  "0.header.id_number": (_, info) => info.taxpayerSSN,
  "0.header.name_on_return": (_, info) => namesOnCaliforniaReturn(info),
  "0.header.sos_file_number": () => undefined,
};

export function register(): void {
  defineForm<Form3523, Info>("form-3523", {
    bindings: withRdpPartnerGaps("form-3523", {
      ...header,
      ...sectionALines,
      ...sectionBLines,
      ...sectionCLines,
      ...partIII,
    }),
  });
}
