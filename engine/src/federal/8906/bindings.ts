/*
 * Form 8906, Distilled Spirits Credit, for an individual: lines 1 and 3 from
 * the distilled spirits facts of the taxpayer's own businesses (figures.ts),
 * line 4 from the K-1s, line 5 to Form 3800 Part III line 1n (form3800.ts).
 * Line 2 is printed on the form (0.29717) and has no field.
 */

import { defineForm } from "../../defineForm.js";
import { formatDollars, roundToPlaces, wholePart } from "../../money.js";
import { unsupported, type Unsupported } from "../../types.js";
import { SSN } from "../../values.js";
import { namesOnReturn } from "../returnNames.js";
import type { Form8906Figures, Form8906FilingInfo } from "./filingInfo.js";
import { CASE_DECIMAL_PLACES, line5Of } from "./lines.js";
import type { Form8906 } from "./types.js";

type Value = number | Unsupported | undefined;

const isGap = (value: Value): value is Unsupported => typeof value === "object";

/*
 * Lines 1 and 3: the taxpayer's own spirits. Blank with none (only line 4),
 * and while a fact is malformed; the gap when the facts cannot be figured.
 */
function ownLine(info: Form8906FilingInfo, line: "line1" | "line3"): Value {
  const figures = info.form8906;
  if (figures === undefined || !figures.ownCredit) return undefined;
  if (figures.gap !== undefined) return unsupported(figures.gap);
  return figures[line];
}

/* Line 4: the K-1 credits, or the gap of a K-1 with no amount; blank with none. */
function line4Of(figures: Form8906Figures | undefined): Value {
  const k1 = figures?.k1Credits;
  if (k1 === undefined) return undefined;
  return "gap" in k1 ? unsupported(k1.gap) : k1.amount;
}

/* Line 5: "Add lines 3 and 4"; blank while both are blank or line 3 waits. */
function line5Value(info: Form8906FilingInfo): Value {
  const line3 = ownLine(info, "line3");
  const line4 = line4Of(info.form8906);
  if (isGap(line3)) return line3;
  if (isGap(line4)) return line4;
  if (line3 === undefined && line4 === undefined) return undefined;
  if (info.form8906?.ownCredit && line3 === undefined) return undefined;
  return line5Of(line3, line4);
}

/*
 * Line 1 prints its cases with their decimals ("9.375"): the default numeric
 * format rounds to whole dollars. The whole part keeps its thousands commas.
 */
function printedCases(value: number): string {
  const whole = wholePart(value);
  const fraction = roundToPlaces(value - whole, CASE_DECIMAL_PLACES);
  if (fraction === 0) return formatDollars(whole);
  return `${formatDollars(whole)}${String(fraction).slice(1)}`;
}

export function register(): void {
  defineForm<Form8906, Form8906FilingInfo>("form-8906", {
    bindings: {
      "0.header.taxpayer_name": (_, info) => namesOnReturn(info),
      // A joint return shows the SSN listed first on Form 1040, the taxpayer's.
      "0.header.identifying_number": (_, info) => info.taxpayerSSN,
      "0.line.1_total_cases_distilled_spirits": (_, info) => ownLine(info, "line1"),
      "0.line.3_cases_times_cost": (_, info) => ownLine(info, "line3"),
      "0.line.4_credit_from_partnerships_s_corps": (_, info) => line4Of(info.form8906),
      "0.line.5_distilled_spirits_credit": (_, info) => line5Value(info),
    },

    formatters: {
      // The SSN widget keeps the dashes.
      "0.header.identifying_number": (value) =>
        SSN.format(value as Parameters<typeof SSN.format>[0]),
      "0.line.1_total_cases_distilled_spirits": (value) => printedCases(value as number),
    },
  });
}
