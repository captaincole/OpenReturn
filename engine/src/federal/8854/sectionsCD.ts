/*
 * Part II, Sections C and D, for a covered expatriate only
 * (irs-8854-inst-2025::sec::section-c-property-owned-on-date-of::b01): the
 * items that are not marked to market (line 1), the deemed sale of every other
 * property on the day before the expatriation date (lines 2 to 4), and the
 * election to defer the tax (Section D).
 */

import type {
  ExpatriationExceptedItemsValue,
  ExpatriationPropertyValue,
} from "../../facts/index.js";
import { unsupported } from "../../types.js";
import type { DeemedSale, Form8854Figures } from "./filingInfo.js";
import { PROPERTY_ROWS } from "./gaps.js";
import { deemedSaleTotals } from "./lines.js";
import { coveredLine, noBox, rowLine, yesBox, type Bindings, type Value } from "./printed.js";

/* A line 1 question, Yes or No, from the excepted-items answers. */
function itemAnswer(pick: (items: ExpatriationExceptedItemsValue) => boolean) {
  return {
    yes: coveredLine((initial) => initial.exceptedItems && yesBox(pick(initial.exceptedItems))),
    no: coveredLine((initial) => initial.exceptedItems && noBox(pick(initial.exceptedItems))),
  };
}

const line1a = itemAnswer((items) => items.eligibleDeferredCompensation);
const line1b = itemAnswer((items) => items.ineligibleDeferredCompensation);
const line1c = itemAnswer((items) => items.specifiedTaxDeferredAccount);
const line1d = itemAnswer((items) => items.nongrantorTrustBeneficiary);

function reportedFormOrSchedule(
  reportedOn: ExpatriationPropertyValue["reportedOn"],
): string | undefined {
  const trimmed = reportedOn?.trim();
  if (!trimmed) return undefined;
  if (trimmed === "form_8949") return "Form 8949";
  if (trimmed === "form_4797") return "Form 4797";
  return trimmed;
}

const DEFERRAL =
  "The tax deferred comes from Section D line 4, line 24 of two hypothetical returns with and without the section 877A(a) gain and loss (irs-8854-inst-2025::sec::section-d-deferral-of-tax::b01, b02; line-2-4::b01; line-3-3::b01): the engine prepares one return, and it does not carry the deemed sales into it.";

const salesOf = (figures: Form8854Figures) =>
  figures.initial?.covered === true ? figures.initial.deemedSales : undefined;
const salesGap = (figures: Form8854Figures) => figures.initial?.deemedSalesGap;
const elects = (sales: readonly DeemedSale[]) =>
  sales.some((sale) => sale.value.defersTax === true);

/* The (h)(2) mark: "Print '(h)(2)' after any entry for which you make this election" (line-2-3::b02). */
const describe = ({ value }: DeemedSale) =>
  value.electsSection877AH2 === true ? `${value.description} (h)(2)` : value.description;

/* Column (g) "only for those properties for which you are electing to defer" (asset-a-...::b01). */
const deferredTax = ({ value }: DeemedSale): Value =>
  value.defersTax === true ? unsupported(DEFERRAL) : undefined;

const COLUMNS: Record<string, (sale: DeemedSale) => Value> = {
  description_col_a: describe,
  fmv_col_b: (sale) => sale.row.columnB,
  basis_col_c: (sale) => sale.row.columnC,
  gain_loss_col_d: (sale) => sale.row.columnD,
  gain_after_exclusion_col_e: (sale) => sale.row.columnE,
  form_or_schedule_col_f: (sale) => reportedFormOrSchedule(sale.value.reportedOn),
  tax_deferred_col_g: deferredTax,
};

/* Line 2's seven rows: columns (a) to (g) of each property, in the order recorded. */
function line2Rows(): Bindings {
  const bindings: Record<string, unknown> = {};
  for (let index = 0; index < PROPERTY_ROWS; index += 1) {
    for (const [column, cell] of Object.entries(COLUMNS)) {
      bindings[`2.part2_secc.2_row${index + 1}_${column}`] = rowLine(
        salesOf,
        salesGap,
        index,
        cell,
      );
    }
  }
  return bindings as Bindings;
}

/* Line 3: the totals of columns (d) and (e), once there is a row (the face). */
function totalLine(pick: (totals: ReturnType<typeof deemedSaleTotals>) => number) {
  return coveredLine((initial) => {
    if (initial.deemedSalesGap !== undefined) return unsupported(initial.deemedSalesGap);
    if (initial.deemedSales.length === 0) return undefined;
    return pick(deemedSaleTotals(initial.deemedSales.map((sale) => sale.row)));
  });
}

/* Section D lines 2 to 5: only after a Yes on line 1 ("Otherwise, continue to Part III", the face). */
const deferralLine = coveredLine((initial) =>
  elects(initial.deemedSales) ? unsupported(DEFERRAL) : undefined,
);

export const sectionsCDBindings: Bindings = {
  "2.part2_secc.1a_eligible_deferred_comp_yes": line1a.yes,
  "2.part2_secc.1a_eligible_deferred_comp_no": line1a.no,
  "2.part2_secc.1b_ineligible_deferred_comp_yes": line1b.yes,
  "2.part2_secc.1b_ineligible_deferred_comp_no": line1b.no,
  "2.part2_secc.1c_specified_tax_deferred_yes": line1c.yes,
  "2.part2_secc.1c_specified_tax_deferred_no": line1c.no,
  "2.part2_secc.1d_nongrantor_trust_yes": line1d.yes,
  "2.part2_secc.1d_nongrantor_trust_no": line1d.no,
  // The section 877A(f)(4)(B) election box, for a beneficiary with a valuation letter ruling (line-1d::b02).
  "2.part2_secc.1d_877a_f_4_b_election": coveredLine((initial) =>
    initial.exceptedItems?.nongrantorTrustBeneficiary === true
      ? yesBox(initial.exceptedItems.electsTrustValueTreatment)
      : undefined,
  ),
  ...line2Rows(),
  "2.part2_secc.3_total_gain_loss_col_d": totalLine((totals) => totals.columnD),
  "2.part2_secc.3_total_gain_after_exclusion_col_e": totalLine((totals) => totals.columnE),
  // Line 4 adds column (g): there is a column (g) only for deferred properties.
  "2.part2_secc.4_total_tax_deferred": deferralLine,
  // Section D line 1: Yes when any property's tax is deferred (taxation-under-section-877a::b03, item 1).
  "3.part2_secd.1_elect_defer_tax_yes": coveredLine((initial) =>
    yesBox(elects(initial.deemedSales)),
  ),
  "3.part2_secd.1_elect_defer_tax_no": coveredLine((initial) => noBox(elects(initial.deemedSales))),
  "3.part2_secd.2_total_tax_absent_deferral": deferralLine,
  "3.part2_secd.3_tax_without_877a_a_amounts": deferralLine,
  "3.part2_secd.4_tax_eligible_for_deferral": deferralLine,
  "3.part2_secd.5_tax_deferred_part2_sec_c": deferralLine,
};
