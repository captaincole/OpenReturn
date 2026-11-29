/* Drafted by the write-binding-rules skill. Mark hand edits with // MANUAL EDIT:. */

import { defineForm, type FormSpec } from "../../defineForm.js";
import { roundDollars } from "../../money.js";
import { unsupported, type Unsupported } from "../../types.js";
import { qbiLimits } from "../8995-a/lines.js";
import { excessBusinessLossHold, qbiOf } from "../qbi/excessBusinessLoss.js";
import { businessTin, taxableIncomeBeforeQbi } from "../qbi/lines.js";
import { namesOnReturn } from "../returnNames.js";
import type { Form8995AScheduleAFilingInfo } from "./filingInfo.js";
import {
  applicableAmount,
  applicablePercentScaled,
  percentText,
  phaseInRatioScaled,
  ratioText,
  SCHEDULE_A_COLUMNS,
  scheduleABusinesses,
  type ScheduleAColumn,
} from "./lines.js";
import type { Form8995AScheduleA } from "./types.js";

type Info = Form8995AScheduleAFilingInfo;
type Read = Record<string, unknown>;
type Field = keyof Form8995AScheduleA & string;
type Binding = (form: Read, info: Info) => number | string | Unsupported | undefined;
type Bindings = FormSpec<Form8995AScheduleA, Info>["bindings"];

const num = (value: unknown) => (typeof value === "number" ? value : undefined);

/*
 * A K-1 loss carried from an earlier year and allowed this year is a qualified
 * loss carryforward; an SSTB's is not put on Schedule A again
 * (irs-8995a-inst-2025::sec::determining-your-qbi-deduction::b19).
 */
const PRIOR_YEAR_LOSS_GAP =
  "A K-1 loss carried from an earlier year and allowed this year is a qualified loss carryforward on Schedule C (Form 8995-A) line 2, which is not modeled.";

const columnBusiness = (form: Read, info: Info, column: ScheduleAColumn) =>
  scheduleABusinesses(form, info)?.[SCHEDULE_A_COLUMNS.indexOf(column)];

/* Lines 5 to 10 belong to Part I only when it has a column. */
const hasColumns = (form: Read, info: Info) => {
  const businesses = scheduleABusinesses(form, info);
  return businesses === undefined ? undefined : businesses.length > 0;
};

/*
 * Line 2: the SSTB's QBI (lines-2-and-16::b01), in whole dollars, as Form 8995-A
 * figures it (qbiOf: Schedule C, a rental, a K-1 statement, less the Form 461 hold).
 */
function line2(form: Read, info: Info, column: ScheduleAColumn): number | Unsupported | undefined {
  const business = columnBusiness(form, info, column);
  if (!business) return undefined;
  if (business.qbiGap) return unsupported(business.qbiGap);
  if ((business.priorYearQbiLoss ?? 0) > 0) return unsupported(PRIOR_YEAR_LOSS_GAP);
  const hold = excessBusinessLossHold(form, info, info.qbiBusinesses);
  if (hold !== undefined) return hold === "waiting" ? undefined : hold;
  const qbi = qbiOf(form, info, business);
  return qbi === undefined ? undefined : roundDollars(qbi);
}

// Lines 3 and 4: the business's W-2 wages and UBIA, the answers Form 8995-A lines 4 and 7 take.
function line3(form: Read, info: Info, column: ScheduleAColumn): number | undefined {
  const wages = columnBusiness(form, info, column)?.w2WagesPaid;
  return wages === undefined ? undefined : roundDollars(wages);
}

function line4(form: Read, info: Info, column: ScheduleAColumn): number | undefined {
  const ubia = columnBusiness(form, info, column)?.qualifiedPropertyUbia;
  return ubia === undefined ? undefined : roundDollars(ubia);
}

/*
 * Line 5: taxable income before the QBI deduction (lines-5-and-18::b01,
 * specific-instructions::b01). MANUAL EDIT: with no column it is 0, so the
 * schedule leaves the return (filesOnlyWithAmountOn): an income outside the
 * range, or no SSTB in Part I, files no Schedule A.
 */
function line5(form: Read, info: Info): number | undefined {
  const columns = hasColumns(form, info);
  if (columns === undefined) return undefined;
  return columns ? taxableIncomeBeforeQbi(form, info) : 0;
}

const inPartI = (form: Read, info: Info, value: () => number | undefined) =>
  hasColumns(form, info) === true ? value() : undefined;

// Line 10, scaled by RATIO_SCALE, from lines 7 and 8.
function applicableScaled(form: Read): number | undefined {
  const line7 = num(form["0.line.7_taxable_income_over_threshold"]);
  const line8 = num(form["0.line.8_phase_in_range"]);
  return line7 === undefined || !line8
    ? undefined
    : applicablePercentScaled(phaseInRatioScaled(line7, line8));
}

function line9(form: Read): string | undefined {
  const line7 = num(form["0.line.7_taxable_income_over_threshold"]);
  const line8 = num(form["0.line.8_phase_in_range"]);
  return line7 === undefined || !line8 ? undefined : ratioText(phaseInRatioScaled(line7, line8));
}

// Lines 11 to 13: line 2, 3 or 4 of the column times line 10.
function applicableOf(form: Read, field: Field): number | undefined {
  const amount = num(form[field]);
  const scaled = applicableScaled(form);
  return amount === undefined || scaled === undefined
    ? undefined
    : applicableAmount(amount, scaled);
}

function columnBindings(column: ScheduleAColumn): Bindings {
  const bindings: Partial<Record<Field, Binding>> = {
    [`0.line.1a_trade_business_name_col_${column}`]: (form: Read, info: Info) =>
      columnBusiness(form, info, column)?.name,
    [`0.line.1b_taxpayer_id_col_${column}`]: (form: Read, info: Info) => {
      const business = columnBusiness(form, info, column);
      return business && businessTin(info, business);
    },
    [`0.line.2_qualified_business_income_col_${column}`]: (form: Read, info: Info) =>
      line2(form, info, column),
    [`0.line.3_allocable_w2_wages_col_${column}`]: (form: Read, info: Info) =>
      line3(form, info, column),
    [`0.line.4_allocable_ubia_col_${column}`]: (form: Read, info: Info) =>
      line4(form, info, column),
    [`0.line.11_applicable_pct_qbi_col_${column}`]: (form: Read) =>
      applicableOf(form, `0.line.2_qualified_business_income_col_${column}`),
    [`0.line.12_applicable_pct_w2_wages_col_${column}`]: (form: Read) =>
      applicableOf(form, `0.line.3_allocable_w2_wages_col_${column}`),
    [`0.line.13_applicable_pct_ubia_col_${column}`]: (form: Read) =>
      applicableOf(form, `0.line.4_allocable_ubia_col_${column}`),
  };
  return bindings as Bindings;
}

/* Part II, for an SSTB that is a PTP: blank with no qualified PTP income, a gap with some. */
const PART_II_FIELDS: Field[] = [
  ...SCHEDULE_A_COLUMNS.flatMap((column): Field[] => [
    `0.line.14_ptp_name_col_${column}`,
    `0.line.15_ptp_taxpayer_id_col_${column}`,
    `0.line.16_qualified_ptp_income_col_${column}`,
  ]),
  "0.line.17_total_ptp_sstb_income",
  "0.line.18_taxable_income_before_qbid",
  "0.line.19_threshold",
  "0.line.20_taxable_income_over_threshold",
  "0.line.21_phase_in_range",
  "0.line.22_phase_in_ratio",
  "0.line.23_applicable_percentage",
  "0.line.24_applicable_pct_ptp_income",
];

const partII: Binding = (_, info) =>
  info.qualifiedPtpIncomeGap ? unsupported(info.qualifiedPtpIncomeGap) : undefined;

const partIIBindings = Object.fromEntries(
  PART_II_FIELDS.map((field) => [field, partII]),
) as Bindings;

export function register(): void {
  defineForm<Form8995AScheduleA, Info>("form-8995-a-schedule-a", {
    bindings: {
      "0.header.name": (_, info) => namesOnReturn(info),
      "0.header.taxpayer_id": (_, info) => info.taxpayerSSN,
      ...columnBindings("a"),
      ...columnBindings("b"),
      ...columnBindings("c"),
      "0.line.5_taxable_income_before_qbid": (form, info) => line5(form, info),
      "0.line.6_threshold": (form, info) => inPartI(form, info, () => qbiLimits(info)?.threshold),
      "0.line.7_taxable_income_over_threshold": (form, info) =>
        inPartI(form, info, () => {
          const line5Value = num(form["0.line.5_taxable_income_before_qbid"]);
          const line6 = num(form["0.line.6_threshold"]);
          return line5Value === undefined || line6 === undefined ? undefined : line5Value - line6;
        }),
      "0.line.8_phase_in_range": (form, info) => inPartI(form, info, () => qbiLimits(info)?.range),
      "0.line.9_phase_in_ratio": (form) => line9(form),
      "0.line.10_applicable_percentage": (form) => {
        const scaled = applicableScaled(form);
        return scaled === undefined ? undefined : percentText(scaled);
      },
      ...partIIBindings,
    },
    filesOnlyWithAmountOn: "form-8995-a-schedule-a.0.line.5_taxable_income_before_qbid",
  });
}
