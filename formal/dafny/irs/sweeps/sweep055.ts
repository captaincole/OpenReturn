/*
 * Runs the § 55 module (Form 6251) on every 2025 scenario.
 *
 * Two groups of returns:
 *   - "files": the scenario's own return holds Form 6251.
 *   - "asked": the return does not hold it. The module must find no minimum tax there. Then the
 *     return is figured again with the decision `decisions.scope.must_file_6251`, which makes the
 *     engine print the form, and each line is checked. No fact changes.
 *
 * Where each `Facts` field comes from:
 *   - Scenario decisions and facts: the filing status, the choice to itemize, every stated
 *     adjustment (`amt.*`), the wells, the option spread (Forms 3921 or stated), private activity
 *     bond interest (Forms 1099-INT and 1099-DIV, and each child on Form 8814), the trust's box 12
 *     code A, the REMIC excess inclusion, and last year's investment interest carryovers.
 *   - Engine lines that belong to another section with its own module: Form 1040 lines 3a, 11b,
 *     12e, 14, 15 and 16, Schedule 1-A line 37, Schedule A line 7, Schedule 1 line 1, Form 4952
 *     lines 1, 4e, 4g, 4h and 5, Schedule D lines 15, 16, 18 and 19, Form 1040 line 7a,
 *     Schedule 2 line 1z and Schedule 3 line 1. With Schedule J, the tax of line 16 comes from the
 *     modules of § 1(j) and § 1(h) instead.
 *   - Engine lines that belong to a section with NO module, so nothing here proves them: Schedule 1
 *     line 8a (§ 172), Form 8864 line 9 (§ 87), Form 4972 lines 7 and 30, Form 8978 line 14
 *     (§ 6226), Form 4684 line 15 (§ 165), and line 8 of Form 6251 when Form 1116 files (§ 59(a)).
 */

import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

import factsMod from "../../../../engine/src/facts/index.js";
import runScenarioMod from "../../../../engine/tests/golden/runScenario.js";
import scenariosMod from "../../../../engine/tests/scenarios/index.js";
import {
  assertCatalogFieldId,
  bool,
  hasField,
  num,
  SweepTracker,
} from "../../scripts/sweepHelpers.js";

const { evaluateScenarioForms } =
  runScenarioMod as typeof import("../../../../engine/tests/golden/runScenario.js");
const { loadScenarios } =
  scenariosMod as typeof import("../../../../engine/tests/scenarios/index.js");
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

/* Each line of the snapshot, with its field on Form 6251 and its sign there. */
const LINES: ReadonlyArray<[name: string, fieldId: string, sign: 1 | -1]> = [
  ["line1a", "form-6251.0.line.1a_deductions_less_schedule_1a", 1],
  ["line1b", "form-6251.0.line.1b_taxable_income_start", 1],
  ["line2a", "form-6251.0.line.2a_taxes_or_standard_deduction", 1],
  ["line2b", "form-6251.0.line.2b_tax_refund", -1],
  ["line2c", "form-6251.0.line.2c_investment_interest_expense", 1],
  ["line2f", "form-6251.0.line.2f_alternative_tax_nol_deduction", -1],
  ["line2t", "form-6251.0.line.2t_intangible_drilling_costs", 1],
  ["line3", "form-6251.0.line.3_other_adjustments", 1],
  ["line4", "form-6251.0.line.4_alternative_minimum_taxable_income", 1],
  ["line5", "form-6251.0.line.5_exemption", 1],
  ["line6", "form-6251.0.line.6_amti_less_exemption", 1],
  ["line7", "form-6251.0.line.7_tax_on_line_6", 1],
  ["line9", "form-6251.0.line.9_tentative_minimum_tax", 1],
  ["line10", "form-6251.0.line.10_regular_tax_less_credits", 1],
  ["line11", "form-6251.0.line.11_amt", 1],
  ["line23", "form-6251.1.line.23_amount_taxed_at_zero", 1],
  ["line30", "form-6251.1.line.30_smaller_line_24_or_29", 1],
  ["line33", "form-6251.1.line.33_line_22_minus_32", 1],
  ["line36", "form-6251.1.line.36_line_12_minus_35", 1],
];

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

const checkReturn = (input: FactsInput, disaster: boolean, snapshot: Snapshot): Violation[] =>
  violationsOf(checks.Check__IRC__055(factsOf(input), disaster, snapshotOf(snapshot)));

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
    amtCreditFromForm1116: line(result, "form-6251", "0.line.8_amt_foreign_tax_credit"),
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
  Object.fromEntries(LINES.map(([name, fieldId, sign]) => [name, sign * num(fields, fieldId) + 0]));

/* === Returns that cannot be checked, each with its reason === */

function cannotCheck(scenario: Scenario, result: Evaluated): string | undefined {
  const lines1040 = linesOf(result, "form-1040");
  if (STATUS_NAMES[String(decisionOf(scenario, "decisions.scope.filing_status"))] === undefined)
    return "the scenario states no filing status";
  const blank = [
    "form-1040.line.11b",
    "form-1040.line.14",
    "form-1040.line.15",
    "form-1040.line.16",
  ]
    .filter((fieldId) => !hasField(lines1040, fieldId))
    .map((fieldId) => fieldId.replace("form-1040.", ""));
  if (blank.length > 0) return `Form 1040 ${blank.join(", ")} is blank`;
  if (files(result, "form-2555")) return "Form 2555 files: the module does not cover § 911(f)";
  if (files(result, "schedule-j") && ordinaryIncome(result) < TAX_TABLE_END)
    return "Schedule J files, and the Tax Table gives the tax without averaging (§ 55(c)(2))";
  return undefined;
}

/* The reason the engine gives for a line it does not figure; undefined when it gives none. */
function engineGap(result: Evaluated, fieldIds: string[]): string | undefined {
  for (const field of result.forms.get("form-6251")?.fields ?? []) {
    const found = field.result;
    if (!fieldIds.includes(field.fieldId) || found === undefined || found.ok) continue;
    const { unsupported, behindGap, reason } = found as {
      unsupported?: boolean;
      behindGap?: unknown;
      reason?: string;
    };
    if (unsupported === true || behindGap !== undefined) return reason ?? "no reason";
  }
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
    const gap = engineGap(result, blank);
    if (gap === undefined)
      tracker.recordFail(`${label}: blank with no reason: ${blank.join(", ")}`);
    else leftOut.push(`${label}: engine gap: ${gap.slice(0, 160)}`);
    return;
  }
  const input = factsInput(scenario, result);
  const disaster = isDisasterStandard(scenario, result);
  const snapshot = readSnapshot(fields);
  counts[group] += 1;
  countRules(scenario, input, snapshot);
  if (snapshot.line23 + snapshot.line30 + snapshot.line33 > 0) counts.withGain += 1;
  if (record(label, checkReturn(input, disaster, snapshot)))
    passing.push({ name: scenario.name, input, disaster, snapshot });
  checkCreditForms(label, result, input);
}

async function sweepScenario(scenario: Scenario): Promise<void> {
  const result = await evaluateScenarioForms(scenario);
  const reason = cannotCheck(scenario, result);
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
  const formIds = [...new Set([...scenario.forms.map(({ formId }) => formId), "form-6251"])];
  checkForm(scenario, await evaluateScenarioForms(asked, formIds), "asked");
}

/* === Negative tests === */

const CLAUSE_SUFFIX: Record<string, string> = Object.fromEntries(
  LINES.map(([name]) => [name, `/L${name.slice("line".length)}`]),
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
  for (const [name] of LINES) {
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
    ...Object.fromEntries(LINES.map(([name]) => [name, 0])),
    ...{ line1b: 300_000, line4: 300_000, line5: 88_100, line6: 211_900 },
    ...{ line7: 44_094, line9: 44_094, line10: 52_250, line30: 100_000 },
  };
  const accepted = checkReturn(input, false, right);
  tracker.recordNeg(accepted.length === 0, `the gain limit example: ${JSON.stringify(accepted)}`);
  const skipped = { ...right, line7: 55_094, line9: 55_094, line11: 2_844, line30: 0 };
  for (const suffix of ["/L7", "/L11", "/L30"]) {
    expectClause("Part III skipped", checkReturn(input, false, skipped), suffix);
  }
  const amtWithNoForm = checks.Check__IRC__055__NoForm6251(
    factsOf({ ...input, taxOnTaxableIncome: 40_000 }),
  );
  expectClause("minimum tax with no form", violationsOf(amtWithNoForm), "/no form");
}

async function main(): Promise<void> {
  const scenarios = (await loadScenarios()).filter(({ taxYear }) => taxYear === TAX_YEAR);
  for (const scenario of scenarios) {
    if (scenario.skip) leftOut.push(`${scenario.name}: the scenario is marked skip`);
    else await sweepScenario(scenario);
  }
  negativeTests();
  gainLimitTests();
  console.log(`2025 scenarios: ${scenarios.length}`);
  console.log(`Returns with Form 6251 on file, every line checked: ${counts.files}`);
  console.log(`Returns without it, no minimum tax: ${counts.noForm}`);
  console.log(`The same returns with the form asked for, every line checked: ${counts.asked}`);
  console.log(`Checked forms with net capital gain in Part III: ${counts.withGain}`);
  console.log(`Tentative minimum tax on a credit form: ${counts.creditForms}`);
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
