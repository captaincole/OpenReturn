/*
 * FTB 3835, State Historic Rehabilitation Tax Credit, for a Form 540
 * individual. The credit runs "For taxable years beginning on or after
 * January 1, 2021" (ca-3835-inst-2025::sec::important-information::b01), so a
 * 2025 return has a current credit and a carryover. Lines 1 to 4 add the
 * CTCAC allocation, the pass-through credit and last year's carryover
 * (creditUsed.ts). Line 5a is the credit Schedule P (540) Section B2, or the
 * tax left, lets the return use. Line 6 carries the rest; line 7 is the
 * recapture, which goes to Form 540 line 63.
 */

import { defineForm, type BindingFn, type FormAccessor } from "../../../defineForm.js";
import { isGap } from "../../../federal/3800/cells.js";
import { namesOnCaliforniaReturn } from "../../../federal/returnNames.js";
import type { Unsupported } from "../../../types.js";
import { withRdpPartnerGaps } from "../schedule-rdp/rdpFiling.js";
import {
  historicRehabCreditAvailable,
  historicRehabCreditUsed,
  historicRehabLine2,
  historicRehabLine3,
  historicRehabLines,
  otherConfirmationNumbersGap,
  type Info,
} from "./creditUsed.js";
import {
  ASSIGNED_CREDIT_OF_AN_INDIVIDUAL,
  dispositionRecapture,
  ELECTED_REFUNDABLE_UNDER_THE_LIMIT,
  line6,
  residenceRecapture,
} from "./lines.js";
import type { Form3835 } from "./types.js";

type Form = FormAccessor<Form3835>;
type Bindings = Partial<{ [K in keyof Form3835]: BindingFn<Form3835, Info, K> }>;

const reader = (form: Form) => (fieldId: string) => form[fieldId];

/* Line 5a, or its gap; undefined while it waits. */
function claimed(form: Form, info: Info): number | Unsupported | undefined {
  const read = reader(form);
  const lines = historicRehabLines(read, info);
  if (lines === undefined || isGap(lines)) return lines;
  const otherNumbers = otherConfirmationNumbersGap(info);
  if (otherNumbers !== undefined) return otherNumbers;
  if (lines.line4 <= 0) return 0;
  return historicRehabCreditUsed(read, info);
}

/*
 * Line 5c. Below the $5,000,000 limit nothing is disallowed, so nothing is
 * elected; above it, or on a return the credit does not handle, the gap of
 * line 4's credit (creditUsed.ts).
 */
function refundable(form: Form, info: Info): number | Unsupported | undefined {
  const available = historicRehabCreditAvailable(reader(form), info);
  if (available === undefined || isGap(available)) return available;
  return ELECTED_REFUNDABLE_UNDER_THE_LIMIT;
}

/*
 * Line 7: the recapture of the event stated, else blank (ca-3835-inst-2025::sec::line-7-credit-recapture::b01).
 * A qualified residence not used as the principal residence recaptures the
 * credit allowed; a disposition, the IRC section 50(a) share of it (lines.ts).
 * When another confirmation number requires a separate FTB 3835, line 7 carries
 * that gap so Form 540 line 63 / Form 540NR line 73 do not omit the other form.
 */
export function line7Recapture(info: Info): number | Unsupported | undefined {
  const otherNumbers = otherConfirmationNumbersGap(info);
  if (otherNumbers !== undefined) return otherNumbers;
  const recapture = info.historicRehab?.recapture;
  if (recapture === undefined) return undefined;
  if (recapture.event === "residence_not_principal") {
    return residenceRecapture(recapture.creditAllowed);
  }
  return dispositionRecapture(
    recapture.creditAllowed,
    recapture.placedInService as string,
    recapture.eventDate as string,
  );
}

const lines: Bindings = {
  "0.line.1_ctcac_allocated_credit": (form, info) => {
    const computed = historicRehabLines(reader(form), info);
    return computed === undefined || isGap(computed) ? computed : computed.line1;
  },
  "0.line.2_pass_through_credit_k1": (_, info) => historicRehabLine2(info),
  "0.line.3_credit_carryover_prior_year": (_, info) => historicRehabLine3(info),
  "0.line.4_total_available_credit": (form, info) => {
    const computed = historicRehabLines(reader(form), info);
    return computed === undefined || isGap(computed) ? computed : computed.line4;
  },
  "0.line.5a_credit_claimed": (form, info) => claimed(form, info),
  // "If you are not a corporation, enter 0" (the form; ca-3835-inst-2025::sec::line-5b-total-credit-assigned::b01).
  "0.line.5b_total_credit_assigned": (_, info) =>
    historicRehabLine3(info) === undefined ? undefined : ASSIGNED_CREDIT_OF_AN_INDIVIDUAL,
  "0.line.5c_credit_elected_refundable": (form, info) => refundable(form, info),
  "0.line.6_credit_carryover_future_years": (form, info) => {
    const available = historicRehabLines(reader(form), info);
    if (available === undefined || isGap(available)) return available;
    const used = claimed(form, info);
    const elected = refundable(form, info);
    if (typeof used !== "number") return used;
    if (typeof elected !== "number") return elected;
    return line6(available.line4, used, ASSIGNED_CREDIT_OF_AN_INDIVIDUAL, elected);
  },
  "0.line.7_credit_recapture": (_, info) => line7Recapture(info),
};

/* The person who generated an own allocation: the taxpayer or the spouse. */
function ownGenerator(info: Info): { name?: string; ssn?: string } | undefined {
  const by = info.historicRehab?.allocation?.generatedBy;
  const name = (first?: string, last?: string) => (first && last ? `${first} ${last}` : undefined);
  if (by === "taxpayer") {
    return { name: name(info.taxpayerFirstName, info.taxpayerLastName), ssn: info.taxpayerSSN };
  }
  if (by === "spouse") {
    return { name: name(info.spouseFirstName, info.spouseLastName), ssn: info.spouseSSN };
  }
  return undefined;
}

const entityOf = (info: Info) => {
  const allocation = info.historicRehab?.allocation;
  return allocation?.generatedBy === "pass_through_entity" ? allocation : undefined;
};

/*
 * The header. An individual files with an SSN or ITIN; the Secretary of
 * State file number is for an LLC or a corporation, so it is blank. "Name of
 * taxpayer generating the credit – Enter the name of the taxpayer that
 * generated the tax credit. Also, enter the SSN, ITIN, California corporation
 * number, FEIN, or the California SOS file number ... Complete this section
 * even if it is the same taxpayer that appears on the California return. Do
 * not enter the word 'same'" (ca-3835-inst-2025::sec::specific-line-instructions::b01):
 * the taxpayer or spouse of an own allocation, else the entity of the K-1.
 */
const header: Bindings = {
  "0.header.id_number_type": () => "ssn_or_itin",
  "0.header.id_number": (_, info) => info.taxpayerSSN,
  "0.header.name_on_return": (_, info) => namesOnCaliforniaReturn(info),
  "0.header.sos_file_number": () => undefined,
  "0.header.generating_taxpayer_name": (_, info) =>
    ownGenerator(info)?.name ?? entityOf(info)?.entityName,
  "0.header.generating_taxpayer_id_number_type": (_, info) => {
    if (ownGenerator(info) !== undefined) return "ssn_or_itin";
    const type = entityOf(info)?.entityIdType;
    return type === "fein" || type === "ca_corporation_number" ? type : undefined;
  },
  "0.header.generating_taxpayer_id_number": (_, info) => {
    const own = ownGenerator(info);
    if (own !== undefined) return own.ssn;
    const entity = entityOf(info);
    return entity?.entityIdType === "sos_file_number" ? undefined : entity?.entityId;
  },
  "0.header.generating_taxpayer_sos_file_number": (_, info) => {
    const entity = entityOf(info);
    return entity?.entityIdType === "sos_file_number" ? entity.entityId : undefined;
  },
  // "Enter the tax credit allocation confirmation number you received from the CTCAC or as reported to you on your Schedule K-1" (::specific-line-instructions::b02).
  "0.header.allocation_confirmation_number": (_, info) =>
    info.historicRehab?.allocation?.confirmationNumber,
};

export function register(): void {
  defineForm<Form3835, Info>("form-3835", {
    bindings: withRdpPartnerGaps("form-3835", { ...header, ...lines }),
  });
}
