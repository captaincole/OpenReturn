/*
 * Part I from the amounts the resolver gathers, before the form is evaluated:
 * lines 1a to 6, for who must file and for the forms that read line 6 first
 * (Form 8959, Form 4563). The bindings print the same arithmetic.
 */

import { roundDollars, sum } from "../../money.js";
import { CRP_FILING_THRESHOLD, MIN_NET_EARNINGS, churchNetEarnings, netEarnings } from "./lines.js";
import {
  anyOptionalMethodApplied,
  optionalNetEarnings,
  type OptionalMethods,
} from "./optionalMethods.js";

export interface PartIAmounts {
  /* Schedule F line 34 of the taxpayer's farms, added; undefined with none. */
  farmProfit: number | undefined;
  /* The CRP payments line 1b would hold, cents kept. */
  crp: number | undefined;
  any: { farm: boolean; nonfarm: boolean };
  /* Schedule C line 31 of the businesses on line 2, added; undefined with none. */
  nonfarmProfit: number | undefined;
  /* The stated church employee income, cents kept. */
  churchEmployeeIncome: number | undefined;
  methods: OptionalMethods;
}

export interface PartILines {
  line1a?: number;
  line1b?: number;
  line2?: number;
  line3?: number;
  line4a?: number;
  line4b?: number;
  line4c?: number;
  line5a?: number;
  line5b?: number;
  line6?: number;
}

/*
 * Lines 1a and 1b, skipped with the farm optional method; line 2, skipped with
 * the nonfarm optional method ("Skip lines 1a and 1b if you use the farm optional
 * method in Part II", "Skip line 2 if you use the nonfarm optional method",
 * irs-1040sse-face-2025::sec::face-part-i::b01).
 */
function regularLines(amounts: PartIAmounts): Pick<PartILines, "line1a" | "line1b" | "line2"> {
  const farmOnLine1a = amounts.any.farm && amounts.methods.farm.kind !== "applied";
  const nonfarmOnLine2 = amounts.any.nonfarm && amounts.methods.nonfarm.kind !== "applied";
  return {
    line1a: farmOnLine1a ? roundDollars(amounts.farmProfit) : undefined,
    line1b: farmOnLine1a && amounts.crp !== undefined ? roundDollars(amounts.crp) : undefined,
    line2: nonfarmOnLine2 ? roundDollars(amounts.nonfarmProfit) : undefined,
  };
}

/*
 * Line 3: lines 1a and 2 less line 1b. Each part skipped for an optional method
 * leaves line 3 at 0 (QUESTIONS.md); with neither self-employment income nor a
 * method, blank ("If your only income subject to SE tax is church employee
 * income, skip lines 1 through 4b", irs-1040sse-inst-2025::sec::instructions-for-part-i::b01).
 */
export function line3Of(
  lines: Pick<PartILines, "line1a" | "line1b" | "line2">,
  methods: OptionalMethods,
): number | undefined {
  if (lines.line1a === undefined && lines.line2 === undefined) {
    return anyOptionalMethodApplied(methods) ? 0 : undefined;
  }
  return sum(lines.line1a, lines.line2) - sum(lines.line1b);
}

/*
 * Line 4c: lines 4a and 4b. "If less than $400, stop ... Exception: If less than
 * $400 and you had church employee income, enter -0- and continue" (the form).
 */
export function line4cOf(
  line4a: number | undefined,
  line4b: number | undefined,
  hasChurchIncome: boolean,
): number | undefined {
  const line4c = line4a === undefined && line4b === undefined ? undefined : sum(line4a, line4b);
  if (!hasChurchIncome) return line4c;
  return line4c === undefined || line4c < MIN_NET_EARNINGS ? 0 : line4c;
}

/* Line 5a: the church employee income in whole dollars; blank with none. */
export function line5aOf(churchEmployeeIncome: number | undefined): number | undefined {
  return churchEmployeeIncome !== undefined && churchEmployeeIncome > 0
    ? roundDollars(churchEmployeeIncome)
    : undefined;
}

/* Lines 1a to 6 from the amounts; a line stays undefined when blank or while its part waits. */
export function partILines(amounts: PartIAmounts): PartILines {
  const regular = regularLines(amounts);
  const line3 = line3Of(regular, amounts.methods);
  const line4a = line3 === undefined ? undefined : netEarnings(line3);
  const line4b = optionalNetEarnings(amounts.methods);
  const line5a = line5aOf(amounts.churchEmployeeIncome);
  const line4c = line4cOf(line4a, line4b, line5a !== undefined);
  const line5b = line5a === undefined ? undefined : churchNetEarnings(line5a);
  const continues = line4c !== undefined && (line4c >= MIN_NET_EARNINGS || line5a !== undefined);
  const line6 = continues ? sum(line4c, line5b) : undefined;
  return { ...regular, line3, line4a, line4b, line4c, line5a, line5b, line6 };
}

/*
 * Who must file, from the self-employment lines
 * (irs-1040sse-inst-2025::sec::who-must-file-schedule-se::b01): line 4c of $400
 * or more, or the CRP rule: lines 1a and 2 of $434 or more with an amount on
 * line 1b (::line-1b::b01). Church employee income of $108.28 or more is the
 * resolver's other test.
 */
export function filesScheduleSE(lines: PartILines): boolean {
  if ((lines.line4c ?? 0) >= MIN_NET_EARNINGS) return true;
  return lines.line1b !== undefined && sum(lines.line1a, lines.line2) >= CRP_FILING_THRESHOLD;
}
