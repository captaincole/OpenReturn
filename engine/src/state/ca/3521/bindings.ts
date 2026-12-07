/*
 * FTB 3521, Low-Income Housing Credit, for an individual on Form 540: the
 * owner of a building in California, or a shareholder, beneficiary or
 * partner who received the credit on a Schedule K-1. Lines 2 to 6 and 8 come
 * from the facts (resolveInfo.ts); line 7 is the part FTB 3801-CR allows
 * (3801-cr/creditUsed.ts); line 11 is the credit Schedule P (540) Section B2
 * offsets against tax, and line 12a is what it used (available.ts). Part III
 * recomputes a building whose eligible basis decreased (parts.ts).
 */

import { defineForm, type BindingFn, type FormAccessor } from "../../../defineForm.js";
import { isGap, type Cell } from "../../../federal/3800/cells.js";
import { namesOnCaliforniaReturn } from "../../../federal/returnNames.js";
import {
  lowIncomeHousingAllowedByPassiveRules,
  passiveCreditsUsed,
} from "../3801-cr/creditUsed.js";
import type { Form3801CRInfo } from "../3801-cr/filingInfo.js";
import { withRdpPartnerGaps } from "../schedule-rdp/rdpFiling.js";
import { line11Cell, line9Cell, passiveLineGap } from "./available.js";
import type { Form3521FilingInfo, HousingFigures } from "./filingInfo.js";
import {
  ALLOCATED_OR_ASSIGNED_BY_AN_INDIVIDUAL,
  LOW_INCOME_HOUSING_CREDIT_CODE,
  line13Of,
} from "./lines.js";
import { headerBuildingNumber, line3RowBindings, partIIIBindings } from "./parts.js";
import type { Form3521 } from "./types.js";

type Info = Form3521FilingInfo & Form3801CRInfo;
type Form = FormAccessor<Form3521>;
type Bindings = Partial<{ [K in keyof Form3521]: BindingFn<Form3521, Info, K> }>;

const reader = (form: Form) => (fieldId: string) => form[fieldId];

/* One of lines 2 to 6 or 8 from the facts; undefined while it waits or the form does not file. */
const figure =
  (pick: (figures: HousingFigures) => number | undefined) =>
  (_: Form, info: Info): number | undefined => {
    const figures = info.form3521?.figures;
    return figures === undefined ? undefined : pick(figures);
  };

/*
 * Line 7, from FTB 3801-CR, which "Complete[s] ... before completing the rest
 * of this form" (ca-3521-inst-2025::sec::part-i-available-credit::b02). It
 * waits while line 5 waits, because FTB 3801-CR takes line 5's credits.
 */
function line7(form: Form, info: Info): Cell {
  if (info.form3521 === undefined) return undefined;
  const gap = passiveLineGap(info);
  if (gap) return gap;
  if (info.form3521.figures.line5 === undefined) return undefined;
  return lowIncomeHousingAllowedByPassiveRules(reader(form), info);
}

const line11 = (form: Form, info: Info): Cell => line11Cell(info, line7(form, info));

/*
 * Line 12a: "Enter the amount of the credit claimed on the current year tax
 * return ... This amount may be less than the amount on line 11 if your
 * credit is limited by your tax liability ... Use credit code 172"
 * (ca-3521-inst-2025::sec::part-ii-carryover-computation::b01): the code 172
 * credit the return takes, Schedule P (540) column (b) or the tax left
 * (3801-cr/creditUsed.ts). 0 with nothing available.
 */
function line12a(form: Form, info: Info): Cell {
  const available = line11(form, info);
  if (available === undefined || isGap(available) || available <= 0) return available;
  const credits = passiveCreditsUsed(reader(form), info);
  if (credits === undefined || isGap(credits)) return credits;
  return credits.find((credit) => credit.code === LOW_INCOME_HOUSING_CREDIT_CODE)?.used ?? 0;
}

/* Line 13: line 11 less lines 12a and 12b. */
function line13(form: Form, info: Info): Cell {
  const available = line11(form, info);
  const claimed = line12a(form, info);
  if (typeof available !== "number") return available;
  if (typeof claimed !== "number") return claimed;
  return line13Of(available, claimed, ALLOCATED_OR_ASSIGNED_BY_AN_INDIVIDUAL);
}

/* Line 1: Yes when any building's eligible basis decreased; blank with no building of the taxpayer's own. */
function line1(_: Form, info: Info): "yes" | "no" | undefined {
  const buildings = info.form3521?.buildings ?? [];
  if (buildings.length === 0) return undefined;
  if (buildings.some((row) => row.eligibleBasisDecreased === true)) return "yes";
  return buildings.every((row) => row.eligibleBasisDecreased === false) ? "no" : undefined;
}

/* While the form files: an individual's line 10 and 12b, "If you are not a corporation, enter -0-". */
const individualZero = (_: Form, info: Info) =>
  info.form3521 === undefined ? undefined : ALLOCATED_OR_ASSIGNED_BY_AN_INDIVIDUAL;

const partI: Bindings = {
  "0.line.1_eligible_basis_decreased": line1,
  // Line 2: the buildings' credits, each the smaller of its amounts (lines.ts buildingCreditOf).
  "0.line.2_current_year_credit": figure((figures) => figures.line2),
  ...(line3RowBindings as Bindings),
  "0.line.3_total_pass_through_credit": figure((figures) => figures.line3),
  "0.line.4_current_year_housing_credit": figure((figures) => figures.line4),
  "0.line.5_credit_from_passive_activities": (_, info) =>
    passiveLineGap(info) ?? info.form3521?.figures.line5,
  "0.line.6_line_4_minus_line_5": (_, info) => passiveLineGap(info) ?? info.form3521?.figures.line6,
  "0.line.7_allowable_passive_credit": line7,
  "0.line.8_credit_carryover_prior_year": figure((figures) => figures.line8),
  "0.line.9_add_lines_6_through_8": (form, info) => line9Cell(info, line7(form, info)),
  /*
   * Line 10: "Corporations only: Amount of low-income housing credit
   * allocated to affiliated corporations" (ca-3521-face-2025::sec::face-part-i::b02);
   * an individual leaves the rows blank and enters 0 on the total.
   */
  "0.line.10_row1_corporation_name": () => undefined,
  "0.line.10_row1_corporation_number": () => undefined,
  "0.line.10_row1_credit_allocated": () => undefined,
  "0.line.10_row2_corporation_name": () => undefined,
  "0.line.10_row2_corporation_number": () => undefined,
  "0.line.10_row2_credit_allocated": () => undefined,
  "0.line.10_total_credit_allocated": individualZero,
  "0.line.11_total_available_credit": line11,
};

const partII: Bindings = {
  "1.line.12a_credit_claimed": line12a,
  // Line 12b: assigned within a combined reporting group, "If you are not a corporation, enter 0" (::part-ii-carryover-computation::b01).
  "1.line.12b_total_credit_assigned": individualZero,
  "1.line.13_credit_carryover_future_years": line13,
};

/*
 * The header: the names on the return and the taxpayer's number; an
 * individual files with an SSN or ITIN, and the Secretary of State file
 * number is an LLC's or a corporation's, so it is blank. The BIN: parts.ts.
 */
const header: Bindings = {
  "0.header.id_number_type": (_, info) => (info.form3521 ? "ssn_or_itin" : undefined),
  "0.header.name_on_return": (_, info) => namesOnCaliforniaReturn(info),
  "0.header.id_number": (_, info) => info.taxpayerSSN,
  "0.header.building_identification_number": (_, info) => headerBuildingNumber(info),
  "0.header.sos_file_number": () => undefined,
};

export function register(): void {
  defineForm<Form3521, Info>("form-3521", {
    bindings: withRdpPartnerGaps("form-3521", {
      ...header,
      ...partI,
      ...partII,
      ...(partIIIBindings as Bindings),
    }),
  });
}
