/* Drafted by the write-binding-rules skill. Mark hand edits with // MANUAL EDIT:. */

import { defineForm, type FormSpec } from "../../defineForm.js";
import { roundDollars } from "../../money.js";
import { unsupported, type Unsupported } from "../../types.js";
import { excessBusinessLossHold, qbiOf } from "../qbi/excessBusinessLoss.js";
import type { QbiBusiness } from "../qbi/filingInfo.js";
import { businessTin } from "../qbi/lines.js";
import { namesOnReturn } from "../returnNames.js";
import type { Form8995AScheduleBFilingInfo } from "./filingInfo.js";
import {
  aggregationMembers,
  aggregationProblem,
  columnTotal,
  line1Text,
  ROW_WIDTH,
  SCHEDULE_B_ROWS,
  TEXT_ROWS,
  wrapIntoRows,
  type ScheduleBRow,
} from "./lines.js";
import type { Form8995AScheduleB } from "./types.js";

type Info = Form8995AScheduleBFilingInfo;
type Read = Record<string, unknown>;
type Value = number | string | Unsupported | undefined;
type Binding = (form: Read, info: Info) => Value;
type Bindings = FormSpec<Form8995AScheduleB, Info>["bindings"];

/* "If you have more than one aggregated group, complete and attach as many Schedules B as needed" (the form's header). */
const SECOND_AGGREGATION =
  "The return states more than one aggregation; each needs its own Schedule B (Form 8995-A), and the engine fills one copy of a form.";

const num = (value: unknown) => (typeof value === "number" ? value : undefined);

// Every field: one aggregation fills the schedule; two or more are a gap.
const forTheAggregation =
  (binding: Binding): Binding =>
  (form, info) =>
    (info.qbiAggregations?.length ?? 0) > 1 ? unsupported(SECOND_AGGREGATION) : binding(form, info);

const theAggregation = (info: Info) => info.qbiAggregations?.[0]?.value;

const membersOf = (info: Info) => {
  const aggregation = theAggregation(info);
  return aggregation ? aggregationMembers(aggregation, info.qbiBusinesses) : [];
};

/* Lines 1, 3 and 4: blank while waiting, a gap when the aggregation breaks a requirement. */
function rowValue(info: Info, value: () => Value): Value {
  const aggregation = theAggregation(info);
  if (!aggregation) return undefined;
  const problem = aggregationProblem(aggregation, membersOf(info));
  if (problem === "waiting") return undefined;
  return problem ? unsupported(problem) : value();
}

const memberAt = (info: Info, row: ScheduleBRow): QbiBusiness | undefined =>
  membersOf(info)[SCHEDULE_B_ROWS.indexOf(row)];

/* Line 3(c): "Enter your QBI for each separate trade or business" (line-3-c::b01), whole dollars, as Form 8995-A figures it. */
function qbiOfMember(form: Read, info: Info, member: QbiBusiness): Value {
  if (member.qbiGap) return unsupported(member.qbiGap);
  const hold = excessBusinessLossHold(form, info, info.qbiBusinesses);
  if (hold !== undefined) return hold === "waiting" ? undefined : hold;
  const qbi = qbiOf(form, info, member);
  return qbi === undefined ? undefined : roundDollars(qbi);
}

const whole = (amount: number | undefined) =>
  amount === undefined ? undefined : roundDollars(amount);

function rowBindings(row: ScheduleBRow): Record<string, Binding> {
  const member = (info: Info) => memberAt(info, row);
  return {
    [`0.line.3_col_a_name_${row}`]: (_, info) => rowValue(info, () => member(info)?.name),
    [`0.line.3_col_b_taxpayer_id_${row}`]: (_, info) =>
      rowValue(info, () => {
        const business = member(info);
        return business && businessTin(info, business);
      }),
    [`0.line.3_col_c_qbi_${row}`]: (form, info) =>
      rowValue(info, () => {
        const business = member(info);
        return business && qbiOfMember(form, info, business);
      }),
    [`0.line.3_col_d_w2_wages_${row}`]: (_, info) =>
      rowValue(info, () => member(info) && whole(member(info)?.w2WagesPaid)),
    [`0.line.3_col_e_ubia_${row}`]: (_, info) =>
      rowValue(info, () => member(info) && whole(member(info)?.qualifiedPropertyUbia)),
  };
}

/* Line 4: the totals of columns (c), (d) and (e), for Schedule C or Form 8995-A Part II (line-4::b01). */
function total(column: "c_qbi" | "d_w2_wages" | "e_ubia"): Binding {
  return (form, info) =>
    rowValue(info, () =>
      columnTotal(
        membersOf(info).map((_, index) =>
          num(form[`0.line.3_col_${column}_${SCHEDULE_B_ROWS[index]}`]),
        ),
      ),
    );
}

// Lines 1 and 2 print in three rows each. Line 1 is gated through rowValue so invalid aggregations return unsupported and waiting ones stay blank.
function textRow(text: (info: Info) => string | undefined, index: number): Binding {
  return (_, info) => {
    const value = text(info);
    return value === undefined ? undefined : wrapIntoRows(value, ROW_WIDTH, TEXT_ROWS)[index];
  };
}

function line1Row(index: number): Binding {
  return (form, info) => rowValue(info, () => textRow(line1, index)(form, info));
}

const line1 = (info: Info) => {
  const aggregation = theAggregation(info);
  return aggregation && line1Text(aggregation);
};

/* Line 2: "If 'No,' skip line 2" (the form face); with a change, the explanation. */
const line2 = (info: Info) => {
  const aggregation = theAggregation(info);
  return aggregation?.changedFromPriorYear ? aggregation.changeExplanation : undefined;
};

function allBindings(): Record<string, Binding> {
  return {
    "0.header.name": (_, info) => namesOnReturn(info),
    "0.header.taxpayer_id": (_, info) => info.taxpayerSSN,
    // MANUAL EDIT: "Number the first aggregation '1'" (the form's header).
    "0.header.aggregation_number": (_, info) => (theAggregation(info) ? 1 : undefined),
    ...Object.fromEntries(
      [0, 1, 2].flatMap((index) => [
        [`0.line.1_aggregation_description_${index + 1}`, line1Row(index)],
        [`0.line.2_aggregation_change_explanation_${index + 1}`, textRow(line2, index)],
      ]),
    ),
    ...rowBindings("a"),
    ...rowBindings("b"),
    ...rowBindings("c"),
    "0.line.4_total_qbi_col_c": total("c_qbi"),
    "0.line.4_total_w2_wages_col_d": total("d_w2_wages"),
    "0.line.4_total_ubia_col_e": total("e_ubia"),
  };
}

export function register(): void {
  const bindings = Object.fromEntries(
    Object.entries(allBindings()).map(([field, binding]) => [field, forTheAggregation(binding)]),
  ) as Bindings;
  defineForm<Form8995AScheduleB, Info>("form-8995-a-schedule-b", { bindings });
}
