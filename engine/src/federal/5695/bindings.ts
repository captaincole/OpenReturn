/*
 * Form 5695, Residential Energy Credits: the index. Part I is in
 * partIBindings.ts, Part II Section A in sectionABindings.ts and Section B with
 * the totals in sectionBBindings.ts.
 */

import { defineForm } from "../../defineForm.js";
import { SSN } from "../../values.js";
import type { Info } from "./formRows.js";
import { partIBindings } from "./partIBindings.js";
import { sectionABindings } from "./sectionABindings.js";
import { sectionBBindings } from "./sectionBBindings.js";
import type { Form5695 } from "./types.js";

const fullName = (info: Info) =>
  info.taxpayerFirstName && info.taxpayerLastName
    ? `${info.taxpayerFirstName} ${info.taxpayerLastName}`
    : undefined;

export function register(): void {
  defineForm<Form5695, Info>("form-5695", {
    bindings: {
      "0.header.name_shown_on_return": (_, info) => fullName(info),
      "0.header.ssn": (_, info) => info.taxpayerSSN,
      "1.header.name_shown_on_return": (_, info) => fullName(info),
      "1.header.ssn": (_, info) => info.taxpayerSSN,
      ...partIBindings,
      ...sectionABindings,
      ...sectionBBindings,
      /*
       * DECISION (2026-11-29, by the author, 5695-1): Section B says to check
       * line 32a when "the aggregate credit that would be allowed to all
       * occupants for any item of property exceeds the credit limit"
       * (irs-5695-inst-2025::sec::section-b-residential-energy-property::b04);
       * line 32a says "Joint occupants of a home who are claiming the energy
       * efficient home improvement credit must check the box on line 32a"
       * (irs-5695-inst-2025::sec::line-32a::b01). The engine follows line 32a,
       * the line's own instruction. The engine writes no statement.
       */
      "3.line.32a": (form, info) =>
        typeof form["3.line.32"] === "number" &&
        (info.energyItems ?? []).some((item) => item.totalPaidByAllOccupants !== undefined)
          ? true
          : undefined,
      /*
       * "Occupants of a condominium or cooperative who are claiming a fractional
       * share ... must check the box on line 32b" (irs-5695-inst-2025::sec::line-32b::b01).
       */
      "3.line.32b": (form, info) =>
        typeof form["3.line.32"] === "number" &&
        (info.energyInvoices ?? []).some((invoice) => invoice.condoOrCoopShare === true)
          ? true
          : undefined,
    },

    formatters: {
      "0.header.ssn": (value) => SSN.format(value as Parameters<typeof SSN.format>[0]),
      "1.header.ssn": (value) => SSN.format(value as Parameters<typeof SSN.format>[0]),
    },
  });
}
