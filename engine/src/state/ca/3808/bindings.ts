/*
 * FTB 3808, Manufacturing Enhancement Area Credit Summary, for an individual
 * on Form 540. The MEA expired at the end of 2012; the form carries last
 * year's hiring credit carryover and takes what this year's MEA business
 * income allows. The SIC code and items A to H describe the business; Part I
 * takes the carryover Schedule Z allows; Part II is Worksheet I, Section A
 * line 4. Schedule Z Part I limits the credit to the tax on MEA business
 * income, and Part II splits what Schedule P (540) Section A2 lets the return
 * use (figures.ts, creditUsed.ts, lines.ts). Schedule Z Parts III and IV are
 * for S corporations and corporations only, so an individual leaves them blank.
 */

import { defineForm, type BindingFn, type FormAccessor } from "../../../defineForm.js";
import { namesOnCaliforniaReturn } from "../../../federal/returnNames.js";
import { roundDollars } from "../../../money.js";
import { unsupported, type Unsupported } from "../../../types.js";
import { withRdpPartnerGaps } from "../schedule-rdp/rdpFiling.js";
import { ratioText } from "../schedule-s/lines.js";
import { meaCreditOnReturn } from "./creditUsed.js";
import { hasMeaCredit, meaReturnGap, partIIOf, partIOf, type Info } from "./figures.js";
import type { MeaBusiness } from "./filingInfo.js";
import { BUSINESS_CREDIT_LIMIT, type ScheduleZPartI, type ScheduleZPartII } from "./lines.js";
import type { Form3808 } from "./types.js";

type Form = FormAccessor<Form3808>;
type Bindings = Partial<{ [K in keyof Form3808]: BindingFn<Form3808, Info, K> }>;
type Value = number | Unsupported | undefined;

const isGap = (value: unknown): value is Unsupported =>
  typeof value === "object" && value !== null && "unsupported" in value;
const readOf = (form: Form) => (fieldId: string) => form[fieldId];

/* Items B to D for everyone; items E to H only for a taxpayer who operates the business. */
const item =
  <T extends string | number>(
    pick: (business: MeaBusiness) => T | undefined,
    operatorOnly = false,
  ) =>
  (_: Form, info: Info): T | undefined => {
    const business = info.meaBusiness;
    if (business === undefined || (operatorOnly && !business.operatesBusiness)) return undefined;
    return pick(business);
  };

/*
 * The header: an individual files with an SSN or ITIN, and the Secretary of
 * State file number is an entity's, so it is blank. Item A is "Individual".
 * The SIC code is "the SIC code of the establishment that qualifies you to
 * take this credit" (ca-3808-booklet-2025::sec::standard-industrial-classification-sic-and-principal-business-activity-pba-codes::b01).
 * "For ... sole proprietors, complete items A through H. Investors of
 * pass-through entities, complete items A through D"
 * (::form-ftb-3808-instructions-for-items-a-through-h::b01).
 */
const header: Bindings = {
  "0.header.id_number_type": () => "ssn_or_itin",
  "0.header.id_number": (_, info) => info.taxpayerSSN,
  "0.header.name_shown_on_return": (_, info) => namesOnCaliforniaReturn(info),
  "0.header.sos_file_number": () => undefined,
  "0.header.sic_code": item((business) => business.sicCode),
  "0.header.a_entity_type": () => "individual",
  "0.header.b_mea_business_name": item((business) => business.businessName),
  "0.header.c_mea_business_address": item((business) => business.businessAddress),
  "0.header.d_mea_name": item((business) => business.meaName),
  "0.header.e_principal_business_activity_code": item(
    (business) => business.principalBusinessActivityCode,
    true,
  ),
  "0.header.f_total_employees_in_mea": item((business) => business.employees, true),
  "0.header.g_gross_annual_receipts": item(
    (business) => roundDollars(business.grossReceipts),
    true,
  ),
  "0.header.h_total_asset_value": item((business) => roundDollars(business.totalAssets), true),
};

/* Schedule Z is completed for "the MEA hiring credit carryover" (::purpose::b01); blank without one. */
function withCredit(info: Info): Unsupported | "none" | undefined {
  const gap = meaReturnGap(info);
  if (gap !== undefined) return gap;
  return hasMeaCredit(info) ? undefined : "none";
}

const partILine =
  (pick: (figures: ScheduleZPartI) => number) =>
  (form: Form, info: Info): Value => {
    const skip = withCredit(info);
    if (skip !== undefined) return skip === "none" ? undefined : skip;
    const figures = partIOf(readOf(form), info);
    return figures === undefined || isGap(figures) ? figures : pick(figures);
  };

const partIILine =
  (pick: (figures: ScheduleZPartII) => number) =>
  (form: Form, info: Info): Value => {
    const skip = withCredit(info);
    if (skip !== undefined) return skip === "none" ? undefined : skip;
    const read = readOf(form);
    const used = meaCreditOnReturn(read, info);
    if (used === undefined || isGap(used)) return used;
    const figures = partIIOf(read, info, used);
    return figures === undefined || isGap(figures) ? figures : pick(figures);
  };

/*
 * Line 1b: "If you make this election on form FTB 3870, enter the amount of
 * credit that would have otherwise been available to reduce tax in this tax
 * year but for the $5,000,000 credit limitation"
 * (ca-3808-booklet-2025::sec::line-1b-credit-amount-to-be-elected-as-refundable-in-future-years::b01).
 * With Form 540 line 35 at $5,000,000 or less, business credits cannot reduce
 * it by more than that, so nothing is disallowed, no election is made, and the
 * line is blank (QUESTIONS.md). Above it the engine does not figure the limit.
 */
const OVER_LIMIT = unsupported(
  "Line 1b: Form 540 line 35 is over $5,000,000, so the business credit limitation and the FTB 3870 election can apply; the engine does not figure them.",
);
function line1b(form: Form, info: Info): Value {
  const skip = withCredit(info);
  if (skip !== undefined) return skip === "none" ? undefined : skip;
  const figures = partIOf(readOf(form), info);
  if (figures === undefined || isGap(figures)) return figures;
  return figures.line4b > BUSINESS_CREDIT_LIMIT ? OVER_LIMIT : undefined;
}

const partsIAndII: Bindings = {
  // Line 1a: "Schedule Z, line 6A, column (f)" for an individual (the form; ::part-ii-...::b01).
  "0.line.1a_hiring_credit_carryover": partIILine((figures) => figures.line6Af),
  "0.line.1b_credit_elected_refundable": line1b,
  /*
   * Line 2: Worksheet I, Section A line 4; "If your operation is entirely
   * within one former MEA, the average apportionment percentage is 100%
   * (1.00)" (the form). Blank for an investor who completes no Section A.
   * Printed as a decimal with four places, as FTB 3807 line 2.
   */
  "0.line.2_average_apportionment_percentage": (_, info) => {
    const share = info.meaBusiness?.apportionment;
    return share === undefined ? undefined : ratioText(share);
  },
};

const scheduleZPartI: Bindings = {
  "1.line.1_trade_or_business_income": partILine((figures) => figures.line1),
  // "Corporations: Enter the average apportionment percentage"; individuals "skip line 2" (the form).
  "1.line.2_average_apportionment_percentage": () => undefined,
  "1.line.3_apportioned_business_income": partILine((figures) => figures.line3),
  "1.line.4a_tax_on_mea_income": partILine((figures) => figures.line4a),
  "1.line.4b_tax_from_return": partILine((figures) => figures.line4b),
  "1.line.5_mea_business_income_limitation": partILine((figures) => figures.line5),
};

const scheduleZPartII: Bindings = {
  "1.line.6a_hiring_credit_carryover_col_e": partIILine((figures) => figures.line6Ae),
  "1.line.6a_hiring_credit_carryover_col_f": partIILine((figures) => figures.line6Af),
  "1.line.6b_hiring_credit_carryover_col_b": partIILine((figures) => figures.line6Bb),
  // "Individuals, estates, and trusts, leave blank" (::part-ii-...::b02).
  "1.line.6b_hiring_credit_carryover_col_c": () => undefined,
  "1.line.6b_hiring_credit_carryover_col_d": partIILine((figures) => figures.line6Bd),
  "1.line.6b_hiring_credit_carryover_col_e": partIILine((figures) => figures.line6Be),
  "1.line.6b_hiring_credit_carryover_col_g": partIILine((figures) => figures.line6Bg),
};

/*
 * Schedule Z Part III: "Use Part III of Schedule Z only if you are an S
 * corporation" (::part-iii-limitation-of-credits-for-s-corporations-only::b01);
 * Part IV "if the corporation or S corporation is subject to paying only the
 * minimum franchise tax"
 * (::part-iv-limitation-of-credits-for-corporations-and-s-corporations-subject-to-paying-only-the-minimum-franchise-tax::b01).
 * A Form 540 filer is neither, so every line is blank.
 */
const ENTITY_ONLY_LINES = [
  "1.line.7_hiring_credit_carryover_col_b",
  "1.line.7_hiring_credit_carryover_col_c",
  "1.line.7_hiring_credit_carryover_col_d",
  "1.line.8_hiring_credit_carryover_col_b",
  "1.line.8_hiring_credit_carryover_col_c",
  "1.line.8_hiring_credit_carryover_col_d",
] as const;

const entityOnly: Bindings = Object.fromEntries(
  ENTITY_ONLY_LINES.map((id) => [id, () => undefined]),
);

export function register(): void {
  defineForm<Form3808, Info>("form-3808", {
    bindings: withRdpPartnerGaps("form-3808", {
      ...header,
      ...partsIAndII,
      ...scheduleZPartI,
      ...scheduleZPartII,
      ...entityOnly,
    }),
  });
}
