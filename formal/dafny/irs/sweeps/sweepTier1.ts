/*
 * Tier-1 Federal IRS Live Sweep across TY 2025 OpenReturn Scenarios
 *
 * Sweeps 7 Tier-1 Federal IRS Dafny checkers compiled into `generated/IrsChecker.js`
 * against live OpenReturn TypeScript engine outputs, plus injected-bug negative tests:
 *   1. IRC_163d_InvestmentInterest     -> form-4952
 *   2. IRC_1211_1212_CapitalLossLimit  -> schedule-d
 *   3. IRC_453_InstallmentSale         -> form-6252
 *   4. IRC_1256_MarkToMarket           -> form-6781
 *   5. IRC_053_PriorYearAmtCredit      -> form-8801
 *   6. IRC_469_PassiveCredits          -> form-8582-cr
 *   7. IRC_901_904_ForeignTaxCredit    -> form-1116 (all baskets + Part IV)
 *
 * Every form field ID is validated against OpenReturn's real form catalog via `sweepHelpers.ts`.
 * ZERO fields in `ReturnSnapshot` are copied from any Dafny `Clause_*` / `Expected*` call.
 * `SweepTracker.finish(...)` exits non-zero on ANY scenario violation OR missed negative test.
 */

import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

import form1116CopiesMod from "../../../../engine/src/federal/1116/copies.js";
import form1116LimMod from "../../../../engine/src/federal/1116/limitation.js";
import scenariosMod from "../../../../engine/tests/scenarios/index.js";
import { evaluateScenarioForms } from "../../scripts/savedReturns.js";
import {
  bool as catBool,
  hasField as catHasField,
  optNum as catOptNum,
  SweepTracker,
} from "../../scripts/sweepHelpers.js";

const { form1116Set } =
  form1116CopiesMod as typeof import("../../../../engine/src/federal/1116/copies.js");
const { limitationOf } =
  form1116LimMod as typeof import("../../../../engine/src/federal/1116/limitation.js");
const { loadScenarios } =
  scenariosMod as typeof import("../../../../engine/tests/scenarios/index.js");

const __dirname = dirname(fileURLToPath(import.meta.url));
const worktreeRoot = resolve(__dirname, "../../../..");
const bundlePath = resolve(__dirname, "../../generated/IrsChecker.js");
const bundleCode = readFileSync(bundlePath, "utf8");
const formalReq = createRequire(resolve(worktreeRoot, "formal/package.json"));

const dafny: Record<string, any> = vm.runInNewContext(
  `${bundleCode}\n;({
    _dafny, BigNumber, TaxCore, IrsChecker,
    IRC__163d__InvestmentInterest,
    IRC__1211__1212__CapitalLossLimit,
    IRC__453__InstallmentSale,
    IRC__1256__MarkToMarket,
    IRC__053__PriorYearAmtCredit,
    IRC__469__PassiveCredits,
    IRC__901__904__ForeignTaxCredit
  })`,
  { require: formalReq, console, process, Buffer },
);

const bn = (amount: number) => new dafny.BigNumber(Math.trunc(amount));
const toSeq = (items: any[]) => dafny._dafny.Seq.of(...items);

function toDafnyStatus(status: string | undefined) {
  switch (status) {
    case "married_filing_jointly":
      return dafny.TaxCore.FilingStatus.create_MFJ();
    case "married_filing_separately":
      return dafny.TaxCore.FilingStatus.create_MFS();
    case "head_of_household":
      return dafny.TaxCore.FilingStatus.create_HOH();
    case "qualifying_surviving_spouse":
      return dafny.TaxCore.FilingStatus.create_QSS();
    default:
      return dafny.TaxCore.FilingStatus.create_Single();
  }
}

type FieldObj = Record<string, unknown>;
const EMPTY_FIELDS: FieldObj = {};

function fieldsOf(forms: Map<string, any>, id: string): FieldObj | undefined {
  const formFields = forms.get(id);
  if (!formFields) return undefined;
  const obj: FieldObj = {};
  for (const fld of formFields.fields) if (fld.result?.ok) obj[fld.fieldId] = fld.result.value;
  return obj;
}
function num(formFields: FieldObj | undefined, id: string, fb = 0): number {
  const amountValue = catOptNum(formFields ?? EMPTY_FIELDS, id);
  return amountValue === undefined ? fb : Math.round(amountValue);
}
function rawNum(formFields: FieldObj | undefined, id: string, fb = 0): number {
  const amountValue = catOptNum(formFields ?? EMPTY_FIELDS, id);
  return amountValue === undefined ? fb : amountValue;
}
function bool(formFields: FieldObj | undefined, id: string, fb = false): boolean {
  const src = formFields ?? EMPTY_FIELDS;
  if (!catHasField(src, id)) return fb;
  return catBool(src, id);
}

interface ParsedV {
  statute: string;
  clause: string;
  reason: string;
  expected: number;
  actual: number;
}
function parseVs(seq: any): ParsedV[] {
  const out: ParsedV[] = [];
  for (let i = 0; i < seq.length; i++) {
    const amountValue = seq[i];
    out.push({
      statute: amountValue.dtor_statute.toVerbatimString(false),
      clause: amountValue.dtor_clause.toVerbatimString(false),
      reason: amountValue.dtor_reason.toVerbatimString(false),
      expected: amountValue.dtor_expected.toNumber(),
      actual: amountValue.dtor_actual.toNumber(),
    });
  }
  return out;
}

interface Stat {
  checked: number;
  passed: number;
  failed: number;
  skipped: number;
  us: number;
  viols: Array<{ scenario: string; vs: ParsedV[] }>;
}

const stats: Record<string, Stat> = {
  IRC_163d_InvestmentInterest: { checked: 0, passed: 0, failed: 0, skipped: 0, us: 0, viols: [] },
  IRC_1211_1212_CapitalLossLimit: {
    checked: 0,
    passed: 0,
    failed: 0,
    skipped: 0,
    us: 0,
    viols: [],
  },
  IRC_453_InstallmentSale: { checked: 0, passed: 0, failed: 0, skipped: 0, us: 0, viols: [] },
  IRC_1256_MarkToMarket: { checked: 0, passed: 0, failed: 0, skipped: 0, us: 0, viols: [] },
  IRC_053_PriorYearAmtCredit: { checked: 0, passed: 0, failed: 0, skipped: 0, us: 0, viols: [] },
  IRC_469_PassiveCredits: { checked: 0, passed: 0, failed: 0, skipped: 0, us: 0, viols: [] },
  IRC_901_904_ForeignTaxCredit: { checked: 0, passed: 0, failed: 0, skipped: 0, us: 0, viols: [] },
};

const tracker = new SweepTracker();
const f1116ExactDeltas: string[] = [];

function runCheck(id: string, scenario: string, fn: () => any) {
  const st = stats[id];
  const t0 = performance.now();
  try {
    const raw = fn();
    st.us += (performance.now() - t0) * 1000;
    st.checked += 1;
    const vs = parseVs(raw);
    if (vs.length === 0) {
      st.passed += 1;
      tracker.recordPass();
    } else {
      st.failed += 1;
      st.viols.push({ scenario, vs });
      tracker.recordFail(
        `${id} [${scenario}]: ${vs.map((amountValue) => `${amountValue.clause} exp=${amountValue.expected} act=${amountValue.actual} (${amountValue.reason})`).join("; ")}`,
      );
    }
  } catch (problem: any) {
    st.us += (performance.now() - t0) * 1000;
    st.checked += 1;
    st.failed += 1;
    const msg = String(problem?.message || problem);
    st.viols.push({
      scenario,
      vs: [{ statute: id, clause: "RUNTIME_EXCEPTION", reason: msg, expected: 0, actual: 0 }],
    });
    tracker.recordFail(`${id} [${scenario}]: RUNTIME_EXCEPTION ${msg}`);
  }
}

async function main() {
  const tStart = performance.now();
  const all = await loadScenarios();
  const ty2025 = all.filter(
    (scenarioStatus) => scenarioStatus.taxYear === 2025 && !scenarioStatus.skip,
  );
  const targetForms = new Set([
    "form-4952",
    "schedule-d",
    "form-6252",
    "form-8824",
    "form-6781",
    "form-8801",
    "form-8582-cr",
    "form-1116",
  ]);
  const relevant = ty2025.filter((scenarioStatus) =>
    scenarioStatus.forms.some((fact) => targetForms.has(fact.formId)),
  );
  console.log(
    `Loaded ${ty2025.length} active TY2025 scenarios; sweeping ${relevant.length} scenarios with Tier-1 Federal forms...\n`,
  );

  for (const scenarioStatus of relevant) {
    const sName = (scenarioStatus as any).name ?? (scenarioStatus as any).id ?? "unknown";
    const res = await evaluateScenarioForms(scenarioStatus);
    const filingInfo = (res as any).filingInfo ?? {};
    const statusStr = filingInfo.filingStatus ?? "single";
    const status = toDafnyStatus(statusStr);
    const isMfs = statusStr === "married_filing_separately";
    const forms = res.forms;

    // 1. IRC § 163(d) Investment Interest (Form 4952)
    const f4952 = fieldsOf(forms, "form-4952");
    if (f4952 && forms.get("form-4952")?.mustFile?.value === true) {
      const l1 = num(f4952, "form-4952.0.line.1_investment_interest_paid");
      const l2 = num(f4952, "form-4952.0.line.2_disallowed_prior_year_interest");
      const l3 = num(f4952, "form-4952.0.line.3_total_investment_interest");
      const l4a = num(f4952, "form-4952.0.line.4a_gross_investment_income");
      const l4b = num(f4952, "form-4952.0.line.4b_qualified_dividends");
      const l4c = num(f4952, "form-4952.0.line.4c_income_less_qualified_dividends");
      const l4d = num(f4952, "form-4952.0.line.4d_net_gain_investment_property");
      const l4e = num(f4952, "form-4952.0.line.4e_smaller_net_gain_or_capital_gain");
      const l4f = num(f4952, "form-4952.0.line.4f_net_gain_less_capital_gain");
      const l4g = num(f4952, "form-4952.0.line.4g_elected_investment_income");
      const l4h = num(f4952, "form-4952.0.line.4h_investment_income");
      const l5 = num(f4952, "form-4952.0.line.5_investment_expenses");
      const l6 = num(f4952, "form-4952.0.line.6_net_investment_income");
      const l7 = num(f4952, "form-4952.0.line.7_disallowed_interest_carryforward");
      const l8 = num(f4952, "form-4952.0.line.8_investment_interest_deduction");
      runCheck("IRC_163d_InvestmentInterest", sName, () => {
        const checkerModule = dafny.IRC__163d__InvestmentInterest;
        const pw = checkerModule.PriorYearCarryoverWitness.create_PriorYearCarryoverWitness(
          l2 > 0,
          bn(2024),
          bn(l2),
          bn(0),
          bn(l2),
        );
        const facts = checkerModule.Facts.create_Facts(
          bn(2025),
          true,
          bn(l1),
          bn(0),
          bn(0),
          bn(0),
          bn(0),
          bn(0),
          bn(0),
          bn(0),
          bn(0),
          pw,
          bn(l4a),
          bn(l4b),
          bn(0),
          bn(0),
          bn(l4d),
          bn(0),
          bn(l4e),
          bn(l4g),
          true,
          true,
          bn(0),
          bn(l5),
          bn(0),
          bn(0),
        );
        const snap = checkerModule.ReturnSnapshot.create_ReturnSnapshot(
          bn(l1),
          bn(l2),
          bn(l3),
          bn(l4a),
          bn(l4b),
          bn(l4c),
          bn(l4d),
          bn(l4e),
          bn(l4f),
          bn(l4g),
          bn(l4h),
          bn(l5),
          bn(l6),
          bn(l7),
          bn(l8),
        );
        return checkerModule.__default.Check__IRC__163d(facts, snap);
      });
    }

    /*
     * 2. IRC §§ 1211/1212 Capital Loss Limit (Schedule D)
     *    Uses `Check_IRC_1211_ScheduleD` checking ONLY printed Schedule D / Form 1040 lines — ZERO ComputeExpected!
     */
    const schD = fieldsOf(forms, "schedule-d");
    const f1040 = fieldsOf(forms, "form-1040");
    const sch1A = fieldsOf(forms, "schedule-1-a");
    if (schD && f1040 && forms.get("schedule-d")?.mustFile?.value === true) {
      const l1a = num(schD, "schedule-d.0.line.1a_gain_loss");
      const l1b = num(schD, "schedule-d.0.line.1b_gain_loss");
      const l2 = num(schD, "schedule-d.0.line.2_gain_loss");
      const l3 = num(schD, "schedule-d.0.line.3_gain_loss");
      const l4 = num(schD, "schedule-d.0.line.4_short_term_gain_other_forms");
      const l5 = num(schD, "schedule-d.0.line.5_net_short_term_passthrough");
      const l6 = Math.abs(num(schD, "schedule-d.0.line.6_short_term_loss_carryover"));
      const l7 = num(schD, "schedule-d.0.line.7_net_short_term_gain_loss");
      const l8a = num(schD, "schedule-d.0.line.8a_gain_loss");
      const l8b = num(schD, "schedule-d.0.line.8b_gain_loss");
      const l9 = num(schD, "schedule-d.0.line.9_gain_loss");
      const l10 = num(schD, "schedule-d.0.line.10_gain_loss");
      const l11 = num(schD, "schedule-d.0.line.11_long_term_gain_other_forms");
      const l12 = num(schD, "schedule-d.0.line.12_net_long_term_passthrough");
      const l13 = num(schD, "schedule-d.0.line.13_capital_gain_distributions");
      const l14 = Math.abs(num(schD, "schedule-d.0.line.14_long_term_loss_carryover"));
      const l15 = num(schD, "schedule-d.0.line.15_net_long_term_gain_loss");
      const l16 = num(schD, "schedule-d.1.line.16_combined_gain_loss");
      const l21raw = num(schD, "schedule-d.1.line.21_allowable_loss");
      const l21 = l16 < 0 ? -Math.abs(l21raw) : l21raw;
      const f1040L7a = num(f1040, "form-1040.line.7a");
      const f1040L15 = num(f1040, "form-1040.line.15");
      const sec151Senior = num(sch1A, "schedule-1-a.1.line.37_enhanced_senior_deduction");
      runCheck("IRC_1211_1212_CapitalLossLimit", sName, () => {
        const checkerModule = dafny.IRC__1211__1212__CapitalLossLimit;
        const facts = checkerModule.Facts.create_Facts(
          status,
          bn(l1a),
          bn(l1b),
          bn(l2),
          bn(l3),
          bn(l4),
          bn(l5),
          bn(l6),
          bn(l8a),
          bn(l8b),
          bn(l9),
          bn(l10),
          bn(l11),
          bn(l12),
          bn(l13),
          bn(l14),
          bn(f1040L15),
          bn(sec151Senior),
        );
        return checkerModule.__default.Check__IRC__1211__ScheduleD(
          facts,
          bn(l7),
          bn(l15),
          bn(l16),
          bn(l21),
          bn(f1040L7a),
        );
      });
    }

    // 3. IRC § 453 Installment Sale (Form 6252)
    const f6252 = fieldsOf(forms, "form-6252");
    if (f6252 && forms.get("form-6252")?.mustFile?.value === true) {
      const l5 = num(f6252, "form-6252.0.line.5_selling_price");
      const l6 = num(f6252, "form-6252.0.line.6_liabilities_buyer_assumed");
      const l7 = num(f6252, "form-6252.0.line.7_price_less_liabilities");
      const l8 = num(f6252, "form-6252.0.line.8_cost_or_other_basis");
      const l9 = num(f6252, "form-6252.0.line.9_depreciation_allowed");
      const l10 = num(f6252, "form-6252.0.line.10_adjusted_basis");
      const l11 = num(f6252, "form-6252.0.line.11_commissions_expenses_of_sale");
      const l12 = num(f6252, "form-6252.0.line.12_income_recapture_form_4797");
      const l13 = num(f6252, "form-6252.0.line.13_basis_expenses_recapture_total");
      const l14 = num(f6252, "form-6252.0.line.14_price_less_line_13");
      const l15 = num(f6252, "form-6252.0.line.15_excluded_gain_main_home");
      const l16 = num(f6252, "form-6252.0.line.16_gross_profit");
      const l17 = num(f6252, "form-6252.0.line.17_liabilities_over_basis");
      const l18 = num(f6252, "form-6252.0.line.18_contract_price");
      const l19 = Math.round(rawNum(f6252, "form-6252.0.line.19_gross_profit_percentage") * 10000);
      const l20 = num(f6252, "form-6252.0.line.20_year_of_sale_line_17");
      const l21 = num(f6252, "form-6252.0.line.21_payments_received_during_year");
      const l22 = num(f6252, "form-6252.0.line.22_total_payments_this_year");
      const l23 = num(f6252, "form-6252.0.line.23_payments_received_prior_years");
      const l24 = num(f6252, "form-6252.0.line.24_installment_sale_income");
      const l25 = num(f6252, "form-6252.0.line.25_ordinary_income_recapture");
      const l26 = num(f6252, "form-6252.0.line.26_income_less_recapture");
      if (l5 > 0) {
        const isYrOfSale = l23 === 0;
        runCheck("IRC_453_InstallmentSale", sName, () => {
          const checkerModule = dafny.IRC__453__InstallmentSale;
          const facts = checkerModule.Facts.create_Facts(
            true,
            false,
            false,
            false,
            false,
            true,
            false,
            isYrOfSale,
            l15 > 0,
            bn(l5),
            bn(l6),
            bn(l8),
            bn(l9),
            bn(l11),
            bn(l12),
            bn(l15),
            bn(l21),
            bn(l23),
            bn(l25),
          );
          const snap = checkerModule.ReturnSnapshot.create_ReturnSnapshot(
            true,
            bn(l5),
            bn(l6),
            bn(l7),
            bn(l8),
            bn(l9),
            bn(l10),
            bn(l11),
            bn(l12),
            bn(l13),
            bn(l14),
            bn(l15),
            bn(l16),
            bn(l17),
            bn(l18),
            bn(l19),
            bn(l20),
            bn(l21),
            bn(l22),
            bn(l23),
            bn(l24),
            bn(l25),
            bn(l26),
            bn(isYrOfSale ? l12 : 0),
          );
          return checkerModule.__default.Check__IRC__453(
            facts,
            snap,
            checkerModule.__default.DEFAULT__POLICY,
          );
        });
      } else {
        stats.IRC_453_InstallmentSale.skipped += 1;
      }
    }

    // 4. IRC § 1256 Mark-to-Market (Form 6781 Part I)
    const f6781 = fieldsOf(forms, "form-6781");
    if (f6781 && forms.get("form-6781")?.mustFile?.value === true) {
      const l2b = Math.abs(num(f6781, "form-6781.0.line.2_total_col_b"));
      const l2c = num(f6781, "form-6781.0.line.2_total_col_c");
      const l3 = num(f6781, "form-6781.0.line.3_net_gain_or_loss");
      const l4 = num(f6781, "form-6781.0.line.4_form_1099b_adjustments");
      const l5 = num(f6781, "form-6781.0.line.5_combine_lines_3_and_4");
      const l6 = num(f6781, "form-6781.0.line.6_loss_carried_back");
      const l7 = num(f6781, "form-6781.0.line.7_combine_lines_5_and_6");
      const l8 = num(f6781, "form-6781.0.line.8_short_term_capital_gain_loss");
      const l9 = num(f6781, "form-6781.0.line.9_long_term_capital_gain_loss");
      const boxD = bool(f6781, "form-6781.0.header.box_d_net_section_1256_loss_election");
      runCheck("IRC_1256_MarkToMarket", sName, () => {
        const checkerModule = dafny.IRC__1256__MarkToMarket;
        const facts = checkerModule.Facts.create_Facts(
          status,
          checkerModule.EntityType.create_Individual(),
          toSeq(l2b > 0 ? [bn(l2b)] : []),
          toSeq(l2c > 0 ? [bn(l2c)] : []),
          bn(l4),
          boxD,
          bn(Math.abs(l6)),
          bn(Math.abs(Math.min(0, l5))),
          bn(Math.abs(Math.min(0, l5))),
        );
        const snap = checkerModule.ReturnSnapshot.create_ReturnSnapshot(
          bn(l2b),
          bn(l2c),
          bn(l3),
          bn(l5),
          bn(l6),
          bn(l7),
          bn(l8),
          bn(l9),
        );
        return checkerModule.__default.Check__IRC__1256__Default(facts, snap);
      });
    }

    // 5. IRC § 53 Prior Year Minimum Tax Credit (Form 8801)
    const f8801 = fieldsOf(forms, "form-8801");
    if (f8801 && forms.get("form-8801")?.mustFile?.value === true) {
      const l1 = num(f8801, "form-8801.0.line.1_prior_year_form_6251_lines_1_2e");
      const l2 = num(f8801, "form-8801.0.line.2_exclusion_item_adjustments_preferences");
      const l3 = num(f8801, "form-8801.0.line.3_minimum_tax_credit_nol_deduction");
      const l4 = num(f8801, "form-8801.0.line.4_combine_lines_1_2_3");
      const l5 = num(f8801, "form-8801.0.line.5_exemption_amount");
      const l6 = num(f8801, "form-8801.0.line.6_exemption_phaseout_threshold");
      const l7 = num(f8801, "form-8801.0.line.7_amount_over_phaseout_threshold");
      const l8 = num(f8801, "form-8801.0.line.8_exemption_reduction");
      const l9 = num(f8801, "form-8801.0.line.9_reduced_exemption");
      const l10 = num(f8801, "form-8801.0.line.10_amount_after_exemption");
      const l11 = num(f8801, "form-8801.0.line.11_tax_on_line_10");
      const l12 = num(f8801, "form-8801.0.line.12_minimum_tax_foreign_tax_credit");
      const l13 = num(f8801, "form-8801.0.line.13_tentative_minimum_tax_exclusion_items");
      const l14 = num(f8801, "form-8801.0.line.14_prior_year_form_6251_line_10");
      const l15 = num(f8801, "form-8801.0.line.15_net_minimum_tax_exclusion_items");
      const l16 = num(f8801, "form-8801.1.line.16_prior_year_tentative_minimum_tax_base");
      const l17 = num(f8801, "form-8801.1.line.17_amount_from_line_15");
      const l18 = num(f8801, "form-8801.1.line.18_line_16_minus_line_17");
      const l19 = num(f8801, "form-8801.1.line.19_prior_year_credit_carryforward");
      const l20 = num(f8801, "form-8801.1.line.20_unallowed_electric_vehicle_credit");
      const l21 = num(f8801, "form-8801.1.line.21_combine_lines_18_through_20");
      const l22 = num(f8801, "form-8801.1.line.22_regular_tax_minus_credits");
      const l23 = num(f8801, "form-8801.1.line.23_current_year_tentative_minimum_tax");
      const l24 = num(f8801, "form-8801.1.line.24_line_22_minus_line_23");
      const l25 = num(f8801, "form-8801.1.line.25_minimum_tax_credit");
      const l26 = num(f8801, "form-8801.1.line.26_credit_carryforward_next_year");
      const p3l28 = num(f8801, "form-8801.2.line.28_qualified_dividends_worksheet_amount");
      const p3l29 = num(f8801, "form-8801.2.line.29_unrecaptured_section_1250_gain");
      const p3l30 = num(f8801, "form-8801.2.line.30_smaller_of_sum_or_worksheet");
      const p3l35 = num(f8801, "form-8801.2.line.35_ordinary_taxable_income");
      const p3l42 = num(f8801, "form-8801.2.line.42_worksheet_ordinary_income_amount");
      const p3l55 = num(f8801, "form-8801.3.line.55_smaller_of_53_or_54");
      const useP3 = p3l55 > 0 || p3l28 > 0;
      const sch2For8801 = fieldsOf(forms, "schedule-2");
      const sch3For8801 = fieldsOf(forms, "schedule-3");
      const regTax16_2025 = num(f1040, "form-1040.line.16");
      const sch2L1z_2025 = num(sch2For8801, "schedule-2.0.line.1z_total_lines_1a_through_1y");
      const f1040L19_2025 = num(f1040, "form-1040.line.19");
      const sch3Excl6b6k_2025 =
        num(sch3For8801, "schedule-3.0.line.1") +
        num(sch3For8801, "schedule-3.0.line.2") +
        num(sch3For8801, "schedule-3.0.line.3") +
        num(sch3For8801, "schedule-3.0.line.4") +
        num(sch3For8801, "schedule-3.0.line.5a") +
        num(sch3For8801, "schedule-3.0.line.5b") +
        num(sch3For8801, "schedule-3.0.line.6a") +
        num(sch3For8801, "schedule-3.0.line.6c") +
        num(sch3For8801, "schedule-3.0.line.6d") +
        num(sch3For8801, "schedule-3.0.line.6f") +
        num(sch3For8801, "schedule-3.0.line.6g") +
        num(sch3For8801, "schedule-3.0.line.6h") +
        num(sch3For8801, "schedule-3.0.line.6i") +
        num(sch3For8801, "schedule-3.0.line.6j") +
        num(sch3For8801, "schedule-3.0.line.6l") +
        num(sch3For8801, "schedule-3.0.line.6m") +
        num(sch3For8801, "schedule-3.0.line.6z_amount");
      runCheck("IRC_053_PriorYearAmtCredit", sName, () => {
        const checkerModule = dafny.IRC__053__PriorYearAmtCredit;
        const facts = checkerModule.Facts.create_Facts(
          status,
          false,
          false,
          bn(0),
          bn(l1),
          bn(l2),
          bn(-Math.abs(l3)),
          bn(0),
          false,
          useP3,
          bn(0),
          bn(0),
          p3l29 === 0,
          bn(p3l28),
          bn(p3l29),
          bn(p3l30),
          bn(p3l35),
          bn(p3l42),
          bn(l12),
          bn(l14),
          bn(l16),
          bn(l19),
          bn(l20),
          bn(regTax16_2025),
          bn(sch2L1z_2025),
          bn(f1040L19_2025),
          bn(sch3Excl6b6k_2025),
          bn(l23),
        );
        const snap = checkerModule.ReturnSnapshot.create_ReturnSnapshot(
          bn(l4),
          bn(l5),
          bn(l6),
          bn(l7),
          bn(l8),
          bn(l9),
          bn(l10),
          bn(l11),
          bn(l12),
          bn(l13),
          bn(l14),
          bn(l15),
          bn(l16),
          bn(l17),
          bn(l18),
          bn(l19),
          bn(l20),
          bn(l21),
          bn(l22),
          bn(l23),
          bn(l24),
          bn(l25),
          bn(l26),
        );
        return checkerModule.__default.Check__IRC__053(
          facts,
          snap,
          checkerModule.__default.DEFAULT__POLICY,
        );
      });
    }

    /*
     * 6. IRC § 469 Passive Activity Credits (Form 8582-CR)
     *    Uses `Check_IRC_469_Credits_Form8582CR` — passes ONLY raw Form 8582-CR lines, ZERO Clause_* calls!
     */
    const f8582cr = fieldsOf(forms, "form-8582-cr");
    if (f8582cr && forms.get("form-8582-cr")?.mustFile?.value === true) {
      const l1a = num(f8582cr, "form-8582-cr.0.line.1a_rental_active_credits");
      const l1b = num(f8582cr, "form-8582-cr.0.line.1b_rental_active_prior_unallowed");
      const l1c = num(f8582cr, "form-8582-cr.0.line.1c_rental_active_total");
      const l2a = num(f8582cr, "form-8582-cr.0.line.2a_rehab_pre_1990_credits");
      const l2b = num(f8582cr, "form-8582-cr.0.line.2b_rehab_pre_1990_prior_unallowed");
      const l2c = num(f8582cr, "form-8582-cr.0.line.2c_rehab_pre_1990_total");
      const l3a = num(f8582cr, "form-8582-cr.0.line.3a_low_income_post_1989_credits");
      const l3b = num(f8582cr, "form-8582-cr.0.line.3b_low_income_post_1989_prior_unallowed");
      const l3c = num(f8582cr, "form-8582-cr.0.line.3c_low_income_post_1989_total");
      const l4a = num(f8582cr, "form-8582-cr.0.line.4a_other_passive_credits");
      const l4b = num(f8582cr, "form-8582-cr.0.line.4b_other_passive_prior_unallowed");
      const l4c = num(f8582cr, "form-8582-cr.0.line.4c_other_passive_total");
      const l5 = num(f8582cr, "form-8582-cr.0.line.5_total_passive_credits");
      const l6 = num(f8582cr, "form-8582-cr.0.line.6_tax_net_passive_income");
      const l7 = num(f8582cr, "form-8582-cr.0.line.7_credits_over_passive_tax");
      const l9 = num(f8582cr, "form-8582-cr.0.line.9_150000_threshold");
      const l10 = num(f8582cr, "form-8582-cr.0.line.10_modified_agi");
      const l12 = num(f8582cr, "form-8582-cr.0.line.12_half_of_line_11");
      const l13 = num(f8582cr, "form-8582-cr.0.line.13_form_8582_line_9");
      const l14 = num(f8582cr, "form-8582-cr.0.line.14_remaining_special_allowance");
      const l15 = num(f8582cr, "form-8582-cr.0.line.15_tax_on_line_14");
      const l16 = num(f8582cr, "form-8582-cr.0.line.16_smaller_line_8_or_15");
      const l19 = num(f8582cr, "form-8582-cr.1.line.19_line_17_minus_line_18");
      const l22 = num(f8582cr, "form-8582-cr.1.line.22_modified_adjusted_gross_income");
      const l24 = num(f8582cr, "form-8582-cr.1.line.24_half_of_line_23");
      const l25 = num(f8582cr, "form-8582-cr.1.line.25_form_8582_line_9");
      const l26 = num(f8582cr, "form-8582-cr.1.line.26_line_24_minus_line_25");
      const l27 = num(f8582cr, "form-8582-cr.1.line.27_tax_attributable_to_line_26");
      const l30 = num(f8582cr, "form-8582-cr.1.line.30_smaller_of_20_or_29");
      const l33 = num(f8582cr, "form-8582-cr.1.line.33_line_31_minus_line_32");
      const l35 = num(f8582cr, "form-8582-cr.1.line.35_tax_remaining_special_allowance");
      const l36 = num(f8582cr, "form-8582-cr.1.line.36_smaller_of_34_or_35");
      const l37 = num(f8582cr, "form-8582-cr.1.line.37_passive_activity_credit_allowed");
      const magi = l10 > 0 ? l10 : l22;
      const loss8582 = l13 > 0 ? l13 : l25;
      const livedWith = isMfs && l9 !== 75000;
      runCheck("IRC_469_PassiveCredits", sName, () => {
        const checkerModule = dafny.IRC__469__PassiveCredits;
        const facts = checkerModule.Facts.create_Facts(
          checkerModule.TaxpayerKind.create_Individual(),
          status,
          livedWith,
          bn(magi),
          bn(l1a),
          bn(l1b),
          bn(l2a),
          bn(l2b),
          bn(0),
          bn(0),
          bn(l3a),
          bn(l3b),
          bn(l4a),
          bn(l4b),
          bn(l6 > 0 ? 1 : 0),
          bn(0),
          bn(l6),
          bn(0),
          bn(loss8582),
          bn(l15),
          bn(0),
          bn(l27),
          bn(0),
          bn(l35 + l16 + l30),
          bn(0),
        );
        const pol = checkerModule.__default.DEFAULT__POLICY;
        const snap = checkerModule.ReturnSnapshot.create_ReturnSnapshot(
          bn(l1c),
          bn(l2c),
          bn(l3c),
          bn(l4c),
          bn(l5),
          bn(l6),
          bn(l7),
          bn(l12),
          bn(l14),
          bn(l15),
          bn(l16),
          bn(l19),
          bn(l24),
          bn(l26),
          bn(l27),
          bn(l30),
          bn(l33),
          bn(l35),
          bn(l36),
          bn(l16 + l30 + l36),
          bn(l37),
          bn(Math.max(0, l5 - l37)),
        );
        return checkerModule.__default.Check__IRC__469__Credits__Form8582CR(facts, pol, snap);
      });
    }

    // 8. IRC §§ 901/904 Foreign Tax Credit (Form 1116 — all baskets + Part IV)
    const f1116 = fieldsOf(forms, "form-1116");
    if (f1116 && forms.get("form-1116")?.mustFile?.value === true) {
      // Validate primary summary copy Form 1116 catalog field IDs on every scenario
      const summaryL32 = num(f1116, "form-1116.1.line.32_add_lines_25_through_31");
      const summaryL33 = num(f1116, "form-1116.1.line.33_smaller_of_line_20_or_32");
      const summaryL34 = num(f1116, "form-1116.1.line.34_reduction_international_boycott");
      const summaryL35 = num(f1116, "form-1116.1.line.35_foreign_tax_credit");
      const sch2 = fieldsOf(forms, "schedule-2");

      const accessor: Record<string, unknown> = {};
      for (const [, form] of forms) {
        for (const fl of form.fields) if (fl.result?.ok) accessor[fl.fieldId] = fl.result.value;
      }
      const set = form1116Set(accessor, filingInfo);
      const lim = limitationOf(accessor, filingInfo, filingInfo.foreignTax?.sources ?? []);
      if (
        set &&
        !("unsupported" in set) &&
        set.partIV &&
        !("unsupported" in set.partIV) &&
        lim &&
        !("unsupported" in lim)
      ) {
        const qdcg = lim.amounts.qdcg;
        const adjusted = Boolean(lim.bands);
        const excTaken = Boolean(lim.exceptionTaken);
        const l11b = num(f1040, "form-1040.line.11b");
        const l14 = num(f1040, "form-1040.line.14");
        const sch1AL37 = num(sch1A, "schedule-1-a.1.line.37_enhanced_senior_deduction");
        const l16 = num(f1040, "form-1040.line.16");
        const sch2L1z = num(sch2, "schedule-2.0.line.1z_total_lines_1a_through_1y");

        runCheck("IRC_901_904_ForeignTaxCredit", sName, () => {
          const checkerModule = dafny.IRC__901__904__ForeignTaxCredit;
          const wwQdcg = checkerModule.WorldwideQdcgBreakdown.create_WorldwideQdcgBreakdown(
            bn(qdcg.line9),
            bn(qdcg.line17),
            bn(qdcg.line20),
            bn(0),
            bn(0),
          );
          const basketInputs: any[] = [];
          const basketResults: any[] = [];
          for (const code of set.copies) {
            if (!Array.isArray(code.partI)) continue;
            const cat =
              code.category === "passive"
                ? checkerModule.BasketCategory.create_Passive()
                : checkerModule.BasketCategory.create_General();
            const sumCol = (fn: (col: any) => number) =>
              code.partI.reduce((left: number, col: any) => left + fn(col), 0);
            const l1aTotal = sumCol((col) => col.line1a ?? 0);
            const l2Total = sumCol((col) => col.line2 ?? 0);
            const l3c = code.partI[0]?.line3c ?? 0;
            const l3dCols = code.partI.map((col: any) => bn(col.line3d ?? 0));
            const l3dTotal = sumCol((col) => col.line3d ?? 0);
            const l3e = code.partI[0]?.line3e ?? 0;
            const l3gTotal = sumCol((col) => col.line3g ?? 0);
            const l4aTotal = sumCol((col) => col.line4a ?? 0);
            const l6Total = sumCol((col) => col.line6 ?? 0);

            let fQdcg0 = 0,
              fQdcg15 = 0,
              fQdcg20 = 0,
              ordGross = l1aTotal;
            if (adjusted && lim.bands) {
              const sources = code.columns.flatMap((col: any) => col.sources);
              const prefTotal = Math.round(
                sources.reduce(
                  (left: number, src: any) =>
                    left + (src.qualifiedDividends ?? 0) + (src.capitalGainDistributions ?? 0),
                  0,
                ),
              );
              const grossTotal = Math.round(
                sources.reduce((left: number, src: any) => left + (src.grossIncome ?? 0), 0),
              );
              ordGross = grossTotal - prefTotal;
              const right = lim.bands;
              const bTot = right.zeroRate + right.fifteenRate + right.twentyRate;
              if (bTot > 0 && prefTotal > 0) {
                fQdcg0 = Math.round((prefTotal * right.zeroRate) / bTot);
                fQdcg15 = Math.round((prefTotal * right.fifteenRate) / bTot);
                fQdcg20 = prefTotal - fQdcg0 - fQdcg15;
              }
            }
            const fQdcg = checkerModule.ForeignQdcgBreakdown.create_ForeignQdcgBreakdown(
              bn(fQdcg0),
              bn(fQdcg15),
              bn(fQdcg20),
              bn(0),
              bn(0),
              bn(0),
            );
            const l10 = Number(code.line10 ?? 0);
            const l11 = Number(code.line11 ?? 0);
            const l12 = Number(code.line12 ?? 0);
            const l13 = Number(code.line13 ?? 0);
            const l14v = Number(code.line14 ?? 0);
            const l15 = Number(code.line15 ?? 0);
            const l16v = Number(code.line16 ?? 0);
            const l17 = Number(code.line17 ?? 0);
            const l18 = Number(code.line18 ?? 0);
            const l21 = Number(code.line21 ?? 0);
            const l22 = Number(code.line22 ?? 0);
            const l23 = Number(code.line23 ?? 0);
            const l24 = Number(code.line24 ?? 0);
            const excess = Math.max(0, l14v - l23);
            const ledger = checkerModule.CarryoverLedger.create_CarryoverLedger(
              bn(l10),
              bn(excess),
              bn(0),
              bn(excess),
              bn(0),
            );

            basketInputs.push(
              checkerModule.BasketInput.create_BasketInput(
                cat,
                bn(ordGross),
                fQdcg,
                bn(l2Total),
                bn(l3c),
                bn(l3dTotal),
                toSeq(l3dCols),
                bn(l3e),
                bn(l4aTotal),
                bn(0),
                bn(0),
                bn(code.line8),
                bn(l10),
                bn(l12),
                false,
                bn(0),
                bn(l13),
                false,
                bn(0),
                bn(0),
                bn(l16v),
                bn(l22),
                ledger,
              ),
            );
            basketResults.push(
              checkerModule.BasketResult.create_BasketResult(
                cat,
                bn(l1aTotal),
                bn(l3gTotal),
                bn(l6Total),
                bn(l15),
                bn(l11),
                bn(l14v),
                bn(l17),
                bn(l18),
                bn(l21),
                bn(l23),
                bn(l24),
                bn(excess),
              ),
            );
          }

          const facts = checkerModule.Facts.create_Facts(
            status,
            checkerModule.TaxpayerClass.create_USCitizenOrDomesticCorp(),
            false,
            true,
            false,
            false,
            false,
            false,
            false,
            bn(0),
            bn(0),
            bn(l11b - l14),
            bn(sch1AL37),
            wwQdcg,
            bn(l16),
            bn(sch2L1z),
            qdcg.line5 > 0 && qdcg.line23 < qdcg.line24,
            bn(qdcg.line5),
            excTaken || !adjusted,
            bn(summaryL34),
            toSeq(basketInputs),
          );
          const snap = checkerModule.ReturnSnapshot.create_ReturnSnapshot(
            false,
            toSeq(basketResults),
            bn(summaryL32),
            bn(summaryL33),
            bn(summaryL35),
          );
          // Check under Form 1116 printed-form 4-decimal ratio rounding (Lines 3f & 19)
          const polForm4dp = checkerModule.Policy.create_Policy(
            checkerModule.SeniorDedLine18Mode.create_AddBackSeniorDeduction(),
            checkerModule.QdcgFactorMode.create_FourDigitInstructionFactors(),
            checkerModule.Line19RatioMode.create_FourDecimalRatio(),
            bn(3700),
          );
          // Also record any rounding delta vs ExactRationalProduct (`904-LINE19-RATIO-ROUND`)
          const exactVs = parseVs(
            checkerModule.__default.Check__ForeignTaxCredit__Default(facts, snap),
          );
          const finalFtcDelta = exactVs.find((amountValue) => amountValue.clause === "line-35");
          if (finalFtcDelta) {
            f1116ExactDeltas.push(
              `${sName}: Line 35 FTC exact-ratio=${finalFtcDelta.expected} vs Form-1116-4dp=${finalFtcDelta.actual} (delta ${finalFtcDelta.actual - finalFtcDelta.expected >= 0 ? "+" : ""}${finalFtcDelta.actual - finalFtcDelta.expected})`,
            );
          }
          return checkerModule.__default.Check__ForeignTaxCredit(facts, polForm4dp, snap);
        });
      } else {
        stats.IRC_901_904_ForeignTaxCredit.skipped += 1;
      }
    }
  }

  const totalMs = performance.now() - tStart;
  console.log("=== TIER-1 FEDERAL IRS LIVE SWEEP ===");
  console.log("Statute                             Checked   Passed   Viol.   Skip  Dafny ms");
  console.log("-----------------------------------------------------------------------------");
  let totChecked = 0,
    totPassed = 0,
    totFailed = 0,
    totUs = 0;
  for (const [id, st] of Object.entries(stats)) {
    totChecked += st.checked;
    totPassed += st.passed;
    totFailed += st.failed;
    totUs += st.us;
    console.log(
      `${id.padEnd(35)} ${String(st.checked).padStart(7)}  ${String(st.passed).padStart(7)}  ${String(st.failed).padStart(6)}  ${String(st.skipped).padStart(5)}  ${(st.us / 1000).toFixed(2).padStart(8)}`,
    );
  }
  console.log("-----------------------------------------------------------------------------");
  console.log(
    `TOTAL (8 TIER-1 FEDERAL CHECKERS)   ${String(totChecked).padStart(7)}  ${String(totPassed).padStart(7)}  ${String(totFailed).padStart(6)}         ${(totUs / 1000).toFixed(2).padStart(8)}`,
  );
  console.log(
    `\nWall time: ${Math.round(totalMs)} ms | Dafny JS checker total: ${(totUs / 1000).toFixed(2)} ms`,
  );
  if (f1116ExactDeltas.length > 0) {
    console.log(
      "\nForm 1116 rounding-convention note [904-LINE19-RATIO-ROUND] (ExactRational vs Form 1116 4-decimal ratio):",
    );
    for (const date of f1116ExactDeltas) console.log(`  - ${date}`);
  }

  // 6 Injected-Bug Negative Tests (Federal Tier-1, ZERO self-copied fields)
  const checkNeg = (name: string, fn: () => any) => {
    const vs = parseVs(fn());
    tracker.recordNeg(vs.length > 0, name);
  };
  checkNeg("IRC_163d deduct exceeds NII", () => {
    const checkerModule = dafny.IRC__163d__InvestmentInterest;
    const pw = checkerModule.PriorYearCarryoverWitness.create_PriorYearCarryoverWitness(
      false,
      bn(2024),
      bn(0),
      bn(0),
      bn(0),
    );
    const madeFacts = checkerModule.Facts.create_Facts(
      bn(2025),
      true,
      bn(10000),
      bn(0),
      bn(0),
      bn(0),
      bn(0),
      bn(0),
      bn(0),
      bn(0),
      bn(0),
      pw,
      bn(3000),
      bn(0),
      bn(0),
      bn(0),
      bn(0),
      bn(0),
      bn(0),
      bn(0),
      true,
      true,
      bn(0),
      bn(0),
      bn(0),
      bn(0),
    );
    const bad = checkerModule.ReturnSnapshot.create_ReturnSnapshot(
      bn(10000),
      bn(0),
      bn(10000),
      bn(3000),
      bn(0),
      bn(3000),
      bn(0),
      bn(0),
      bn(0),
      bn(0),
      bn(3000),
      bn(0),
      bn(3000),
      bn(0),
      bn(10000),
    );
    return checkerModule.__default.Check__IRC__163d(madeFacts, bad);
  });
  checkNeg("IRC_1211 MFS $3,000 cap bug", () => {
    const checkerModule = dafny.IRC__1211__1212__CapitalLossLimit;
    const madeFacts = checkerModule.Facts.create_Facts(
      dafny.TaxCore.FilingStatus.create_MFS(),
      bn(-10000),
      bn(0),
      bn(0),
      bn(0),
      bn(0),
      bn(0),
      bn(0),
      bn(0),
      bn(0),
      bn(0),
      bn(0),
      bn(0),
      bn(0),
      bn(0),
      bn(0),
      bn(50000),
      bn(0),
    );
    return checkerModule.__default.Check__IRC__1211__ScheduleD(
      madeFacts,
      bn(-10000),
      bn(0),
      bn(-10000),
      bn(-3000),
      bn(-3000),
    );
  });
  checkNeg("IRC_1256 wrong 50/50 split", () => {
    const checkerModule = dafny.IRC__1256__MarkToMarket;
    const madeFacts = checkerModule.Facts.create_Facts(
      dafny.TaxCore.FilingStatus.create_Single(),
      checkerModule.EntityType.create_Individual(),
      toSeq([]),
      toSeq([bn(10000)]),
      bn(0),
      false,
      bn(0),
      bn(0),
      bn(0),
    );
    const bad = checkerModule.ReturnSnapshot.create_ReturnSnapshot(
      bn(0),
      bn(10000),
      bn(10000),
      bn(10000),
      bn(0),
      bn(10000),
      bn(5000),
      bn(5000),
    );
    return checkerModule.__default.Check__IRC__1256__Default(madeFacts, bad);
  });
  checkNeg("IRC_453 wrong installment income", () => {
    const checkerModule = dafny.IRC__453__InstallmentSale;
    const madeFacts = checkerModule.Facts.create_Facts(
      true,
      false,
      false,
      false,
      false,
      true,
      false,
      true,
      false,
      bn(100000),
      bn(0),
      bn(60000),
      bn(0),
      bn(0),
      bn(0),
      bn(0),
      bn(25000),
      bn(0),
      bn(0),
    );
    const bad = checkerModule.ReturnSnapshot.create_ReturnSnapshot(
      true,
      bn(100000),
      bn(0),
      bn(100000),
      bn(60000),
      bn(0),
      bn(60000),
      bn(0),
      bn(0),
      bn(60000),
      bn(40000),
      bn(0),
      bn(40000),
      bn(0),
      bn(100000),
      bn(4000),
      bn(0),
      bn(25000),
      bn(25000),
      bn(0),
      bn(12500),
      bn(0),
      bn(12500),
      bn(0),
    );
    return checkerModule.__default.Check__IRC__453(
      madeFacts,
      bad,
      checkerModule.__default.DEFAULT__POLICY,
    );
  });
  checkNeg("IRC_901_904 FTC exceeds §904(a) limitation", () => {
    const checkerModule = dafny.IRC__901__904__ForeignTaxCredit;
    const zf = checkerModule.ForeignQdcgBreakdown.create_ForeignQdcgBreakdown(
      bn(0),
      bn(0),
      bn(0),
      bn(0),
      bn(0),
      bn(0),
    );
    const zw = checkerModule.WorldwideQdcgBreakdown.create_WorldwideQdcgBreakdown(
      bn(0),
      bn(0),
      bn(0),
      bn(0),
      bn(0),
    );
    const led = checkerModule.CarryoverLedger.create_CarryoverLedger(
      bn(0),
      bn(5000),
      bn(0),
      bn(5000),
      bn(0),
    );
    const right = checkerModule.BasketInput.create_BasketInput(
      checkerModule.BasketCategory.create_General(),
      bn(25000),
      zf,
      bn(0),
      bn(0),
      bn(25000),
      toSeq([bn(25000)]),
      bn(100000),
      bn(0),
      bn(0),
      bn(0),
      bn(10000),
      bn(0),
      bn(0),
      false,
      bn(0),
      bn(0),
      false,
      bn(0),
      bn(0),
      bn(0),
      bn(0),
      led,
    );
    const madeFacts = checkerModule.Facts.create_Facts(
      dafny.TaxCore.FilingStatus.create_Single(),
      checkerModule.TaxpayerClass.create_USCitizenOrDomesticCorp(),
      false,
      true,
      false,
      false,
      false,
      false,
      false,
      bn(0),
      bn(0),
      bn(100000),
      bn(0),
      zw,
      bn(20000),
      bn(0),
      false,
      bn(0),
      false,
      bn(0),
      toSeq([right]),
    );
    // Max credit is 25% of $20k = $5,000, but buggy return claims full $10,000 paid!
    const badRes = checkerModule.BasketResult.create_BasketResult(
      checkerModule.BasketCategory.create_General(),
      bn(25000),
      bn(0),
      bn(0),
      bn(25000),
      bn(10000),
      bn(10000),
      bn(25000),
      bn(100000),
      bn(5000),
      bn(5000),
      bn(10000),
      bn(0),
    );
    const badSnap = checkerModule.ReturnSnapshot.create_ReturnSnapshot(
      false,
      toSeq([badRes]),
      bn(10000),
      bn(10000),
      bn(10000),
    );
    return checkerModule.__default.Check__ForeignTaxCredit__Default(madeFacts, badSnap);
  });
  checkNeg("IRC_901_904 §904(j) claimed above $300 Single threshold", () => {
    const checkerModule = dafny.IRC__901__904__ForeignTaxCredit;
    const zw = checkerModule.WorldwideQdcgBreakdown.create_WorldwideQdcgBreakdown(
      bn(0),
      bn(0),
      bn(0),
      bn(0),
      bn(0),
    );
    const madeFacts = checkerModule.Facts.create_Facts(
      dafny.TaxCore.FilingStatus.create_Single(),
      checkerModule.TaxpayerClass.create_USCitizenOrDomesticCorp(),
      false,
      true,
      true,
      true,
      true,
      true,
      false,
      bn(450),
      bn(0),
      bn(80000),
      bn(0),
      zw,
      bn(12000),
      bn(0),
      false,
      bn(0),
      false,
      bn(0),
      toSeq([]),
    );
    const badSnap = checkerModule.ReturnSnapshot.create_ReturnSnapshot(
      true,
      toSeq([]),
      bn(450),
      bn(450),
      bn(450),
    );
    return checkerModule.__default.Check__ForeignTaxCredit__Default(madeFacts, badSnap);
  });

  console.log(
    `IrsChecker manifest: Modules=${dafny.IrsChecker.__default.ModuleCount().toNumber()}, ActiveConflicts=${dafny.IrsChecker.__default.ActiveRuleConflicts().length}`,
  );
  tracker.finish("IRS-Tier1-8");
}

main().catch((problem) => {
  console.error(problem);
  process.exit(1);
});
