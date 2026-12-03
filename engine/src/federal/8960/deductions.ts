/*
 * Form 8960 Part II lines 9b and 10: the deductions properly allocable to net
 * investment income that the engine reads from other forms.
 */

import type { FormAccessor } from "../../defineForm.js";
import { numberOrBlank, roundDollars, sum } from "../../money.js";
import type { Form8960FilingInfo } from "./filingInfo.js";
import { tradersLine10 } from "./traders.js";
import type { Form8960 } from "./types.js";

/*
 * The state and local taxes deducted on Schedule A that can be NII
 * deductions: line 5e, the total after the cap. With the general sales tax
 * election line 5a holds sales tax, and "Sales taxes aren't deductible in
 * computing NII" (irs-8960-inst-2025::sec::line-9b-state-local-and-foreign-income-tax::b02):
 * only the real estate and personal property taxes of lines 5b and 5c count,
 * up to line 5e. Undefined with no line 5e amount.
 */
function stateAndLocalDeducted(form: FormAccessor<Form8960>): number | undefined {
  const line5e = numberOrBlank(form["schedule-a.0.line.5e_salt_cap"]);
  if (line5e === undefined) return undefined;
  if (form["schedule-a.0.line.5a_general_sales_tax_election"] !== true) return line5e;
  const property = sum(
    form["schedule-a.0.line.5b_real_estate_taxes"],
    form["schedule-a.0.line.5c_personal_property_taxes"],
  );
  return Math.min(property, line5e);
}

/*
 * Line 9b: "Include state, local, and foreign income taxes you paid for the
 * tax year that are attributable to NII. Include also state, local, and
 * foreign real property taxes ... as well as state and local personal
 * property taxes" (::b01), allocated by "any reasonable method" (::b02); the
 * taxpayer states the allocation (state_local_tax.allocable_to_investment_income).
 * A tax counts only as deducted for the income tax (cfr-26-2025::sec::s1.1411-4::f-3-iii,
 * section 164(a)(3)), so the line is capped at the deductible state and local
 * taxes above plus Schedule A line 6, where a foreign income tax taken as a
 * deduction goes (irs-1040sa-inst-2025::sec::line-6-2::b01; a credited one is
 * not deductible, ::b02). Blank with no allocation or no such tax.
 */
export function line9b(form: FormAccessor<Form8960>, info: Form8960FilingInfo): number | undefined {
  const allocated = info.stateLocalTaxAllocableToInvestmentIncome;
  const stateAndLocal = stateAndLocalDeducted(form);
  const otherTaxes = numberOrBlank(form["schedule-a.0.line.6_other_taxes_amount"]);
  if (typeof allocated !== "number") return undefined;
  if (stateAndLocal === undefined && otherTaxes === undefined) return undefined;
  return Math.min(roundDollars(allocated), sum(stateAndLocal, otherTaxes));
}

/*
 * Line 10: "report additional deductions or modifications to NII that aren't
 * otherwise reflected on lines 1–9" (irs-8960-inst-2025::sec::line-10-additional-modifications::b01):
 * the ones the taxpayer states, plus the early withdrawal penalty: "Early
 * withdrawal penalty (Schedule 1 (Form 1040), line 18) is reported on Form
 * 8960, line 10" (::line-7-other-modifications-to-investment-income::b04), a
 * section 62(a)(9) deduction "taken into account in determining net
 * investment income" (cfr-26-2025::sec::s1.1411-4::f-2-iii), and a trader's
 * expenses by the traders' worksheet (traders.ts). Line 18 is a document sum
 * that never waits; the worksheet waits with Schedule SE line 3. Blank when
 * the total is 0.
 */
export function line10(form: FormAccessor<Form8960>, info: Form8960FilingInfo): number | undefined {
  const stated = info.additionalModifications;
  const statedAmount = typeof stated === "number" ? roundDollars(stated) : 0;
  const traders = tradersLine10(info.tradingBusinesses ?? [], info.scheduleSEPeople ?? []);
  if (traders === undefined) return undefined;
  const total = sum(statedAmount, numberOrBlank(form["schedule-1.1.line.18"]), traders);
  return total === 0 ? undefined : total;
}
