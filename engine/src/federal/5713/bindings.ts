/*
 * Form 5713, International Boycott Report, for an individual. Page 1 (the
 * header, line 1, the tax benefits of line 6) and the line 7 questions are
 * here; the tables of Parts I and II are in tables.ts. The form sends no
 * amount to another form: the loss of tax benefits is figured on Schedules A,
 * B and C (Form 5713) (irs-5713-inst-2025::sec::schedules-a-b-and-c::b01).
 * MANUAL EDIT: hand-written.
 */

import { defineForm, type BindingFn, type FormAccessor } from "../../defineForm.js";
import { numberOrBlank, roundDollars, sum } from "../../money.js";
import { unsupported, type Unsupported } from "../../types.js";
import { SSN } from "../../values.js";
import { form1116Set } from "../1116/copies.js";
import { creditBeforeBoycott, withoutBoycottReduction } from "../1116/credit.js";
import { isGap } from "../1116/lines.js";
import { PART_III_IDS, SCHEDULE_G_IDS } from "../1118/cells.js";
import { namesOnReturn } from "../returnNames.js";
import { reported, yesNo, type Info, type Rule } from "./answers.js";
import {
  TAX_YEAR_BEGINNING,
  TAX_YEAR_ENDING,
  TAX_YEAR_LAST_TWO_DIGITS,
  anyControlledForeignCorporation,
  excludesExtraterritorialIncome,
  line6eFromCopies,
  reportsForKind,
} from "./lines.js";
import { partIBindings, partIIBindings } from "./tables.js";
import type { Form5713 } from "./types.js";

type Bindings = Partial<{ [K in keyof Form5713]: BindingFn<Form5713, Info, K> }>;

const blank: Rule = () => undefined;

/* Line 7f: control under section 304(c) is "the ownership of stock" of a corporation (usc-26-2025::sec::s304::c-1). */
const NOT_CONTROLLED =
  "An individual has no stock, so no person controls the filer within the meaning of section 304(c) and line 7f is No; the No box cannot be reached: the PDF's Yes and No boxes for line 7f are one checkbox field with two widgets, and the fill checks only its first state, Yes.";
const NOT_FSC =
  "An individual is not a foreign sales corporation (section 922(a)), so line 7i is No; the No box cannot be reached: the PDF's Yes and No boxes for line 7i are one checkbox field with two widgets, and the fill checks only its first state, Yes.";

/* "Number, street, and room or suite no." (irs-5713-inst-2025::sec::specific-instructions::b01: the unit after the street). */
function streetLine(info: Info): string | undefined {
  const { homeAddressLine1: street, homeAddressApt: unit } = info;
  if (!street) return undefined;
  return unit ? `${street} ${unit}` : street;
}

function cityStateZip(info: Info): string | undefined {
  const { homeAddressCity: city, homeAddressState: state, homeAddressZip: zip } = info;
  return city && state && zip ? `${city}, ${state} ${zip}` : undefined;
}

const FORM_1118_SCHED_G_BOYCOTT =
  "Form 1118, Schedule G, line C reduces foreign taxes for international boycott operations before Schedule B, Part III, line 7; Form 5713 line 6a requires the foreign tax credit before adjustment (irs-5713-inst-2025::sec::line-6a::b01), which the engine does not recompute without Schedule G, line C.";

/* Line 7d: the return claims the credit, on Form 1116, by the election without it, or on Form 1118. */
const claimsForm1116Credit = (info: Info) =>
  info.foreignTax?.election === true || info.mustFile?.["form-1116"]?.value === true;

const claimsForm1118Credit = (info: Info) =>
  info.mustFile?.["form-1118"]?.value === true &&
  info.form1118ElectsCredit !== false &&
  info.form1118?.electsCredit !== false;

const claimsForeignTaxCredit = (info: Info) =>
  claimsForm1116Credit(info) || claimsForm1118Credit(info);

function form1116Line6a(form: FormAccessor<unknown>, info: Info): number | Unsupported | undefined {
  const credit = creditBeforeBoycott(form, info);
  if (credit === undefined || isGap(credit) || info.foreignTax?.election === true) return credit;
  const set = form1116Set(form, withoutBoycottReduction(info));
  if (set === undefined || isGap(set)) return set;
  const { partIV } = set;
  return partIV === undefined || isGap(partIV) ? partIV : partIV.line32;
}

function form1118Line6a(info: Info): number | Unsupported | undefined {
  const figures = info.form1118;
  if (figures === undefined) return undefined;
  if (figures.summaryGap !== undefined) return unsupported(figures.summaryGap);
  const schedGLineC = SCHEDULE_G_IDS.C;
  for (const copy of figures.copies) {
    const boycott = copy.cells[schedGLineC];
    if (isGap(boycott)) return boycott;
    if (typeof boycott === "number" && boycott > 0) return unsupported(FORM_1118_SCHED_G_BOYCOTT);
  }
  const line7 = figures.summaryCells[PART_III_IDS["7"]];
  if (line7 === undefined || isGap(line7)) return line7;
  return typeof line7 === "number" ? line7 : undefined;
}

/*
 * Line 6a: "the foreign tax credit before adjustment (totals of credits for
 * taxes on section 951A category income, foreign branch category income,
 * passive category income, general category income, section 901(j) category
 * income, certain income re-sourced by treaty, and lump-sum distributions)
 * from Form 1116 or (total of credits for taxes on section 951A category
 * income, foreign branch category income, passive category income, general
 * category income, section 901(j) category income, income re-sourced by
 * treaty) from Form 1118, Schedule B, Part III" (irs-5713-inst-2025::sec::line-6a::b01):
 * Form 1116 line 32 (figured with no boycott reduction), or the election's
 * credit before reduction, plus Form 1118 Schedule B Part III line 7.
 */
function line6a(form: FormAccessor<unknown>, info: Info): unknown {
  const has1116 = claimsForm1116Credit(info);
  const has1118 = claimsForm1118Credit(info);
  if (!has1116 && !has1118) return undefined;
  const parts: Array<number | Unsupported | undefined> = [];
  if (has1116) parts.push(form1116Line6a(form, info));
  if (has1118) parts.push(form1118Line6a(info));
  const gap = parts.find(isGap);
  if (gap !== undefined) return gap;
  if (parts.some((part) => part === undefined)) return undefined;
  return sum(...(parts as number[]));
}

/* Line 6e and line 7j read every Form 8873 (federal/8873/figures.ts). */
function line6e(_: unknown, info: Info): unknown {
  const total = line6eFromCopies(info.form8873Copies ?? []);
  return typeof total === "string" ? unsupported(total) : total;
}

function line7j(_: unknown, info: Info): unknown {
  const answer = excludesExtraterritorialIncome(info.form8873Copies ?? []);
  return typeof answer === "string" ? unsupported(answer) : yesNo("7j", answer);
}

/* The header and line 1 (irs-5713-inst-2025::sec::specific-instructions::b01, address-of-service-center::b01, line-1::b01). */
const headerBindings: Record<string, Rule> = {
  "0.header.tax_year_beginning": () => TAX_YEAR_BEGINNING,
  "0.header.tax_year_beginning_year": () => TAX_YEAR_LAST_TWO_DIGITS,
  "0.header.tax_year_ending": () => TAX_YEAR_ENDING,
  "0.header.tax_year_ending_year": () => TAX_YEAR_LAST_TWO_DIGITS,
  "0.header.name": (_, info) => namesOnReturn(info),
  "0.header.identifying_number": (_, info) =>
    info.taxpayerSSN === undefined ? undefined : SSN.format(info.taxpayerSSN),
  "0.header.address_street": (_, info) => streetLine(info),
  "0.header.address_city_state_zip": (_, info) => cityStateZip(info),
  "0.header.service_center_address": reported((report) => report.value.serviceCenter),
  // "Type of filer (check one)": the engine prepares an individual's return.
  "0.header.filer_type_individual": () => true,
  "0.header.filer_type_partnership": blank,
  "0.header.filer_type_corporation": blank,
  "0.header.filer_type_trust": blank,
  "0.header.filer_type_estate": blank,
  "0.header.filer_type_other": blank,
  // Line 1: "Enter your adjusted gross income as computed on Form 1040."
  "0.line.1_individual_agi": (form) => numberOrBlank(form["form-1040.line.11a"]),
};

/* Lines 2 to 5 are for partnerships, corporations, IC-DISCs, estates and trusts (the face's labels): blank for an individual. */
function entityLines(): Record<string, Rule> {
  const out: Record<string, Rule> = {};
  for (let row = 1; row <= 7; row++) {
    out[`0.line.row_${row}_col_name`] = blank;
    out[`0.line.row_${row}_col_identifying_number`] = blank;
  }
  const lines = [
    "2b_more_space_attached",
    "2c_col_code",
    "2c_col_description",
    "2d_col_code",
    "2d_col_description",
    "3a_partnership_total_assets",
    "3b_partnership_ordinary_income",
    "4a_type_of_form_filed",
    "4b1_common_year_corp_name",
    "4b2_common_year_corp_ein",
    "4b3_common_year_beginning",
    "4b3_common_year_beginning_year",
    "4b3_common_year_ending",
    "4b3_common_year_ending_year",
    "4c1_total_assets",
    "4c2_taxable_income",
    "5_estates_trusts_total_income",
  ];
  for (const line of lines) out[`0.line.${line}`] = blank;
  return out;
}

/* Line 6: "the total amount (before reduction for boycott participation or cooperation) of the following tax benefits". */
const line6Bindings: Record<string, Rule> = {
  "0.line.6a_foreign_tax_credit": line6a,
  // Line 6b (line-6b::b01): "your pro rata share of total earnings from CFCs" (including non-operating CFCs, IRC § 999(e)(2)).
  "0.line.6b_cfc_deferral": reported((report) => roundDollars(report.value.cfcEarningsShare)),
  // Line 6c (line-6c::b01): a shareholder that is not a C corporation enters its pro rata share of Schedule J, Part I, line 8.
  "0.line.6c_ic_disc_deferral": reported((report) =>
    report.value.ownsIcDiscStock === true
      ? roundDollars(report.value.icDiscDeferralShare)
      : undefined,
  ),
  // Line 6d (line-6d::b01): Form 1120-FSC, Schedule B, line 10, an FSC's own return.
  "0.line.6d_fsc_exempt_income": blank,
  "0.line.6e_eti_exclusion_income": line6e,
  // The signature's title is an officer's or a fiduciary's; an individual signs with none.
  "0.signing.title": blank,
};

/* Line 7: the filer's status. Lines 7a, 7b, 7g and 7h follow from the entities the report carries (lines.ts). */
const line7Bindings: Record<string, Rule> = {
  "1.line.7a_us_shareholder_foreign_corp": reported((report) =>
    yesNo("7a", reportsForKind(report.value, "foreign_corporation")),
  ),
  "1.line.7b_controlled_foreign_corp": reported((report) =>
    reportsForKind(report.value, "foreign_corporation")
      ? yesNo("7b", anyControlledForeignCorporation(report.value))
      : undefined,
  ),
  "1.line.7c_ic_disc_stock": reported((report) => yesNo("7c", report.value.ownsIcDiscStock)),
  "1.line.7d_foreign_tax_credit": reported((_, info) => yesNo("7d", claimsForeignTaxCredit(info))),
  "1.line.7e_controlled_304c_corp": reported((report) =>
    yesNo("7e", report.value.controlsCorporation),
  ),
  "1.line.7e_controlled_corp_boycott": reported((report) =>
    report.value.controlsCorporation === true
      ? yesNo("7e (second question)", report.value.controlledCorporationCooperated)
      : undefined,
  ),
  "1.line.7f_controlled_by_person": reported(() => unsupported(NOT_CONTROLLED)),
  // Asked only "If 'Yes'" on line 7f, which is No for an individual.
  "1.line.7f_controlling_person_boycott": blank,
  "1.line.7g_trust_owner_671": reported((report) =>
    yesNo("7g", reportsForKind(report.value, "trust")),
  ),
  "1.line.7h_partner_reportable_ops": reported((report) =>
    yesNo("7h", reportsForKind(report.value, "partnership")),
  ),
  "1.line.7i_foreign_sales_corp": reported(() => unsupported(NOT_FSC)),
  "1.line.7j_excluding_extraterritorial": reported(line7j),
};

export function register(): void {
  defineForm<Form5713, Info>("form-5713", {
    bindings: {
      ...headerBindings,
      ...entityLines(),
      ...line6Bindings,
      ...line7Bindings,
      ...partIBindings(),
      ...partIIBindings(),
    } as Bindings,
  });
}
