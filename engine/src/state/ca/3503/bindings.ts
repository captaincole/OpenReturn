/*
 * FTB 3503, Natural Heritage Preservation Credit, for a Form 540 individual.
 * Part I copies the WCB certificate; lines 1 to 6 add the credit from the
 * approved fair market value, the pass-through credits and last year's
 * carryover (figures.ts, lines.ts). Line 7a is the credit Schedule P (540)
 * Section B2 or the tax left lets the return use (creditUsed.ts); line 8
 * carries the rest to 2026.
 */

import { defineForm, type BindingFn, type FormAccessor } from "../../../defineForm.js";
import { namesOnCaliforniaReturn } from "../../../federal/returnNames.js";
import type { Unsupported } from "../../../types.js";
import { withRdpPartnerGaps } from "../schedule-rdp/rdpFiling.js";
import { naturalHeritageCreditAvailable, naturalHeritageCreditUsed } from "./creditUsed.js";
import {
  carryoverOf,
  contributionOf,
  line1Of,
  line2Of,
  line3Of,
  line4Of,
  line6Of,
  type Info,
} from "./figures.js";
import type { NaturalHeritageContribution } from "./filingInfo.js";
import {
  ASSIGNED_CREDIT_OF_AN_INDIVIDUAL,
  line1,
  line5,
  line8,
  NOTHING_ELECTED_REFUNDABLE,
} from "./lines.js";
import type { Form3503 } from "./types.js";

type Form = FormAccessor<Form3503>;
type Bindings = Partial<{ [K in keyof Form3503]: BindingFn<Form3503, Info, K> }>;

const isGap = (value: unknown): value is Unsupported =>
  typeof value === "object" && value !== null && "unsupported" in value;

const read = (form: Form) => (fieldId: string) => form[fieldId];

/* One Part I entry of the contribution; blank with none, the gap with more than one. */
const partI =
  <T>(pick: (contribution: NaturalHeritageContribution) => T) =>
  (_: Form, info: Info): T | Unsupported | undefined => {
    const contribution = contributionOf(info);
    if (contribution === null || contribution === undefined) {
      const [only] = info.naturalHeritage?.contributions ?? [];
      // The date waits, but the other entries copy as stated.
      return contribution === undefined && only !== undefined ? pick(only) : undefined;
    }
    return isGap(contribution) ? contribution : pick(contribution);
  };

/*
 * The header: the names on the return and the taxpayer's number. An
 * individual files with an SSN or ITIN; the Secretary of State file number is
 * for an LLC or a corporation, so it is blank.
 */
const header: Bindings = {
  "0.header.id_number_type": () => "ssn_or_itin",
  "0.header.id_number": (_, info) => info.taxpayerSSN,
  "0.header.name_on_return": (_, info) => namesOnCaliforniaReturn(info),
  "0.header.sos_file_number": () => undefined,
};

/*
 * Part I: "Enter the following information from the certificate you received
 * from the WCB: Name of donor, Type of property donated, Date donation was
 * accepted, Approved fair market value amount, Project name, WCB ID #"
 * (ca-3503-form-2025::sec::specific-line-instructions::b01).
 */
const partIBindings: Bindings = {
  "0.part1.donor_name": partI((row) => row.donorName),
  "0.part1.donated_property_type": partI((row) => row.propertyType),
  "0.part1.donation_accepted_date": partI((row) => row.acceptedDate),
  "0.part1.fair_market_value": partI((row) =>
    row.fairMarketValue === undefined ? undefined : line1(row.fairMarketValue),
  ),
  "0.part1.project_name": partI((row) => row.projectName),
  "0.part1.wcb_id": partI((row) => row.wcbId),
};

/* Line 7a, or its gap; undefined while it waits. */
function claimed(form: Form, info: Info): number | Unsupported | undefined {
  const available = line6Of(info);
  if (typeof available !== "number") return available;
  if (available <= 0) return 0;
  return naturalHeritageCreditUsed(read(form), info);
}

/*
 * Line 7c: "enter the amount of credit that would have otherwise been
 * available to reduce tax in this tax year but for the $5,000,000 credit
 * limitation. Do not include credit limited by your tax"
 * (ca-3503-form-2025::sec::line-7c::b01). The limit can bind only above
 * $5,000,000 of tax, which is a gap (creditUsed.ts); below it nothing is
 * disallowed, so 0.
 */
function electedRefundable(form: Form, info: Info): number | Unsupported | undefined {
  const available = naturalHeritageCreditAvailable(read(form), info);
  if (isGap(available)) return available;
  return available === undefined ? undefined : NOTHING_ELECTED_REFUNDABLE;
}

const lines: Bindings = {
  "0.line.1_fair_market_value": (_, info) => line1Of(info),
  "0.line.2_current_year_credit": (_, info) => line2Of(info),
  "0.line.3_pass_through_credit_k1": (_, info) => line3Of(info),
  "0.line.4_total_current_year_credit": (_, info) => line4Of(info),
  "0.line.5_credit_carryover_prior_year": (_, info) => {
    const carryover = carryoverOf(info);
    return typeof carryover !== "number" ? carryover : line5(carryover);
  },
  "0.line.6_total_available_credit": (_, info) => line6Of(info),
  "0.line.7a_credit_claimed": (form, info) => claimed(form, info),
  // "If you are not a corporation, enter 0" (the form; ca-3503-form-2025::sec::line-7b::b01).
  "0.line.7b_total_credit_assigned": () => ASSIGNED_CREDIT_OF_AN_INDIVIDUAL,
  "0.line.7c_credit_elected_refundable": (form, info) => {
    const available = line6Of(info);
    if (typeof available !== "number") return available;
    return available <= 0 ? NOTHING_ELECTED_REFUNDABLE : electedRefundable(form, info);
  },
  /*
   * Line 8: line 6 less lines 7a to 7c. "Credit limited by your tax liability
   * cannot be included in an election for refundable credit. ... They can,
   * however, be carried over for future years. Include any such amounts here"
   * (ca-3503-form-2025::sec::line-8::b01).
   */
  "0.line.8_credit_carryover_future_years": (form, info) => {
    const available = line6Of(info);
    if (typeof available !== "number") return available;
    const used = claimed(form, info);
    if (typeof used !== "number") return used;
    const elected = available <= 0 ? NOTHING_ELECTED_REFUNDABLE : electedRefundable(form, info);
    if (typeof elected !== "number") return elected;
    return line8(available, used, ASSIGNED_CREDIT_OF_AN_INDIVIDUAL, elected);
  },
};

export function register(): void {
  defineForm<Form3503, Info>("form-3503", {
    bindings: withRdpPartnerGaps("form-3503", { ...header, ...partIBindings, ...lines }),
  });
}
