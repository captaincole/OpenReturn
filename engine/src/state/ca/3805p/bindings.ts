/* Drafted by the write-binding-rules skill. Mark hand edits with // MANUAL EDIT:. */

import { defineForm } from "../../../defineForm.js";
import { atLeast, roundDollars } from "../../../money.js";
import { unsupported } from "../../../types.js";
import { withRdpPartnerGaps } from "../schedule-rdp/rdpFiling.js";
import type { Form3805pFilingInfo } from "./filingInfo.js";
import { partIIBindings } from "./partII.js";
import { msaOwner, partIIIBindings } from "./partIII.js";
import type { Form3805p } from "./types.js";

/*
 * Part I line 4: "Multiply line 3 by 2½% (.025)"; a distribution "from a SIMPLE
 * IRA received within 2 years from the date you first participated in the plan"
 * takes 6% instead (ca-3805p-inst-2025::sec::line-2-early-distributions-not-subject-to-additional-tax::b06).
 * Box 7 code S means exactly that case (the 1099-R code table), so the code is
 * the participation-date fact.
 */
const CA_EARLY_DISTRIBUTION_TAX_RATE = 0.025;
const CA_SIMPLE_IRA_EARLY_TAX_RATE = 0.06;

/*
 * The header names the person who took the distribution: "Each spouse/RDP must
 * complete a separate form FTB 3805P for taxes attributable to his or her
 * distribution" (ca-3805p-inst-2025::sec::b-who-must-file::b03). The resolver
 * sets the owner when one person took every early distribution.
 */
function ownerField<T>(info: Form3805pFilingInfo, taxpayer: T, spouse: T): T | undefined {
  /*
   * MANUAL EDIT: with no early distribution, the person with the MSA (Part III),
   * then the one person with an education or ABLE amount (Part II).
   */
  const msa = msaOwner(info);
  const education = info.educationAbleOwners ?? [];
  const owner =
    info.earlyDistributionOwner ??
    (typeof msa === "string" ? msa : undefined) ??
    (education.length === 1 ? education[0] : undefined);
  if (owner === undefined) return undefined;
  return owner === "spouse" ? spouse : taxpayer;
}

/* An exception covers a row the engine cannot figure: lines 2–4 are unsupported for that reason. */
const exclusionGap = (info: Form3805pFilingInfo) => {
  const exclusion = info.earlyDistributionExclusion;
  return exclusion?.status === "gap" ? unsupported(exclusion.reason) : undefined;
};
export function register(): void {
  defineForm<Form3805p, Form3805pFilingInfo>("form-3805p", {
    bindings: withRdpPartnerGaps("form-3805p", {
      // MANUAL EDIT: Part II and the signature area (partII.ts).
      ...partIIBindings,
      ...partIIIBindings,
      "0.header.first_name": (_, info) =>
        ownerField(info, info.taxpayerFirstName, info.spouseFirstName),
      "0.header.middle_initial": (_, info) =>
        ownerField(info, info.taxpayerMiddleInitial, info.spouseMiddleInitial),
      "0.header.last_name": (_, info) =>
        ownerField(info, info.taxpayerLastName, info.spouseLastName),
      "0.header.ssn": (_, info) => ownerField(info, info.taxpayerSSN, info.spouseSSN),
      // The engine prepares an original form, never an amended one.
      "0.header.is_amended_form": () => false,
      "0.header.address": (_, info) => info.homeAddressLine1,
      "0.header.apartment": (_, info) => info.homeAddressApt,
      "0.header.city": (_, info) => info.homeAddressCity,
      "0.header.state": (_, info) => info.homeAddressState,
      "0.header.zip": (_, info) => info.homeAddressZip,

      /*
       * ca-3805p-inst-2025::sec::line-1-early-distributions-included-in-income::b01:
       * "the amount of early distributions included in income ... before you reached age 59½".
       */
      "0.part1.line_1_early_distributions_in_income": (_, info) =>
        info.earlyDistributionsInIncome === undefined || info.earlyDistributionsInIncome <= 0
          ? undefined
          : roundDollars(info.earlyDistributionsInIncome),
      /*
       * MANUAL EDIT: ca-3805p-inst-2025::sec::line-2-early-distributions-not-subject-to-additional-tax::b01:
       * "Enter on line 2 the amount not subject to additional tax. In the box on
       * line 2, enter the applicable exception number (01 – 25) ... If more than
       * one exception applies, enter 99." exceptions.ts reads the facts; blank
       * when no exception California allows applies.
       */
      "0.part1.line_2_distributions_not_subject_to_tax": (_, info) => {
        const exclusion = info.earlyDistributionExclusion;
        return exclusion?.status === "excluded" ? exclusion.amount : exclusionGap(info);
      },
      "0.part1.line_2_exception_number": (_, info) => {
        const exclusion = info.earlyDistributionExclusion;
        return exclusion?.status === "excluded" ? exclusion.number : exclusionGap(info);
      },
      /*
       * ca-3805p-inst-2025::sec::line-2-early-distributions-not-subject-to-additional-tax::b06:
       * "Line 3 – Subtract ... line 2 from ... line 1". A blank line 2 (no exception) reads as zero.
       */
      "0.part1.line_3_amount_subject_to_additional_tax": (form, info) => {
        const gap = exclusionGap(info);
        if (gap) return gap;
        const line1 = form["0.part1.line_1_early_distributions_in_income"];
        if (line1 === undefined || info.earlyDistributionExclusion?.status === "pending")
          return undefined;
        return atLeast(0, line1 - (form["0.part1.line_2_distributions_not_subject_to_tax"] ?? 0));
      },
      "0.part1.line_4_early_distribution_tax_due": (form, info) => {
        const gap = exclusionGap(info);
        if (gap) return gap;
        const line3 = form["0.part1.line_3_amount_subject_to_additional_tax"];
        if (line3 === undefined) return undefined;
        const simple = Math.min(line3, info.simpleIraEarlyDistributions ?? 0);
        return roundDollars(
          simple * CA_SIMPLE_IRA_EARLY_TAX_RATE + (line3 - simple) * CA_EARLY_DISTRIBUTION_TAX_RATE,
        );
      },
    }),
  });
}
