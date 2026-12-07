/*
 * Schedule P (540) Part III, Section C: the credits that may reduce the
 * alternative minimum tax. Line 23 is "Code: 180 Solar energy credit
 * carryover from Section B2, column (d)" and line 24 "Code: 181 Commercial
 * solar energy credit carryover from Section B2, column (d)" (the form): the
 * part of the FTB 3540 carryover (3540/repealedCredits.ts) that Section B2
 * leaves. "Line 23 and Line 24 – If you have any of the credits listed in this
 * section, complete column (a) through column (d) for each credit in the order
 * listed" (ca-540-sched-p-inst-2025::sec::section-c-instructions::b01).
 * Column (b) is the smaller of column (a) and the previous line's column (c):
 * line 22 (the AMT) for line 23, then line 23 when it is completed
 * (ca-540-sched-p-inst-2025::sec::column-a-through-column-d-instructions::b01;
 * 3804-cr/lines.ts, scheduleCreditRow). Line 25 takes the last balance
 * (bindings.ts).
 *
 * A credit with nothing left after Section B2, or no such credit on FTB 3540,
 * leaves the line blank: there is no credit to take on it.
 */

import type { BindingFn, FormAccessor } from "../../../defineForm.js";
import { unsupported, type Unsupported } from "../../../types.js";
import { claimsRepealedCredits } from "../3540/creditUsed.js";
import { scheduleCreditRow, type CreditRow } from "../3804-cr/lines.js";
import { isGap, lastBalance } from "./gaps.js";
import { sectionB2Rows, type SectionB2Info } from "./sectionB2.js";
import type { ScheduleP } from "./types.js";

type Bindings = Partial<{ [K in keyof ScheduleP]: BindingFn<ScheduleP, SectionB2Info, K> }>;
type Form = FormAccessor<ScheduleP>;

const SOLAR_ENERGY_CODE = "180";
const COMMERCIAL_SOLAR_ENERGY_CODE = "181";

const LINE_22 = "3.part3.22_alternative_minimum_tax_col_c";

/* A Form 540NR return: Schedule P (540NR) takes its Section C from FTB 3540, which files with Form 540 only. */
const NONRESIDENT_RETURN = unsupported(
  "Section C takes the solar energy credit carryovers left after Section B2 from FTB 3540, which the engine figures for Form 540 only.",
);

/* Column (d) of the Section B2 line with this code: null with no such credit. */
function carryoverAfterSectionB2(
  form: Form,
  info: SectionB2Info,
  code: string,
): number | null | Unsupported | undefined {
  const onFtb3540 =
    claimsRepealedCredits(info) &&
    (info.repealedCredits ?? []).some((credit) => credit.code === code);
  if (!onFtb3540) return null;
  if (info.mustFile?.["form-540nr"]?.value === true) return NONRESIDENT_RETURN;
  const rows = sectionB2Rows(form, info);
  if (rows === undefined || isGap(rows)) return rows;
  const row = rows.find((each) => each.credit.code === code);
  return row === undefined ? null : row.row.carryover;
}

/* Line 23's row, or undefined/null/gap as its carryover is. */
function line23Row(form: Form, info: SectionB2Info): CreditRow | null | Unsupported | undefined {
  const carryover = carryoverAfterSectionB2(form, info, SOLAR_ENERGY_CODE);
  if (carryover === null || carryover === undefined || isGap(carryover)) return carryover;
  if (carryover <= 0) return null;
  const amt = lastBalance(form, [LINE_22]);
  if (amt === undefined || isGap(amt)) return amt;
  return scheduleCreditRow(carryover, amt);
}

/* Line 24's row: the balance before it is line 23 column (c) when line 23 is completed, else line 22. */
function line24Row(form: Form, info: SectionB2Info): CreditRow | null | Unsupported | undefined {
  const carryover = carryoverAfterSectionB2(form, info, COMMERCIAL_SOLAR_ENERGY_CODE);
  if (carryover === null || carryover === undefined || isGap(carryover)) return carryover;
  if (carryover <= 0) return null;
  const line23 = line23Row(form, info);
  if (line23 === undefined || isGap(line23)) return line23;
  // A gap on line 22 (the AMT) is this row's gap (law audit schedule-p-F6).
  const before = line23 === null ? lastBalance(form, [LINE_22]) : line23.balance;
  if (before === undefined || isGap(before)) return before;
  return scheduleCreditRow(carryover, before);
}

type RowOf = (form: Form, info: SectionB2Info) => CreditRow | null | Unsupported | undefined;

const column =
  (rowOf: RowOf, pick: (row: CreditRow) => number) =>
  (form: Form, info: SectionB2Info): number | Unsupported | undefined => {
    const row = rowOf(form, info);
    if (row === null || row === undefined) return undefined;
    return isGap(row) ? row : pick(row);
  };

export const sectionCBindings: Bindings = {
  "3.part3.23_solar_energy_carryover_credit_amount_col_a": column(
    line23Row,
    (row) => row.available,
  ),
  "3.part3.23_solar_energy_carryover_credit_used_col_b": column(line23Row, (row) => row.used),
  "3.part3.23_solar_energy_carryover_tax_balance_col_c": column(line23Row, (row) => row.balance),
  "3.part3.23_solar_energy_carryover_credit_carryover_col_d": column(
    line23Row,
    (row) => row.carryover,
  ),
  "3.part3.24_commercial_solar_carryover_credit_amount_col_a": column(
    line24Row,
    (row) => row.available,
  ),
  "3.part3.24_commercial_solar_carryover_credit_used_col_b": column(line24Row, (row) => row.used),
  "3.part3.24_commercial_solar_carryover_tax_balance_col_c": column(
    line24Row,
    (row) => row.balance,
  ),
  "3.part3.24_commercial_solar_carryover_credit_carryover_col_d": column(
    line24Row,
    (row) => row.carryover,
  ),
};
