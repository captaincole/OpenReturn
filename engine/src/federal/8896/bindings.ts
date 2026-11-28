/*
 * Form 8896, Low Sulfur Diesel Fuel Production Credit, for an individual:
 * lines 1 to 6 from the facility fact of the taxpayer's own refinery
 * (figures.ts), line 7 from the K-1s and the cooperatives' notices
 * (resolveInfo.ts), line 8 to Form 3800 Part III line 1m (form3800.ts). Line 6
 * also lowers the business deduction the fact names (section 280C(d);
 * facts/kinds/activitiesOnReturn.ts).
 */

import { defineForm } from "../../defineForm.js";
import { unsupported, type Unsupported } from "../../types.js";
import { SSN } from "../../values.js";
import { namesOnReturn } from "../returnNames.js";
import type { Form8896Figures, Form8896FilingInfo } from "./filingInfo.js";
import { line8Of, type OwnCreditLines } from "./lines.js";
import type { Form8896 } from "./types.js";

type Value = number | Unsupported | undefined;

/*
 * Lines 1 to 6: "Use lines 1 through 6 to figure any low sulfur diesel fuel
 * production credit from your own trade or business"
 * (irs-8896-form-2025::sec::specific-instructions::b01). Blank with no claimed
 * facility of the taxpayer's own (only line 7); the gap when the facts cannot
 * be figured.
 */
function ownLine(info: Form8896FilingInfo, line: keyof OwnCreditLines): Value {
  const figures = info.form8896;
  if (figures === undefined) return undefined;
  if (figures.gap !== undefined) return unsupported(figures.gap);
  if (!figures.ownCredit) return undefined;
  return figures.lines?.[line];
}

/* Line 7: the pass-through credits, or the gap of one the engine cannot place; blank with none. */
function line7Value(figures: Form8896Figures | undefined): Value {
  const line7 = figures?.line7;
  if (line7 === undefined) return undefined;
  return "gap" in line7 ? unsupported(line7.gap) : line7.amount;
}

const isGap = (value: Value): value is Unsupported => typeof value === "object";

/* Line 8: "Add lines 6 and 7"; blank while both are blank. */
function line8Value(info: Form8896FilingInfo): Value {
  const line6 = ownLine(info, "line6");
  const line7 = line7Value(info.form8896);
  if (isGap(line6)) return line6;
  if (isGap(line7)) return line7;
  return line8Of(line6, line7);
}

/*
 * Lines 9 and 10 are for a cooperative that allocates the credit to its
 * patrons (irs-8896-form-2025::sec::line-9::b01). An individual's return stops
 * at line 8: "All others, stop here and report this amount on Form 3800, Part
 * III, line 1m" (face-page-1::b01).
 */
const cooperativesOnly = (): undefined => undefined;

export function register(): void {
  defineForm<Form8896, Form8896FilingInfo>("form-8896", {
    bindings: {
      "0.header.taxpayer_name": (_, info) => namesOnReturn(info),
      // A joint return shows the SSN listed first on Form 1040, the taxpayer's.
      "0.header.identifying_number": (_, info) => info.taxpayerSSN,
      "0.line.1_low_sulfur_diesel_gallons": (_, info) => ownLine(info, "line1"),
      "0.line.2_gallons_times_rate": (_, info) => ownLine(info, "line2"),
      "0.line.3_qualified_costs_limitation": (_, info) => ownLine(info, "line3"),
      "0.line.4_prior_year_credits_allowed": (_, info) => ownLine(info, "line4"),
      "0.line.5_remaining_costs_limitation": (_, info) => ownLine(info, "line5"),
      "0.line.6_smaller_of_line_5_or_2": (_, info) => ownLine(info, "line6"),
      "0.line.7_pass_through_credit": (_, info) => line7Value(info.form8896),
      "0.line.8_total_credit": (_, info) => line8Value(info),
      "0.line.9_allocated_to_patrons": cooperativesOnly,
      "0.line.10_cooperative_net_credit": cooperativesOnly,
    },
    // The SSN widget keeps the dashes.
    formatters: {
      "0.header.identifying_number": (value) =>
        SSN.format(value as Parameters<typeof SSN.format>[0]),
    },
  });
}
