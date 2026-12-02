/* Drafted by the write-binding-rules skill. Mark hand edits with // MANUAL EDIT:. */

import { defineForm, type FormAccessor } from "../../defineForm.js";
import { atLeast, numberOrBlank, roundDollars, sum, sumOrBlank } from "../../money.js";
import { unsupported } from "../../types.js";
import { SSN } from "../../values.js";
import type { ScheduleSEFilingInfo } from "./filingInfo.js";
import { MIN_NET_EARNINGS, churchNetEarnings, netEarnings } from "./lines.js";
import {
  optionalMethodGap,
  optionalMethodWaits,
  optionalNetEarnings,
  type OptionalMethods,
} from "./optionalMethods.js";
import { line3Of, line4cOf, line5aOf } from "./partI.js";
import type { ScheduleSE } from "./types.js";

/* Line 7 (printed): the 2025 social security wage base. */
const SOCIAL_SECURITY_WAGE_BASE = 176100;
/* Line 10: the social security portion of SE tax. */
const SOCIAL_SECURITY_RATE = 0.124;
/* Line 11: the Medicare portion of SE tax. */
const MEDICARE_RATE = 0.029;
/* Line 13: one-half of SE tax is deductible. */
const DEDUCTIBLE_SHARE = 0.5;

const NO_METHOD: OptionalMethods = { farm: { kind: "not_used" }, nonfarm: { kind: "not_used" } };

type Form = FormAccessor<ScheduleSE>;

const methodsOf = (info: ScheduleSEFilingInfo) => info.scheduleSEOptionalMethods ?? NO_METHOD;
const farmOnLine1a = (info: ScheduleSEFilingInfo) => methodsOf(info).farm.kind !== "applied";
const nonfarmOnLine2 = (info: ScheduleSEFilingInfo) => methodsOf(info).nonfarm.kind !== "applied";

/*
 * Line 4c of $400 or more, or line 4c entered as -0- with church employee
 * income: "If less than $400, stop; you don't owe self-employment tax.
 * Exception: If less than $400 and you had church employee income, enter -0-
 * and continue" (irs-1040sse-face-2025::sec::face-part-i::b02).
 */
function owesTax(form: Form): boolean {
  const line4c = form["0.line.4c"];
  if (typeof line4c !== "number") return false;
  return line4c >= MIN_NET_EARNINGS || form["0.line.5a"] !== undefined;
}

// Line 8a of $176,100 or more: skip lines 8b through 10.
function skipsTo11(form: Form): boolean {
  return (form["0.line.8a"] ?? 0) >= SOCIAL_SECURITY_WAGE_BASE;
}

/* A part of lines 3 or 4b still waits for an answer. */
function partIWaits(info: ScheduleSEFilingInfo): boolean {
  if (optionalMethodWaits(methodsOf(info))) return true;
  if (farmOnLine1a(info) && info.farmNetProfitWaits === true) return true;
  return nonfarmOnLine2(info) && info.line2NetProfitWaits === true;
}

/*
 * Line 3: lines 1a and 2 combined, less line 1b. It waits while a farm's line 34
 * or a business's line 31 does; blank with neither; 0 when an optional method
 * skips every part (partI.ts).
 */
function line3(form: Form, info: ScheduleSEFilingInfo) {
  if (farmOnLine1a(info) && info.farmNetProfitGap) return unsupported(info.farmNetProfitGap);
  if (partIWaits(info)) return undefined;
  const lines = { line1a: form["0.line.1a"], line1b: form["0.line.1b"], line2: form["0.line.2"] };
  return line3Of(lines, methodsOf(info));
}

function line4a(form: Form): number | undefined {
  const line3Value = form["0.line.3"];
  if (line3Value === undefined) return undefined;
  return netEarnings(line3Value);
}

/* Line 4b: "If you elect one or both of the optional methods, enter the total of lines 15 and 17 here". */
function line4b(info: ScheduleSEFilingInfo) {
  const gap = optionalMethodGap(methodsOf(info));
  return gap ? unsupported(gap) : optionalNetEarnings(methodsOf(info));
}

/* Line 4c: lines 4a and 4b, or -0- with church employee income (partI.ts). */
function line4c(form: Form, info: ScheduleSEFilingInfo) {
  const gap = optionalMethodGap(methodsOf(info));
  if (gap) return unsupported(gap);
  if (farmOnLine1a(info) && info.farmNetProfitGap) return undefined;
  if (partIWaits(info)) return undefined;
  return line4cOf(form["0.line.4a"], form["0.line.4b"], form["0.line.5a"] !== undefined);
}

function line10(form: Form): number | undefined {
  const line6 = form["0.line.6"];
  const line9 = form["0.line.9"];
  if (!owesTax(form) || skipsTo11(form) || line6 === undefined || line9 === undefined) {
    return undefined;
  }
  return roundDollars(Math.min(line6, line9) * SOCIAL_SECURITY_RATE);
}

/*
 * Line A: "If you are a minister, member of a religious order, or Christian
 * Science practitioner and you filed Form 4361, but you had $400 or more of
 * other net earnings from self-employment, check here and continue with Part I"
 * (irs-1040sse-face-2025::sec::face-part-i::b01). The other net earnings are
 * line 4c: the exempt ministerial earnings stay off line 2. Unchecked, blank.
 */
function lineA(form: Form, info: ScheduleSEFilingInfo): true | undefined {
  if (info.form4361Approved !== true) return undefined;
  return (form["0.line.4c"] ?? 0) >= MIN_NET_EARNINGS ? true : undefined;
}

/* Part II, line 15: the farm optional method's net earnings; blank when it is not used. */
function line15(info: ScheduleSEFilingInfo) {
  const farm = methodsOf(info).farm;
  if (farm.kind === "gap") return unsupported(farm.reason);
  return farm.kind === "applied" ? farm.line15 : undefined;
}

/* Part II, lines 16 and 17: the nonfarm optional method; blank when it is not used. */
function nonfarmLine(info: ScheduleSEFilingInfo, line: "line16" | "line17") {
  const nonfarm = methodsOf(info).nonfarm;
  if (nonfarm.kind === "gap") return unsupported(nonfarm.reason);
  return nonfarm.kind === "applied" ? nonfarm[line] : undefined;
}

export function register(): void {
  defineForm<ScheduleSE, ScheduleSEFilingInfo>("schedule-se", {
    bindings: {
      // The SE person is the taxpayer; a spouse's Schedule SE is not modeled.
      "0.header.name": (_, info) =>
        info.taxpayerFirstName && info.taxpayerLastName
          ? `${info.taxpayerFirstName} ${info.taxpayerLastName}`
          : undefined,
      "0.header.ssn": (_, info) => info.taxpayerSSN,
      "0.line.a_form_4361_exempt": (form, info) => lineA(form, info),
      /*
       * MANUAL EDIT: line 1a = the taxpayer's Schedule F line 34 (irs-1040sf-inst-2025::sec::line-34::b02).
       * A farm partnership's K-1 box 14, code A, has no route here. "Skip lines 1a
       * and 1b if you use the farm optional method in Part II"
       * (irs-1040sse-face-2025::sec::face-part-i::b01): blank then.
       */
      "0.line.1a": (_, info) => {
        if (!farmOnLine1a(info)) return undefined;
        return info.farmNetProfitGap
          ? unsupported(info.farmNetProfitGap)
          : roundDollars(info.farmNetProfit);
      },
      // MANUAL EDIT: line 1b = taxable CRP payments received while on social security (irs-1040sse-inst-2025::sec::line-1b::b01).
      "0.line.1b": (_, info) => (farmOnLine1a(info) ? roundDollars(info.crpPayments) : undefined),
      /*
       * Only Schedule C feeds line 2: no fact gives partnership (K-1) earnings. A
       * business Form 4361 exempts stays off. "Skip line 2 if you use the nonfarm
       * optional method in Part II" (irs-1040sse-face-2025::sec::face-part-i::b01).
       */
      "0.line.2": (_, info) =>
        nonfarmOnLine2(info) ? roundDollars(info.line2NetProfit) : undefined,
      "0.line.3": (form, info) => line3(form, info),
      "0.line.4a": (form) => line4a(form),
      "0.line.4b": (_, info) => line4b(info),
      "0.line.4c": (form, info) => line4c(form, info),
      // Line 5a: "Enter your church employee income from Form W-2" (the stated amount).
      "0.line.5a": (_, info) => line5aOf(info.churchEmployeeIncome),
      "0.line.5b": (form) => {
        const line5a = form["0.line.5a"];
        return line5a === undefined ? undefined : churchNetEarnings(line5a);
      },
      "0.line.6": (form) => (owesTax(form) ? sum(form["0.line.4c"], form["0.line.5b"]) : undefined),
      // No fact gives railroad retirement (tier 1) compensation.
      "0.line.8a": (form, info) =>
        owesTax(form) ? roundDollars(info.w2SocialSecurityWagesAndTips) : undefined,
      /*
       * MANUAL EDIT: line 8b is "Unreported tips subject to social security tax from
       * Form 4137, line 10" of the SE person, the taxpayer. The taxpayer's Form 4137
       * is the first copy when it files; a spouse's form does not count here.
       */
      "0.line.8b": (form, info) => {
        if (!owesTax(form) || skipsTo11(form)) return undefined;
        return info.form4137Filers?.[0]?.owner === "taxpayer"
          ? numberOrBlank(form["form-4137.0.line.10_tips_subject_social_security_tax"])
          : undefined;
      },
      /*
       * MANUAL EDIT: line 8c is "Wages subject to social security tax from Form
       * 8919, line 10" of the SE person, the taxpayer. The taxpayer's Form 8919 is
       * the first copy when it files; a spouse's form does not count here.
       */
      "0.line.8c": (form, info) => {
        if (!owesTax(form) || skipsTo11(form)) return undefined;
        return info.form8919Filers?.[0]?.owner === "taxpayer"
          ? numberOrBlank(form["form-8919.0.line.10_wages_subject_social_security_tax"])
          : undefined;
      },
      /*
       * A blank line 8a (no W-2) counts as 0: line 8c still reduces line 9
       * (irs-pub-560-2025::sec::omb-no-1545-0074::b03). Blank when all three are.
       */
      "0.line.8d": (form) => {
        if (!owesTax(form) || skipsTo11(form)) return undefined;
        return sumOrBlank(form["0.line.8a"], form["0.line.8b"], form["0.line.8c"]);
      },
      "0.line.9": (form) =>
        owesTax(form) && !skipsTo11(form)
          ? atLeast(0, SOCIAL_SECURITY_WAGE_BASE - sum(form["0.line.8d"]))
          : undefined,
      "0.line.10": (form) => line10(form),
      "0.line.11": (form) => {
        const line6 = form["0.line.6"];
        return line6 === undefined ? undefined : roundDollars(line6 * MEDICARE_RATE);
      },
      "0.line.12": (form) =>
        owesTax(form) ? sum(form["0.line.10"], form["0.line.11"]) : undefined,
      "0.line.13": (form) => {
        const line12 = form["0.line.12"];
        return line12 === undefined ? undefined : roundDollars(line12 * DEDUCTIBLE_SHARE);
      },
      "1.line.15": (_, info) => line15(info),
      "1.line.16": (_, info) => nonfarmLine(info, "line16"),
      "1.line.17": (_, info) => nonfarmLine(info, "line17"),
    },
    formatters: {
      // The SSN renders with dashes; this form has no comb widget.
      "0.header.ssn": (value) => SSN.format(value as Parameters<typeof SSN.format>[0]),
    },
  });
}
