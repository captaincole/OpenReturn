/*
 * Runs the § 55 module (Form 6251) on every 2025 scenario.
 *
 * Each return is figured with every form that the engine says it must file. Two groups:
 *   - "files": the return holds Form 6251.
 *   - "asked": it does not. The module must find no minimum tax there. Then the return is figured
 *     again with the decision `decisions.scope.must_file_6251`, which makes the engine print the
 *     form. No fact changes.
 * On both, every line of Form 6251 is checked except line 2h, which must be blank: the engine claims
 * no § 1202 exclusion.
 *
 * Where each `Facts` field comes from:
 *   - Scenario decisions and facts: the filing status, the choice to itemize, every stated
 *     adjustment (`amt.*`), the wells, the option spread (Forms 3921 or stated), private activity
 *     bond interest (Forms 1099-INT and 1099-DIV, and each child on Form 8814), the trust's box 12
 *     code A, the REMIC excess inclusion, and last year's investment interest carryovers. The check
 *     of lines 2d and 2i to 2s compares these with what the form prints.
 *   - Engine lines: the rest, 24 fields. The comment at each field in IRC_055_AMT.dfy says which
 *     module checks the amount, or that nothing does.
 *   - The engine's AMT Forms 1116 (6251/amtForeignTaxCredit.ts): the AMT foreign tax credit. No line
 *     of the return holds it when line 10 is at least line 7, because line 8 is then blank. Nothing
 *     checks it.
 *
 * A wrong amount in an engine line that nothing checks passes here.
 */

import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

import factsMod from "../../../../engine/src/facts/index.js";
import amtCreditMod from "../../../../engine/src/federal/6251/amtForeignTaxCredit.js";
import scenariosMod from "../../../../engine/tests/scenarios/index.js";
import { evaluateScenarioForms } from "../../scripts/savedReturns.js";
import {
  assertCatalogFieldId,
  bool,
  hasField,
  num,
  SweepTracker,
} from "../../scripts/sweepHelpers.js";

const { loadScenarios } =
  scenariosMod as typeof import("../../../../engine/tests/scenarios/index.js");
const { amtForeignTaxCreditOf } =
  amtCreditMod as typeof import("../../../../engine/src/federal/6251/amtForeignTaxCredit.js");
const { isDividendFactKey, isInterestFactKey, isIsoExerciseFactKey } =
  factsMod as typeof import("../../../../engine/src/facts/index.js");

type Scenario = Awaited<ReturnType<typeof loadScenarios>>[number];
type Evaluated = Awaited<ReturnType<typeof evaluateScenarioForms>>;
type Fields = Record<string, unknown>;
/* The facts and the lines, by the names of the Dafny fields. */
type FactsInput = Record<string, unknown>;
type Snapshot = Record<string, number>;

const TAX_YEAR = 2025;
const TAX_TABLE_END = 100_000;
const MUST_FILE_DECISION = "decisions.scope.must_file_6251";

/* === The compiled module === */

const here = dirname(fileURLToPath(import.meta.url));
const bundle = readFileSync(resolve(here, "../../generated/IrsChecker.js"), "utf8");
const dafny = vm.runInNewContext(
  `${bundle}\n;({ BigNumber, TaxCore, IRC__055__AMT, IRC__001h__CapitalGains, IRC__001j__RateSchedule })`,
  {
    require: createRequire(resolve(here, "../../../package.json")),
    console,
    process,
    Buffer,
  },
);
const amt = dafny.IRC__055__AMT;
const checks = amt.__default;

const STATUS_NAMES: Record<string, string> = {
  single: "Single",
  married_filing_jointly: "MFJ",
  married_filing_separately: "MFS",
  head_of_household: "HOH",
  qualifying_surviving_spouse: "QSS",
};

const FACT_FIELDS = [
  ...["filingStatus", "itemizes", "adjustedGrossIncome", "totalDeductions", "seniorDeduction"],
  ...["standardDeduction", "itemizedTaxes", "taxRefundInIncome", "investmentInterestPaid"],
  ...["investmentInterestCarryover", "investmentIncome", "investmentExpenses"],
  ...["netOperatingLossDeduction", "fuelCreditInIncome", "transferTaxInItemizedTaxes"],
  ...["otherTaxRefunds", "amtInvestmentInterestCarryover", "depletion", "atnolCarryover"],
  ...["atnolOutsideLimit", "privateActivityBondInterest", "incentiveStockOptionSpread"],
  ...["estateOrTrustAdjustment", "dispositionOfProperty", "depreciation", "passiveActivities"],
  ...["lossLimitations", "circulationCosts", "longTermContracts", "miningCosts", "researchCosts"],
  ...["installmentSaleIncome", "oilAndGasWells", "geothermalWells", "independentProducer"],
  ...["mortgageInterestNotQualified", "otherAdjustments", "remicExcessInclusion", "taxableIncome"],
  ...["qualifiedDividends", "netCapitalGain", "gainTaxedAt28Percent", "unrecaptured1250Gain"],
  ...["gainElectedAsInvestmentIncome", "gainFromInvestmentProperty", "taxOnTaxableIncome"],
  ...["lumpSumTax", "additionsToTax", "partnerAdjustmentDecrease", "foreignTaxCredit"],
  ...["claimsCreditWithoutForm1116", "amtCreditFromForm1116"],
];

type Line = [name: string, fieldId: string, sign: 1 | -1];

/* Parts I and II, in the order of the Dafny snapshot, with the sign the form prints. */
const LINES: ReadonlyArray<Line> = [
  ["line1a", "form-6251.0.line.1a_deductions_less_schedule_1a", 1],
  ["line1b", "form-6251.0.line.1b_taxable_income_start", 1],
  ["line2a", "form-6251.0.line.2a_taxes_or_standard_deduction", 1],
  ["line2b", "form-6251.0.line.2b_tax_refund", -1],
  ["line2c", "form-6251.0.line.2c_investment_interest_expense", 1],
  ["line2d", "form-6251.0.line.2d_depletion", 1],
  ["line2e", "form-6251.0.line.2e_net_operating_loss_deduction", 1],
  ["line2f", "form-6251.0.line.2f_alternative_tax_nol_deduction", -1],
  ["line2g", "form-6251.0.line.2g_private_activity_bond_interest", 1],
  ["line2i", "form-6251.0.line.2i_incentive_stock_options", 1],
  ["line2j", "form-6251.0.line.2j_estates_and_trusts", 1],
  ["line2k", "form-6251.0.line.2k_disposition_of_property", 1],
  ["line2l", "form-6251.0.line.2l_post_1986_depreciation", 1],
  ["line2m", "form-6251.0.line.2m_passive_activities", 1],
  ["line2n", "form-6251.0.line.2n_loss_limitations", 1],
  ["line2o", "form-6251.0.line.2o_circulation_costs", 1],
  ["line2p", "form-6251.0.line.2p_long_term_contracts", 1],
  ["line2q", "form-6251.0.line.2q_mining_costs", 1],
  ["line2r", "form-6251.0.line.2r_research_experimental_costs", 1],
  ["line2s", "form-6251.0.line.2s_pre_1987_installment_sales", -1],
  ["line2t", "form-6251.0.line.2t_intangible_drilling_costs", 1],
  ["line3", "form-6251.0.line.3_other_adjustments", 1],
  ["line4", "form-6251.0.line.4_alternative_minimum_taxable_income", 1],
  ["line5", "form-6251.0.line.5_exemption", 1],
  ["line6", "form-6251.0.line.6_amti_less_exemption", 1],
  ["line7", "form-6251.0.line.7_tax_on_line_6", 1],
  ["line8", "form-6251.0.line.8_amt_foreign_tax_credit", 1],
  ["line9", "form-6251.0.line.9_tentative_minimum_tax", 1],
  ["line10", "form-6251.0.line.10_regular_tax_less_credits", 1],
  ["line11", "form-6251.0.line.11_amt", 1],
];

/* Part III. */
const PART_III_LINES: ReadonlyArray<Line> = [
  ["line12", "form-6251.1.line.12_amount_from_line_6", 1],
  ["line13", "form-6251.1.line.13_qualified_dividends_gain_amount", 1],
  ["line14", "form-6251.1.line.14_schedule_d_line_19", 1],
  ["line15", "form-6251.1.line.15_adjusted_net_capital_gain", 1],
  ["line16", "form-6251.1.line.16_smaller_line_12_or_15", 1],
  ["line17", "form-6251.1.line.17_line_12_minus_16", 1],
  ["line18", "form-6251.1.line.18_tax_on_line_17", 1],
  ["line19", "form-6251.1.line.19_zero_rate_threshold", 1],
  ["line20", "form-6251.1.line.20_regular_tax_taxable_income", 1],
  ["line21", "form-6251.1.line.21_line_19_minus_20", 1],
  ["line22", "form-6251.1.line.22_smaller_line_12_or_13", 1],
  ["line23", "form-6251.1.line.23_amount_taxed_at_zero", 1],
  ["line24", "form-6251.1.line.24_line_22_minus_23", 1],
  ["line25", "form-6251.1.line.25_fifteen_rate_threshold", 1],
  ["line26", "form-6251.1.line.26_amount_from_line_21", 1],
  ["line27", "form-6251.1.line.27_regular_tax_taxable_income", 1],
  ["line28", "form-6251.1.line.28_add_lines_26_27", 1],
  ["line29", "form-6251.1.line.29_line_25_minus_28", 1],
  ["line30", "form-6251.1.line.30_smaller_line_24_or_29", 1],
  ["line31", "form-6251.1.line.31_tax_at_fifteen_percent", 1],
  ["line32", "form-6251.1.line.32_add_lines_23_30", 1],
  ["line33", "form-6251.1.line.33_line_22_minus_32", 1],
  ["line34", "form-6251.1.line.34_tax_at_twenty_percent", 1],
  ["line35", "form-6251.1.line.35_add_lines_17_32_33", 1],
  ["line36", "form-6251.1.line.36_line_12_minus_35", 1],
  ["line37", "form-6251.1.line.37_tax_at_twenty_five_percent", 1],
  ["line38", "form-6251.1.line.38_add_lines_18_31_34_37", 1],
  ["line39", "form-6251.1.line.39_tax_on_line_12", 1],
  ["line40", "form-6251.1.line.40_smaller_line_38_or_39", 1],
];

const LINE_2H = "form-6251.0.line.2h_qualified_small_business_stock";
const LINE_40 = "form-6251.1.line.40_smaller_line_38_or_39";

/* A filed form prints these lines. Line 5 is blank when the exemption is 0. */
const KEY_LINES = LINES.filter(([name]) =>
  ["line1a", "line1b", "line4", "line6", "line7", "line9", "line10", "line11"].includes(name),
).map(([, fieldId]) => fieldId);

const toDafny = (value: unknown): unknown =>
  typeof value === "number" ? new dafny.BigNumber(Math.trunc(value)) : value;

const factsOf = (input: FactsInput): unknown =>
  amt.Facts.create_Facts(...FACT_FIELDS.map((name) => toDafny(input[name])));

const snapshotOf = (snapshot: Snapshot): unknown =>
  amt.ReturnSnapshot.create_ReturnSnapshot(...LINES.map(([name]) => toDafny(snapshot[name])));
const partIIIOf = (snapshot: Snapshot): unknown =>
  amt.PartIIISnapshot.create_PartIIISnapshot(
    ...PART_III_LINES.map(([name]) => toDafny(snapshot[name])),
  );

interface Violation {
  clause: string;
  text: string;
}

function violationsOf(found: { length: number; [index: number]: any }): Violation[] {
  return Array.from({ length: found.length }, (_unused, index) => {
    const each = found[index];
    const clause: string = each.dtor_clause.toVerbatimString(false);
    return {
      clause,
      text: `${clause}: statute ${each.dtor_expected.toString()}, return ${each.dtor_actual.toString()}`,
    };
  });
}

const checkReturn = (input: FactsInput, disaster: boolean, snapshot: Snapshot): Violation[] => [
  ...violationsOf(checks.Check__IRC__055(factsOf(input), disaster, snapshotOf(snapshot))),
  ...violationsOf(checks.Check__IRC__055__PartIII(factsOf(input), partIIIOf(snapshot))),
];

/* === Readers of a scenario and of its figured return === */

const factValue = (scenario: Scenario, key: string): unknown =>
  scenario.facts.find((fact) => fact.key === key)?.value;

function factAmount(scenario: Scenario, key: string): number {
  const value = factValue(scenario, key);
  return typeof value === "number" ? Math.round(value) : 0;
}

const decisionOf = (scenario: Scenario, key: string): unknown =>
  scenario.decisions.find((decision) => decision.decisionKey === key)?.decision;

function files(result: Evaluated, formId: string): boolean {
  const mustFile = result.forms.get(formId)?.mustFile;
  return mustFile?.ok === true && mustFile.value === true;
}

/* The lines of a form that files; a form that does not file has none. */
function linesOf(result: Evaluated, formId: string): Fields {
  if (formId !== "form-1040" && !files(result, formId)) return {};
  const fields = result.forms.get(formId)?.fields ?? [];
  return Object.fromEntries(
    fields.flatMap((field) => (field.result?.ok ? [[field.fieldId, field.result.value]] : [])),
  );
}

const line = (result: Evaluated, formId: string, suffix: string): number =>
  num(linesOf(result, formId), `${formId}.${suffix}`);

/* A line that a form can hold on several copies, added. */
function lineOnEveryCopy(result: Evaluated, formId: string, suffix: string): number {
  assertCatalogFieldId(`${formId}.0.${suffix}`);
  return Object.entries(linesOf(result, formId))
    .filter(([fieldId, value]) => fieldId.endsWith(suffix) && typeof value === "number")
    .reduce((total, [, value]) => total + (value as number), 0);
}

/* === Facts from the scenario's own facts === */

interface OptionForm {
  box3: number;
  box4: number;
  box5: number;
}

/* § 56(b)(3): the value less the price paid, for shares vested at exercise and held at year end. */
function optionSpread(scenario: Scenario): number {
  const forms = scenario.facts.filter((fact) => isIsoExerciseFactKey(fact.key));
  if (forms.length === 0) return factAmount(scenario, "amt.iso_exercise_spread");
  const spreads = forms.map(({ value }) => {
    const { box3, box4, box5 } = value as OptionForm;
    return Math.max(0, (box4 - box3) * box5);
  });
  return Math.round(spreads.reduce((total, spread) => total + spread, 0));
}

const boxOf = (value: unknown, box: string): number => {
  const amount = (value as Record<string, unknown> | undefined)?.[box];
  return typeof amount === "number" ? amount : 0;
};

function bondInterest(scenario: Scenario, result: Evaluated): number {
  const payers = scenario.facts.filter((fact) => fact.category === "investment_income");
  const own = payers.map(({ key, value }) => {
    if (isInterestFactKey(key)) return boxOf(value, "box9");
    return isDividendFactKey(key) ? boxOf(value, "box13") : 0;
  });
  const children = files(result, "form-8814")
    ? scenario.facts.map(({ value }) =>
        boxOf((value as { income?: unknown } | null)?.income, "privateActivityBondInterest"),
      )
    : [];
  return Math.round([...own, ...children].reduce((total, amount) => total + amount, 0));
}

interface TrustBox {
  box: string;
  code?: string;
  amount?: number;
}

function trustAdjustment(scenario: Scenario): number {
  const boxes = scenario.facts
    .filter(({ key }) => key.startsWith("k1.trust."))
    .flatMap(({ value }) => (value as { boxes?: TrustBox[] }).boxes ?? []);
  return boxes
    .filter(({ box, code }) => box === "12" && code === "A")
    .reduce((total, { amount }) => total + Math.round(amount ?? 0), 0);
}

const excessInclusion = (scenario: Scenario): number =>
  scenario.facts
    .filter(({ key }) => key.startsWith("remic_residual."))
    .reduce((total, { value }) => total + Math.round(boxOf(value, "excessInclusion")), 0);

function wells(scenario: Scenario, key: string): unknown {
  const value = factValue(scenario, key);
  const amounts = ["excessIdc", "grossIncome", "deductions"].map((name) => boxOf(value, name));
  return amt.Wells.create_Wells(...amounts.map(toDafny));
}

function statedFacts(scenario: Scenario, result: Evaluated): FactsInput {
  const stated = (name: string) => factAmount(scenario, `amt.${name}`);
  const status = String(decisionOf(scenario, "decisions.scope.filing_status"));
  return {
    filingStatus: dafny.TaxCore.FilingStatus[`create_${STATUS_NAMES[status]}`](),
    itemizes: decisionOf(scenario, "decisions.itemize_vs_standard") === "itemized",
    transferTaxInItemizedTaxes: stated("gst_tax_on_income_distributions"),
    otherTaxRefunds: stated("tax_refunds_on_line_8z"),
    investmentInterestCarryover: factAmount(scenario, "investment_interest.disallowed_carryover"),
    amtInvestmentInterestCarryover: factAmount(
      scenario,
      "investment_interest.amt_disallowed_carryover",
    ),
    depletion: stated("depletion_adjustment"),
    atnolCarryover: stated("atnol_carryover"),
    atnolOutsideLimit: stated("atnol_carryover_outside_90_percent_limit"),
    privateActivityBondInterest: bondInterest(scenario, result),
    incentiveStockOptionSpread: optionSpread(scenario),
    estateOrTrustAdjustment: trustAdjustment(scenario),
    dispositionOfProperty: stated("disposition_of_property_adjustment"),
    depreciation: stated("post_1986_depreciation_adjustment"),
    passiveActivities: stated("passive_activities_adjustment"),
    lossLimitations: stated("loss_limitations_adjustment"),
    circulationCosts: stated("circulation_costs_adjustment"),
    longTermContracts: stated("long_term_contracts_adjustment"),
    miningCosts: stated("mining_costs_adjustment"),
    researchCosts: stated("research_costs_adjustment"),
    installmentSaleIncome: stated("pre_1987_installment_sale_income"),
    oilAndGasWells: wells(scenario, "amt.idc_oil_and_gas_wells"),
    geothermalWells: wells(scenario, "amt.idc_geothermal_wells"),
    independentProducer: factValue(scenario, "amt.independent_oil_and_gas_producer") === true,
    mortgageInterestNotQualified: stated("mortgage_interest_not_qualified_dwelling"),
    otherAdjustments: stated("other_adjustments"),
    remicExcessInclusion: excessInclusion(scenario),
  };
}

/* === Facts from engine lines that belong to other sections === */

/* Schedule A that only adds a disaster loss to the standard deduction (line 16 holds both). */
const isDisasterStandard = (scenario: Scenario, result: Evaluated): boolean =>
  decisionOf(scenario, "decisions.itemize_vs_standard") !== "itemized" &&
  line(result, "schedule-a", "0.line.16_other_itemized_deductions_amount") > 0;

function regularReturn(scenario: Scenario, result: Evaluated): FactsInput {
  const itemizes = decisionOf(scenario, "decisions.itemize_vs_standard") === "itemized";
  const disasterLoss = isDisasterStandard(scenario, result)
    ? line(result, "form-4684", "0.line.15_net_gain_or_qualified_disaster_loss")
    : 0;
  return {
    adjustedGrossIncome: line(result, "form-1040", "line.11b"),
    totalDeductions: line(result, "form-1040", "line.14"),
    seniorDeduction: line(result, "schedule-1-a", "1.line.37_enhanced_senior_deduction"),
    standardDeduction: itemizes ? 0 : line(result, "form-1040", "line.12e") - disasterLoss,
    itemizedTaxes: line(result, "schedule-a", "0.line.7_total_taxes"),
    taxRefundInIncome: line(result, "schedule-1", "0.line.1"),
    investmentInterestPaid: line(result, "form-4952", "0.line.1_investment_interest_paid"),
    investmentIncome: line(result, "form-4952", "0.line.4h_investment_income"),
    investmentExpenses: line(result, "form-4952", "0.line.5_investment_expenses"),
    netOperatingLossDeduction: line(result, "schedule-1", "0.line.8a"),
    fuelCreditInIncome: line(result, "form-8864", "0.line.9_total_agri_biodiesel_credit"),
  };
}

function netCapitalGain(result: Evaluated): number {
  const lines1040 = linesOf(result, "form-1040");
  if (!files(result, "schedule-d")) {
    const reported = bool(lines1040, "form-1040.line.7b_schedule_d_not_required");
    return reported ? Math.max(0, num(lines1040, "form-1040.line.7a")) : 0;
  }
  const longTerm = line(result, "schedule-d", "0.line.15_net_long_term_gain_loss");
  const combined = line(result, "schedule-d", "1.line.16_combined_gain_loss");
  return Math.max(0, Math.min(longTerm, combined));
}

const ordinaryIncome = (result: Evaluated): number =>
  line(result, "form-1040", "line.15") -
  line(result, "form-1040", "line.3a") -
  netCapitalGain(result);

/*
 * § 55(c)(2): the tax without income averaging. With Schedule J, Form 1040 line 16 is the averaged
 * tax, so the modules of § 1(j) and § 1(h) figure the other one. The rate schedule starts at
 * $100,000 of ordinary income; below it the Tax Table applies (cannotCheck leaves such a return out).
 */
function taxWithoutAveraging(result: Evaluated, status: unknown): number {
  if (!files(result, "schedule-j")) return line(result, "form-1040", "line.16");
  const income = line(result, "form-1040", "line.15");
  const rates = dafny.IRC__001j__RateSchedule.__default;
  const gains = dafny.IRC__001h__CapitalGains;
  const facts = gains.Facts.create_Facts(
    status,
    toDafny(income),
    toDafny(line(result, "form-1040", "line.3a")),
    toDafny(netCapitalGain(result)),
    rates.Clause__1j__2__RegularTax(toDafny(ordinaryIncome(result)), status),
    rates.Clause__1j__2__RegularTax(toDafny(income), status),
  );
  return gains.__default.Clause__1h__FinalTax(facts).toNumber();
}

/*
 * § 59(a)(1) with Form 1116: line 35 of the engine's AMT Forms 1116. A return without Form 6251 has no
 * lines to figure them from, so the credit is 0 there: that check is stricter, not weaker. Undefined
 * when the engine waits for an answer or reports a gap.
 */
function amtCredit(result: Evaluated): number | undefined {
  if (!files(result, "form-1116") || !files(result, "form-6251")) return 0;
  const every: Fields = Object.assign(
    {},
    ...[...result.forms.keys()].map((formId) => linesOf(result, formId)),
  );
  const { filingInfo } = result as unknown as {
    filingInfo: Parameters<typeof amtForeignTaxCreditOf>[1];
  };
  const credit = amtForeignTaxCreditOf(every, filingInfo);
  return typeof credit === "number" ? credit : undefined;
}

function gainsAndTax(result: Evaluated, status: unknown): FactsInput {
  return {
    taxableIncome: line(result, "form-1040", "line.15"),
    qualifiedDividends: line(result, "form-1040", "line.3a"),
    netCapitalGain: netCapitalGain(result),
    gainTaxedAt28Percent: line(result, "schedule-d", "1.line.18_rate_gain_worksheet_amount"),
    unrecaptured1250Gain: line(result, "schedule-d", "1.line.19_unrecaptured_sec1250_gain"),
    gainElectedAsInvestmentIncome: line(result, "form-4952", "0.line.4g_elected_investment_income"),
    gainFromInvestmentProperty: line(
      result,
      "form-4952",
      "0.line.4e_smaller_net_gain_or_capital_gain",
    ),
    taxOnTaxableIncome: taxWithoutAveraging(result, status),
    lumpSumTax:
      lineOnEveryCopy(result, "form-4972", "line.30_tax_on_lump_sum_distribution") ||
      lineOnEveryCopy(result, "form-4972", "line.7_capital_gain_tax"),
    additionsToTax: line(result, "schedule-2", "0.line.1z_total_lines_1a_through_1y"),
    partnerAdjustmentDecrease: Math.max(
      0,
      -lineOnEveryCopy(result, "form-8978", "line.14_total_increase_decrease_reporting_year_tax"),
    ),
    foreignTaxCredit: line(result, "schedule-3", "0.line.1"),
    claimsCreditWithoutForm1116: !files(result, "form-1116"),
    amtCreditFromForm1116: amtCredit(result) ?? 0,
  };
}

function factsInput(scenario: Scenario, result: Evaluated): FactsInput {
  const stated = statedFacts(scenario, result);
  return {
    ...stated,
    ...regularReturn(scenario, result),
    ...gainsAndTax(result, stated.filingStatus),
  };
}

const readSnapshot = (fields: Fields): Snapshot =>
  Object.fromEntries(
    [...LINES, ...PART_III_LINES].map(([name, fieldId, sign]) => [
      name,
      sign * num(fields, fieldId) + 0,
    ]),
  );

/* === Returns that cannot be checked, each with its reason === */

const REGULAR_LINES = ["11b", "14", "15", "16"].map((name) => `form-1040.line.${name}`);

/*
 * Why the engine leaves lines of a form blank: the gap it reports there, else the answers that the
 * return's forms still wait for. Undefined when it gives neither: the caller fails the return.
 */
function whyBlank(result: Evaluated, formId: string, fieldIds: string[]): string | undefined {
  for (const field of result.forms.get(formId)?.fields ?? []) {
    const found = field.result;
    if (!fieldIds.includes(field.fieldId) || found === undefined || found.ok) continue;
    const { unsupported, behindGap, reason } = found as {
      unsupported?: boolean;
      behindGap?: unknown;
      reason?: string;
    };
    if (unsupported === true || behindGap !== undefined)
      return `engine gap at ${field.fieldId}: ${(reason ?? "no reason").slice(0, 220)}`;
  }
  const waiting = [...result.forms.values()].flatMap((form) =>
    files(result, form.formId) ? form.missingInputs.map((key) => `${key} (${form.formId})`) : [],
  );
  return waiting.length > 0 ? `the engine waits for ${waiting.join(", ")}` : undefined;
}

/* Undefined: the return can be checked. A blank line with no reason throws, and the sweep fails. */
function cannotCheck(result: Evaluated): string | undefined {
  if (!files(result, "form-1040")) {
    const held = [...result.forms.keys()].filter((formId) => files(result, formId));
    return `the return holds no Form 1040, only ${held.join(", ")}`;
  }
  const lines1040 = linesOf(result, "form-1040");
  const blank = REGULAR_LINES.filter((fieldId) => !hasField(lines1040, fieldId));
  if (blank.length > 0) {
    const reason = whyBlank(result, "form-1040", blank);
    if (reason === undefined) throw new Error(`${blank.join(", ")} blank, and no reason given`);
    return reason;
  }
  if (files(result, "form-2555")) return "Form 2555 files: the module does not cover § 911(f)";
  if (files(result, "schedule-j") && ordinaryIncome(result) < TAX_TABLE_END)
    return "Schedule J files, and the Tax Table gives the tax without averaging (§ 55(c)(2))";
  return undefined;
}

/* === The sweep === */

const tracker = new SweepTracker();
const leftOut: string[] = [];
const counts = { files: 0, asked: 0, noForm: 0, creditForms: 0, withGain: 0 };
interface Passing {
  name: string;
  input: FactsInput;
  disaster: boolean;
  snapshot: Snapshot;
}
const passing: Passing[] = [];

function record(name: string, violations: Violation[]): boolean {
  if (violations.length === 0) tracker.recordPass();
  else tracker.recordFail(`${name}: ${violations.map(({ text }) => text).join("; ")}`);
  return violations.length === 0;
}

/* The lines of §§ 56 to 58 that can change investment income: lines 2d and 2j to 2t. */
const OTHER_ADJUSTMENTS = [..."djklmnopqrst"].map((letter) => `line2${letter}`);

/* Returns whose AMT foreign tax credit is unknown. Only a credit form reads it when line 8 is blank. */
const creditUnknown: string[] = [];

/* Which rules the checked forms reach. A rule with 0 is checked by the theorems and tests only. */
const RULES: ReadonlyArray<[rule: string, reached: (input: Amounts, lines: Snapshot) => boolean]> =
  [
    ["§ 55(d)(2) exemption phased out", (_, lines) => lines.line5 < 68_500],
    ["§ 55(b)(1)(A) 28 percent", (_, lines) => lines.line6 > 239_100],
    ["§ 55(b)(3)(B) gain at 0 percent", (_, lines) => lines.line23 > 0],
    ["§ 55(b)(3)(C) gain at 15 percent", (_, lines) => lines.line30 > 0],
    ["§ 55(b)(3)(D) gain at 20 percent", (_, lines) => lines.line33 > 0],
    ["§ 55(b)(3)(E) gain at 25 percent", (_, lines) => lines.line36 > 0],
    [
      "55B3-GAIN-OVER-TAXABLE-INCOME, with a taxable excess",
      (input, lines) =>
        input.netCapitalGain + input.qualifiedDividends > input.taxableIncome && lines.line6 > 0,
    ],
    [
      "55-L8-LEFT-BLANK",
      (input, lines) =>
        lines.line7 <= lines.line10 && lines.line7 > 0 && input.foreignTaxCredit > 0,
    ],
    ["55C1-LUMP-SUM-TAX", (input) => input.lumpSumTax > 0],
    [
      "§ 55(d)(2) increase of a separate return",
      (input, lines) => lines.line5 === 0 && input.separate > 0,
    ],
    ["§ 56(b)(1)(B) line 2c", (_, lines) => lines.line2c !== 0],
    [
      "§ 56(b)(1)(B)(iv), NOT COVERED: another adjustment, and investment interest on Schedule A",
      (input, lines) =>
        Boolean(input.itemizes) &&
        input.investmentInterestPaid + input.investmentInterestCarryover > 0 &&
        OTHER_ADJUSTMENTS.some((name) => lines[name] !== 0),
    ],
    ["§ 56(d) line 2f", (_, lines) => lines.line2f > 0],
    ["§ 57(a)(2) line 2t", (_, lines) => lines.line2t > 0],
    ["§ 860E(a)(4) excess inclusion", (input) => input.remicExcessInclusion > 0],
  ];
type Amounts = Record<string, number>;
const reached = new Map<string, number>(RULES.map(([rule]) => [rule, 0]));

function countRules(scenario: Scenario, input: FactsInput, snapshot: Snapshot): void {
  const status = decisionOf(scenario, "decisions.scope.filing_status");
  const separate = status === "married_filing_separately" ? 1 : 0;
  const amounts = { ...input, separate } as unknown as Amounts;
  for (const [rule, isReached] of RULES)
    if (isReached(amounts, snapshot)) reached.set(rule, (reached.get(rule) ?? 0) + 1);
}

const CREDIT_FORM_LINES: ReadonlyArray<[formId: string, suffix: string]> = [
  ["form-3800", "0.line.14_tentative_minimum_tax"],
  ["form-8801", "1.line.23_current_year_tentative_minimum_tax"],
  ["form-8834", "0.line.5_tentative_minimum_tax"],
  ["form-8911", "0.line.8_tentative_minimum_tax"],
];

/* The credit forms must take the statute's tentative minimum tax, also where line 9 prints more. */
function checkCreditForms(name: string, result: Evaluated, input: FactsInput): void {
  for (const [formId, suffix] of CREDIT_FORM_LINES) {
    const lines = linesOf(result, formId);
    if (!hasField(lines, `${formId}.${suffix}`)) continue;
    if (amtCredit(result) === undefined) {
      leftOut.push(`${name} (${formId}): the engine has no AMT foreign tax credit for it`);
      continue;
    }
    counts.creditForms += 1;
    const amount = toDafny(num(lines, `${formId}.${suffix}`));
    const found = checks.Check__IRC__055__TentativeTaxOnCreditForm(factsOf(input), amount);
    record(`${name} (${formId})`, violationsOf(found));
  }
}

function checkForm(scenario: Scenario, result: Evaluated, group: "files" | "asked"): void {
  const label = `${scenario.name} (${group})`;
  const fields = linesOf(result, "form-6251");
  const blank = KEY_LINES.filter((fieldId) => !hasField(fields, fieldId));
  if (blank.length > 0) {
    const reason = whyBlank(result, "form-6251", blank);
    if (reason === undefined)
      tracker.recordFail(`${label}: blank with no reason: ${blank.join(", ")}`);
    else leftOut.push(`${label}: ${reason}`);
    return;
  }
  if (hasField(fields, LINE_2H)) tracker.recordFail(`${label}: line 2h holds an amount`);
  const input = factsInput(scenario, result);
  const disaster = isDisasterStandard(scenario, result);
  const snapshot = readSnapshot(fields);
  counts[group] += 1;
  countRules(scenario, input, snapshot);
  if (hasField(fields, LINE_40)) counts.withGain += 1;
  if (record(label, checkReturn(input, disaster, snapshot)))
    passing.push({ name: scenario.name, input, disaster, snapshot });
  checkCreditForms(label, result, input);
  if (amtCredit(result) === undefined) creditUnknown.push(label);
}

/* A scenario lists the forms it locks. The return also holds each form that the engine must file. */
async function wholeReturn(scenario: Scenario): Promise<[Evaluated, string[]]> {
  const listed = scenario.forms.map(({ formId }) => formId);
  const first = await evaluateScenarioForms(scenario);
  const { filingInfo } = first as unknown as {
    filingInfo: { mustFile?: Record<string, { value?: unknown }> };
  };
  const mustFile = Object.entries(filingInfo.mustFile ?? {})
    .filter(([, resolution]) => resolution.value === true)
    .map(([formId]) => formId);
  const formIds = [...new Set([...listed, ...mustFile])];
  const whole =
    formIds.length === listed.length ? first : await evaluateScenarioForms(scenario, formIds);
  return [whole, formIds];
}

/*
 * 55-L8-LEFT-BLANK with Form 1116, which no scenario reaches: a filer with foreign tax also carries a
 * general business credit into the year. Line 8 is blank, and Form 3800 line 14 still takes the credit.
 */
async function creditFormWithForm1116(scenarios: readonly Scenario[]): Promise<void> {
  const base = scenarios.find(({ name }) => name === "thom");
  if (base === undefined) throw new Error("no scenario thom");
  const carryover = {
    ...base.facts[0],
    category: "other",
    key: "general_business_credit.carryover.sweep-1h-2024",
    value: { line: "1h", sourceForm: "8820", originYear: 2024, amount: 1_000, passive: false },
  };
  const scenario = { ...base, facts: [...base.facts, carryover] } as Scenario;
  const [result] = await wholeReturn(scenario);
  const input = factsInput(scenario, result);
  const lines = linesOf(result, "form-6251");
  const line7 = num(lines, "form-6251.0.line.7_tax_on_line_6");
  const line14 = line(result, "form-3800", "0.line.14_tentative_minimum_tax");
  const credit = Number(input.amtCreditFromForm1116);
  console.log(
    `thom with a $1,000 business credit: Form 6251 line 7 $${line7}, line 8 blank, AMT foreign ` +
      `tax credit $${credit}, Form 3800 line 14 $${line14}`,
  );
  const reaches = !hasField(lines, "form-6251.0.line.8_amt_foreign_tax_credit") && credit > 0;
  tracker.recordNeg(reaches && line14 < line7, "thom with a business credit: line 8 is not blank");
  checkForm(scenario, result, "files");
  const uncredited = checks.Check__IRC__055__TentativeTaxOnCreditForm(
    factsOf(input),
    toDafny(line7),
  );
  expectClause("Form 3800 line 14 without the credit", violationsOf(uncredited), "/credit form");
}

async function sweepScenario(scenario: Scenario): Promise<void> {
  const [result, formIds] = await wholeReturn(scenario);
  const reason = cannotCheck(result);
  if (reason !== undefined) {
    leftOut.push(`${scenario.name}: ${reason}`);
    return;
  }
  if (files(result, "form-6251")) {
    checkForm(scenario, result, "files");
    return;
  }
  counts.noForm += 1;
  const facts = factsOf(factsInput(scenario, result));
  record(`${scenario.name} (no form)`, violationsOf(checks.Check__IRC__055__NoForm6251(facts)));
  const asked = {
    ...scenario,
    decisions: [
      { ...scenario.decisions[0], decisionKey: MUST_FILE_DECISION, decision: true },
      ...scenario.decisions,
    ],
  };
  const withForm = [...new Set([...formIds, "form-6251"])];
  checkForm(scenario, await evaluateScenarioForms(asked, withForm), "asked");
}

/* === Negative tests === */

const CLAUSE_SUFFIX: Record<string, string> = Object.fromEntries(
  [...LINES, ...PART_III_LINES].map(([name]) => [name, `/L${name.slice("line".length)}`]),
);

function expectClause(name: string, found: Violation[], suffix: string): void {
  tracker.recordNeg(
    found.some(({ clause }) => clause.endsWith(suffix)),
    `${name}: no violation from a clause ending in ${suffix}`,
  );
}

/* Every checked line of one passing return with every kind of amount, changed by $1,000 and by $1. */
function negativeTests(): void {
  const sample = passing.find(({ name }) => name === "tcb-ca-009");
  if (sample === undefined) {
    tracker.recordNeg(false, "the sample return for the negative tests did not pass");
    return;
  }
  const { input, disaster, snapshot } = sample;
  for (const [name] of [...LINES, ...PART_III_LINES]) {
    for (const change of [1000, 1]) {
      const wrong = { ...snapshot, [name]: snapshot[name] + change };
      expectClause(`${name} + ${change}`, checkReturn(input, disaster, wrong), CLAUSE_SUFFIX[name]);
    }
  }
  const more = { ...input, taxOnTaxableIncome: Number(input.taxOnTaxableIncome) - 10_000 };
  expectClause("regular tax input", checkReturn(more, disaster, snapshot), "/L10");
  const spread = { ...input, incentiveStockOptionSpread: 0 };
  expectClause("option spread input", checkReturn(spread, disaster, snapshot), "/L4");
}

/* Part III of the made-up return below: 26% of $111,900 and 15% of $100,000. */
const PART_III_EXAMPLE: Snapshot = {
  ...{ line12: 211_900, line13: 100_000, line15: 100_000, line16: 100_000, line17: 111_900 },
  ...{ line18: 29_094, line19: 48_350, line20: 200_000, line22: 100_000, line24: 100_000 },
  ...{ line25: 533_400, line27: 200_000, line28: 200_000, line29: 333_400, line30: 100_000 },
  ...{ line31: 15_000, line32: 100_000, line38: 44_094, line39: 55_094, line40: 44_094 },
};

/*
 * H. Rept. 108-696, "Capital gains and AMT": taxable income $35,000, adjusted net capital gain
 * $82,000, taxable excess $56,100. "$56,100 is taxed at five percent", where the law before the 2004
 * Act gave $35,000. (https://www.govinfo.gov/content/pkg/CRPT-108hrpt696/html/CRPT-108hrpt696.htm)
 * The 2003 maximum amount was $56,800 and the 2025 one is higher, so neither limits this return.
 */
function conferenceReportExample(blankInput: FactsInput): void {
  const facts = factsOf({
    ...blankInput,
    filingStatus: dafny.TaxCore.FilingStatus.create_MFJ(),
    taxableIncome: 35_000,
    netCapitalGain: 82_000,
  });
  const lowest = (room: unknown): number =>
    checks.Clause__55__b__3__Parts(facts, toDafny(56_100), room).dtor_atZero.toNumber();
  const after = lowest(checks.ACTIVE__GAIN__ROOM__RULE.dtor_chosen);
  const before = lowest(checks.ACTIVE__GAIN__ROOM__RULE.dtor_rejected);
  tracker.recordNeg(
    after === 56_100 && before === 35_000,
    `H. Rept. 108-696 example: ${after} at the lowest rate, and ${before} before the 2004 Act`,
  );
}

/* The phase-out before the 2025 Act: $1,000,000 as printed for 2018, and 25 percent through 2025. */
function phaseOutByYear(): void {
  const threshold = (year: number): number =>
    checks.Clause__55__d__2__A__JointThreshold(toDafny(year)).toNumber();
  const rate = (year: number): number =>
    checks.Clause__55__d__2__PhaseoutRate(toDafny(year)).toNumber();
  const found = [threshold(2018), threshold(2025), rate(2018), rate(2025), rate(2026)].join(", ");
  tracker.recordNeg(
    found === "1000000, 1252700, 25, 25, 50",
    `phase-out amounts of 2018 and 2025, and rates of 2018, 2025 and 2026: ${found}`,
  );
}

/* A made-up single filer: $300,000 of income before the exemption, $100,000 of it long-term gain. */
function gainLimitTests(): void {
  const none = Object.fromEntries(FACT_FIELDS.map((name) => [name, 0]));
  const noWells = amt.Wells.create_Wells(toDafny(0), toDafny(0), toDafny(0));
  const input: FactsInput = {
    ...none,
    filingStatus: dafny.TaxCore.FilingStatus.create_Single(),
    itemizes: false,
    adjustedGrossIncome: 300_000,
    taxableIncome: 300_000,
    netCapitalGain: 100_000,
    taxOnTaxableIncome: 52_250,
    oilAndGasWells: noWells,
    geothermalWells: noWells,
    independentProducer: false,
    claimsCreditWithoutForm1116: false,
  };
  const right: Snapshot = {
    ...Object.fromEntries([...LINES, ...PART_III_LINES].map(([name]) => [name, 0])),
    ...PART_III_EXAMPLE,
    ...{ line1b: 300_000, line4: 300_000, line5: 88_100, line6: 211_900 },
    ...{ line7: 44_094, line9: 44_094, line10: 52_250 },
  };
  const accepted = checkReturn(input, false, right);
  tracker.recordNeg(accepted.length === 0, `the gain limit example: ${JSON.stringify(accepted)}`);
  const skipped = { ...right, line7: 55_094, line9: 55_094, line11: 2_844, line30: 0 };
  for (const suffix of ["/L7", "/L11", "/L30"]) {
    expectClause("Part III skipped", checkReturn(input, false, skipped), suffix);
  }
  conferenceReportExample(input);
  phaseOutByYear();
  const notValid = { ...input, amtCreditFromForm1116: -1 };
  expectClause("a credit below 0", checkReturn(notValid, false, right), "facts");
  const amtWithNoForm = checks.Check__IRC__055__NoForm6251(
    factsOf({ ...input, taxOnTaxableIncome: 40_000 }),
  );
  expectClause("minimum tax with no form", violationsOf(amtWithNoForm), "/no form");
}

async function main(): Promise<void> {
  const scenarios = (await loadScenarios()).filter(({ taxYear }) => taxYear === TAX_YEAR);
  for (const scenario of scenarios) {
    if (scenario.skip) leftOut.push(`${scenario.name}: the scenario is marked skip`);
    else
      await sweepScenario(scenario).catch((error: unknown) => {
        tracker.recordFail(`${scenario.name}: ${String(error)}`);
      });
  }
  await creditFormWithForm1116(scenarios);
  negativeTests();
  gainLimitTests();
  console.log(`2025 scenarios: ${scenarios.length}`);
  console.log(`Returns with Form 6251 on file, every line but 2h checked: ${counts.files}`);
  console.log(`Returns without it, no minimum tax: ${counts.noForm}`);
  console.log(
    `The same returns with the form asked for, every line but 2h checked: ${counts.asked}`,
  );
  console.log(`Checked forms that complete Part III: ${counts.withGain}`);
  console.log(`Tentative minimum tax on a credit form: ${counts.creditForms}`);
  console.log(
    `AMT foreign tax credit unknown, taken as 0 (the lines are still checked): ${creditUnknown.join(", ") || "none"}`,
  );
  console.log("Checked forms that reach each rule:");
  for (const [rule, count] of reached) console.log(`  ${String(count).padStart(4)}  ${rule}`);
  console.log(`Left out (${leftOut.length}):`);
  for (const each of leftOut) console.log(`  - ${each}`);
  tracker.finish("IRC-055");
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
