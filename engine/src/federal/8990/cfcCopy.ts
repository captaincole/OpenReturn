/*
 * The copies of Form 8990 (law audit 8990-F4): the taxpayer's own, when it
 * files for the taxpayer, then one for each applicable CFC (cfc.ts), attached
 * to that CFC's Form 5471. A CFC's copy prints line A from the Form 5471 fact,
 * lines B to D and the Part I lines from the books as stated, and figures
 * the totals and the limit with the same arithmetic as the taxpayer's own
 * (lines.ts): line 5 "Add lines 1 through 4", line 16 adds lines 7 through 15,
 * line 21 adds lines 17 through 20, line 22 combines lines 6, 16 and 21 and is
 * never below zero (line-22::b01), and lines 25 to 31 (limitLines).
 *
 * A CFC group member, or a CFC with a safe-harbor election, figures Part I by
 * the group's rules (the combined limitation on a separate Form 8990, a
 * negative line 22, lines 26 to 29 left blank; revenue-procedure-2021-9-revenue-procedure::b17,
 * ::b18) or by Worksheet C (worksheet-c-stand-alone::b01): its Part I lines
 * are a named gap. Schedules A and B and Parts II and III stay blank: they
 * are for a partner, a shareholder, a partnership or an S corporation.
 */

import type { FormAccessor, FormSpec } from "../../defineForm.js";
import { sum } from "../../money.js";
import { unsupported, type Unsupported } from "../../types.js";
import type { CfcForm8990 } from "./cfc.js";
import type { Form8990FilingInfo } from "./filingInfo.js";
import { adjustedTaxableIncome, limitLines } from "./lines.js";
import type { Form8990 } from "./types.js";

type Bindings = FormSpec<Form8990, Form8990FilingInfo>["bindings"];
type Value = Form8990[keyof Form8990] | Unsupported | undefined;

/* The Part I field of each line number. */
const LINE_FIELDS: Record<string, keyof Form8990> = {
  "1": "0.line.1_current_year_business_interest",
  "2": "0.line.2_disallowed_interest_carryforwards",
  "3": "0.line.3_partner_excess_interest_expense",
  "4": "0.line.4_floor_plan_financing_interest",
  "5": "0.line.5_total_business_interest_expense",
  "6": "0.line.6_tentative_taxable_income",
  "7": "0.line.7_nonbusiness_loss_deduction",
  "8": "0.line.8_interest_expense_not_passthrough",
  "9": "0.line.9_net_operating_loss_deduction",
  "10": "0.line.10_qualified_business_income_deduction",
  "11": "0.line.11_depreciation_amortization_depletion",
  "12": "0.line.12_passthrough_loss_deduction_items",
  "13": "0.line.13_other_additions",
  "14": "0.line.14_partner_excess_taxable_income",
  "15": "0.line.15_s_corp_shareholder_excess_taxable_income",
  "16": "0.line.16_total_additions",
  "17": "0.line.17_nonbusiness_income_gain",
  "18": "0.line.18_interest_income_not_passthrough",
  "19": "0.line.19_passthrough_income_gain_items",
  "20": "0.line.20_other_reductions",
  "21": "0.line.21_total_reductions",
  "22": "0.line.22_adjusted_taxable_income",
  "23": "1.line.23_current_business_interest_income",
  "24": "1.line.24_passthrough_excess_interest_income",
  "25": "1.line.25_total_business_interest_income",
  "26": "1.line.26_ati_times_applicable_percentage",
  "27": "1.line.27_business_interest_income",
  "28": "1.line.28_floor_plan_financing_interest",
  "29": "1.line.29_total_interest_limitation",
  "30": "1.line.30_allowed_interest_expense_deduction",
  "31": "1.line.31_disallowed_business_interest_expense",
};

/* The taxpayer's own header lines, which every copy prints. */
const OWN_HEADER: ReadonlyArray<keyof Form8990> = [
  "0.header.taxpayer_name",
  "0.header.identification_number",
];

const ADDITIONS = ["7", "8", "9", "10", "11", "12", "13", "14", "15"];
const REDUCTIONS = ["17", "18", "19", "20"];

/* Every Part I line of a stand-alone CFC: the stated ones, and the ones the form figures. */
export function cfcPartI(statement: NonNullable<CfcForm8990["statement"]>): Map<string, number> {
  const stated = (line: string) => (statement.lines as Record<string, number | undefined>)[line];
  const amount = (line: string) => stated(line) ?? 0;
  const line16 = sum(...ADDITIONS.map(amount));
  const line21 = sum(...REDUCTIONS.map(amount));
  const line22 = adjustedTaxableIncome(amount("6"), line16, line21);
  const limit = limitLines({
    line1: amount("1"),
    line2: amount("2"),
    line3: amount("3"),
    line4: amount("4"),
    line22,
    line23: amount("23"),
    line24: amount("24"),
  });
  const lines = new Map<string, number>();
  for (const line of Object.keys(LINE_FIELDS)) {
    const given = stated(line);
    if (given !== undefined) lines.set(line, given);
  }
  const figured: Array<[string, number]> = [
    ["5", limit.line5],
    ["16", line16],
    ["21", line21],
    ["22", line22],
    ["25", limit.line25],
    ["26", limit.line26],
    ["27", limit.line27],
    ["28", limit.line28],
    ["29", limit.line29],
    ["30", limit.line30],
    ["31", limit.line31],
  ];
  for (const [line, value] of figured) lines.set(line, value);
  return lines;
}

const groupReason = (cfc: CfcForm8990) =>
  `${cfc.name}: a CFC group member or a safe-harbor election figures Part I by the CFC group's rules or Worksheet C (irs-8990-inst-2025::sec::revenue-procedure-2021-9-revenue-procedure::b18, ::worksheet-c-stand-alone::b01), which the engine does not model.`;

/* Lines A to D of a CFC's copy. */
function headerOf(cfc: CfcForm8990): Partial<Record<keyof Form8990, Value>> {
  const statement = cfc.statement;
  const box = (yes: boolean | undefined, checked: boolean) =>
    yes === undefined ? undefined : yes === checked;
  return {
    "0.header.a_foreign_entity_name": cfc.name,
    "0.header.a_foreign_entity_ein": cfc.ein,
    "0.header.a_foreign_entity_reference_id": cfc.referenceId,
    "0.header.b_cfc_group_member_yes": box(statement?.cfcGroupMember, true),
    "0.header.b_cfc_group_member_no": box(statement?.cfcGroupMember, false),
    // Line C: this copy is the CFC's own, not the group parent's combined form.
    "0.header.c_filed_by_group_parent_yes": statement && false,
    "0.header.c_filed_by_group_parent_no": statement && true,
    "0.header.d_cfc_safe_harbor_election_yes": box(statement?.safeHarborElection, true),
    "0.header.d_cfc_safe_harbor_election_no": box(statement?.safeHarborElection, false),
  };
}

/* One field of a CFC's copy; the taxpayer's own header lines come from `own`. */
export function cfcCopyField(field: keyof Form8990, cfc: CfcForm8990, own: () => Value): Value {
  if (OWN_HEADER.includes(field)) return own();
  const header = headerOf(cfc);
  if (field in header) return header[field];
  const line = Object.keys(LINE_FIELDS).find((each) => LINE_FIELDS[each] === field);
  const statement = cfc.statement;
  if (line === undefined || statement === undefined) return undefined;
  if (statement.cfcGroupMember || statement.safeHarborElection)
    return unsupported(groupReason(cfc));
  return cfcPartI(statement).get(line);
}

/* Each binding, but a CFC's copy (info.form8990CfcCopy) reads its own lines. */
export function withCfcCopies(own: Bindings): Bindings {
  const entries = Object.entries(own).map(([field, binding]) => {
    const each = (form: FormAccessor<Form8990>, info: Form8990FilingInfo) => {
      const cfc = info.form8990CfcCopy;
      const ownValue = () => binding?.(form, info) as Value;
      return cfc === undefined ? ownValue() : cfcCopyField(field as keyof Form8990, cfc, ownValue);
    };
    return [field, each];
  });
  return Object.fromEntries(entries) as Bindings;
}

/* How many copies file: the taxpayer's own when it files for the taxpayer, then each CFC's. */
export function copyCount(info: Form8990FilingInfo | undefined): number {
  const own = info?.form8990OwnFiles === false ? 0 : 1;
  return Math.max(1, own + (info?.form8990Cfcs?.length ?? 0));
}

/* The copy at this index: the taxpayer's own first, then the CFCs in the order of their Forms 5471. */
export function selectCopy<T extends Form8990FilingInfo>(info: T | undefined, index: number) {
  if (info === undefined) return undefined;
  const cfcs = info.form8990Cfcs ?? [];
  const ownCopies = info.form8990OwnFiles === false ? 0 : 1;
  if (index < ownCopies || cfcs.length === 0) return { ...info, form8990CfcCopy: undefined };
  return { ...info, form8990CfcCopy: cfcs[index - ownCopies] };
}
