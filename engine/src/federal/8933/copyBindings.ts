/*
 * The bindings of Form 8933 and of each of its schedules: every field reads
 * one cell of the copy being printed (cells.ts). The header prints the
 * return's names and SSN, unless the copy holds its own header: a received
 * Schedule E is the electing taxpayer's schedule, attached as the copy it
 * gave the claimant (irs-8933-inst-2025::sec::section-45q-f-3-b-election::b05).
 */

import type { FormatterFn } from "../../defineForm.js";
import type { BaseFilingInfo } from "../../filingInfo.js";
import { SSN } from "../../values.js";
import { namesOnReturn } from "../returnNames.js";
import type { CellValue, FormCopy } from "./cells.js";

export const HEADER_NAME = "0.header.taxpayer_name";
export const HEADER_ID = "0.header.identifying_number";

type Rule<Info> = (form: unknown, info: Info) => CellValue | SSN;

/* Every catalog field of a form, read from the copy `copyOf` picks. */
export function copyBindings<Info extends BaseFilingInfo>(
  fields: ReadonlyArray<{ fieldId: string }>,
  formId: string,
  copyOf: (info: Info) => FormCopy | undefined,
): Record<string, Rule<Info>> {
  const prefix = `${formId}.`;
  const bindings: Record<string, Rule<Info>> = {
    [HEADER_NAME]: (_, info) => copyOf(info)?.cells[HEADER_NAME] ?? namesOnReturn(info),
    [HEADER_ID]: (_, info) => copyOf(info)?.cells[HEADER_ID] ?? info.taxpayerSSN,
  };
  for (const { fieldId } of fields) {
    const shortKey = fieldId.slice(prefix.length);
    if (shortKey === HEADER_NAME || shortKey === HEADER_ID) continue;
    bindings[shortKey] = (_, info) => copyOf(info)?.cells[shortKey];
  }
  return bindings;
}

/* The header's identifying number: the return's SSN (nine digits) gets its dashes; a copy's own TIN prints as given. */
const SSN_DIGITS = 9;
export const identifyingNumber: FormatterFn<unknown> = (value) => {
  const text = String(value);
  return text.length === SSN_DIGITS && !text.includes("-") ? SSN.format(text as SSN) : text;
};

/* The copy at the index the registry renders (federal/index.ts), the first by default. */
export const copyAt = (copies: FormCopy[] | undefined, index: number | undefined) =>
  copies?.[index ?? 0];
