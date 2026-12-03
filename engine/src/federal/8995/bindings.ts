/* Drafted by the write-binding-rules skill. Mark hand edits with // MANUAL EDIT:. */

import { defineForm } from "../../defineForm.js";
import { atLeast, numberOrBlank, roundDollars, sum } from "../../money.js";
import { unsupported } from "../../types.js";
import { carryforwardFromPriorYears } from "../8995-a-schedule-c/lines.js";
import { excessBusinessLossHold, qbiOf } from "../qbi/excessBusinessLoss.js";
import type { QbiBusiness } from "../qbi/filingInfo.js";
import {
  businessTin,
  qbiGapOf,
  qualifiedDividendsPlusNetCapitalGain,
  taxableIncomeBeforeQbiAmount,
} from "../qbi/lines.js";
import type { Form8995FilingInfo } from "./filingInfo.js";
import {
  line17ReitPtpCarryforward,
  line7PriorYearLoss,
  line8ReitPtpTotal,
  twentyPercentOf,
} from "./lines.js";
import type { Form8995 } from "./types.js";

type Read = Record<string, unknown>;

/*
 * Line 1 rows i–v, one business each in fact order. More than five businesses
 * need an attached statement (line-2::b01), not modeled: a sixth gets no row
 * and row v's name is the gap (MORE_THAN_FIVE below).
 * At or below the threshold an SSTB counts like any other business
 * (determining-your-qualified-trades-or::b05), so every business gets a row.
 */
const ROWS = ["i", "ii", "iii", "iv", "v"] as const;
type Row = (typeof ROWS)[number];

const businessIn = (info: Form8995FilingInfo, row: Row): QbiBusiness | undefined =>
  info.qbiBusinesses?.[ROWS.indexOf(row)];

/*
 * Past five businesses: "attach a statement with the name and taxpayer
 * identification number of the trade(s) or business(es) and include the income
 * and loss from those trade(s) or business(es) in the total for line 2"
 * (irs-8995-inst-2025::sec::line-2::b01). Line 2 includes them; the engine
 * writes no statement, so row v's name names the gap. A second copy of the form
 * is not the statement: it would count lines 2 to 17 twice.
 */
const MORE_THAN_FIVE =
  "More than five businesses: the engine writes no attached statement for the sixth and later (line-2::b01).";

function row5Name(info: Form8995FilingInfo) {
  if ((info.qbiBusinesses?.length ?? 0) > ROWS.length) return unsupported(MORE_THAN_FIVE);
  return businessIn(info, "v")?.name;
}

// Line 1(c): QBI counts the deductible part of SE tax (determining-your-qualified-business::b01).
function qbi(form: Read, info: Form8995FilingInfo, row: Row) {
  const business = businessIn(info, row);
  if (business?.qbiGap) return unsupported(business.qbiGap);
  // MANUAL EDIT: an excess business loss (Form 461) holds the rows (qbi/excessBusinessLoss.ts).
  const hold = business && excessBusinessLossHold(form, info, info.qbiBusinesses);
  if (hold !== undefined) return hold === "waiting" ? undefined : hold;
  const amount = business && qbiOf(form, info, business);
  return amount === undefined ? undefined : roundDollars(amount);
}

// Line 1(b): the EIN, else the owner's SSN (specific-instructions::b01).
function tin(info: Form8995FilingInfo, row: Row): string | undefined {
  const business = businessIn(info, row);
  return business && businessTin(info, business);
}

/*
 * Line 2: every business's line 1(c), including those past the fifth on the
 * attached statement (line-2::b01). Undefined with no business, or while any
 * business's QBI is unknown.
 */
function line2(form: Read, info: Form8995FilingInfo) {
  const gap = qbiGapOf(info.qbiBusinesses);
  if (gap) return unsupported(gap);
  const hold = excessBusinessLossHold(form, info, info.qbiBusinesses);
  if (hold !== undefined) return hold === "waiting" ? undefined : hold;
  const amounts = (info.qbiBusinesses ?? []).map((business) =>
    roundDollars(qbiOf(form, info, business)),
  );
  if (amounts.length === 0 || amounts.includes(undefined)) return undefined;
  return sum(...amounts);
}

// Undefined only while a business's QBI is unknown: a REIT-only return has no line 2.
function line2Pending(form: Read, info: Form8995FilingInfo): boolean {
  return (info.qbiBusinesses?.length ?? 0) > 0 && numberOrBlank(form["0.line.2"]) === undefined;
}

/*
 * Line 3 (irs-8995-inst-2025::sec::line-3::b01): "the qualified portion of
 * trade or business (loss) carryforward allowed in calculating taxable income
 * in the current year". MANUAL EDIT: two parts, added as Schedule C (Form
 * 8995-A) line 2 adds them (carryforwardFromPriorYears): the stated
 * carryforward, last year's line 16 or Schedule C (Form 8995-A) line 6
 * (irs-8995a-inst-2025::sec::line-6::b01: "must be reported in the next tax
 * year on Schedule C (Form 8995-A), line 2, or Form 8995, line 3"), and a K-1's
 * basis loss carried from an earlier year and allowed now (qbi/resolveInfo.ts).
 * The stated fact absent means none, so the line is blank with no part.
 */
function line3(info: Form8995FilingInfo) {
  const carriedK1Losses = (info.qbiBusinesses ?? [])
    .map((business) => business.priorYearQbiLoss)
    .filter((amount): amount is number => amount !== undefined);
  return carryforwardFromPriorYears(info.priorYearQbiLossCarryforward, carriedK1Losses);
}

// Lines 3 and 7 print in parentheses: a positive loss that the combining lines subtract.
const combined = (amount: unknown, loss: unknown) => sum(amount) - sum(loss);

// "Name(s) shown on return": both spouses on a joint return.
function returnName(info: Form8995FilingInfo): string | undefined {
  if (!info.taxpayerFirstName || !info.taxpayerLastName) return undefined;
  const taxpayer = `${info.taxpayerFirstName} ${info.taxpayerLastName}`;
  const joint = info.filingStatus === "married_filing_jointly";
  return joint && info.spouseFirstName && info.spouseLastName
    ? `${taxpayer} and ${info.spouseFirstName} ${info.spouseLastName}`
    : taxpayer;
}

export function register(): void {
  defineForm<Form8995, Form8995FilingInfo>("form-8995", {
    bindings: {
      "0.header.name": (_, info) => returnName(info),
      "0.header.taxpayer_id": (_, info) => info.taxpayerSSN,
      "0.line.1i_a": (_, info) => businessIn(info, "i")?.name,
      "0.line.1i_b": (_, info) => tin(info, "i"),
      "0.line.1i_c": (form, info) => qbi(form, info, "i"),
      "0.line.1ii_a": (_, info) => businessIn(info, "ii")?.name,
      "0.line.1ii_b": (_, info) => tin(info, "ii"),
      "0.line.1ii_c": (form, info) => qbi(form, info, "ii"),
      "0.line.1iii_a": (_, info) => businessIn(info, "iii")?.name,
      "0.line.1iii_b": (_, info) => tin(info, "iii"),
      "0.line.1iii_c": (form, info) => qbi(form, info, "iii"),
      "0.line.1iv_a": (_, info) => businessIn(info, "iv")?.name,
      "0.line.1iv_b": (_, info) => tin(info, "iv"),
      "0.line.1iv_c": (form, info) => qbi(form, info, "iv"),
      "0.line.1v_a": (_, info) => row5Name(info),
      "0.line.1v_b": (_, info) => tin(info, "v"),
      "0.line.1v_c": (form, info) => qbi(form, info, "v"),
      "0.line.2": (form, info) => line2(form, info),
      "0.line.3": (_, info) => line3(info),
      "0.line.4": (form, info) =>
        line2Pending(form, info)
          ? undefined
          : atLeast(0, combined(form["0.line.2"], form["0.line.3"])),
      "0.line.5": (form) => twentyPercentOf(form["0.line.4"]),
      // No fact gives PTP income; line 6 is the REIT dividends alone. MANUAL EDIT: a K-1's gap shows here.
      "0.line.6": (_, info) =>
        info.qualifiedReitDividendsGap
          ? unsupported(info.qualifiedReitDividendsGap)
          : roundDollars(info.qualifiedReitDividends),
      // A stated answer; absent means no carryforward (optionalInputs/federal-8995.ts).
      "0.line.7": (_, info) => line7PriorYearLoss(info.form8995PriorYearReitPtpLoss),
      "0.line.8": (form) => line8ReitPtpTotal(form["0.line.6"], form["0.line.7"]),
      "0.line.9": (form) => twentyPercentOf(form["0.line.8"]),
      "0.line.10": (form) => {
        const line5 = numberOrBlank(form["0.line.5"]);
        return line5 === undefined ? undefined : sum(line5, form["0.line.9"]);
      },
      "0.line.11": (form, info) => taxableIncomeBeforeQbiAmount(form, info),
      "0.line.12": (form) => qualifiedDividendsPlusNetCapitalGain(form),
      "0.line.13": (form) => {
        const line11 = numberOrBlank(form["0.line.11"]);
        return line11 === undefined ? undefined : atLeast(0, line11 - sum(form["0.line.12"]));
      },
      "0.line.14": (form) => twentyPercentOf(form["0.line.13"]),
      "0.line.15": (form) => {
        const line10 = numberOrBlank(form["0.line.10"]);
        const line14 = numberOrBlank(form["0.line.14"]);
        return line10 === undefined || line14 === undefined ? undefined : Math.min(line10, line14);
      },
      // Lines 16 and 17 print in parentheses: the loss carried forward, as a positive amount.
      "0.line.16": (form, info) =>
        line2Pending(form, info)
          ? undefined
          : atLeast(0, -combined(form["0.line.2"], form["0.line.3"])),
      "0.line.17": (form) => line17ReitPtpCarryforward(form["0.line.6"], form["0.line.7"]),
    },
  });
}
