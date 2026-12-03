/* Drafted by the write-binding-rules skill. Mark hand edits with // MANUAL EDIT:. */

import { defineForm, type BindingFn } from "../../defineForm.js";
import { SSN } from "../../values.js";
import { linesOfCopy, personOfCopy } from "./copies.js";
import type { ScheduleSEFilingInfo } from "./filingInfo.js";
import type { ScheduleSELines } from "./printedLines.js";
import type { ScheduleSE } from "./types.js";

type Bindings = Partial<{
  [K in keyof ScheduleSE]: BindingFn<ScheduleSE, ScheduleSEFilingInfo, K>;
}>;

/*
 * MANUAL EDIT: every line is the copy's person's (printedLines.ts, figured by
 * the resolver). The lines and the rules for each are in printedLines.ts and
 * taxLines.ts; the copies are one for each spouse who files (copies.ts).
 */
const LINES: ReadonlyArray<keyof ScheduleSELines> = [
  "0.line.a_form_4361_exempt",
  "0.line.1a",
  "0.line.1b",
  "0.line.2",
  "0.line.3",
  "0.line.4a",
  "0.line.4b",
  "0.line.4c",
  "0.line.5a",
  "0.line.5b",
  "0.line.6",
  "0.line.8a",
  "0.line.8b",
  "0.line.8c",
  "0.line.8d",
  "0.line.9",
  "0.line.10",
  "0.line.11",
  "0.line.12",
  "0.line.13",
  "1.line.15",
  "1.line.16",
  "1.line.17",
];

function lineBindings(): Bindings {
  return Object.fromEntries(
    LINES.map((field) => [
      field,
      (_: unknown, info: ScheduleSEFilingInfo) => linesOfCopy(info)[field],
    ]),
  ) as Bindings;
}

/*
 * MANUAL EDIT: "Show the name of the spouse with self-employment income on
 * Schedule SE" (irs-1040sse-inst-2025::sec::joint-returns::b01): the copy's
 * person, the taxpayer or the spouse.
 */
function personName(info: ScheduleSEFilingInfo): string | undefined {
  const spouse = personOfCopy(info)?.owner === "spouse";
  const first = spouse ? info.spouseFirstName : info.taxpayerFirstName;
  const last = spouse ? info.spouseLastName : info.taxpayerLastName;
  return first && last ? `${first} ${last}` : undefined;
}

export function register(): void {
  defineForm<ScheduleSE, ScheduleSEFilingInfo>("schedule-se", {
    bindings: {
      "0.header.name": (_, info) => personName(info),
      "0.header.ssn": (_, info) =>
        personOfCopy(info)?.owner === "spouse" ? info.spouseSSN : info.taxpayerSSN,
      ...lineBindings(),
    },
    formatters: {
      // The SSN renders with dashes; this form has no comb widget.
      "0.header.ssn": (value) => SSN.format(value as Parameters<typeof SSN.format>[0]),
    },
  });
}
