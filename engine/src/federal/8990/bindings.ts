/*
 * Form 8990 for an individual. Every figure comes from the facts (figures.ts):
 * the limit has to be known before Schedule C lines 16a and 16b, so it cannot
 * read the return (reduction.ts). Lines 6 to 21 print from the return when the
 * return is tentative taxable income (sectionII.ts).
 *
 * A taxpayer subject to the limit fills Part I. A small business taxpayer who
 * files only for a partnership's excess business interest expense fills
 * Schedule A and line 30: "For partners not subject to the section 163(j)
 * limitation, include this amount on Part I, line 30"
 * (irs-8990-inst-2025::sec::part-i::b05; ::line-30::b02).
 */

import { defineForm } from "../../defineForm.js";
import { roundDollars, sum } from "../../money.js";
import { unsupported, type Unsupported } from "../../types.js";
import { SSN } from "../../values.js";
import { namesOnReturn } from "../returnNames.js";
import { cfcReason } from "./cfc.js";
import type { Form8990FilingInfo } from "./filingInfo.js";
import { scheduleBindings } from "./schedules.js";
import { factLine, figuredPartI, line13, sectionIILine, subjectFigures } from "./sectionII.js";
import { excessInterestIncomeGap, treatedAsPaidGap, treatedAsPaidOpen } from "./statement.js";
import type { Form8990 } from "./types.js";

const positive = (amount: number) => (amount > 0 ? amount : undefined);

/* A line of a taxpayer subject to the limit that the facts give, blank when 0. */
const given = (
  info: Form8990FilingInfo,
  amount: (figures: NonNullable<Form8990FilingInfo["form8990"]>) => number,
) => {
  const figures = subjectFigures(info);
  return figures === undefined ? undefined : positive(amount(figures));
};

/*
 * Lines 1 and 5 when a rental's or farm's interest may belong on line 1
 * (8990-F1): the gap, blank while the answers do not say, or the amount.
 */
const withLine1 = (info: Form8990FilingInfo, amount: () => number | Unsupported | undefined) => {
  const held = subjectFigures(info)?.line1Gap;
  if (held === undefined) return amount();
  return held === "waits" ? undefined : unsupported(held);
};

/* Lines 25 and 27: lines 23 and 24 added, or line 24's gap. */
const line25 = (info: Form8990FilingInfo) => {
  const figures = subjectFigures(info);
  return (
    excessInterestIncomeGap(figures) ??
    (figures && sum(figures.line23, figures.excessInterestIncome))
  );
};

/* A line of the limit (lines 26 to 31): its amount, the gap, or blank while Part I waits. */
const limitLine = (info: Form8990FilingInfo, line: "line26" | "line29" | "line30" | "line31") => {
  const partI = figuredPartI(info);
  return partI === undefined || "unsupported" in partI ? partI : partI.lines[line];
};

/*
 * Lines A to D and Parts II and III. Lines A to D are for a Form 8990 that
 * relates to a foreign entity's information return (Form 5471) or a CFC group
 * (irs-8990-inst-2025::sec::specific-instructions::b01): an applicable CFC's own
 * Form 8990 is a named gap on line A (cfc.ts); Part II is "only
 * completed by a partnership" and Part III "only completed by S corporations"
 * (irs-8990-face-2025::sec::face-part-ii, ::face-part-iii). An individual's
 * own Form 8990 leaves them blank.
 */
const ENTITY_LINES = [
  "0.header.a_foreign_entity_name",
  "0.header.a_foreign_entity_ein",
  "0.header.a_foreign_entity_reference_id",
  "0.header.b_cfc_group_member_yes",
  "0.header.b_cfc_group_member_no",
  "0.header.c_filed_by_group_parent_yes",
  "0.header.c_filed_by_group_parent_no",
  "0.header.d_cfc_safe_harbor_election_yes",
  "0.header.d_cfc_safe_harbor_election_no",
  "1.line.32_partnership_excess_interest_expense",
  "1.line.33_partnership_line5_less_lines_4_25",
  "1.line.34_partnership_line26_less_line33",
  "1.line.35_partnership_ratio_decimal_whole",
  "1.line.35_partnership_ratio_decimal_fraction",
  "1.line.36_partnership_excess_taxable_income",
  "1.line.37_partnership_excess_interest_income",
  "1.line.38_s_corp_line5_less_lines_4_25",
  "1.line.39_s_corp_line26_less_line38",
  "1.line.40_s_corp_ratio_decimal_whole",
  "1.line.40_s_corp_ratio_decimal_fraction",
  "1.line.41_s_corp_excess_taxable_income",
  "1.line.42_s_corp_excess_interest_income",
] as const;

const blank = Object.fromEntries(ENTITY_LINES.map((field) => [field, () => undefined]));

/* Line A for an applicable CFC: its own Form 8990, a named gap (cfc.ts, 8990-F4). */
const cfcLineA = (info: Form8990FilingInfo) =>
  info.form8990Cfcs === undefined ? undefined : unsupported(cfcReason(info.form8990Cfcs));

export function register(): void {
  defineForm<Form8990, Form8990FilingInfo>("form-8990", {
    bindings: {
      ...blank,
      ...scheduleBindings(),
      "0.header.a_foreign_entity_name": (_, info) => cfcLineA(info),
      "0.header.taxpayer_name": (_, info) => namesOnReturn(info),
      "0.header.identification_number": (_, info) => info.taxpayerSSN,
      // Line 1 (line-1::b01): this year's interest of the businesses, less floor plan interest.
      "0.line.1_current_year_business_interest": (_, info) =>
        withLine1(info, () => given(info, (figures) => figures.line1)),
      // Line 2 (line-2::b01): last year's line 31.
      "0.line.2_disallowed_interest_carryforwards": (_, info) => {
        const homeless = info.form8990?.carryforwardWithoutBusiness;
        return homeless ? unsupported(homeless) : given(info, (figures) => figures.line2);
      },
      // Line 3: Schedule A line 44 column (h) (part-i::b05).
      "0.line.3_partner_excess_interest_expense": (_, info) =>
        treatedAsPaidOpen(subjectFigures(info))
          ? undefined
          : ((subjectFigures(info) && treatedAsPaidGap(info.form8990)) ??
            given(info, (figures) => figures.treatedAsPaid)),
      // Line 4 (line-4::b01).
      "0.line.4_floor_plan_financing_interest": (_, info) =>
        given(info, (figures) => figures.line4),
      "0.line.5_total_business_interest_expense": (_, info) =>
        withLine1(info, () => {
          const figures = subjectFigures(info);
          if (treatedAsPaidOpen(figures)) return undefined;
          const unknown = figures && treatedAsPaidGap(figures);
          if (unknown) return unknown;
          return figures && sum(figures.line1, figures.line2, figures.treatedAsPaid, figures.line4);
        }),
      "0.line.6_tentative_taxable_income": (form, info) => sectionIILine(form, info, "line6"),
      "0.line.7_nonbusiness_loss_deduction": (form, info) => sectionIILine(form, info, "line7"),
      // Line 8 (line-8::b01): all of this year's business interest is in tentative taxable income.
      "0.line.8_interest_expense_not_passthrough": (_, info) =>
        factLine(info, (figures) => sum(figures.line1, figures.line4)),
      "0.line.9_net_operating_loss_deduction": (form, info) => sectionIILine(form, info, "line9"),
      "0.line.10_qualified_business_income_deduction": (form, info) =>
        sectionIILine(form, info, "line10"),
      // Line 11 (line-11::b01): each business's depreciation, amortization and depletion.
      "0.line.11_depreciation_amortization_depletion": (_, info) =>
        factLine(info, (_figures, partI) =>
          sum(...partI.parts.map((part) => part.depreciationAmortizationDepletion)),
        ),
      "0.line.12_passthrough_loss_deduction_items": (form, info) =>
        sectionIILine(form, info, "line12"),
      "0.line.13_other_additions": (_, info) => line13(info),
      // Lines 14 and 15 (line-15::b01): Schedule A line 44 (f), Schedule B line 46 (c).
      "0.line.14_partner_excess_taxable_income": (_, info) =>
        factLine(info, (figures) =>
          sum(...figures.scheduleA.map(({ row }) => row.excessTaxableIncome)),
        ),
      "0.line.15_s_corp_shareholder_excess_taxable_income": (_, info) =>
        factLine(info, (figures) =>
          sum(...figures.scheduleB.map(({ row }) => row.excessTaxableIncome)),
        ),
      "0.line.16_total_additions": (form, info) => sectionIILine(form, info, "line16"),
      "0.line.17_nonbusiness_income_gain": (form, info) => sectionIILine(form, info, "line17"),
      // Line 18 (line-18::b01): the business interest income the businesses report.
      "0.line.18_interest_income_not_passthrough": (_, info) =>
        factLine(info, (figures) => figures.line23),
      "0.line.19_passthrough_income_gain_items": (form, info) =>
        sectionIILine(form, info, "line19"),
      // Line 20 (line-20::b01): "Include floor plan financing interest expense."
      "0.line.20_other_reductions": (_, info) => factLine(info, (figures) => figures.line4),
      "0.line.21_total_reductions": (form, info) => sectionIILine(form, info, "line21"),
      "0.line.22_adjusted_taxable_income": (_, info) => {
        const partI = figuredPartI(info);
        return partI === undefined || "unsupported" in partI ? partI : partI.line22;
      },
      // Line 23 (line-23::b01).
      "1.line.23_current_business_interest_income": (_, info) =>
        given(info, (figures) => figures.line23),
      // Line 24: Schedule A line 44 (g) plus Schedule B line 46 (d).
      "1.line.24_passthrough_excess_interest_income": (_, info) =>
        excessInterestIncomeGap(subjectFigures(info)) ??
        given(info, (figures) => figures.excessInterestIncome),
      "1.line.25_total_business_interest_income": (_, info) => line25(info),
      "1.line.26_ati_times_applicable_percentage": (_, info) => limitLine(info, "line26"),
      "1.line.27_business_interest_income": (_, info) => line25(info),
      "1.line.28_floor_plan_financing_interest": (_, info) =>
        given(info, (figures) => figures.line4),
      "1.line.29_total_interest_limitation": (_, info) => limitLine(info, "line29"),
      // Line 30: the limit's line 30, or for a partner not subject to it Schedule A line 44 (h).
      "1.line.30_allowed_interest_expense_deduction": (_, info) => {
        const figures = info.form8990;
        if (figures?.small === true) {
          if (treatedAsPaidOpen(figures)) return undefined;
          return treatedAsPaidGap(figures) ?? roundDollars(figures.treatedAsPaid);
        }
        return limitLine(info, "line30");
      },
      "1.line.31_disallowed_business_interest_expense": (_, info) => limitLine(info, "line31"),
    },

    // The identification number widget (maxLength 11) keeps the dashes.
    formatters: {
      "0.header.identification_number": (value) =>
        SSN.format(value as Parameters<typeof SSN.format>[0]),
    },
  });
}
