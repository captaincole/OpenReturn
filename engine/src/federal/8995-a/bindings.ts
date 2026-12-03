/* Drafted by the write-binding-rules skill. Mark hand edits with // MANUAL EDIT:. */

import { defineForm } from "../../defineForm.js";
import { atLeast, roundDollars, sum } from "../../money.js";
import { unsupported } from "../../types.js";
import type { Form8995AScheduleBFilingInfo } from "../8995-a-schedule-b/filingInfo.js";
import { carryforwardGap } from "../8995-a-schedule-c/carryforward.js";
import { excessBusinessLossHold, qbiOf } from "../qbi/excessBusinessLoss.js";
import type { QbiBusiness } from "../qbi/filingInfo.js";
import {
  businessTin,
  qualifiedDividendsPlusNetCapitalGain,
  taxableIncomeBeforeQbi,
  taxableIncomeBeforeQbiAmount,
} from "../qbi/lines.js";
import { namesOnReturn } from "../returnNames.js";
import type { Form8995AFilingInfo } from "./filingInfo.js";
import { aboveThreshold, needsScheduleA, partIBusinesses, qbiLimits } from "./lines.js";
import { line29Carryforward, line30Combined, line40CarriedForward } from "./reitPtp.js";
import {
  AGGREGATION_GAP,
  isAggregated,
  isPatron,
  line38,
  patronReduction,
  scheduleAAmount,
  section199AgDeductions,
} from "./schedules.js";
import type { Form8995A } from "./types.js";

/* Schedule E's resolver fills rentalProperties; a rental column reads its property. Schedule B's, the aggregations. */
type Info = Form8995AFilingInfo & Pick<Form8995AScheduleBFilingInfo, "qbiAggregations">;

/* Part II rates: lines 3, 5, 6 and 8. */
const QBI_RATE = 0.2;
const WAGE_RATE = 0.5;
const WAGE_WITH_UBIA_RATE = 0.25;
const UBIA_RATE = 0.025;

/* Line 24: the ratio to five decimal places, as the answer key carries it; the instructions give no rounding rule. */
const PHASE_IN_SCALE = 100000;

const COLUMNS = ["a", "b", "c"] as const;
type Column = (typeof COLUMNS)[number];

const PATRON =
  "No fact says whether the business is a patron of an agricultural or horticultural cooperative (Form 1099-PATR).";

type Read = Record<string, unknown>;

const num = (value: unknown) => (typeof value === "number" ? value : undefined);

const percentOf = (value: unknown, rate: number) =>
  typeof value === "number" ? roundDollars(value * rate) : undefined;

function businessIn(
  form: Read,
  info: Form8995AFilingInfo,
  column: Column,
): QbiBusiness | undefined {
  return partIBusinesses(form, info)?.[COLUMNS.indexOf(column)];
}

function businessColumns(form: Read, info: Form8995AFilingInfo): Column[] | undefined {
  const businesses = partIBusinesses(form, info);
  return businesses && COLUMNS.slice(0, businesses.length);
}

/*
 * Part III for one column (part-iii-phased-in-reduction::b01): income in the
 * phase-in range and line 10 less than line 3. A column with line 10 at or above
 * line 3 has no reduction (line 11 = line 3), so it skips Part III.
 */
function partIIIColumn(form: Read, info: Form8995AFilingInfo, column: Column): boolean | undefined {
  const limits = qbiLimits(info);
  const income = taxableIncomeBeforeQbi(form, info);
  if (!limits || income === undefined) return undefined;
  if (income <= limits.threshold || income > limits.threshold + limits.range) return false;
  const line3 = num(form[`0.line.3_${column}`]);
  const line10Value = num(form[`0.line.10_${column}`]);
  return line3 === undefined || line10Value === undefined ? undefined : line10Value < line3;
}

// Lines 20–24: once any column completes Part III.
function partIII(form: Read, info: Form8995AFilingInfo): boolean | undefined {
  const columns = businessColumns(form, info)?.map((column) => partIIIColumn(form, info, column));
  if (!columns) return undefined;
  if (columns.includes(true)) return true;
  return columns.includes(undefined) ? undefined : false;
}

function inPartIII<T>(form: Read, info: Form8995AFilingInfo, value: () => T): T | undefined {
  return partIII(form, info) === true ? value() : undefined;
}

function inPartIIIColumn(
  form: Read,
  info: Form8995AFilingInfo,
  column: Column,
  value: () => number | undefined,
): number | undefined {
  return partIIIColumn(form, info, column) === true ? value() : undefined;
}

const difference = (minuend: unknown, subtrahend: unknown) =>
  typeof minuend === "number" && typeof subtrahend === "number" ? minuend - subtrahend : undefined;

// Line 24 scaled by PHASE_IN_SCALE: line 22 / line 23, rounded.
function phaseInScaled(form: Read): number | undefined {
  const line22 = num(form["1.line.22"]);
  const line23 = num(form["1.line.23"]);
  return line22 === undefined || !line23
    ? undefined
    : roundDollars((line22 * PHASE_IN_SCALE) / line23);
}

// The form prints "%" after the box, so line 24 is a percentage.
function line24(form: Read): string | undefined {
  const scaled = phaseInScaled(form);
  return scaled === undefined ? undefined : String((scaled * 100) / PHASE_IN_SCALE);
}

function line25(form: Read, info: Form8995AFilingInfo, column: Column): number | undefined {
  return inPartIIIColumn(form, info, column, () => {
    const line19 = num(form[`1.line.19_${column}`]);
    const scaled = phaseInScaled(form);
    return line19 === undefined || scaled === undefined
      ? undefined
      : roundDollars((line19 * scaled) / PHASE_IN_SCALE);
  });
}

/*
 * Line 2 without loss netting: a business's QBI (qbi/lines.ts businessQbi:
 * Schedule C line 31 and Form 4797's ordinary amount, less the deductible part
 * of SE tax, the self-employed plan deduction, the self-employed health
 * insurance deduction of Form 7206 and the tips Schedule 1-A deducts), or a
 * rental's allowed income. A qualified loss carryforward files Schedule C (Form
 * 8995-A), and a K-1's carried loss with that schedule decided off is a gap
 * (PRIOR_YEAR_QBI_LOSS_GAP), so line 2 here has none. An SSTB in the phase-in
 * range takes Schedule A (Form 8995-A) line 11.
 */
function qbiWithoutNetting(form: Read, info: Info, business: QbiBusiness): number | undefined {
  const qbi = needsScheduleA(form, info, business)
    ? scheduleAAmount(form, info, business, "qbi")
    : qbiOf(form, info, business);
  // A rental's loss needs Schedule C (Form 8995-A).
  return business.kind === "rental" && qbi !== undefined && qbi < 0 ? undefined : qbi;
}

/*
 * MANUAL EDIT: a K-1's carried basis loss allowed this year is a qualified loss
 * carryforward (irs-8995-inst-2025::sec::line-3::b01) that Schedule C (Form
 * 8995-A) line 2 nets; with that schedule decided off, the business is a gap.
 */
const PRIOR_YEAR_QBI_LOSS_GAP =
  "A K-1 loss carried from an earlier year and allowed this year is a qualified loss carryforward that only Schedule C (Form 8995-A) line 2 nets, and that schedule is not filed.";

// MANUAL EDIT: with loss netting, line 2 is Schedule C (Form 8995-A) line 1 column (c) (line-2::b01).
function line2(form: Read, info: Info, column: Column) {
  const business = businessIn(form, info, column);
  if (!business) return undefined;
  if (business.qbiGap) return unsupported(business.qbiGap);
  if (isAggregated(info, business)) return unsupported(AGGREGATION_GAP);
  // MANUAL EDIT: an excess business loss (Form 461) holds the column (qbi/excessBusinessLoss.ts).
  const hold = excessBusinessLossHold(form, info, info.qbiBusinesses);
  if (hold !== undefined) return hold === "waiting" ? undefined : hold;
  const netting = info.mustFile?.["form-8995-a-schedule-c"]?.value;
  // MANUAL EDIT: a gap of Schedule C line 2 (its carryforward.ts) is every column's.
  if (netting === true) {
    const schedule = `form-8995-a-schedule-c.0.line.1_col_c_adjusted_qbi_${column}`;
    return carryforwardGap(form, info) ?? num(form[schedule]);
  }
  if (netting !== false) return undefined;
  if ((business.priorYearQbiLoss ?? 0) > 0) return unsupported(PRIOR_YEAR_QBI_LOSS_GAP);
  return qbiWithoutNetting(form, info, business);
}

/*
 * Lines 4 and 7: zero when line 2 is zero or less (line-4-3::b01, line-7::b02).
 * An SSTB in the phase-in range takes Schedule A lines 12 and 13.
 */
function limitInput(
  form: Read,
  info: Info,
  column: Column,
  amount: "w2Wages" | "ubia",
): number | undefined {
  const business = businessIn(form, info, column);
  const line2Value = num(form[`0.line.2_${column}`]);
  if (!business || line2Value === undefined) return undefined;
  const value = needsScheduleA(form, info, business)
    ? scheduleAAmount(form, info, business, amount)
    : amount === "w2Wages"
      ? business.w2WagesPaid
      : business.qualifiedPropertyUbia;
  if (value === undefined) return undefined;
  return line2Value <= 0 ? 0 : roundDollars(value);
}

function line9(form: Read, column: Column): number | undefined {
  const line6 = num(form[`0.line.6_${column}`]);
  const line8 = num(form[`0.line.8_${column}`]);
  return line6 === undefined || line8 === undefined ? undefined : line6 + line8;
}

function line10(form: Read, column: Column): number | undefined {
  const line5 = num(form[`0.line.5_${column}`]);
  const line9Value = num(form[`0.line.9_${column}`]);
  if (line5 === undefined || line9Value === undefined) return undefined;
  return Math.max(line5, line9Value);
}

function line11(form: Read, column: Column): number | undefined {
  const line3 = num(form[`0.line.3_${column}`]);
  const line10Value = num(form[`0.line.10_${column}`]);
  return line3 === undefined || line10Value === undefined
    ? undefined
    : Math.min(line3, line10Value);
}

/*
 * Line 13: the greater of lines 11 and 12. At or below the threshold the QBI is not
 * reduced (irs-8995a-inst-2025::sec::determining-your-qbi-deduction::b01), so line 3.
 * Above it, line 12 counts only when the column completes Part III.
 */
function line13(form: Read, info: Form8995AFilingInfo, column: Column): number | undefined {
  const line3 = num(form[`0.line.3_${column}`]);
  const above = aboveThreshold(form, info);
  if (line3 === undefined || above === undefined) return undefined;
  if (!above) return line3;
  const line11Value = num(form[`0.line.11_${column}`]);
  const phasedIn = partIIIColumn(form, info, column);
  if (line11Value === undefined || phasedIn === undefined) return undefined;
  if (!phasedIn) return line11Value;
  const line12 = num(form[`0.line.12_${column}`]);
  return line12 === undefined ? undefined : Math.max(line11Value, line12);
}

// Line 14: Schedule D line 6 for a patron (schedules.ts); blank for any other business.
function line14(form: Read, info: Info, column: Column): number | undefined {
  const business = businessIn(form, info, column);
  const reduction = business && patronReduction(form, info, business);
  return reduction === "none" ? undefined : reduction;
}

// Line 15: line 13 less line 14, at least 0; a patron's waits for line 14.
function line15(form: Read, info: Info, column: Column): number | undefined {
  const line13Value = num(form[`0.line.13_${column}`]);
  const business = businessIn(form, info, column);
  if (line13Value === undefined || !business) return undefined;
  const reduction = patronReduction(form, info, business);
  if (reduction === undefined) return undefined;
  return atLeast(0, line13Value - (reduction === "none" ? 0 : reduction));
}

// Line 1(c): checked for a business in an aggregation, which is a gap (schedules.ts).
function aggregationBox(form: Read, info: Info, column: Column) {
  const business = businessIn(form, info, column);
  if (!business) return undefined;
  return isAggregated(info, business) ? unsupported(AGGREGATION_GAP) : false;
}

function patronBox(form: Read, info: Info, column: Column) {
  const business = businessIn(form, info, column);
  return business && (isPatron(business) ?? unsupported(PATRON));
}

/*
 * "If there are four or more trades or businesses, include line 15 amounts from
 * all trades or businesses" (irs-8995a-inst-2025::sec::line-16::b01): the fourth
 * goes on an attached statement, which the engine does not fill, so line 16 is a gap.
 */
const FOUR_OR_MORE_GAP =
  "Four or more trades or businesses: Form 8995-A line 16 adds the line 15 amounts of the attached statement, which the engine does not fill.";

function line16(form: Read, info: Form8995AFilingInfo) {
  const count = partIBusinesses(form, info)?.length ?? 0;
  if (count > COLUMNS.length) return unsupported(FOUR_OR_MORE_GAP);
  if (count === 0) return undefined;
  const amounts = COLUMNS.slice(0, count).map((column) => num(form[`0.line.15_${column}`]));
  return amounts.every((amount) => amount !== undefined) ? sum(...amounts) : undefined;
}

// Line 1(d): the EIN, else the owner's SSN (line 1 instructions).
function tin(form: Read, info: Form8995AFilingInfo, column: Column): string | undefined {
  const business = businessIn(form, info, column);
  return business && businessTin(info, business);
}

export function register(): void {
  defineForm<Form8995A, Info>("form-8995-a", {
    bindings: {
      // MANUAL EDIT: Part IV for the REIT-dividend path.
      "1.line.28": (_, info) =>
        info.qualifiedReitDividendsGap
          ? unsupported(info.qualifiedReitDividendsGap)
          : roundDollars(info.qualifiedReitDividends),
      "1.line.31": (form) => {
        const value = form["1.line.30"];
        return typeof value === "number" ? roundDollars(value * 0.2) : undefined;
      },
      // A gap on Form 1040 line 11a, 12e or 13b is line 33's (law audit 8995-a-F5).
      "1.line.33": (form, info) => {
        const income = taxableIncomeBeforeQbiAmount(form, info);
        return typeof income === "number" ? atLeast(0, income) : income;
      },
      "1.line.34": (form) => qualifiedDividendsPlusNetCapitalGain(form),
      "1.line.36": (form) => {
        const value = form["1.line.35"];
        return typeof value === "number" ? roundDollars(value * 0.2) : undefined;
      },
      "1.line.37": (form) => {
        const line32 = form["1.line.32"];
        const line36 = form["1.line.36"];
        return typeof line32 === "number" && typeof line36 === "number"
          ? Math.min(line32, line36)
          : undefined;
      },
      // "Name(s) shown on return" (irs-8995a-face-2025::sec::face-header::b01): the shared rule.
      "0.header.name": (_, info) => namesOnReturn(info),
      "0.header.taxpayer_id": (_, info) => info.taxpayerSSN,
      // MANUAL EDIT: Parts I and II, one column per Part I business (partIBusinesses).
      "0.part1.business_a_name": (form, info) => businessIn(form, info, "a")?.name,
      "0.part1.business_a_specified_service": (form, info) =>
        businessIn(form, info, "a")?.specifiedService,
      "0.part1.business_a_tin": (form, info) => tin(form, info, "a"),
      "0.part1.business_b_name": (form, info) => businessIn(form, info, "b")?.name,
      "0.part1.business_b_specified_service": (form, info) =>
        businessIn(form, info, "b")?.specifiedService,
      "0.part1.business_b_tin": (form, info) => tin(form, info, "b"),
      "0.part1.business_c_name": (form, info) => businessIn(form, info, "c")?.name,
      "0.part1.business_c_specified_service": (form, info) =>
        businessIn(form, info, "c")?.specifiedService,
      "0.part1.business_c_tin": (form, info) => tin(form, info, "c"),
      "0.part1.business_a_aggregation": (form, info) => aggregationBox(form, info, "a"),
      "0.part1.business_b_aggregation": (form, info) => aggregationBox(form, info, "b"),
      "0.part1.business_c_aggregation": (form, info) => aggregationBox(form, info, "c"),
      "0.part1.business_a_patron": (form, info) => patronBox(form, info, "a"),
      "0.part1.business_b_patron": (form, info) => patronBox(form, info, "b"),
      "0.part1.business_c_patron": (form, info) => patronBox(form, info, "c"),
      "0.line.2_a": (form, info) => line2(form, info, "a"),
      "0.line.2_b": (form, info) => line2(form, info, "b"),
      "0.line.2_c": (form, info) => line2(form, info, "c"),
      "0.line.3_a": (form) => percentOf(form["0.line.2_a"], QBI_RATE),
      "0.line.3_b": (form) => percentOf(form["0.line.2_b"], QBI_RATE),
      "0.line.3_c": (form) => percentOf(form["0.line.2_c"], QBI_RATE),
      "0.line.4_a": (form, info) => limitInput(form, info, "a", "w2Wages"),
      "0.line.4_b": (form, info) => limitInput(form, info, "b", "w2Wages"),
      "0.line.4_c": (form, info) => limitInput(form, info, "c", "w2Wages"),
      "0.line.5_a": (form) => percentOf(form["0.line.4_a"], WAGE_RATE),
      "0.line.5_b": (form) => percentOf(form["0.line.4_b"], WAGE_RATE),
      "0.line.5_c": (form) => percentOf(form["0.line.4_c"], WAGE_RATE),
      "0.line.6_a": (form) => percentOf(form["0.line.4_a"], WAGE_WITH_UBIA_RATE),
      "0.line.6_b": (form) => percentOf(form["0.line.4_b"], WAGE_WITH_UBIA_RATE),
      "0.line.6_c": (form) => percentOf(form["0.line.4_c"], WAGE_WITH_UBIA_RATE),
      "0.line.7_a": (form, info) => limitInput(form, info, "a", "ubia"),
      "0.line.7_b": (form, info) => limitInput(form, info, "b", "ubia"),
      "0.line.7_c": (form, info) => limitInput(form, info, "c", "ubia"),
      "0.line.8_a": (form) => percentOf(form["0.line.7_a"], UBIA_RATE),
      "0.line.8_b": (form) => percentOf(form["0.line.7_b"], UBIA_RATE),
      "0.line.8_c": (form) => percentOf(form["0.line.7_c"], UBIA_RATE),
      "0.line.9_a": (form) => line9(form, "a"),
      "0.line.9_b": (form) => line9(form, "b"),
      "0.line.9_c": (form) => line9(form, "c"),
      "0.line.10_a": (form) => line10(form, "a"),
      "0.line.10_b": (form) => line10(form, "b"),
      "0.line.10_c": (form) => line10(form, "c"),
      "0.line.11_a": (form) => line11(form, "a"),
      "0.line.11_b": (form) => line11(form, "b"),
      "0.line.11_c": (form) => line11(form, "c"),
      // Blank until Part III fills line 26: a 0 here would commit before it.
      "0.line.12_a": (form) => num(form["1.line.26_a"]),
      "0.line.12_b": (form) => num(form["1.line.26_b"]),
      "0.line.12_c": (form) => num(form["1.line.26_c"]),
      "0.line.13_a": (form, info) => line13(form, info, "a"),
      "0.line.13_b": (form, info) => line13(form, info, "b"),
      "0.line.13_c": (form, info) => line13(form, info, "c"),
      "0.line.14_a": (form, info) => line14(form, info, "a"),
      "0.line.14_b": (form, info) => line14(form, info, "b"),
      "0.line.14_c": (form, info) => line14(form, info, "c"),
      "0.line.15_a": (form, info) => line15(form, info, "a"),
      "0.line.15_b": (form, info) => line15(form, info, "b"),
      "0.line.15_c": (form, info) => line15(form, info, "c"),
      "0.line.16": (form, info) => line16(form, info),
      // MANUAL EDIT: Part III per column through partIIIColumn. REIT/PTP-only filers skip Parts I–III.
      "1.line.17_a": (form, info) =>
        inPartIIIColumn(form, info, "a", () => num(form["0.line.3_a"])),
      "1.line.17_b": (form, info) =>
        inPartIIIColumn(form, info, "b", () => num(form["0.line.3_b"])),
      "1.line.17_c": (form, info) =>
        inPartIIIColumn(form, info, "c", () => num(form["0.line.3_c"])),
      "1.line.18_a": (form, info) =>
        inPartIIIColumn(form, info, "a", () => num(form["0.line.10_a"])),
      "1.line.18_b": (form, info) =>
        inPartIIIColumn(form, info, "b", () => num(form["0.line.10_b"])),
      "1.line.18_c": (form, info) =>
        inPartIIIColumn(form, info, "c", () => num(form["0.line.10_c"])),
      "1.line.19_a": (form, info) =>
        inPartIIIColumn(form, info, "a", () =>
          difference(form["1.line.17_a"], form["1.line.18_a"]),
        ),
      "1.line.19_b": (form, info) =>
        inPartIIIColumn(form, info, "b", () =>
          difference(form["1.line.17_b"], form["1.line.18_b"]),
        ),
      "1.line.19_c": (form, info) =>
        inPartIIIColumn(form, info, "c", () =>
          difference(form["1.line.17_c"], form["1.line.18_c"]),
        ),
      "1.line.20": (form, info) => inPartIII(form, info, () => taxableIncomeBeforeQbi(form, info)),
      "1.line.21": (form, info) => inPartIII(form, info, () => qbiLimits(info)?.threshold),
      "1.line.22": (form, info) =>
        inPartIII(form, info, () => difference(form["1.line.20"], form["1.line.21"])),
      "1.line.23": (form, info) => inPartIII(form, info, () => qbiLimits(info)?.range),
      "1.line.24": (form, info) => inPartIII(form, info, () => line24(form)),
      "1.line.25_a": (form, info) => line25(form, info, "a"),
      "1.line.25_b": (form, info) => line25(form, info, "b"),
      "1.line.25_c": (form, info) => line25(form, info, "c"),
      "1.line.26_a": (form, info) =>
        inPartIIIColumn(form, info, "a", () =>
          difference(form["1.line.17_a"], form["1.line.25_a"]),
        ),
      "1.line.26_b": (form, info) =>
        inPartIIIColumn(form, info, "b", () =>
          difference(form["1.line.17_b"], form["1.line.25_b"]),
        ),
      "1.line.26_c": (form, info) =>
        inPartIIIColumn(form, info, "c", () =>
          difference(form["1.line.17_c"], form["1.line.25_c"]),
        ),
      // Line 16 is blank until every business column is known; with no Part I business, line 27 is 0.
      "1.line.27": (form, info) => {
        const businesses = partIBusinesses(form, info);
        if (!businesses) return undefined;
        return businesses.length > 0 ? num(form["0.line.16"]) : 0;
      },
      "1.line.29": (_, info) => line29Carryforward(info.reitPtpLossCarryforward),
      "1.line.30": (form) => line30Combined(num(form["1.line.28"]), num(form["1.line.29"])),
      "1.line.32": (form) =>
        typeof form["1.line.27"] === "number"
          ? sum(form["1.line.27"], form["1.line.31"])
          : undefined,
      "1.line.35": (form) =>
        atLeast(
          0,
          sum(form["1.line.33"], form["1.line.34"] === undefined ? 0 : -form["1.line.34"]),
        ),
      "1.line.38": (form, info) => line38(form, info),
      // MANUAL EDIT: line 39 waits while a patron's box 6 answer (line 38) is open.
      "1.line.39": (form, info) =>
        typeof form["1.line.37"] === "number" && section199AgDeductions(info) !== undefined
          ? sum(form["1.line.37"], form["1.line.38"])
          : undefined,
      // A K-1's unknown section 199A dividends leave line 28 a gap, and so the loss carried.
      "1.line.40": (form, info) =>
        info.qualifiedReitDividendsGap
          ? unsupported(info.qualifiedReitDividendsGap)
          : line40CarriedForward(num(form["1.line.28"]), num(form["1.line.29"])),
    },
  });
}
