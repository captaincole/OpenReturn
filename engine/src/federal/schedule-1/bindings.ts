/* Drafted by the write-binding-rules skill. Mark hand edits with // MANUAL EDIT:. */

import { defineForm } from "../../defineForm.js";
import { isUnsupported, sumWhenAllKnown } from "../../lineAmount.js";
import { roundDollars, sum } from "../../money.js";
import { assumedNone, unsupported } from "../../types.js";
import { selfEmploymentDeductionGap } from "../4563/receivers.js";
import { scheduleOneLine4FromForm4684 } from "../4684/receivers.js";
import { form4797Files, scheduleOneLine4 } from "../4797/receivers.js";
import { form5471Line8n, form5471Line9Hold } from "../5471/receivers.js";
import { selfEmployedHealthDeduction } from "../7206/results.js";
import { archerMsaOtherIncome } from "../8853/otherIncome.js";
import { files8853, form8853Total } from "../8853/results.js";
import { line13OverCopies } from "../8889/priorExcess.js";
import { sumOverCopies } from "../8889/results.js";
import { form8992Line8o, form8992Line9Hold } from "../8992/receivers.js";
import { businessIncomeGap } from "../schedule-c/bindings.js";
import { withLaterCopies as withLaterScheduleSECopies } from "../schedule-se/copies.js";
import { answerBindings } from "./answerBindings.js";
import { canceledDebtHold, line8c } from "./canceledDebt.js";
import { line11 } from "./educatorExpenses.js";
import { line12 } from "./employeeBusinessExpenses.js";
import { line8p, line8pHold } from "./excessBusinessLoss.js";
import type { Schedule1FilingInfo } from "./filingInfo.js";
import { foreignExclusionHold, line24j, line8d } from "./foreignExclusion.js";
import { line14, storageFeesOnlyBox } from "./movingExpenses.js";
import { line8a, line8aHold } from "./nolDeduction.js";
import { line26 } from "./partIITotal.js";
import { line25Gap, line7, partIGap, remainingBindings } from "./remainingBindings.js";
import { line21 } from "./studentLoanInterest.js";
import type { Schedule1 } from "./types.js";

const NO_FORM_8853_LINE_8E = "No Form 8853 (Archer MSA / LTC) scenario yet";
const NO_FORM_8853_LINE_23 = "Form 8853 (Archer MSA) not ingested; no scenario.";
const NO_FORM_4797_LINE_4 = "No Form 4797 or Form 4684 scenario yet.";
const NO_FORM_4797_BOX = "No Form 4797 business-property sale scenario yet.";

export function register(): void {
  defineForm<Schedule1, Schedule1FilingInfo>("schedule-1", {
    bindings: {
      // MANUAL EDIT: line 3 = Schedule C line 31, every business (the engine evaluates one Schedule C copy); the gap when one is a gap.
      "0.line.3": (_, info) => businessIncomeGap(info) ?? info.businessIncome,
      // MANUAL EDIT: line 7 = 1099-G box 1 less a 2025 repayment (irs-1040-inst-2025::sec::line-7::b01; remainingBindings.ts).
      "0.line.7": line7,
      // MANUAL EDIT: line 8b = W-2G box 1 plus the stated winnings with no W-2G (resolveInfo.ts; irs-1040-inst-2025::sec::line-8b::b01).
      "0.line.8b": (_, info) => roundDollars(info.gamblingWinnings),
      // MANUAL EDIT: line 8c = the taxable part of the nonbusiness canceled debts, after Form 982 (canceledDebt.ts).
      "0.line.8c": line8c,
      /*
       * MANUAL EDIT: line 4 = Form 4797 line 18b, its box checked
       * (irs-4797-inst-2025::sec::line-18a::b01; the form's line 18b). Without
       * Form 4797, Form 4684 lines 31 and 38a with the "4684" box
       * (irs-4684-inst-2025::sec::line-31::b01, line-38a::b01); with neither
       * each keeps the reason it had.
       */
      "0.line.4": (form, info) => {
        if (form4797Files(info)) return scheduleOneLine4(info, (fieldId) => form[fieldId]);
        const casualty = scheduleOneLine4FromForm4684(info);
        if (casualty.amount !== undefined || casualty.waits) return casualty.amount;
        // With neither form no input says the line applies: a reader counts the gap as nothing (gapsOnRead.ts).
        return assumedNone(NO_FORM_4797_LINE_4);
      },
      "0.line.4_form_4797": (form, info) => {
        if (!form4797Files(info)) return unsupported(NO_FORM_4797_BOX);
        return typeof form["0.line.4"] === "number" ? true : undefined;
      },
      "0.line.4_form_4684": (_, info) => {
        if (form4797Files(info)) return undefined;
        return typeof scheduleOneLine4FromForm4684(info).amount === "number" ? true : undefined;
      },
      /*
       * MANUAL EDIT: line 6 = Schedule F line 34, every farm (irs-1040sf-inst-2025::sec::line-34::b02);
       * blank with no farm and while a line 34 waits, the gap when one is a case the engine does not handle.
       */
      "0.line.6": (_, info) =>
        info.farmIncomeGap ? unsupported(info.farmIncomeGap) : info.farmIncome,
      // MANUAL EDIT: line 5 = Schedule E line 41; blank when Schedule E is not filed.
      "0.line.5": (form) => {
        const line41 = form["schedule-e.1.line.41_total_income_or_loss"];
        return typeof line41 === "number" ? line41 : undefined;
      },
      /*
       * MANUAL EDIT: line 15 = Schedule SE line 13, of each spouse's Schedule SE
       * on a joint return (federal/schedule-se/copies.ts); blank when Schedule SE
       * is not filed. A gap when Form 4563 excludes self-employment income next
       * to it (federal/4563/receivers.ts).
       */
      "1.line.15": (form, info) =>
        selfEmploymentDeductionGap(info) ??
        withLaterScheduleSECopies(form["schedule-se.0.line.13"], info, "0.line.13"),
      // MANUAL EDIT: lines 2a, 2b, 8h, 8i, 8k, 8z, 16, 19a–20 and 24a–24i from the answers (answerBindings.ts).
      ...answerBindings(),
      // MANUAL EDIT: lines 1, 7's repayment, 8j–8v, 24b, 24c, 24g, 24k, 24z and the header (remainingBindings.ts).
      ...remainingBindings(),
      // MANUAL EDIT: line 8g = the Alaska Permanent Fund dividend (irs-pub-525-2025::sec::other-income::b01).
      "0.line.8g": (_, info) => roundDollars(info.alaskaPermanentFundDividends),
      // MANUAL EDIT: line 8n = Form 5471 Schedule I lines 1 through 4 of every copy (federal/5471/receivers.ts).
      "0.line.8n": (_, info) => form5471Line8n(info),
      // MANUAL EDIT: line 8o = Form 8992, Part II, line 5 (irs-1040-inst-2025::sec::line-8o::b01; federal/8992/receivers.ts).
      "0.line.8o": (_, info) => form8992Line8o(info),
      // MANUAL EDIT: line 8p = Form 461 line 16 as a positive amount when below 0 (excessBusinessLoss.ts).
      "0.line.8p": line8p,
      // MANUAL EDIT: lines 8d and 24j from Form 2555 (foreignExclusion.ts).
      "0.line.8d": line8d,
      "1.line.24j": line24j,
      // MANUAL EDIT: line 8a, the NOL deduction from the stated carryovers (nolDeduction.ts).
      "0.line.8a": line8a,
      // MANUAL EDIT: lines 8a, 8d and 8s are subtractions (printed in parentheses); lines 8a and 8p hold it.
      "0.line.9": (form, info) => {
        // MANUAL EDIT: line 8c holds line 9 while a canceled debt waits for an answer (canceledDebt.ts).
        const hold =
          line8pHold(form, info) ??
          foreignExclusionHold(form, info) ??
          canceledDebtHold(info) ??
          form5471Line9Hold(info) ??
          form8992Line9Hold(info) ??
          line8aHold(form["0.line.8a"], info);
        if (hold !== undefined) return hold === "waiting" ? undefined : hold;
        // Line 8s waits on the part of a W-2 box 12 code II in box 1 (statedLines.ts), and line 8z waits on Archer MSA excess employer income: line 9 waits with them.
        if (info.medicaidWaiverWaits || archerMsaOtherIncome(info) === undefined) return undefined;
        return (
          sum(
            form["0.line.8b"],
            form["0.line.8c"],
            form["0.line.8e"],
            form["0.line.8f"],
            form["0.line.8g"],
            form["0.line.8h"],
            form["0.line.8i"],
            form["0.line.8j"],
            form["0.line.8k"],
            form["0.line.8l"],
            form["0.line.8m"],
            form["0.line.8n"],
            form["0.line.8o"],
            form["0.line.8p"],
            form["0.line.8q"],
            form["0.line.8r"],
            form["0.line.8t"],
            form["0.line.8u"],
            form["0.line.8v"],
            form["0.line.8z"],
          ) - sum(form["0.line.8a"], form["0.line.8d"], form["0.line.8s"])
        );
      },
      "0.header.ssn": (_, info) => info.taxpayerSSN,
      /*
       * MANUAL EDIT: line 8e = Form 8853 lines 8, 12 and 26 (irs-1040-inst-2025::sec::line-8e::b01).
       * Without Form 8853 the line keeps the reason it had before the form had rules.
       */
      "0.line.8e": (_, info) =>
        files8853(info)
          ? form8853Total(info, [
              "0.line.8_taxable_archer_msa_distributions",
              "0.line.12_taxable_medicare_advantage_distributions",
              "1.line.26_taxable_payments",
            ])
          : // Without Form 8853 no input says the line applies: a reader counts the gap as nothing.
            assumedNone(NO_FORM_8853_LINE_8E),
      // MANUAL EDIT: line 23 = Form 8853 line 5 (irs-1040-inst-2025::sec::line-23::b01; the 8853 form).
      "1.line.23": (_, info) =>
        files8853(info)
          ? form8853Total(info, ["0.line.5_archer_msa_deduction"])
          : // Without Form 8853 no input says the line applies: a reader counts the gap as nothing.
            assumedNone(NO_FORM_8853_LINE_23),
      // MANUAL EDIT: Form 8889 lines 16 and 20 of each spouse's form (federal/8889/results.ts).
      "0.line.8f": (_, info) =>
        sumWhenAllKnown(
          sumOverCopies(info, "0.line.16_taxable_hsa_distributions"),
          sumOverCopies(info, "0.line.20_total_income"),
        ),
      /*
       * MANUAL EDIT: irs-1040-inst-2025::sec::line-3::b01. Line 3 is blank with no
       * business (adds nothing) and blank while a business's line 31 waits. Then
       * line 10 waits: sum() would add the loss as 0 and overstate income. The
       * other terms: a gap on line 1 or 7 is line 10's (partIGap), line 2a
       * waits for the agreement's answers, line 4 waits or is a gap with Form
       * 4797 or Form 4684, line 6 is blank with no farm, line 7 is blank with no
       * 1099-G, and line 9 holds with its own parts.
       */
      "0.line.10": (form, info) => {
        // MANUAL EDIT: line 9 holds while Form 461 line 16, Form 2555, a canceled debt, Form 8992 or line 8a waits or is a gap.
        const hold =
          line8pHold(form, info) ??
          foreignExclusionHold(form, info) ??
          canceledDebtHold(info) ??
          form5471Line9Hold(info) ??
          form8992Line9Hold(info) ??
          line8aHold(form["0.line.8a"], info);
        if (hold !== undefined) return hold === "waiting" ? undefined : hold;
        // MANUAL EDIT: a farm's line 34 gap reaches line 10; a farm whose line 34 waits makes it wait.
        if (info.farmIncomeGap) return unsupported(info.farmIncomeGap);
        // MANUAL EDIT: a gap on line 1 or 7 reaches line 10 (sum() would add it as 0); a refund that waits makes it wait.
        const partGap = partIGap(form, info);
        if (partGap !== undefined) return partGap;
        if (info.stateRefundWaits || info.medicaidWaiverWaits) return undefined;
        // A Form 4797 gap on line 4 (one of its own, or Form 8582's for a passive loss) reaches line 10: sum() would add it as 0.
        const line4 = form4797Files(info)
          ? scheduleOneLine4(info, (fieldId) => form[fieldId])
          : undefined;
        if (isUnsupported(line4)) return line4;
        return (info.hasBusiness === true && form["0.line.3"] === undefined) ||
          // MANUAL EDIT: line 2a waits for the alimony agreement's answers (answers.ts).
          (info.alimonyReceived !== undefined && info.alimonyReceivedTaxable === undefined) ||
          (info.hasFarm === true && form["0.line.6"] === undefined) ||
          // MANUAL EDIT: Schedule E filed or still open (an unreadable rental fact), line 41 blank: wait too.
          (info.mustFile?.["schedule-e"]?.value !== false && form["0.line.5"] === undefined) ||
          // MANUAL EDIT: Form 4797 waits on its line 8 answer: line 4 is not known yet.
          info.form4797?.waitsForLine8 === true ||
          // MANUAL EDIT: Form 4684 Part II waits, and Form 4797 does not file: line 4 is not known yet.
          (!form4797Files(info) && scheduleOneLine4FromForm4684(info).waits)
          ? undefined
          : sum(
              form["0.line.1"],
              form["0.line.2a"],
              form["0.line.3"],
              form["0.line.4"],
              form["0.line.5"],
              form["0.line.6"],
              form["0.line.7"],
              form["0.line.9"],
            );
      },
      // MANUAL EDIT: line 11, at most $300 per eligible educator, less Form 8815 line 14 (educatorExpenses.ts).
      "1.line.11": line11,
      // MANUAL EDIT: line 12, Form 2106 line 10's reservist, performing-artist and fee-basis parts (employeeBusinessExpenses.ts).
      "1.line.12": line12,
      /*
       * MANUAL EDIT: "Combine the amounts on line 13 of both Forms 8889 and enter this
       * amount on Schedule 1 (Form 1040), line 13" (irs-8889-inst-2025::sec::how-to-complete-part-i::b01),
       * with the prior-year excess Form 5329 line 43 absorbs (8889/priorExcess.ts).
       */
      "1.line.13": (_, info) => line13OverCopies(info),
      // MANUAL EDIT: line 14 and its storage-fees box (movingExpenses.ts).
      "1.line.14": line14,
      "1.line.14_storage_fees_only": storageFeesOnlyBox,
      /*
       * MANUAL EDIT: line 17 = Form 7206 line 14 of every plan, or the Form 1040
       * worksheet's line 3 (irs-1040-inst-2025::sec::line-17::b04; federal/7206/results.ts).
       */
      "1.line.17": selfEmployedHealthDeduction,
      // MANUAL EDIT: line 18 = 1099-INT box 2 summed (irs-1040-inst-2025::sec::line-18::b01).
      "1.line.18": (_, info) => roundDollars(info.earlyWithdrawalPenalty),
      // MANUAL EDIT: line 21, the Student Loan Interest Deduction Worksheet (studentLoanInterest.ts).
      "1.line.21": line21,
      "1.line.25": (form, info) => {
        // MANUAL EDIT: line 24j holds the total while Form 2555 waits or is a gap.
        const hold = foreignExclusionHold(form, info);
        if (hold !== undefined) return hold === "waiting" ? undefined : hold;
        // MANUAL EDIT: a gap on line 24b, 24c or 24k reaches line 25; a trust K-1 that waits makes it wait.
        const partGap = line25Gap(form, info);
        if (partGap !== undefined) return partGap;
        if (info.section67eWaits) return undefined;
        return sum(
          form["1.line.24a"],
          form["1.line.24b"],
          form["1.line.24c"],
          form["1.line.24d"],
          form["1.line.24e"],
          form["1.line.24f"],
          form["1.line.24g"],
          form["1.line.24h"],
          form["1.line.24i"],
          form["1.line.24j"],
          form["1.line.24k"],
          form["1.line.24z"],
        );
      },
      "1.line.26": (form, info) => {
        // MANUAL EDIT: line 25 holds while Form 2555 waits; line 26 holds with it.
        const hold = foreignExclusionHold(form, info);
        if (hold !== undefined) return hold === "waiting" ? undefined : hold;
        // MANUAL EDIT: line 25's own gap (24b, 24c, 24k) and wait (24k) reach line 26.
        const line25 = line25Gap(form, info);
        if (line25 !== undefined) return line25;
        if (info.section67eWaits) return undefined;
        // MANUAL EDIT: each line is a part, and line 26 waits while one waits (partIITotal.ts).
        return line26(form, info);
      },
    },

    unsupported: {},
  });
}
