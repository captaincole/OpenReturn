/*
 * Drafted by the write-binding-rules skill. Mark hand edits with // MANUAL EDIT:.
 */

import { defineForm, valueOrGap } from "../../defineForm.js";
import { isUnsupported } from "../../lineAmount.js";
import { roundDollars } from "../../money.js";
import { unsupported, type Unsupported } from "../../types.js";
import type { Form172FilingInfo } from "../172/filingInfo.js";
import { needsScheduleA, partIBusinesses } from "../8995-a/lines.js";
import { AGGREGATION_GAP, isAggregated, scheduleAAmount } from "../8995-a/schedules.js";
import { excessBusinessLossHold, qbiOf } from "../qbi/excessBusinessLoss.js";
import type { QbiBusiness } from "../qbi/filingInfo.js";
import { qbiGapOf } from "../qbi/lines.js";
import {
  deductedExcessBusinessLossQbi,
  hasExcessBusinessLossQbi,
} from "../qbi/nolExcessBusinessLoss.js";
import { namesOnReturn } from "../returnNames.js";
import { carriedQbiLosses, carryforwardGap } from "./carryforward.js";
import type { Form8995AScheduleCFilingInfo } from "./filingInfo.js";
import {
  adjustedQbi,
  carryforwardFromPriorYears,
  lossesNetted,
  netLossCarryforward,
  nettingShare,
  totalIncome,
  totalLosses,
} from "./lines.js";
import type { Form8995AScheduleC } from "./types.js";

type Read = Record<string, unknown>;

const num = (value: unknown) => (typeof value === "number" ? value : undefined);

/* Form 172's carryover rows: a deducted NOL from an excess business loss nets on line 2. */
type Info = Form8995AScheduleCFilingInfo & Pick<Form172FilingInfo, "nolCarryovers">;

const ROWS = ["a", "b", "c"] as const;
type Row = (typeof ROWS)[number];

const isPrimaryCopy = (info: Info) => (info.form8995AScheduleCCopyIndex ?? 0) === 0;

const globalRowIndex = (info: Info, row: Row) =>
  (info.form8995AScheduleCCopyIndex ?? 0) * ROWS.length + ROWS.indexOf(row);

/*
 * Column (a), the QBI before netting, in whole dollars (qbiOf: a business or a
 * rental). An SSTB in the phase-in range takes Schedule A (Form 8995-A) line 11
 * (irs-8995a-scha-face-2025::sec::face-part-i::b01).
 */
function qbiBeforeNetting(form: Read, info: Info, business: QbiBusiness): number | undefined {
  if (needsScheduleA(form, info, business)) return scheduleAAmount(form, info, business, "qbi");
  return roundDollars(qbiOf(form, info, business));
}

// Column (a) for every Part I business, undefined while any is blank.
function columnA(form: Read, info: Info): number[] | undefined {
  const amounts = partIBusinesses(form, info)?.map((business) =>
    qbiBeforeNetting(form, info, business),
  );
  if (!amounts || amounts.includes(undefined)) return undefined;
  return amounts.filter((amount) => amount !== undefined);
}

const rowAt = (form: Read, row: Row) => num(form[`0.line.1_col_a_qbi_${row}`]);

/*
 * Structural guards for lines 2–6 and columns (b)–(c), which combine across
 * every Part I business: any aggregated Part I business (Schedule B totals
 * would enter as one row) or any Part I business with a qbiGap.
 */
function scheduleCStructuralGap(form: Read, info: Info): Unsupported | "waiting" | undefined {
  const businesses = partIBusinesses(form, info);
  if (!businesses) return "waiting";
  if (businesses.some((business) => isAggregated(info, business))) {
    return unsupported(AGGREGATION_GAP);
  }
  const gap = qbiGapOf(businesses);
  return gap ? unsupported(gap) : undefined;
}

/* Line 4 (total income) shares the structural guards and Form 461 hold, without line 2's carryforward gaps. */
function withScheduleCHold<T>(
  form: Read,
  info: Info,
  line: () => T | Unsupported | undefined,
): T | Unsupported | undefined {
  const structural = scheduleCStructuralGap(form, info);
  if (structural !== undefined) return structural === "waiting" ? undefined : structural;
  const hold = excessBusinessLossHold(form, info, info.qbiBusinesses);
  if (hold !== undefined) return hold === "waiting" ? undefined : hold;
  return line();
}

/*
 * Line 2 (carryforward.ts): the stated carryforward and the K-1s' carried
 * qualified losses; blank when there is none. It waits with the rows of
 * column (a), so a K-1 that waits does not leave out its part.
 */
function line2(form: Read, info: Info): number | Unsupported | undefined {
  return withCarryforward(form, info, () => {
    if (!columnA(form, info)) return undefined;
    const nol = nolExcessBusinessLossPart(form, info);
    if (typeof nol !== "number") return nol;
    return carryforwardFromPriorYears(info.priorYearQbiLossCarryforward, [
      ...carriedQbiLosses(form, info),
      nol,
    ]);
  });
}

/*
 * The QBI part of an excess business loss that Schedule 1 line 8a deducts
 * (qbi/nolExcessBusinessLoss.ts): 0 with none; line 8a's gap, or blank while
 * it waits.
 */
function nolExcessBusinessLossPart(form: Read, info: Info): number | Unsupported | undefined {
  if (!hasExcessBusinessLossQbi(info.nolCarryovers)) return 0;
  const line8a = valueOrGap(form, "schedule-1.0.line.8a");
  if (isUnsupported(line8a)) return line8a;
  return typeof line8a === "number"
    ? deductedExcessBusinessLossQbi(line8a, info.nolCarryovers ?? [])
    : undefined;
}

/* Lines 2, 3, 5 and 6 and columns (b) and (c) add line 2: its gap and the Form 461 hold are theirs. */
function withCarryforward<T>(
  form: Read,
  info: Info,
  line: () => T | Unsupported | undefined,
): T | Unsupported | undefined {
  const structural = scheduleCStructuralGap(form, info);
  if (structural !== undefined) return structural === "waiting" ? undefined : structural;
  const cfGap = carryforwardGap(form, info);
  if (cfGap) return cfGap;
  const hold = excessBusinessLossHold(form, info, info.qbiBusinesses);
  if (hold !== undefined) return hold === "waiting" ? undefined : hold;
  return line();
}

// Line 3: the negative rows of column (a), and line 2 (blank adds nothing).
function line3(form: Read, info: Info): number | Unsupported | undefined {
  return withCarryforward(form, info, () => {
    const amounts = columnA(form, info);
    return amounts && totalLosses(amounts, num(form["0.line.2_prior_year_carryforward"]));
  });
}

// Line 4: the positive rows of column (a).
function line4(form: Read, info: Info): number | Unsupported | undefined {
  return withScheduleCHold(form, info, () => {
    const amounts = columnA(form, info);
    return amounts && totalIncome(amounts);
  });
}

// Column (b): line 5 apportioned among the trades with QBI (lines.ts nettingShare).
function lossNettingForIndex(
  form: Read,
  info: Info,
  index: number,
  totals?: { totalInc: number; line5Val: number },
): number | Unsupported | undefined {
  return withCarryforward(form, info, () => {
    const amounts = columnA(form, info);
    if (!amounts || index >= amounts.length) return undefined;
    const totalInc = totals?.totalInc ?? totalIncome(amounts);
    const line5Val =
      totals?.line5Val ??
      (() => {
        const nol = nolExcessBusinessLossPart(form, info);
        if (typeof nol !== "number") return undefined;
        const priorCf = carryforwardFromPriorYears(info.priorYearQbiLossCarryforward, [
          ...carriedQbiLosses(form, info),
          nol,
        ]);
        return lossesNetted(totalLosses(amounts, priorCf), totalInc);
      })();
    if (line5Val === undefined) return undefined;
    return nettingShare(amounts, totalInc, line5Val, index);
  });
}

function lossNetting(form: Read, info: Info, row: Row): number | Unsupported | undefined {
  const index = globalRowIndex(info, row);
  const totals = isPrimaryCopy(info)
    ? (() => {
        const totalInc = num(form["0.line.4_total_income"]);
        const line5Val = num(form["0.line.5_losses_netted"]);
        return totalInc !== undefined && line5Val !== undefined
          ? { totalInc, line5Val }
          : undefined;
      })()
    : undefined;
  if (isPrimaryCopy(info) && !totals) {
    return withCarryforward(form, info, () => undefined);
  }
  return lossNettingForIndex(form, info, index, totals);
}

// Column (c): (a) less the reduction in (b); zero or less enters -0-.
function adjustedQbiIn(form: Read, info: Info, row: Row): number | Unsupported | undefined {
  return withCarryforward(form, info, () => {
    const qbi = rowAt(form, row);
    return qbi === undefined
      ? undefined
      : adjustedQbi(qbi, num(form[`0.line.1_col_b_loss_netting_${row}`]));
  });
}

/*
 * Column (c) adjusted QBI for any Part I business index across Schedule C copies,
 * as Form 8995-A line 2 reads it. Copy 0 indices (0–2) read the evaluated
 * Schedule C fields; indices 3+ compute directly from the settled Schedule C
 * totals (lines 4 and 5) and columnA.
 */
export function adjustedQbiForBusinessIndex(
  form: Read,
  info: Info,
  index: number,
): number | Unsupported | undefined {
  if (index < ROWS.length) {
    const schedule = `form-8995-a-schedule-c.0.line.1_col_c_adjusted_qbi_${ROWS[index]}`;
    const adjusted = valueOrGap(form, schedule);
    if (isUnsupported(adjusted)) return adjusted;
    return carryforwardGap(form, info) ?? num(adjusted);
  }
  const line4Val = valueOrGap(form, "form-8995-a-schedule-c.0.line.4_total_income");
  if (isUnsupported(line4Val)) return line4Val;
  const line5Val = valueOrGap(form, "form-8995-a-schedule-c.0.line.5_losses_netted");
  if (isUnsupported(line5Val)) return line5Val;
  const totalInc = num(line4Val);
  const netted = num(line5Val);
  if (totalInc === undefined || netted === undefined) return undefined;
  return withCarryforward(form, info, () => {
    const amounts = columnA(form, info);
    if (!amounts || index >= amounts.length) return undefined;
    const share = nettingShare(amounts, totalInc, netted, index);
    return adjustedQbi(amounts[index], share);
  });
}

function rowName(form: Read, info: Info, row: Row): string | undefined {
  return partIBusinesses(form, info)?.[globalRowIndex(info, row)]?.name;
}

// Each row's column (a) stands alone; lines 3 and 4 wait for every row.
function qbiIn(form: Read, info: Info, row: Row): number | Unsupported | undefined {
  const business = partIBusinesses(form, info)?.[globalRowIndex(info, row)];
  if (!business) return undefined;
  if (business.qbiGap) return unsupported(business.qbiGap);
  if (isAggregated(info, business)) return unsupported(AGGREGATION_GAP);
  // MANUAL EDIT: an excess business loss (Form 461) holds the rows (qbi/excessBusinessLoss.ts).
  const hold = excessBusinessLossHold(form, info, info.qbiBusinesses);
  if (hold !== undefined) return hold === "waiting" ? undefined : hold;
  return qbiBeforeNetting(form, info, business);
}

// Lines 3, 5 and 6 print in parentheses: positive amounts here.
function line5(form: Read, info: Info): number | Unsupported | undefined {
  return withCarryforward(form, info, () => {
    const total = num(form["0.line.3_total_losses"]);
    const income = num(form["0.line.4_total_income"]);
    return total === undefined || income === undefined ? undefined : lossesNetted(total, income);
  });
}

function line6(form: Read, info: Info): number | Unsupported | undefined {
  return withCarryforward(form, info, () => {
    const total = num(form["0.line.3_total_losses"]);
    const netted = num(form["0.line.5_losses_netted"]);
    return total === undefined || netted === undefined
      ? undefined
      : netLossCarryforward(total, netted);
  });
}

export function register(): void {
  defineForm<Form8995AScheduleC, Info>("form-8995-a-schedule-c", {
    bindings: {
      "0.header.name": (_, info) => namesOnReturn(info),
      "0.header.taxpayer_id": (_, info) => info.taxpayerSSN,
      // MANUAL EDIT: one row per Form 8995-A Part I business, in its column order.
      "0.line.1_name_a": (form, info) => rowName(form, info, "a"),
      "0.line.1_col_a_qbi_a": (form, info) => qbiIn(form, info, "a"),
      "0.line.1_col_b_loss_netting_a": (form, info) => lossNetting(form, info, "a"),
      "0.line.1_col_c_adjusted_qbi_a": (form, info) => adjustedQbiIn(form, info, "a"),
      "0.line.1_name_b": (form, info) => rowName(form, info, "b"),
      "0.line.1_col_a_qbi_b": (form, info) => qbiIn(form, info, "b"),
      "0.line.1_col_b_loss_netting_b": (form, info) => lossNetting(form, info, "b"),
      "0.line.1_col_c_adjusted_qbi_b": (form, info) => adjustedQbiIn(form, info, "b"),
      "0.line.1_name_c": (form, info) => rowName(form, info, "c"),
      "0.line.1_col_a_qbi_c": (form, info) => qbiIn(form, info, "c"),
      "0.line.1_col_b_loss_netting_c": (form, info) => lossNetting(form, info, "c"),
      "0.line.1_col_c_adjusted_qbi_c": (form, info) => adjustedQbiIn(form, info, "c"),
      "0.line.2_prior_year_carryforward": (form, info) =>
        isPrimaryCopy(info) ? line2(form, info) : undefined,
      "0.line.3_total_losses": (form, info) =>
        isPrimaryCopy(info) ? line3(form, info) : undefined,
      "0.line.4_total_income": (form, info) =>
        isPrimaryCopy(info) ? line4(form, info) : undefined,
      "0.line.5_losses_netted": (form, info) =>
        isPrimaryCopy(info) ? line5(form, info) : undefined,
      "0.line.6_net_loss_carryforward": (form, info) =>
        isPrimaryCopy(info) ? line6(form, info) : undefined,
    },
  });
}
