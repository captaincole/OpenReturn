/*
 * Form 2120 rules: each copy prints one qualifying relative's form
 * (resolveInfo.ts builds the copies; lines.ts and relativeTests.ts hold the
 * rules). Every field is a name, an SSN, an address or the year.
 */

import { defineForm, type FormSpec } from "../../defineForm.js";
import { unsupported, type Unsupported } from "../../types.js";
import { namesOnReturn } from "../returnNames.js";
import type { Form2120FilingInfo } from "./filingInfo.js";
import type { Form2120Copy, Form2120Row } from "./lines.js";
import type { Form2120 } from "./types.js";

type Value = string | Unsupported | undefined;
type Binding = (form: unknown, info: Form2120FilingInfo) => Value;
/* The rows are built in a loop, so the record's keys are strings. */
type Form2120Bindings = FormSpec<Form2120, Form2120FilingInfo>["bindings"];

/* This copy's relative: the first copy is the first relative's. */
const copyOf = (info: Form2120FilingInfo): Form2120Copy | undefined =>
  info.form2120Copies?.[info.form2120CopyIndex ?? 0];

/* A field of this copy; a copy the engine cannot print is a gap on every field. */
function fromCopy(pick: (copy: Form2120Copy, info: Form2120FilingInfo) => Value): Binding {
  return (_, info) => {
    const copy = copyOf(info);
    if (copy === undefined) return undefined;
    return copy.gap === undefined ? pick(copy, info) : unsupported(copy.gap);
  };
}

/* Row n (1 to 4) of the eligible persons; blank past the last person who paid over 10%. */
const rowEntry = (row: number, pick: (entry: Form2120Row) => string | undefined): Binding =>
  fromCopy((copy) => {
    const entry = copy.rows?.[row - 1];
    return entry === undefined ? undefined : pick(entry);
  });

const rowBindings = (row: 1 | 2 | 3 | 4) => ({
  [`0.line.eligible_person${row}_name`]: rowEntry(row, (entry) => entry.name),
  [`0.line.eligible_person${row}_ssn`]: rowEntry(row, (entry) => entry.ssn),
  [`0.line.eligible_person${row}_address`]: rowEntry(row, (entry) => entry.address),
});

export function register(): void {
  defineForm<Form2120, Form2120FilingInfo>("form-2120", {
    bindings: {
      // "Name(s) shown on return": both names on a joint return.
      "0.header.taxpayer_name": fromCopy((_, info) => namesOnReturn(info)),
      // "Your social security number": the first SSN on the return.
      "0.header.ssn": fromCopy((_, info) => info.taxpayerSSN),
      // "During the calendar year ____" (irs-2120-form-2025::sec::omb-no-1545-0074::b01).
      "0.header.calendar_year": fromCopy((copy) => copy.calendarYear),
      "0.header.qualifying_relative_name": fromCopy((copy) => copy.qualifyingRelativeName),
      // Each other eligible person who paid over 10% of the support (same block).
      ...rowBindings(1),
      ...rowBindings(2),
      ...rowBindings(3),
      ...rowBindings(4),
    } as Form2120Bindings,
  });
}
