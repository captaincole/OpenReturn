/*
 * A partnership or S corporation K-1's general business credit (the
 * business_credit items of passThrough, by the detail the box tables set) and
 * its Part III line. The K-1 instructions name each line: "Report this amount
 * on Form 7213 ... or Form 3800, Part III, line 1u" (irs-1065k1-inst-2025::sec::box-15-credits::b02
 * to ::b12; irs-1120sk1-inst-2025::sec::report-on-form-7207-advanced-manufacturing::b03
 * to ::b05, the same lines). A credit whose instructions send it to its source
 * form first (Form 8864, or Form 3468 for code E with no property fact), or to
 * the entity's statement, keeps a gap on the line it would reach.
 */

import { roundDollars } from "../../money.js";
import { gap, type Cell } from "./cells.js";

interface K1CreditLine {
  line: string;
  /* Why the engine cannot place the amount: it needs a source form or a statement. */
  needs?: string;
  /* A rental activity's credit: passive for the owner (box-15-credits::b03, ::b04). */
  rental?: boolean;
  /*
   * A rental real estate activity's credit: nonpassive for a real estate
   * professional who materially participated (irs-8582cr-inst-2025::sec::activities-that-aren-t-passive::b01, item 2).
   */
  realEstate?: boolean;
}

const FORM_3468 =
  "The rehabilitation credit is figured on Form 3468 Part VII from the entity's statement (irs-1065k1-inst-2025::sec::box-15-credits::b03): state the building as an investment credit property that names this K-1 (k1Key).";
// Never reached: sources.ts leaves code AC to Form 8864's own sources (8864/form3800.ts).
const FORM_8864 =
  "The biodiesel, renewable diesel, or sustainable aviation fuels credit is figured by Form 8864's sources (irs-1065k1-inst-2025::sec::box-15-credits::b09), not this table.";
const STATEMENT =
  "The entity's statement names the credit and its Form 3800 line (irs-1065k1-inst-2025::sec::box-15-credits::b04, ::b12), and the K-1 fact does not hold it.";

export const RESEARCH_DETAIL = "research";

/* Detail (passThrough box tables) → Part III line. */
export const K1_CREDIT_LINES: Readonly<Record<string, K1CreditLine>> = {
  zero_emission_nuclear: { line: "1u" },
  advanced_nuclear: { line: "1cc" },
  low_income_housing_42j5: { line: "4d", rental: true, realEstate: true },
  low_income_housing_other: { line: "4d", rental: true, realEstate: true },
  rehabilitation_rental: { line: "4k", needs: FORM_3468, rental: true, realEstate: true },
  other_rental_real_estate: { line: "1zz", needs: STATEMENT, rental: true, realEstate: true },
  other_rental: { line: "1zz", needs: STATEMENT, rental: true },
  biofuel_producer: { line: "4c" },
  work_opportunity: { line: "4b" },
  disabled_access: { line: "1e" },
  empowerment_zone: { line: "3" },
  // Line 1c or 4i by the eligible small business answer (box-15-credits::b06).
  [RESEARCH_DETAIL]: { line: "1c" },
  employer_social_security_on_tips: { line: "4f" },
  // Codes P to U: Form 3468's cooperative lines carry the amount to these lines (3468/copies.ts).
  unused_coal: { line: "1a" },
  unused_advanced_energy: { line: "1d" },
  unused_manufacturing: { line: "1o" },
  unused_clean_electricity: { line: "1v" },
  unused_energy: { line: "4a" },
  unused_rehabilitation: { line: "4k" },
  advanced_manufacturing_production: { line: "1b" },
  clean_electricity_production: { line: "1gg" },
  clean_fuel_production: { line: "1q" },
  clean_hydrogen_production: { line: "1g" },
  orphan_drug: { line: "1h" },
  enhanced_oil_recovery: { line: "1t" },
  renewable_electricity_production: { line: "1f" },
  biodiesel: { line: "1l", needs: FORM_8864 },
  new_markets: { line: "1i" },
  pension_startup: { line: "1j" },
  auto_enrollment: { line: "1dd" },
  military_spouse_participation: { line: "1ee" },
  childcare: { line: "1k" },
  low_sulfur_diesel: { line: "1m" },
  railroad_track_maintenance: { line: "4g" },
  marginal_wells: { line: "1bb" },
  distilled_spirits: { line: "1n" },
  energy_efficient_home: { line: "1p" },
  refueling_property: { line: "1s" },
  differential_wage: { line: "1w" },
  carbon_oxide_sequestration: { line: "1x" },
  new_clean_vehicle: { line: "1y" },
  commercial_clean_vehicle: { line: "1aa" },
  small_employer_health: { line: "4h" },
  paid_family_leave: { line: "4j" },
  transferred_credits: { line: "1zz", needs: STATEMENT },
};

/* A detail the table does not know: an engine gap on line 1zz, never a dropped credit. */
const UNKNOWN: K1CreditLine = { line: "1zz", needs: STATEMENT };

export const k1CreditLineOf = (detail: string | undefined): K1CreditLine =>
  (detail === undefined ? undefined : K1_CREDIT_LINES[detail]) ?? UNKNOWN;

/* The item's amount in whole dollars, or the gap of a credit the engine cannot place. */
export function k1CreditAmount(detail: string | undefined, amount: number | undefined): Cell {
  const placed = k1CreditLineOf(detail);
  if (placed.needs !== undefined) return gap(placed.needs);
  return amount === undefined ? gap(STATEMENT) : roundDollars(amount);
}
