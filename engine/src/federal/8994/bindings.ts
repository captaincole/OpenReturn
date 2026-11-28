/* Drafted by the write-binding-rules skill. Mark hand edits with // MANUAL EDIT:. */

import { defineForm } from "../../defineForm.js";
import type { PaidLeavePolicyFactValue } from "../../facts/kinds/paidFamilyLeave.js";
import { sumOrBlank } from "../../money.js";
import { SSN } from "../../values.js";
import { addCells, type Cell } from "../3800/cells.js";
import { namesOnReturn } from "../returnNames.js";
import type { Form8994FilingInfo } from "./filingInfo.js";
import { isPassThroughLeaveCredit } from "./form3800.js";
import { line3Of } from "./lines.js";
import type { Form8994 } from "./types.js";

type PolicyAnswer = keyof PaidLeavePolicyFactValue;

/*
 * MANUAL EDIT: questions A, B and D, the Yes or No box as the policy fact
 * answers it (irs-8994-inst-2025::sec::specific-instructions::b01, line-b::b01,
 * line-d::b01); blank while the policy fact waits.
 */
const policyBox =
  (answer: PolicyAnswer, box: "yes" | "no") =>
  (_: unknown, info: Form8994FilingInfo): boolean | undefined => {
    const policy = info.form8994?.policy;
    if (policy === undefined) return undefined;
    return box === "yes" ? policy[answer] : !policy[answer];
  };

/*
 * MANUAL EDIT: question C, "Answer 'Yes' if you paid family and medical leave
 * to at least one qualifying employee during the tax year" (line-c::b01), from
 * the employee facts (lines.ts paidQualifyingLeave).
 */
const paidLeaveBox =
  (box: "yes" | "no") =>
  (_: unknown, info: Form8994FilingInfo): boolean | undefined => {
    const figures = info.form8994;
    if (figures?.policy === undefined) return undefined;
    return box === "yes" ? figures.paidQualifyingLeave : !figures.paidQualifyingLeave;
  };

/*
 * MANUAL EDIT: line 2, the credits from Schedule K-1 (Form 1065) box 15 code BB
 * and Schedule K-1 (Form 1120-S) box 13 code BB: "All other filers figuring a
 * separate credit on line 1 also report the above credits on line 2"
 * (irs-8994-inst-2025::sec::line-2::b01). Form 3800 holds each one as a line
 * 4j source; blank when there is none.
 */
function line2Of(info: Form8994FilingInfo): Cell {
  const sources = (info.form3800Sources?.current ?? []).filter(isPassThroughLeaveCredit);
  const amounts = sources.map((source) => source.credit.amount);
  const gap = amounts.find((amount) => typeof amount === "object");
  return gap ?? sumOrBlank(...amounts);
}

/* MANUAL EDIT: line 3, "Add lines 1 and 2"; it goes to Form 3800 Part III line 4j (face, line 3). */
function line3(info: Form8994FilingInfo): Cell {
  const line1 = info.form8994?.line1;
  // Line 1 waits on an answer, or a "No" stopped the form: line 3 waits too.
  if (info.form8994 !== undefined && line1 === undefined) return undefined;
  const line2 = line2Of(info);
  if (typeof line1 === "number" && typeof line2 !== "object") return line3Of(line1, line2 ?? 0);
  return addCells(line1, line2);
}

export function register(): void {
  defineForm<Form8994, Form8994FilingInfo>("form-8994", {
    bindings: {
      "0.header.taxpayer_name": (_, info) => namesOnReturn(info),
      "0.header.identifying_number": (_, info) => info.taxpayerSSN,
      "0.header.a_written_leave_policy_yes": policyBox("providesTwoWeeks", "yes"),
      "0.header.a_written_leave_policy_no": policyBox("providesTwoWeeks", "no"),
      "0.header.b_policy_pays_50_percent_yes": policyBox("paysHalfOfNormalWages", "yes"),
      "0.header.b_policy_pays_50_percent_no": policyBox("paysHalfOfNormalWages", "no"),
      "0.header.c_paid_leave_during_year_yes": paidLeaveBox("yes"),
      "0.header.c_paid_leave_during_year_no": paidLeaveBox("no"),
      "0.header.d_non_interference_language_yes": policyBox("nonInterferenceMet", "yes"),
      "0.header.d_non_interference_language_no": policyBox("nonInterferenceMet", "no"),
      /*
       * MANUAL EDIT: line 1, the total of column (d) of the Paid Family and
       * Medical Leave Credit Worksheet (irs-8994-inst-2025::sec::credit-amount::b01;
       * lines.ts), rounded once.
       */
      "0.line.1_paid_leave_credit_figured": (_, info) => info.form8994?.line1,
      "0.line.2_credit_from_partnerships_s_corps": (_, info) => line2Of(info),
      "0.line.3_add_lines_1_and_2": (_, info) => line3(info),
    },

    // The SSN widget (text, maxLength 11) keeps the dashes.
    formatters: {
      "0.header.identifying_number": (value) =>
        SSN.format(value as Parameters<typeof SSN.format>[0]),
    },
  });
}
