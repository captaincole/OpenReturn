import { defineForm } from "../../defineForm.js";
import { numberOrBlank, sum } from "../../money.js";
import { unsupported } from "../../types.js";
import { SSN } from "../../values.js";
import { foreignTaxCredit } from "../1116/credit.js";
import { blankForZero } from "../3800/cells.js";
import { line6aFrom3800 } from "../3800/receivers.js";
import { line12From4136 } from "../4136/receivers.js";
import { line5aFrom5695 } from "../5695/receivers.js";
import { mortgageCreditGap } from "../8396/creditGap.js";
import { SCHEDULE_3_LINE_13Z_TEXT } from "../8689/results.js";
import { line6bFrom8801 } from "../8801/credit.js";
import { line6iFrom8834 } from "../8834/credit.js";
import { line6cFrom8839 } from "../8839/receivers.js";
import { line6hFrom8859 } from "../8859/creditLimit.js";
import { LINE_19_ID, nonrefundableCreditGap } from "../8863/credit.js";
import { creditGap, LINE_12_ID } from "../8880/credit.js";
import { line6jFrom8911 } from "../8911/credit.js";
import { line6kFrom8912 } from "../8912/credit.js";
import { personalCredit } from "../8936/credit.js";
import { line6lFrom8978 } from "../8978/receivers.js";
import type { Schedule3FilingInfo } from "./filingInfo.js";
import {
  line10,
  line11,
  line13a,
  line13b,
  line13c,
  line13d,
  line13z,
  line14,
  line9From8962,
  partTwoTotal,
} from "./partTwo.js";
import type { Schedule3 } from "./types.js";

/* A line 13 amount that waits prints blank; line 15 waits with it (partTwo.ts). */
const shown = <T>(value: T | "waits"): T | undefined => (value === "waits" ? undefined : value);

/*
 * Each line 6 credit comes from its own form; with no such form the line is
 * blank, since nothing applies (a source form's gap stays a gap here).
 */
export function register(): void {
  defineForm<Schedule3, Schedule3FilingInfo>("schedule-3", {
    bindings: {
      "0.header.name": (_, info) =>
        info.taxpayerFirstName && info.taxpayerLastName
          ? `${info.taxpayerFirstName} ${info.taxpayerLastName}`
          : undefined,
      "0.header.ssn": (_, info) => info.taxpayerSSN,
      /*
       * MANUAL EDIT: the foreign tax credit: Form 1116 line 35, or with the election
       * the smaller of the foreign tax and the regular tax
       * (irs-1116-inst-2025::sec::publications-see-pub-514-foreign-tax-credit-for::b03).
       * Blank with no foreign tax; a Form 1116 gap stays a gap here. A trust K-1's
       * foreign taxes are one of Form 1116's sources; an S corporation's need
       * Schedule K-3, a gap (1116/sources.ts).
       */
      "0.line.1": (form, info) => foreignTaxCredit(form, info),
      // MANUAL EDIT: Form 2441 line 11 ("Also enter ... on Schedule 3 (Form 1040), line 2").
      "0.line.2": (form) => numberOrBlank(form["form-2441.0.line.11_dependent_care_credit"]),
      /*
       * MANUAL EDIT: Form 8801 line 25 ("Also enter this amount on your 2025 Schedule 3
       * (Form 1040), line 6b"; irs-1040-inst-2025::sec::line-6b::b01). Blank without Form 8801.
       */
      "0.line.6b": (form, info) => line6bFrom8801(form, info)?.value,
      // MANUAL EDIT: Schedule R line 22 ("Also enter this amount on Schedule 3 (Form 1040), line 6d").
      "0.line.6d": (form) => numberOrBlank(form["schedule-r.1.line.22_credit"]),
      // MANUAL EDIT: Form 8839 line 18 ("here and on Schedule 3 (Form 1040), line 6c"); blank without it.
      "0.line.6c": (form, info) => line6cFrom8839(form, info)?.value,
      /*
       * Line 6e: "Line 6e has been reserved for future use"
       * (irs-1040-inst-2025::sec::line-6e::b01). Blank by rule.
       */
      "0.line.6e": () => undefined,
      /*
       * MANUAL EDIT: Form 8396 line 9 ("Also include this amount on Schedule 3 (Form 1040), line 6g").
       * When line 9 is an engine gap, so is this line, with the same reason.
       */
      "0.line.6g": (form, info) => {
        const gap = mortgageCreditGap(form, info);
        if (gap !== undefined) return unsupported(gap);
        return numberOrBlank(form["form-8396.0.line.9_current_year_mortgage_interest_credit"]);
      },
      /*
       * MANUAL EDIT: Form 8859 line 3 ("Include this amount on Schedule 3 (Form 1040),
       * line 6h", irs-8859-form-2025::sec::face-page-1::b01). A Form 8859 gap stays a
       * gap here; blank without Form 8859.
       */
      "0.line.6h": (form, info) => line6hFrom8859(form, info)?.value,
      /*
       * MANUAL EDIT: Form 8880 line 12 ("here and on Schedule 3 (Form 1040), line 4",
       * irs-8880-form-2025::sec::face-page-1::b02). Blank when no credit; a gap
       * in Form 8880 stays a gap here.
       */
      "0.line.4": (form, info) => numberOrBlank(form[LINE_12_ID]) ?? creditGap(form, info),
      /*
       * MANUAL EDIT: Form 8863 line 19 ("here and on Schedule 3 (Form 1040), line 3",
       * irs-8863-inst-2025::sec::line-19::b01). Blank when the form does not file; a
       * gap in Form 8863 stays a gap here.
       */
      "0.line.3": (form, info) =>
        numberOrBlank(form[LINE_19_ID]) ?? nonrefundableCreditGap(form, info),
      /*
       * MANUAL EDIT: the general business credit, Form 3800 line 38
       * (irs-1040-inst-2025::sec::line-6a::b01). A Form 3800 gap stays a gap here;
       * blank without Form 3800.
       */
      "0.line.6a": (form, info) => line6aFrom3800(form, info)?.value,
      /*
       * MANUAL EDIT: Form 8936 line 13 ("here and on Schedule 3 (Form 1040), line 6f")
       * and line 18 ("... line 6m"); irs-1040-inst-2025::sec::line-6f::b01, line-6m::b01.
       */
      "0.line.6f": (form, info) => personalCredit(form, info, "III"),
      "0.line.6m": (form, info) => personalCredit(form, info, "IV"),
      /*
       * MANUAL EDIT: Form 8834 line 7 ("Report this amount on Schedule 3 (Form 1040), line 6i";
       * irs-1040-inst-2025::sec::line-6i::b01); blank for 0 and without Form 8834.
       */
      "0.line.6i": (form, info) => blankForZero(line6iFrom8834(form, info)?.value),
      // MANUAL EDIT: Form 8911 line 10 ("here and on Schedule 3 (Form 1040), line 6j"); blank without it.
      "0.line.6j": (form, info) => line6jFrom8911(form, info)?.value,
      /*
       * MANUAL EDIT: line 6l, "Enter the amount from Form 8978, line 14" when it is
       * negative, up to Form 1040 line 18 (irs-1040-inst-2025::sec::line-6l::b01,
       * ::line-9-3::b01; federal/8978/receivers.ts). Blank without Form 8978.
       */
      "0.line.6l": (form, info) => {
        const received = line6lFrom8978(form, info);
        return received === "none" ? undefined : received;
      },
      // MANUAL EDIT: Form 8912 line 12 ("Report this amount on Schedule 3 (Form 1040), line 6k"); blank without it.
      "0.line.6k": (form, info) => line6kFrom8912(form, info)?.value,
      /*
       * Line 6z: "Leave line 6z blank" (irs-1040-inst-2025::sec::line-6z::b01).
       * Blank by rule: the 2025 instructions send no credit to it.
       */
      "0.line.6z_description": () => undefined,
      "0.line.6z_amount": () => undefined,
      /*
       * MANUAL EDIT: Form 4136 line 17 ("Enter here and on Schedule 3 (Form 1040), line 12",
       * irs-1040-inst-2025::sec::line-12-3::b01), in whole dollars (federal/4136/receivers.ts).
       * Blank without Form 4136; a Form 4136 gap stays a gap here.
       */
      "0.line.12": (_, info) => line12From4136(info)?.value,
      // MANUAL EDIT: line 9, Form 8962 line 26 (irs-1040-inst-2025::sec::line-9-3::b02; partTwo.ts).
      "0.line.9": (form, info) => line9From8962(form, info),
      // MANUAL EDIT: line 10, the payment with an extension (irs-1040-inst-2025::sec::line-10-4::b01).
      "0.line.10": (_, info) => line10(info),
      /*
       * MANUAL EDIT: line 11, the excess social security tax of each spouse with
       * two or more employers (irs-1040-inst-2025::sec::line-11-2::b01;
       * excessSocialSecurity.ts). One employer that withheld too much: no amount.
       */
      "0.line.11": (_, info) => line11(info),
      // Lines 13a to 13d and 14 (partTwo.ts, resolvePartTwo.ts).
      "0.line.13a": (_, info) => line13a(info),
      "0.line.13b": (_, info) => line13b(info),
      "0.line.13c": (form, info) => shown(line13c(form, info)),
      "0.line.13d": (_, info) => line13d(info),
      /*
       * MANUAL EDIT: line 15, "Add lines 9 through 12 and 14", the same total Form
       * 1040 line 31 takes (partTwo.ts).
       */
      "0.line.15": (form, info) => partTwoTotal(form, info),
      /*
       * MANUAL EDIT: line 13z, "Enter 'Form 8689' and the amount paid", Form 8689
       * lines 41 and 46 (irs-1040-inst-2025::sec::line-13z::b01; federal/8689/results.ts),
       * or the section 960(c) gap; line 14, lines 13a to 13z (partTwo.ts).
       */
      "0.line.13z_description": (form, info) => {
        const credit = shown(line13z(form, info));
        return typeof credit === "number" ? SCHEDULE_3_LINE_13Z_TEXT : credit;
      },
      "0.line.13z_amount": (form, info) => shown(line13z(form, info)),
      "0.line.14": (form, info) => shown(line14(form, info)),
      /*
       * MANUAL EDIT: Form 5695 line 15 ("Also include this amount on Schedule 3
       * (Form 1040), line 5a"). Blank with no Part I; a line 14 gap stays a gap here.
       */
      "0.line.5a": (form, info) => line5aFrom5695(form, info),
      "0.line.5b": (form) => {
        const value = form["form-5695.3.line.32"];
        return typeof value === "number" ? value : undefined;
      },
      "0.line.7": (form) => {
        const parts = [
          form["0.line.6a"],
          form["0.line.6b"],
          form["0.line.6c"],
          form["0.line.6d"],
          form["0.line.6f"],
          form["0.line.6g"],
          form["0.line.6h"],
          form["0.line.6i"],
          form["0.line.6j"],
          form["0.line.6k"],
          form["0.line.6l"],
          form["0.line.6m"],
          form["0.line.6z_amount"],
        ];
        return parts.every((part) => part === undefined) ? undefined : sum(...parts);
      },
      "0.line.8": (form) => {
        const parts = [
          form["0.line.1"],
          form["0.line.2"],
          form["0.line.3"],
          form["0.line.4"],
          form["0.line.5a"],
          form["0.line.5b"],
          form["0.line.7"],
        ];
        return parts.every((part) => part === undefined) ? undefined : sum(...parts);
      },
    },

    formatters: {
      "0.header.ssn": (value) => SSN.format(value as Parameters<typeof SSN.format>[0]),
    },

    unsupported: {},
  });
}
