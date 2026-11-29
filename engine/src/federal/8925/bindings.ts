/* Drafted by the write-binding-rules skill. Mark hand edits with // MANUAL EDIT:. */

import { defineForm } from "../../defineForm.js";
import { unsupported, type Unsupported } from "../../types.js";
import { SSN } from "../../values.js";
import { namesOnReturn } from "../returnNames.js";
import type { Form8925Copy, Form8925FilingInfo } from "./filingInfo.js";
import type { Form8925Lines } from "./lines.js";
import type { Form8925 } from "./types.js";

/* The copy this render is for: the first with no index. */
function copyOf(info: Form8925FilingInfo): Form8925Copy | undefined {
  return info.form8925Copies?.[info.form8925CopyIndex ?? 0];
}

/* A line 1 to 4b of the copy: unsupported when the answers do not fit the form, blank with no copy. */
function lineOf<T extends number | boolean>(
  pick: (lines: Form8925Lines) => T | undefined,
): (form: unknown, info: Form8925FilingInfo) => T | Unsupported | undefined {
  return (_, info) => {
    const copy = copyOf(info);
    if (copy === undefined) return undefined;
    if (typeof copy.lines === "string") return unsupported(copy.lines);
    return pick(copy.lines);
  };
}

/* The spouse is the policyholder: a joint return's names line names both, the number line only the taxpayer. */
const spouseIsPolicyholder = (info: Form8925FilingInfo) => copyOf(info)?.owner === "spouse";

export function register(): void {
  defineForm<Form8925, Form8925FilingInfo>("form-8925", {
    bindings: {
      // MANUAL EDIT: the return's names (a joint return names both spouses).
      "0.header.name_shown_on_return": (_, info) => namesOnReturn(info),
      /*
       * MANUAL EDIT: "The identifying number of an individual is a social security
       * number" (irs-8925-form-2025::sec::identifying-number::b01). On Form 1040 the
       * number shown with the return's names is the taxpayer's.
       */
      "0.header.identifying_number": (_, info) => info.taxpayerSSN,
      /*
       * MANUAL EDIT: "Enter the name of the policyholder" (specific-instructions::b01),
       * on the line "Name of policyholder, if different from above": the spouse's
       * name when the spouse owns the contracts (QUESTIONS.md question 2).
       */
      "0.header.policyholder_name": (_, info) =>
        spouseIsPolicyholder(info) && info.spouseFirstName && info.spouseLastName
          ? `${info.spouseFirstName} ${info.spouseLastName}`
          : undefined,
      // MANUAL EDIT: the spouse's social security number, an individual's number (identifying-number::b01).
      "0.header.policyholder_identifying_number": (_, info) =>
        spouseIsPolicyholder(info) ? info.spouseSSN : undefined,
      // MANUAL EDIT: "Enter the policyholder's trade or business activity" (type-of-business::b01).
      "0.header.type_of_business": (_, info) => copyOf(info)?.typeOfBusiness,
      // MANUAL EDIT: lines 1 to 4b are the stated answers (lines.ts, face-page-1::b01).
      "0.line.1_number_of_employees": lineOf((lines) => lines.line1),
      "0.line.2_employees_insured": lineOf((lines) => lines.line2),
      "0.line.3_total_insurance_in_force": lineOf((lines) => lines.line3),
      "0.line.4a_valid_consent_yes": lineOf((lines) => (lines.line4aYes ? true : undefined)),
      "0.line.4a_valid_consent_no": lineOf((lines) => (lines.line4aYes ? undefined : true)),
      "0.line.4b_employees_without_consent": lineOf((lines) => lines.line4b),
    },

    // Both number widgets (text, maxLength 11) keep the dashes of an SSN.
    formatters: {
      "0.header.identifying_number": (value) =>
        SSN.format(value as Parameters<typeof SSN.format>[0]),
      "0.header.policyholder_identifying_number": (value) =>
        SSN.format(value as Parameters<typeof SSN.format>[0]),
    },
  });
}
