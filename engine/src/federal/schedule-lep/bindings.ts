/* Schedule LEP rules: one copy per person who asks (filingInfo.ts), the boxes in lines.ts. */

import { defineForm, type FormSpec } from "../../defineForm.js";
import { SSN } from "../../values.js";
import type { ScheduleLepFilingInfo } from "./filingInfo.js";
import { LINE_1_BOXES, isBoxChecked, type ScheduleLepRequest } from "./lines.js";
import type { ScheduleLep } from "./types.js";

type ScheduleLepBindings = FormSpec<ScheduleLep, ScheduleLepFilingInfo>["bindings"];

/* This copy's person: the first copy is the taxpayer's, or the only person's. */
function requestOf(info: ScheduleLepFilingInfo): ScheduleLepRequest | undefined {
  return info.scheduleLepRequests?.[info.scheduleLepCopyIndex ?? 0];
}

/*
 * "Name of person making request (as shown on tax return)": "Enter the name
 * exactly as it appears on your tax return" (irs-1040slep-form-2025::sec::how-to-file::b01).
 * The person's own name, not both names of a joint return (QUESTIONS.md).
 */
function requesterName(info: ScheduleLepFilingInfo): string | undefined {
  const owner = requestOf(info)?.owner;
  if (owner === undefined) return undefined;
  const [first, last] =
    owner === "spouse"
      ? [info.spouseFirstName, info.spouseLastName]
      : [info.taxpayerFirstName, info.taxpayerLastName];
  return first && last ? `${first} ${last}` : undefined;
}

/*
 * "If you're married and file a joint return, enter the SSN only of the spouse
 * making the request" (social-security-number-ssn::b01). An ITIN goes here too.
 */
function requesterSsn(info: ScheduleLepFilingInfo) {
  const owner = requestOf(info)?.owner;
  if (owner === undefined) return undefined;
  return owner === "spouse" ? info.spouseSSN : info.taxpayerSSN;
}

/* Line 1: "Check only one" (face-page-1::b01). The request's box is checked; the rest are blank. */
function line1Bindings(): ScheduleLepBindings {
  const out: Record<string, (form: unknown, info: ScheduleLepFilingInfo) => true | undefined> = {};
  for (const box of LINE_1_BOXES) {
    out[box.field] = (_, info) => (isBoxChecked(requestOf(info), box) ? true : undefined);
  }
  return out as ScheduleLepBindings;
}

/* Every field of one copy; exported so a test can read a later copy. */
export function scheduleLepBindings(): ScheduleLepBindings {
  return {
    "0.header.requester_name": (_, info) => requesterName(info),
    "0.header.requester_ssn": (_, info) => requesterSsn(info),
    ...line1Bindings(),
  };
}

export function register(): void {
  defineForm<ScheduleLep, ScheduleLepFilingInfo>("schedule-lep", {
    bindings: scheduleLepBindings(),

    // The SSN widget (text, maxLength 11) keeps the dashes.
    formatters: {
      "0.header.requester_ssn": (value) => SSN.format(value as Parameters<typeof SSN.format>[0]),
    },
  });
}
