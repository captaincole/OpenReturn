/*
 * Every line of one person's Schedule SE, from the amounts the resolver
 * gathers for that person (person.ts). The bindings print the lines of the
 * copy being evaluated; the forms that add both spouses' Schedules SE read
 * the same lines (copies.ts).
 */

import { numberOrBlank, roundDollars } from "../../money.js";
import { unsupported, type Unsupported } from "../../types.js";
import { MIN_NET_EARNINGS, churchNetEarnings, netEarnings } from "./lines.js";
import {
  optionalMethodGap,
  optionalMethodWaits,
  optionalNetEarnings,
  type OptionalMethods,
} from "./optionalMethods.js";
import { line3Of, line4cOf, line5aOf } from "./partI.js";
import { line15Of, nonfarmLineOf, taxLines, type TaxLines, type WageAmounts } from "./taxLines.js";
import type { ScheduleSE } from "./types.js";

/* Each line's value, unsupported(reason) for a case the engine does not handle, or absent (blank). */
export type ScheduleSELines = {
  [K in Exclude<keyof ScheduleSE, "0.header.name" | "0.header.ssn">]?: ScheduleSE[K] | Unsupported;
};

/* One person's Part I amounts, before the lines are figured. */
export interface PartIInputs {
  /* Line 1a: Schedule F line 34 of the person's farms and farm partnerships' box 14 code A, added; undefined with none or while one waits. */
  farmNetProfit?: number;
  /* Line 1a cannot be figured: a farm's line 34 is a case the engine does not handle. */
  farmNetProfitGap?: string;
  /* A farm whose line 34 still waits: line 3 waits too. */
  farmNetProfitWaits?: boolean;
  /* Line 1b: the taxable CRP payments received while on social security, cents kept. */
  crpPayments?: number;
  /* Line 2: line 31 of the person's businesses that Form 4361 does not exempt and partnerships' box 14 code A, added. */
  line2NetProfit?: number;
  /* Line 2 cannot be figured: a partnership K-1's code A is a case the engine does not handle. */
  line2NetProfitGap?: string;
  /* A business on line 2 whose line 31 is still blank: line 3 waits. */
  line2NetProfitWaits?: boolean;
  /* Line 5a: the stated church employee income, cents kept. */
  churchEmployeeIncome?: number;
  /* Line A: the IRS approved the person's Form 4361. */
  form4361Approved?: boolean;
  /* Part II: each optional method, applied or not. */
  methods: OptionalMethods;
}

/*
 * Lines 1a, 1b and 2. "Skip lines 1a and 1b if you use the farm optional
 * method in Part II", "Skip line 2 if you use the nonfarm optional method"
 * (irs-1040sse-face-2025::sec::face-part-i::b01). Schedule C line 31 and a
 * partnership's box 14 code A (other than farming) feed line 2; a business Form
 * 4361 exempts stays off. Line 1a is Schedule F line 34
 * (irs-1040sf-inst-2025::sec::line-34::b02) and a farm partnership's code A
 * (partnerships.ts); line 1b the taxable CRP payments received while on social
 * security (irs-1040sse-inst-2025::sec::line-1b::b01).
 */
function incomeLines(amounts: PartIInputs) {
  const farmOnLine1a = amounts.methods.farm.kind !== "applied";
  const nonfarmOnLine2 = amounts.methods.nonfarm.kind !== "applied";
  const farmLineGap =
    farmOnLine1a && amounts.farmNetProfitGap ? unsupported(amounts.farmNetProfitGap) : undefined;
  const line2Gap =
    nonfarmOnLine2 && amounts.line2NetProfitGap
      ? unsupported(amounts.line2NetProfitGap)
      : undefined;
  return {
    /* A part of line 3 that is a gap. */
    incomeGap: farmLineGap ?? line2Gap,
    line1a: farmOnLine1a ? (farmLineGap ?? roundDollars(amounts.farmNetProfit)) : undefined,
    line1b: farmOnLine1a ? roundDollars(amounts.crpPayments) : undefined,
    line2: nonfarmOnLine2 ? (line2Gap ?? roundDollars(amounts.line2NetProfit)) : undefined,
    /* A part of lines 3 or 4b still waits for an answer. */
    waits:
      optionalMethodWaits(amounts.methods) ||
      (farmOnLine1a && amounts.farmNetProfitWaits === true) ||
      (nonfarmOnLine2 && amounts.line2NetProfitWaits === true),
  };
}

/*
 * Lines 3 to 5b. Line 3 waits while a farm's line 34, a business's line 31 or
 * a K-1 does, and is the gap of line 1a or 2; line 4b is "the total of lines 15 and 17"; line 4c is lines 4a and
 * 4b, or -0- with church employee income (partI.ts).
 */
function netEarningsLines(amounts: PartIInputs) {
  const income = incomeLines(amounts);
  const methodGap = optionalMethodGap(amounts.methods);
  const line3 =
    income.incomeGap ??
    (income.waits
      ? undefined
      : line3Of(
          {
            line1a: numberOrBlank(income.line1a),
            line1b: income.line1b,
            line2: numberOrBlank(income.line2),
          },
          amounts.methods,
        ));
  const line4a = typeof line3 === "number" ? netEarnings(line3) : undefined;
  const line4b = methodGap ? unsupported(methodGap) : optionalNetEarnings(amounts.methods);
  const line5a = line5aOf(amounts.churchEmployeeIncome);
  const blocked = income.incomeGap !== undefined || income.waits;
  const line4c = methodGap
    ? unsupported(methodGap)
    : blocked
      ? undefined
      : line4cOf(line4a, numberOrBlank(line4b), line5a !== undefined);
  const line5b = line5a === undefined ? undefined : churchNetEarnings(line5a);
  return { ...income, line3, line4a, line4b, line4c, line5a, line5b };
}

/*
 * Line A: "If you are a minister, member of a religious order, or Christian
 * Science practitioner and you filed Form 4361, but you had $400 or more of
 * other net earnings from self-employment, check here and continue with Part I"
 * (irs-1040sse-face-2025::sec::face-part-i::b01). The other net earnings are
 * line 4c: the exempt ministerial earnings stay off line 2. Unchecked, blank.
 */
function lineA(approved: boolean | undefined, line4c: unknown): true | undefined {
  if (approved !== true) return undefined;
  return (numberOrBlank(line4c) ?? 0) >= MIN_NET_EARNINGS ? true : undefined;
}

/*
 * Lines 8a to 13 while line 8a waits (a W-2 not placed, or a railroad W-2 with
 * no RRTA compensation entry): each is blank while the person owes the tax,
 * so line 9 never counts the unread wages as 0. Line 11 reads line 6 alone.
 */
function withLine8aWait(tax: TaxLines, waits: boolean): TaxLines {
  if (!waits || tax.line6 === undefined) return tax;
  return {
    ...tax,
    line8a: undefined,
    line8d: undefined,
    line9: undefined,
    line10: undefined,
    line12: undefined,
    line13: undefined,
  };
}

/* Every line of one person's Schedule SE but the header. */
export function printedLines(amounts: PartIInputs, wages: WageAmounts): ScheduleSELines {
  const part = netEarningsLines(amounts);
  const tax = withLine8aWait(
    taxLines(part.line4c, part.line5a, part.line5b, wages),
    wages.line8aWaits,
  );
  return {
    "0.line.a_form_4361_exempt": lineA(amounts.form4361Approved, part.line4c),
    "0.line.1a": part.line1a,
    "0.line.1b": part.line1b,
    "0.line.2": part.line2,
    "0.line.3": part.line3,
    "0.line.4a": part.line4a,
    "0.line.4b": part.line4b,
    "0.line.4c": part.line4c,
    "0.line.5a": part.line5a,
    "0.line.5b": part.line5b,
    "0.line.6": tax.line6,
    "0.line.8a": tax.line8a,
    "0.line.8b": tax.line8b,
    "0.line.8c": tax.line8c,
    "0.line.8d": tax.line8d,
    "0.line.9": tax.line9,
    "0.line.10": tax.line10,
    "0.line.11": tax.line11,
    "0.line.12": tax.line12,
    "0.line.13": tax.line13,
    "1.line.15": line15Of(amounts.methods),
    "1.line.16": nonfarmLineOf(amounts.methods, "line16"),
    "1.line.17": nonfarmLineOf(amounts.methods, "line17"),
  };
}
