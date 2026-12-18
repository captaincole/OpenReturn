/* Drafted by the write-binding-rules skill. Mark hand edits with // MANUAL EDIT:. */

import { defineForm } from "../../defineForm.js";
import { sum } from "../../money.js";
import { namesOnReturn } from "../returnNames.js";
import { magiExcess, niitTax, niitTaxBase } from "./core.js";
import { line10, line9b } from "./deductions.js";
import { jointElectionBox, line14Threshold, separateSpouseGap } from "./elections.js";
import type { Form8960FilingInfo } from "./filingInfo.js";
import { line5b, line5bWaits } from "./line5b.js";
import {
  netInvestmentIncome,
  nonpassiveK1Adjustments,
  nonpassiveRentalAdjustments,
} from "./lines.js";
import { line13, line3, line5c, line7, line8, line9c } from "./modifications.js";
import { pficBindings } from "./pficLines.js";
import { tradingProfit } from "./traders.js";
import type { Form8960 } from "./types.js";

/*
 * MANUAL EDIT: lines 18a to 21. "Estates and trusts complete lines 18–21"
 * (irs-8960-inst-2025::sec::estates-and-trusts::b01), and line 12 tells
 * "Individuals, complete lines 13–17. Estates and trusts, complete lines
 * 18a–21" (the form face). The engine prepares an individual's return, so
 * each line is blank by rule.
 */
const estateOrTrustOnly = (): undefined => undefined;

export function register(): void {
  defineForm<Form8960, Form8960FilingInfo>("form-8960", {
    bindings: {
      ...pficBindings,
      // MANUAL EDIT: the names on the return, both spouses' on a joint return (returnNames.ts).
      "0.header.taxpayer_name": (_, info) => namesOnReturn(info),
      "0.header.ssn_or_ein": (_, info) => info.taxpayerSSN,
      // MANUAL EDIT: the section 6013(g) and (h) boxes and their effect (elections.ts).
      "0.header.election_6013g": jointElectionBox("section_6013g"),
      "0.header.election_6013h": jointElectionBox("section_6013h"),
      "0.line.1": (form) => sum(form["form-1040.line.2b"]),
      "0.line.2": (form) => sum(form["form-1040.line.3b"]),
      // MANUAL EDIT: 1099-R box 2a with code D in box 7 (modifications.ts).
      "0.line.3": (_, info) => line3(info),
      // MANUAL EDIT: a filed Schedule E whose Schedule 1 line 5 is still blank makes line 4a wait.
      "0.line.4a": (form, info) =>
        info.mustFile?.["schedule-e"]?.value !== false && form["schedule-1.0.line.5"] === undefined
          ? undefined
          : sum(
              form["schedule-1.0.line.3"],
              form["schedule-1.0.line.5"],
              form["schedule-1.0.line.6"],
            ),
      /*
       * MANUAL EDIT: irs-8960-inst-2025::sec::line-4b-adjustment-for-net-income-or-loss::b01,
       * ::b02: nonpassive section 162 income goes on line 4b as a negative, a loss as a
       * positive. Line G "Yes" makes a Schedule C business nonpassive; a passive one's
       * line 31 stays in NII (passiveScheduleCProfit). A farm's
       * line 34 reaches Schedule 1 line 6 only with line E "Yes" (a passive farm is a
       * gap), so line 6 comes out the same way. A business of trading in financial
       * instruments keeps its profit in NII (traders.ts); its loss comes out with
       * the rest, and line 10 deducts what its worksheet allows. A K-1's
       * nonpassive trade or business income or loss on Schedule E Part II comes out
       * the same way (lines.ts nonpassiveK1Adjustments).
       */
      "0.line.4b": (form, info) => {
        const scheduleC = form["schedule-1.0.line.3"];
        if (info.scheduleCNonpassive === true && typeof scheduleC !== "number") return undefined;
        const rentals = nonpassiveRentalAdjustments(form, info.rentalProperties ?? [], info);
        if (rentals === undefined) return undefined;
        const k1s = nonpassiveK1Adjustments(info.passThroughBusiness);
        if (k1s === undefined || !Array.isArray(k1s)) return k1s;
        const trading = tradingProfit(info.tradingBusinesses ?? []);
        if (trading === undefined) return undefined;
        // Line 3 less the passive businesses' line 31, which stays in NII (mustFile.ts).
        const passive = info.passiveScheduleCProfit ?? 0;
        const business =
          info.scheduleCNonpassive === true &&
          typeof scheduleC === "number" &&
          scheduleC !== trading + passive
            ? 0 - (scheduleC - passive - trading)
            : undefined;
        const farm = form["schedule-1.0.line.6"];
        const farmAdjustment = typeof farm === "number" ? 0 - farm : undefined;
        return business === undefined &&
          farmAdjustment === undefined &&
          rentals.length === 0 &&
          k1s.length === 0
          ? undefined
          : sum(business, farmAdjustment, ...rentals, ...k1s);
      },
      "0.line.4c": (form) => sum(form["0.line.4a"], form["0.line.4b"]),
      "0.line.5a": (form) => sum(form["form-1040.line.7a"], form["schedule-1.0.line.4"]),
      // MANUAL EDIT: a nonpassive business's Form 4797 gain or loss, a non-section 1411 business's Form 6252 income and a QEF's line 7c come out (line5b.ts).
      "0.line.5b": line5b,
      // MANUAL EDIT: the worksheet line 3(d) the taxpayer states (modifications.ts).
      "0.line.5c": line5c,
      // MANUAL EDIT: line 5d waits while a Form 4797 sale's business or a Form 6252 sale's line 2(d) answer is missing.
      "0.line.5d": (form, info) =>
        line5bWaits(info)
          ? undefined
          : sum(form["0.line.5a"], form["0.line.5b"], form["0.line.5c"]),
      // MANUAL EDIT: Form 8814 line 12, K-1 box 14 code H and the stated modifications (modifications.ts).
      "0.line.7": line7,
      "0.line.8": line8,
      "0.line.9d": (form) => sum(form["0.line.9a"], form["0.line.9b"], form["0.line.9c"]),
      // MANUAL EDIT: line 10 = the stated modifications and the early withdrawal penalty (deductions.ts).
      "0.line.10": line10,
      "0.line.11": (form) => sum(form["0.line.9d"], form["0.line.10"]),
      // MANUAL EDIT: the separate-spouse gap (elections.ts) holds line 12 too.
      "0.line.12": (form, info) =>
        separateSpouseGap(info) ?? netInvestmentIncome(form["0.line.8"], form["0.line.11"]),
      // MANUAL EDIT: the Line 13—MAGI Worksheet (modifications.ts).
      "0.line.13": line13,
      // MANUAL EDIT: statutory thresholds, not indexed for inflation; $125,000 for the U.S. spouse without the NIIT election (elections.ts).
      "0.line.14": (_, info) => line14Threshold(info),
      // MANUAL EDIT: line 9a = Schedule A line 9; blank when Schedule A is not filed.
      "0.line.9a": (form) => {
        const value = form["schedule-a.0.line.9_investment_interest"];
        return typeof value === "number" ? value : undefined;
      },
      // MANUAL EDIT: line 9b = the taxpayer's allocation, capped at the taxes deducted (deductions.ts).
      "0.line.9b": line9b,
      // MANUAL EDIT: the allowed miscellaneous investment expenses the taxpayer states (modifications.ts).
      "0.line.9c": line9c,
      // MANUAL EDIT: line 16 = smaller of line 12 or line 15.
      "0.line.16": (form) => {
        const nii = form["0.line.12"];
        const excess = form["0.line.15"];
        return typeof nii === "number" && typeof excess === "number"
          ? niitTaxBase(nii, excess)
          : undefined;
      },
      // MANUAL EDIT: line 17 = line 16 × 3.8% (exact 38/1000 ratio).
      "0.line.17": (form) => {
        const base = form["0.line.16"];
        return typeof base === "number" ? niitTax(base) : undefined;
      },
      // MANUAL EDIT: line 15 waits while line 13 is blank or a gap, so line 17 never shows a $0 it did not figure.
      "0.line.15": (form) => {
        const magi = form["0.line.13"];
        if (typeof magi !== "number") return undefined;
        const threshold = form["0.line.14"];
        return magiExcess(magi, typeof threshold === "number" ? threshold : 0);
      },
      "0.line.18a": estateOrTrustOnly,
      "0.line.18b": estateOrTrustOnly,
      "0.line.18c": estateOrTrustOnly,
      "0.line.19a": estateOrTrustOnly,
      "0.line.19b": estateOrTrustOnly,
      "0.line.19c": estateOrTrustOnly,
      "0.line.20": estateOrTrustOnly,
      "0.line.21": estateOrTrustOnly,
    },
    /*
     * MANUAL EDIT: "Attach Form 8960 to your return if your modified adjusted
     * gross income (MAGI) is greater than the applicable threshold amount"
     * (irs-8960-inst-2025::sec::who-must-file::b01): line 15, MAGI less the
     * threshold, holds an amount above 0. The resolver tests an upper bound of
     * MAGI, so the form leaves the return when the figured line 15 is 0.
     */
    filesOnlyWithAmountOn: "form-8960.0.line.15",
  });
}
