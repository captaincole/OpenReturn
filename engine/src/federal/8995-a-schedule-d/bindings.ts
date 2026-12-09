/* Drafted by the write-binding-rules skill. Mark hand edits with // MANUAL EDIT:. */

import { defineForm, type FormSpec } from "../../defineForm.js";
import { roundDollars } from "../../money.js";
import { unsupported } from "../../types.js";
import { aboveThreshold } from "../8995-a/lines.js";
import { businessTin } from "../qbi/lines.js";
import { namesOnReturn } from "../returnNames.js";
import type { Form8995AScheduleDFilingInfo } from "./filingInfo.js";
import {
  partIColumnOf,
  patronReduction,
  SCHEDULE_D_COLUMNS,
  scheduleDBusinesses,
  type ScheduleDColumn,
} from "./lines.js";
import type { Form8995AScheduleD } from "./types.js";

type Info = Form8995AScheduleDFilingInfo;
type Read = Record<string, unknown>;
type Bindings = FormSpec<Form8995AScheduleD, Info>["bindings"];

const num = (value: unknown) => (typeof value === "number" ? value : undefined);

/*
 * A loss allocable to the qualified payments makes line 3, and so line 6, below 0:
 * a "reduction" that would raise Form 8995-A line 15. Neither the instructions
 * (line-14::b01) nor 26 U.S.C. 199A(b)(7) (usc-26-2025::sec::s199a::b-7) say
 * whether it can be negative (QUESTIONS.md).
 */
const NEGATIVE_REDUCTION =
  "The QBI allocable to the qualified payments is a loss, so line 6 would be below 0 and raise Form 8995-A line 15; the instructions do not say whether a patron reduction can be negative.";

const columnBusiness = (form: Read, info: Info, column: ScheduleDColumn) =>
  scheduleDBusinesses(form, info)?.[SCHEDULE_D_COLUMNS.indexOf(column)];

const stated = (amount: number | undefined) =>
  amount === undefined ? undefined : roundDollars(amount);

/*
 * Line 4: "Enter the portion of W-2 wages from Form 8995-A, line 4, that are
 * allocable to the qualified payments" (irs-8995a-inst-2025::sec::line-4-2::b01).
 * Zero when Form 8995-A line 2 is zero or less (::line-4-3::b01), and capped at
 * Form 8995-A line 4 when numeric (waiting for line 4 when w2WagesPaid is stated
 * or above the threshold so uncapped wages never commit early).
 */
function line4(form: Read, info: Info, column: ScheduleDColumn): number | undefined {
  const business = columnBusiness(form, info, column);
  const wages = stated(business?.w2WagesAllocableToQualifiedPayments);
  if (!business || wages === undefined) return undefined;
  const partICol = partIColumnOf(form, info, business);
  if (!partICol) return undefined;
  const form8995ALine2 = num(form[`form-8995-a.0.line.2_${partICol}`]);
  if (form8995ALine2 === undefined) return undefined;
  if (form8995ALine2 <= 0) return 0;
  const form8995ALine4 = num(form[`form-8995-a.0.line.4_${partICol}`]);
  if (form8995ALine4 !== undefined) return Math.min(wages, form8995ALine4);
  if (business.w2WagesPaid !== undefined || aboveThreshold(form, info) !== false) return undefined;
  return wages;
}

/* Lines 3, 5 and 6 from the column's lines 2 and 4. */
function reductionOf(form: Read, column: ScheduleDColumn) {
  const line2 = num(form[`0.line.2_qbi_qualified_payments_${column}`]);
  const line4 = num(form[`0.line.4_w2_wages_qualified_payments_${column}`]);
  return line2 === undefined || line4 === undefined ? undefined : patronReduction(line2, line4);
}

function columnBindings(column: ScheduleDColumn): Bindings {
  const bindings = {
    // Line 1a: the trade or business; 1b: its EIN, else the owner's SSN (as Form 8995-A line 1(d)).
    [`0.line.1a_trade_name_${column}`]: (form: Read, info: Info) =>
      columnBusiness(form, info, column)?.name,
    [`0.line.1b_taxpayer_id_${column}`]: (form: Read, info: Info) => {
      const business = columnBusiness(form, info, column);
      return business && businessTin(info, business);
    },
    // Line 2: the QBI allocable to the qualified payments, the farmer's allocation (line-2-2::b01).
    [`0.line.2_qbi_qualified_payments_${column}`]: (form: Read, info: Info) =>
      stated(columnBusiness(form, info, column)?.qbiAllocableToQualifiedPayments),
    [`0.line.3_qbi_times_9_percent_${column}`]: (form: Read) => reductionOf(form, column)?.line3,
    // Line 4: the W-2 wages allocable to the qualified payments, bounded by Form 8995-A lines 2 and 4 (line-4-2::b01).
    [`0.line.4_w2_wages_qualified_payments_${column}`]: (form: Read, info: Info) =>
      line4(form, info, column),
    [`0.line.5_wages_times_50_percent_${column}`]: (form: Read) => reductionOf(form, column)?.line5,
    // Line 6 goes to Form 8995-A line 14 for the same business (8995-a/schedules.ts).
    [`0.line.6_patron_reduction_${column}`]: (form: Read) => {
      const line6 = reductionOf(form, column)?.line6;
      return line6 !== undefined && line6 < 0 ? unsupported(NEGATIVE_REDUCTION) : line6;
    },
  };
  return bindings as Bindings;
}

export function register(): void {
  defineForm<Form8995AScheduleD, Info>("form-8995-a-schedule-d", {
    bindings: {
      "0.header.name": (_, info) => namesOnReturn(info),
      "0.header.taxpayer_id": (_, info) => info.taxpayerSSN,
      ...columnBindings("a"),
      ...columnBindings("b"),
      ...columnBindings("c"),
    },
  });
}
