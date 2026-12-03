/* Drafted by the write-binding-rules skill. Mark hand edits with // MANUAL EDIT:. */

import { defineForm, type FormAccessor } from "../../defineForm.js";
import { numberOrBlank, roundDollars, sum } from "../../money.js";
import { unsupported, type Unsupported } from "../../types.js";
import { withForm8814 } from "../8814/totals.js";
import { roundedWithReceived } from "../passThrough/receipts.js";
import { adjustmentFormatters, boxLineBindings } from "./boxLines.js";
import type { ScheduleDFilingInfo } from "./filingInfo.js";
import { allowableLoss } from "./lines.js";
import { line11, line4 } from "./otherForms.js";
import { bothGains, line19State, line20Answer, lineOf, rate28Lines } from "./partIII.js";
import { saleDocumentHold } from "./saleDocuments.js";
import type { ScheduleD } from "./types.js";

/*
 * MANUAL EDIT: "If you disposed of any investment in a QOF during the tax year,
 * check the box" (irs-1040sd-inst-2025::sec::disposal-of-qof::b01). Form 8997's
 * facts answer it (qofDisposal), and a fact Form 8997 cannot read is a gap.
 * With nothing to answer it the line waits for the Form 8997 must-file
 * decision, which the resolver asks for (salesInfo.ts).
 */
const qofDisposalAnswer =
  (yes: boolean) =>
  (_: unknown, info: ScheduleDFilingInfo): true | Unsupported | undefined => {
    if (info.qofDisposal === undefined && info.form8997Gap !== undefined) {
      return unsupported(`Form 8997: ${info.form8997Gap}`);
    }
    return info.qofDisposal === yes ? true : undefined;
  };

// MANUAL EDIT: line 22, asked when line 17 is No or skipped (lines 15 and 16 not both gains).
function qualifiedDividendsAnswer(form: FormAccessor<ScheduleD>): boolean | undefined {
  const l15 = form["0.line.15_net_long_term_gain_loss"];
  const l16 = form["1.line.16_combined_gain_loss"];
  if (typeof l15 !== "number" || typeof l16 !== "number") return undefined;
  if (l15 > 0 && l16 > 0) return undefined;
  return (numberOrBlank(form["form-1040.line.3a"]) ?? 0) > 0;
}

/*
 * Lines 7, 15 and 16 hold a sale that a Form 1099-S or a Form 1099-DIV
 * liquidation reports (saleDocuments.ts): a gap, or blank while it waits.
 */
const heldBySaleDocuments =
  (line: (form: FormAccessor<ScheduleD>) => number) =>
  (form: FormAccessor<ScheduleD>, info: ScheduleDFilingInfo): number | Unsupported | undefined => {
    const hold = saleDocumentHold(info.scheduleDSaleDocuments);
    if (hold === undefined) return line(form);
    return "gap" in hold ? unsupported(hold.gap) : undefined;
  };

/* A checkbox of a yes-or-no line: checked for its answer, blank otherwise, the gap kept. */
const checkedFor = (answer: boolean | Unsupported | undefined, box: boolean) =>
  typeof answer === "object" ? answer : answer === box ? true : undefined;

export function register(): void {
  defineForm<ScheduleD, ScheduleDFilingInfo>("schedule-d", {
    bindings: {
      ...boxLineBindings(),
      "0.header.qof_disposal_yes": qofDisposalAnswer(true),
      "0.header.qof_disposal_no": qofDisposalAnswer(false),
      // MANUAL EDIT: concatenate first + last, as on 8949 and Schedule CA.
      "0.header.taxpayer_name": (_, info) =>
        info.taxpayerFirstName && info.taxpayerLastName
          ? `${info.taxpayerFirstName} ${info.taxpayerLastName}`
          : undefined,
      "0.header.ssn": (_, info) => info.taxpayerSSN,
      "0.line.4_short_term_gain_other_forms": (_, info) => line4(info),
      // MANUAL EDIT: a K-1's net short-term and long-term gain (irs-1041k1-inst-2025::sec::boxes-3-and-4a-net-short-term-and-net::b01).
      "0.line.5_net_short_term_passthrough": (_, info) =>
        roundedWithReceived(undefined, info.passThroughShortTermGain),
      // MANUAL EDIT: last year's carryovers, as positive amounts (the form prints the parentheses).
      "0.line.6_short_term_loss_carryover": (_, info) => roundDollars(info.shortTermLossCarryover),
      // MANUAL EDIT: line 6 is entered in parentheses: it reduces line 7.
      "0.line.7_net_short_term_gain_loss": heldBySaleDocuments(
        (form) =>
          sum(
            form["0.line.1a_gain_loss"],
            form["0.line.1b_gain_loss"],
            form["0.line.2_gain_loss"],
            form["0.line.3_gain_loss"],
            form["0.line.4_short_term_gain_other_forms"],
            form["0.line.5_net_short_term_passthrough"],
          ) - sum(form["0.line.6_short_term_loss_carryover"]),
      ),
      "0.line.11_long_term_gain_other_forms": (_, info) => line11(info),
      "0.line.12_net_long_term_passthrough": (_, info) =>
        roundedWithReceived(undefined, info.passThroughLongTermGain),
      /*
       * MANUAL EDIT: routed to the FilingInfo slot (sum of 1099-DIV box 2a), plus
       * each Form 8814 line 10 (irs-8814-inst-2025::sec::line-10::b01, ::line-3::b06).
       */
      "0.line.13_capital_gain_distributions": (_, info) =>
        withForm8814(
          info.form8814Totals,
          roundDollars(info.capitalGainDistributions),
          (figured) => figured.line10,
        ),
      "0.line.14_long_term_loss_carryover": (_, info) => roundDollars(info.longTermLossCarryover),
      // MANUAL EDIT: line 14 is entered in parentheses: it reduces line 15.
      "0.line.15_net_long_term_gain_loss": heldBySaleDocuments(
        (form) =>
          sum(
            form["0.line.8a_gain_loss"],
            form["0.line.8b_gain_loss"],
            form["0.line.9_gain_loss"],
            form["0.line.10_gain_loss"],
            form["0.line.11_long_term_gain_other_forms"],
            form["0.line.12_net_long_term_passthrough"],
            form["0.line.13_capital_gain_distributions"],
          ) - sum(form["0.line.14_long_term_loss_carryover"]),
      ),
      "1.line.16_combined_gain_loss": heldBySaleDocuments((form) =>
        sum(form["0.line.7_net_short_term_gain_loss"], form["0.line.15_net_long_term_gain_loss"]),
      ),
      // MANUAL EDIT: line 17 is answered only when line 16 is a gain (partIII.ts).
      "1.line.17_both_gains_yes": (form) => checkedFor(bothGains(form), true),
      "1.line.17_both_gains_no": (form) => checkedFor(bothGains(form), false),
      "1.line.18_rate_gain_worksheet_amount": (form, info) => lineOf(rate28Lines(form, info).state),
      "1.line.19_unrecaptured_sec1250_gain": (form, info) => lineOf(line19State(form, info)),
      "1.line.20_use_qual_div_worksheet_yes": (form, info) =>
        checkedFor(line20Answer(form, info), true),
      "1.line.20_use_qual_div_worksheet_no": (form, info) =>
        checkedFor(line20Answer(form, info), false),
      // MANUAL EDIT: a loss on line 16, limited to $3,000 ($1,500 MFS), as a positive amount.
      "1.line.21_allowable_loss": (form, info) =>
        allowableLoss(form["1.line.16_combined_gain_loss"], info.filingStatus),
      "1.line.22_qualified_dividends_yes": (form) =>
        qualifiedDividendsAnswer(form) === true ? true : undefined,
      "1.line.22_qualified_dividends_no": (form) =>
        qualifiedDividendsAnswer(form) === false ? true : undefined,
    },
    formatters: adjustmentFormatters(),
  });
}
