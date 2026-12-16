/*
 * MANUAL EDIT: written by hand. Every field reads one cell of the copy being
 * printed (copies.ts): the header prints on each copy; the rest is the
 * facility's Part I and the rows and totals of Parts II to V. A field the copy
 * does not fill is blank: a part the facility does not complete (plan.ts), a
 * line that waits for an answer (the resolver lists the facility fact), a row
 * past the last one stated.
 */

import { defineForm } from "../../defineForm.js";
import { formatDollars, roundToPlaces } from "../../money.js";
import { SSN } from "../../values.js";
import type { CellValue } from "../3468/cells.js";
import { namesOnReturn } from "../returnNames.js";
import catalogJson from "./catalog.json";
import type { Form7220Copy } from "./copies.js";
import type { Form7220FilingInfo } from "./filingInfo.js";
import type { Form7220 } from "./types.js";

const FORM_PREFIX = "form-7220.";
const HEADER = "header";
/* Hours print as stated: a part of an hour keeps two places ("12.5"). */
const HOUR_PLACES = 2;

type Rule = (form: unknown, info: Form7220FilingInfo) => CellValue;

const copyOf = (info: Form7220FilingInfo): Form7220Copy | undefined =>
  info.form7220Copies?.[info.form7220CopyIndex ?? 0];

/* Every catalog field, read from the copy being printed. */
export function form7220Bindings(): Record<string, Rule> {
  const bindings: Record<string, Rule> = {
    "0.header.taxpayer_name": (_, info) => (copyOf(info) ? namesOnReturn(info) : undefined),
    "0.header.identifying_number": (_, info) => (copyOf(info) ? info.taxpayerSSN : undefined),
  };
  for (const { fieldId } of catalogJson.fields) {
    const shortKey = fieldId.slice(FORM_PREFIX.length);
    if (shortKey.split(".")[1] === HEADER) continue;
    bindings[shortKey] = (_, info) => copyOf(info)?.cells[shortKey];
  }
  return bindings;
}

/* A count or a number of hours: whole numbers as the dollar columns print them, a part of an hour as stated. */
const countText = (value: unknown) => {
  if (typeof value !== "number") return "";
  return Number.isInteger(value) ? formatDollars(value) : String(roundToPlaces(value, HOUR_PLACES));
};

const COUNT_FIELDS = catalogJson.fields
  .filter((field) => field.valueTypeRich === "count")
  .map((field) => field.fieldId.slice(FORM_PREFIX.length));

export function register(): void {
  defineForm<Form7220, Form7220FilingInfo>("form-7220", {
    bindings: form7220Bindings() as never,
    formatters: {
      // The SSN widget keeps the dashes.
      "0.header.identifying_number": (value) =>
        SSN.format(value as Parameters<typeof SSN.format>[0]),
      ...Object.fromEntries(COUNT_FIELDS.map((field) => [field, countText])),
    },
  });
}
