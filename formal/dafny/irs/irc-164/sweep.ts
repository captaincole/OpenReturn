/*
 * IRC § 164(b)(6)–(7), the 2025 SALT deduction cap:
 * checks Schedule A lines 5d and 5e of every TY 2025 OpenReturn scenario with
 * the module IRC_164_SaltCap compiled independently to JavaScript, plus
 * boundary/policy tests, a live engine known-difference check (#1254), and
 * injected-bug negative tests.
 *
 *   npx tsx formal/dafny/irs/irc-164/sweep.ts
 *
 * Where each field of `Facts` comes from:
 *   - Raw scenario facts & decisions (NOT read from Schedule A output lines):
 *       filingStatus, saltIncomeOrSalesTax5a (W-2 boxes 17/19/14-SDI + 1099/W-2G
 *       state & local withholding + state estimated/prior-year payments, or
 *       state_local_tax.general_sales when decisions.schedule_a.elect_general_sales_tax
 *       is true), saltRealEstateTax5b (state_local_tax.real_estate),
 *       saltPersonalPropertyTax5c (state_local_tax.personal_property),
 *       excludedAmericanSamoaIncome931 (§ 931), excludedPuertoRicoIncome933 (§ 933).
 *   - Engine amounts (computed by other sections):
 *       agi: Form 1040 line 11b (§ 62).
 *       excludedForeignEarnedIncome911 / foreignHousingDeduction911: Form 2555
 *       lines 45 and 50 (when filed; the engine currently marks Schedule A line 5e
 *       unsupported when Form 2555 or Form 4563 is filed).
 */

import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

import scenariosMod from "../../../../engine/tests/scenarios/index.js";
import type { Scenario } from "../../../../engine/tests/types.js";
import { puertoRicoIncome, rounded, samoaIncome } from "../../scripts/excludedIncome.js";
import { evaluateScenarioForms } from "../../scripts/savedReturns.js";
import { assertCatalogFieldId, num, str, SweepTracker } from "../../scripts/sweepHelpers.js";

const { loadScenarios } =
  scenariosMod as typeof import("../../../../engine/tests/scenarios/index.js");

const TAX_YEAR = 2025;
const MODULE_NAME = "IRC_164_SaltCap";
const MIN_CHECKED_SCENARIOS = 25;

/* Expected Schedule A scenarios intentionally excluded from lines 5a-5e checks. */
const EXPECTED_DISASTER_STD_DED: ReadonlySet<string> = new Set(["tcb-us-002"]);
const EXPECTED_ENGINE_UNSUPPORTED: ReadonlySet<string> = new Set([]);

/* === The compiled module === */

const here = dirname(fileURLToPath(import.meta.url));
const bundle = readFileSync(resolve(here, "../../generated/irs/irc-164.js"), "utf8");
const dafny = vm.runInNewContext(`${bundle}\n;({ BigNumber, TaxCore, IRC__164__SaltCap })`, {
  require: createRequire(resolve(here, "../../../package.json")),
  console,
  process,
  Buffer,
});

const bn = (value: number) => new dafny.BigNumber(Math.round(value));
const salt = dafny.IRC__164__SaltCap;
const checks = salt.__default;

const STATUS_CONSTRUCTORS: Record<string, () => unknown> = {
  single: () => dafny.TaxCore.FilingStatus.create_Single(),
  married_filing_jointly: () => dafny.TaxCore.FilingStatus.create_MFJ(),
  married_filing_separately: () => dafny.TaxCore.FilingStatus.create_MFS(),
  head_of_household: () => dafny.TaxCore.FilingStatus.create_HOH(),
  qualifying_surviving_spouse: () => dafny.TaxCore.FilingStatus.create_QSS(),
};

type MfsRule = "HalveAfterFloor" | "HalveEachConstant";
type HousingRule = "AddNoDeduction" | "AddHousingDeduction";

function makePolicy(
  mfsRule: MfsRule = "HalveAfterFloor",
  housingRule: HousingRule = "AddNoDeduction",
) {
  const mfs =
    mfsRule === "HalveAfterFloor"
      ? salt.MfsPhaseoutRule.create_HalveAfterFloor()
      : salt.MfsPhaseoutRule.create_HalveEachConstant();
  const housing =
    housingRule === "AddNoDeduction"
      ? salt.HousingDeductionRule.create_AddNoDeduction()
      : salt.HousingDeductionRule.create_AddHousingDeduction();
  return salt.Policy.create_Policy(mfs, housing);
}

interface SaltInput {
  filingStatus: string;
  agi: number;
  excl911?: number;
  housingDed911?: number;
  excl931?: number;
  excl933?: number;
  line5a: number;
  line5b: number;
  line5c: number;
}

function makeFacts(input: SaltInput) {
  const statusFn = STATUS_CONSTRUCTORS[input.filingStatus];
  if (!statusFn) throw new Error(`Unknown filing status: ${input.filingStatus}`);
  return salt.Facts.create_Facts(
    statusFn(),
    bn(input.agi),
    bn(input.excl911 ?? 0),
    bn(input.housingDed911 ?? 0),
    bn(input.excl931 ?? 0),
    bn(input.excl933 ?? 0),
    bn(input.line5a),
    bn(input.line5b),
    bn(input.line5c),
  );
}

function makeSnapshot(line5d: number, line5e: number) {
  return salt.ReturnSnapshot.create_ReturnSnapshot(bn(line5d), bn(line5e));
}

function checkSalt(
  input: SaltInput,
  line5d: number,
  line5e: number,
  mfsRule: MfsRule = "HalveAfterFloor",
  housingRule: HousingRule = "AddNoDeduction",
) {
  return checks.Check__IRC__164(
    makeFacts(input),
    makeSnapshot(line5d, line5e),
    makePolicy(mfsRule, housingRule),
  );
}

/* === Independent raw-fact reader for Schedule A lines 5a-5c === */

const STATE_FUND_LABELS: ReadonlySet<string> = new Set([
  "SDI",
  "CASDI",
  "NJSDI",
  "NJFLI",
  "NYSDI",
  "NYPFL",
  "RITDI",
]);

function isStateFundLabel(label: unknown): boolean {
  if (typeof label !== "string") return false;
  const letters = label.toUpperCase().replace(/[^A-Z]/g, "");
  return STATE_FUND_LABELS.has(letters) || letters.includes("CASDI");
}

function asNum(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) ? value : 0;
}

function factNumber(scenario: Scenario, key: string): number {
  const found = scenario.facts.find((row) => row.key === key);
  return asNum(found?.value);
}

function rawStateIncomeTaxPaid(scenario: Scenario): number {
  let total = 0;
  for (const row of scenario.facts) {
    const val = (row.value ?? {}) as Record<string, unknown>;
    if (row.category === "wages") {
      total += asNum(val.box17) + asNum(val.box19);
      if (Array.isArray(val.box14)) {
        for (const item of val.box14 as Array<Record<string, unknown>>) {
          if (isStateFundLabel(item?.label)) total += asNum(item.amount);
        }
      }
    } else if (row.key.startsWith("gambling.") || row.key.startsWith("w2g.")) {
      total += asNum(val.box15);
    } else if (row.key.startsWith("government_payments.") || row.key.startsWith("1099g.")) {
      total += asNum(val.box11);
    } else if (row.category === "investment_income" && row.key.includes("dividend")) {
      total += asNum(val.box16);
    } else if (row.category === "investment_income" && row.key.includes("interest")) {
      total += asNum(val.box17);
    } else if (row.key.startsWith("payment_transactions.") || row.key.startsWith("1099k.")) {
      total += asNum(val.box8);
    } else if (row.category === "other" && row.key.includes("misc")) {
      total += asNum(val.box16);
    } else if (row.key.startsWith("nonemployee_compensation.") || row.key.startsWith("1099nec.")) {
      total += asNum(val.box5);
    } else if (row.category === "retirement" && row.key.includes("1099r")) {
      total += asNum(val.box14) + asNum(val.box17);
    }
  }
  total += factNumber(scenario, "state_local_tax.estimated_payments");
  total += factNumber(scenario, "ca_payments.prior_year_overpayment_applied");
  total += factNumber(scenario, "state_local_tax.prior_year_balance_paid");
  return rounded(total);
}

function rawSaltTaxes(scenario: Scenario): { line5a: number; line5b: number; line5c: number } {
  const electSales =
    scenario.decisions.find(
      (item) => item.decisionKey === "decisions.itemized.elect_general_sales_tax",
    )?.decision === true;
  const line5a = electSales
    ? rounded(factNumber(scenario, "state_local_tax.general_sales_tax"))
    : rawStateIncomeTaxPaid(scenario);
  const line5b = rounded(factNumber(scenario, "state_local_tax.real_estate"));
  const line5c = rounded(factNumber(scenario, "state_local_tax.personal_property"));
  return { line5a, line5b, line5c };
}

interface FormFieldEntry {
  fieldId: string;
  result?: { ok?: boolean; value?: unknown; unsupported?: string };
}

function formFieldsObj(
  forms: Map<string, { fields: readonly FormFieldEntry[] }>,
  formId: string,
): Record<string, unknown> | undefined {
  const form = forms.get(formId);
  if (!form) return undefined;
  const out: Record<string, unknown> = {};
  for (const field of form.fields) {
    if (field.result?.ok) out[field.fieldId] = field.result.value;
  }
  return out;
}

function isUnsupportedField(
  forms: Map<string, { fields: readonly FormFieldEntry[] }>,
  formId: string,
  fieldId: string,
): boolean {
  assertCatalogFieldId(fieldId);
  const entry = forms.get(formId)?.fields.find((field) => field.fieldId === fieldId);
  return Boolean(entry?.result?.unsupported);
}

function formatViolations(violations: {
  length: number;
  [idx: number]: Record<string, unknown>;
}): string {
  const parts: string[] = [];
  for (let i = 0; i < violations.length; i++) {
    const item = violations[i] as {
      dtor_clause: { toVerbatimString: (flag: boolean) => string };
      dtor_reason: { toVerbatimString: (flag: boolean) => string };
      dtor_expected: { toString: () => string };
      dtor_actual: { toString: () => string };
    };
    parts.push(
      `${item.dtor_clause.toVerbatimString(false)}: ${item.dtor_reason.toVerbatimString(false)} ` +
        `(expected=${item.dtor_expected.toString()}, actual=${item.dtor_actual.toString()})`,
    );
  }
  return parts.join("; ");
}

function recordCheck(
  tracker: SweepTracker,
  caseName: string,
  run: () => { length: number; [idx: number]: Record<string, unknown> },
): void {
  const violations = run();
  if (violations.length === 0) {
    tracker.recordPass();
  } else {
    tracker.recordFail(`${MODULE_NAME} [${caseName}]: ${formatViolations(violations)}`);
  }
}

function assertExpectedSet(
  tracker: SweepTracker,
  label: string,
  actual: readonly string[],
  expected: ReadonlySet<string>,
): void {
  const actualSet = new Set(actual);
  const unexpected = actual.filter((name) => !expected.has(name));
  const missing = [...expected].filter((name) => !actualSet.has(name));
  if (unexpected.length > 0) {
    tracker.recordFail(`${label}: unexpected skipped scenario(s): ${unexpected.join(", ")}`);
  }
  if (missing.length > 0) {
    tracker.recordFail(
      `${label}: expected skipped scenario(s) no longer skipped (update list): ${missing.join(", ")}`,
    );
  }
}

/*
 * Known engine defect (#1254): Schedule A line 5e uses AGI alone and does not add back
 * Puerto Rico § 933 excluded income into SALT MAGI. Running this synthetic taxpayer through
 * the live engine pins both the current engine output ($40,000) and the statutory output
 * ($31,000); once #1254 is fixed, this check will fail to signal promotion to a normal pass.
 */
async function checkKnownPuertoRicoEngineDefect(tracker: SweepTracker): Promise<void> {
  const createdAt = "2026-12-01T00:00:00Z";
  const userId = "synth-pr-933-salt-magi";
  const syntheticScenario = {
    name: userId,
    taxYear: TAX_YEAR,
    description: "Synthetic single filer with AGI $480k, $50k § 933 PR exclusion, and $45k SALT",
    forms: [
      { formId: "form-1040", expected: {} },
      { formId: "schedule-a", expected: {} },
    ],
    facts: [
      {
        id: "f-w2-0",
        userId,
        taxYear: TAX_YEAR,
        category: "wages",
        key: "employer.mainland-corp",
        value: {
          owner: "taxpayer",
          employerName: "Mainland Corp",
          box1: 480_000,
          box2: 110_000,
          box15: "NY",
          box17: 35_000,
        },
        sourceNote: "Synthetic test fixture",
        createdAt,
      },
      {
        id: "f-re",
        userId,
        taxYear: TAX_YEAR,
        category: "state_local_tax",
        key: "state_local_tax.real_estate",
        value: 10_000,
        sourceNote: "Synthetic test fixture",
        createdAt,
      },
      {
        id: "f-pr",
        userId,
        taxYear: TAX_YEAR,
        category: "foreign",
        key: "puerto_rico.residence",
        value: {
          excludedIncome: 50_000,
          excludedGrossIncome: 50_000,
          socialSecurityTaxWithheld: 0,
          medicareTaxWithheld: 0,
        },
        sourceNote: "Synthetic test fixture",
        createdAt,
      },
    ],
    decisions: [
      {
        id: "d-1",
        userId,
        taxYear: TAX_YEAR,
        decisionKey: "decisions.scope.must_file_federal",
        decision: true,
        rationale: "Synthetic test",
        createdAt,
      },
      {
        id: "d-2",
        userId,
        taxYear: TAX_YEAR,
        decisionKey: "decisions.scope.filing_status",
        decision: "single",
        rationale: "Synthetic test",
        createdAt,
      },
      {
        id: "d-3",
        userId,
        taxYear: TAX_YEAR,
        decisionKey: "decisions.scope.must_file_schedule_a",
        decision: true,
        rationale: "Synthetic test",
        createdAt,
      },
      {
        id: "d-4",
        userId,
        taxYear: TAX_YEAR,
        decisionKey: "decisions.itemize_vs_standard",
        decision: "itemized",
        rationale: "Synthetic test",
        createdAt,
      },
    ],
  } as unknown as Scenario;

  const evaluated = await evaluateScenarioForms(syntheticScenario);
  const f1040 = formFieldsObj(evaluated.forms, "form-1040");
  const schA = formFieldsObj(evaluated.forms, "schedule-a");
  if (!f1040 || !schA) {
    tracker.recordFail("known-diff #1254: engine did not evaluate Form 1040 + Schedule A");
    return;
  }

  const engineLine5d = num(schA, "schedule-a.0.line.5d_total_state_local_taxes");
  const engineLine5e = num(schA, "schedule-a.0.line.5e_salt_cap");
  const { line5a, line5b, line5c } = rawSaltTaxes(syntheticScenario);
  const input: SaltInput = {
    filingStatus: "single",
    agi: num(f1040, "form-1040.line.11b"),
    excl933: puertoRicoIncome(syntheticScenario.facts)?.excluded ?? 0,
    line5a,
    line5b,
    line5c,
  };

  const statuteViolations = checkSalt(input, engineLine5d, 31_000);
  const engineViolations = checkSalt(input, engineLine5d, engineLine5e);
  if (
    input.agi === 480_000 &&
    engineLine5e === 40_000 &&
    statuteViolations.length === 0 &&
    engineViolations.length > 0
  ) {
    console.log(
      "KNOWN DIFFERENCE (#1254): single, AGI $480,000, $50,000 PR § 933 excluded, $45,000 SALT: " +
        `engine $${engineLine5e}, module $31000 (Schedule A line 5e omits § 933 excluded income from MAGI).`,
    );
    tracker.recordPass();
  } else {
    tracker.recordFail(
      `known-diff #1254 changed (engine line 5e=$${engineLine5e}, statuteViolations=${statuteViolations.length}, engineViolations=${engineViolations.length}) — promote to passing test if #1254 is fixed`,
    );
  }
}

async function main(): Promise<void> {
  const scenarios = (await loadScenarios()).filter((scenario) => scenario.taxYear === TAX_YEAR);
  const tracker = new SweepTracker();

  let checked = 0;
  let noScheduleA = 0;
  const disasterStdDedSkipped: string[] = [];
  const engineUnsupportedSkipped: string[] = [];

  for (const scenario of scenarios) {
    const evaluated = await evaluateScenarioForms(scenario);
    const f1040 = formFieldsObj(evaluated.forms, "form-1040");
    const schAEntry = evaluated.forms.get("schedule-a");
    const schA = formFieldsObj(evaluated.forms, "schedule-a");

    if (!f1040 || !schA || schAEntry?.mustFile?.value !== true) {
      noScheduleA += 1;
      continue;
    }

    const disasterDesc = str(schA, "schedule-a.0.line.16_other_itemized_deductions_description");
    if (disasterDesc.includes("Standard Deduction")) {
      disasterStdDedSkipped.push(scenario.name);
      continue;
    }

    if (isUnsupportedField(evaluated.forms, "schedule-a", "schedule-a.0.line.5e_salt_cap")) {
      engineUnsupportedSkipped.push(scenario.name);
      continue;
    }

    const { line5a, line5b, line5c } = rawSaltTaxes(scenario);
    const line5d = num(schA, "schedule-a.0.line.5d_total_state_local_taxes");
    const line5e = num(schA, "schedule-a.0.line.5e_salt_cap");

    const f2555 = formFieldsObj(evaluated.forms, "form-2555");
    const f4563 = formFieldsObj(evaluated.forms, "form-4563");
    const excl911 = f2555 ? num(f2555, "form-2555.2.line.45_net_exclusion") : 0;
    const housingDed911 = f2555 ? num(f2555, "form-2555.2.line.50_housing_deduction") : 0;
    const samoa = samoaIncome(scenario.facts);
    const excl931 = f4563
      ? num(f4563, "form-4563.0.line.15_total_exclusion")
      : (samoa?.excluded ?? 0);
    const excl933 = puertoRicoIncome(scenario.facts)?.excluded ?? 0;

    const filingStatus = evaluated.ctx.filingInfo?.filingStatus;
    if (!filingStatus) {
      throw new Error(`Missing filingInfo.filingStatus for scenario "${scenario.name}"`);
    }

    const input: SaltInput = {
      filingStatus,
      agi: num(f1040, "form-1040.line.11b"),
      excl911,
      housingDed911,
      excl931,
      excl933,
      line5a,
      line5b,
      line5c,
    };

    recordCheck(tracker, scenario.name, () => checkSalt(input, line5d, line5e));
    checked += 1;
  }

  assertExpectedSet(tracker, "disaster-std-ded", disasterStdDedSkipped, EXPECTED_DISASTER_STD_DED);
  assertExpectedSet(
    tracker,
    "engine-unsupported",
    engineUnsupportedSkipped,
    EXPECTED_ENGINE_UNSUPPORTED,
  );
  if (checked < MIN_CHECKED_SCENARIOS) {
    tracker.recordFail(
      `Checked only ${checked} Schedule A scenarios (minimum floor is ${MIN_CHECKED_SCENARIOS})`,
    );
  }

  await checkKnownPuertoRicoEngineDefect(tracker);

  /* === Synthetic boundary & conflict-zone positive checks === */

  const syntheticCases: Array<{
    name: string;
    input: SaltInput;
    line5d: number;
    line5e: number;
    mfsRule?: MfsRule;
    housingRule?: HousingRule;
  }> = [
    {
      name: "synth:single_at_500k_full_40k",
      input: {
        filingStatus: "single",
        agi: 500_000,
        line5a: 35_000,
        line5b: 12_000,
        line5c: 1_000,
      },
      line5d: 48_000,
      line5e: 40_000,
    },
    {
      name: "synth:mfj_mid_phaseout_550k",
      input: {
        filingStatus: "married_filing_jointly",
        agi: 550_000,
        line5a: 30_000,
        line5b: 10_000,
        line5c: 0,
      },
      line5d: 40_000,
      line5e: 25_000,
    },
    {
      name: "synth:mfj_above_600k_hits_10k_floor",
      input: {
        filingStatus: "married_filing_jointly",
        agi: 750_000,
        line5a: 45_000,
        line5b: 15_000,
        line5c: 0,
      },
      line5d: 60_000,
      line5e: 10_000,
    },
    {
      name: "synth:mfs_at_250k_full_20k",
      input: {
        filingStatus: "married_filing_separately",
        agi: 250_000,
        line5a: 25_000,
        line5b: 0,
        line5c: 0,
      },
      line5d: 25_000,
      line5e: 20_000,
    },
    {
      name: "synth:mfs_300k_HalveAfterFloor_12500",
      input: {
        filingStatus: "married_filing_separately",
        agi: 300_000,
        line5a: 25_000,
        line5b: 0,
        line5c: 0,
      },
      line5d: 25_000,
      line5e: 12_500,
      mfsRule: "HalveAfterFloor",
    },
    {
      name: "synth:mfs_300k_HalveEachConstant_5000",
      input: {
        filingStatus: "married_filing_separately",
        agi: 300_000,
        line5a: 25_000,
        line5b: 0,
        line5c: 0,
      },
      line5d: 25_000,
      line5e: 5_000,
      mfsRule: "HalveEachConstant",
    },
    {
      name: "synth:mfs_350k_hits_5k_floor",
      input: {
        filingStatus: "married_filing_separately",
        agi: 350_000,
        line5a: 25_000,
        line5b: 0,
        line5c: 0,
      },
      line5d: 25_000,
      line5e: 5_000,
    },
    {
      name: "synth:911_addback_triggers_phaseout",
      input: {
        filingStatus: "single",
        agi: 450_000,
        excl911: 100_000,
        line5a: 35_000,
        line5b: 0,
        line5c: 0,
      },
      line5d: 35_000,
      line5e: 25_000,
    },
    {
      name: "synth:933_puerto_rico_addback_triggers_phaseout",
      input: {
        filingStatus: "single",
        agi: 480_000,
        excl933: 50_000,
        line5a: 35_000,
        line5b: 10_000,
        line5c: 0,
      },
      line5d: 45_000,
      line5e: 31_000,
    },
    {
      name: "synth:911_housing_deduction_statute_AddNoDeduction",
      input: {
        filingStatus: "single",
        agi: 490_000,
        housingDed911: 30_000,
        line5a: 45_000,
        line5b: 0,
        line5c: 0,
      },
      line5d: 45_000,
      line5e: 40_000,
      housingRule: "AddNoDeduction",
    },
    {
      name: "synth:911_housing_deduction_worksheet_AddHousingDeduction",
      input: {
        filingStatus: "single",
        agi: 490_000,
        housingDed911: 30_000,
        line5a: 45_000,
        line5b: 0,
        line5c: 0,
      },
      line5d: 45_000,
      line5e: 34_000,
      housingRule: "AddHousingDeduction",
    },
    {
      name: "synth:negative_agi_capped_at_paid",
      input: {
        filingStatus: "head_of_household",
        agi: -20_000,
        line5a: 4_000,
        line5b: 3_500,
        line5c: 500,
      },
      line5d: 8_000,
      line5e: 8_000,
    },
  ];

  for (const testCase of syntheticCases) {
    recordCheck(tracker, testCase.name, () =>
      checkSalt(
        testCase.input,
        testCase.line5d,
        testCase.line5e,
        testCase.mfsRule,
        testCase.housingRule,
      ),
    );
  }

  /* === Injected-bug negative tests === */

  const negativeCases: Array<{
    name: string;
    run: () => unknown;
  }> = [
    {
      name: "line5d_off_by_plus_1",
      run: () =>
        checkSalt(
          { filingStatus: "single", agi: 200_000, line5a: 10_000, line5b: 5_000, line5c: 1_000 },
          16_001,
          16_000,
        ),
    },
    {
      name: "line5e_exceeds_40k_cap",
      run: () =>
        checkSalt(
          { filingStatus: "single", agi: 300_000, line5a: 35_000, line5b: 15_000, line5c: 0 },
          50_000,
          40_001,
        ),
    },
    {
      name: "line5e_ignores_30pct_phaseout",
      run: () =>
        checkSalt(
          {
            filingStatus: "married_filing_jointly",
            agi: 550_000,
            line5a: 45_000,
            line5b: 0,
            line5c: 0,
          },
          45_000,
          40_000,
        ),
    },
    {
      name: "line5e_below_10k_floor",
      run: () =>
        checkSalt(
          { filingStatus: "single", agi: 900_000, line5a: 50_000, line5b: 0, line5c: 0 },
          50_000,
          9_999,
        ),
    },
    {
      name: "line5e_ignores_mfs_halving",
      run: () =>
        checkSalt(
          {
            filingStatus: "married_filing_separately",
            agi: 200_000,
            line5a: 35_000,
            line5b: 0,
            line5c: 0,
          },
          35_000,
          35_000,
        ),
    },
    {
      name: "mfs_300k_wrong_policy_5000_rejected_under_default",
      run: () =>
        checkSalt(
          {
            filingStatus: "married_filing_separately",
            agi: 300_000,
            line5a: 25_000,
            line5b: 0,
            line5c: 0,
          },
          25_000,
          5_000,
          "HalveAfterFloor",
        ),
    },
    {
      name: "ignores_911_magi_addback",
      run: () =>
        checkSalt(
          {
            filingStatus: "single",
            agi: 450_000,
            excl911: 100_000,
            line5a: 35_000,
            line5b: 0,
            line5c: 0,
          },
          35_000,
          35_000,
        ),
    },
    {
      name: "ignores_933_puerto_rico_magi_addback",
      run: () =>
        checkSalt(
          {
            filingStatus: "single",
            agi: 480_000,
            excl933: 50_000,
            line5a: 35_000,
            line5b: 10_000,
            line5c: 0,
          },
          45_000,
          40_000,
        ),
    },
    {
      name: "housing_deduction_worksheet_amount_rejected_under_statute_default",
      run: () =>
        checkSalt(
          {
            filingStatus: "single",
            agi: 490_000,
            housingDed911: 30_000,
            line5a: 45_000,
            line5b: 0,
            line5c: 0,
          },
          45_000,
          34_000,
          "HalveAfterFloor",
          "AddNoDeduction",
        ),
    },
    {
      name: "line5e_exceeds_line5d_paid",
      run: () =>
        checkSalt(
          { filingStatus: "single", agi: 200_000, line5a: 6_000, line5b: 2_000, line5c: 0 },
          8_000,
          10_000,
        ),
    },
  ];

  for (const neg of negativeCases) {
    const violations = neg.run() as { length: number };
    tracker.recordNeg(violations.length > 0, `${MODULE_NAME} [${neg.name}]`);
  }

  console.log(
    `IRC § 164 scenarios: ${checked} checked, ${noScheduleA} without Schedule A, ` +
      `${disasterStdDedSkipped.length} disaster-std-ded skipped (${disasterStdDedSkipped.join(", ") || "none"}), ` +
      `${engineUnsupportedSkipped.length} engine-unsupported (${engineUnsupportedSkipped.join(", ") || "none"}); ` +
      `1 known-difference check (#1254); ${syntheticCases.length} synthetic checks; ${negativeCases.length} negative tests.`,
  );

  tracker.finish("IRC 164");
}

void main();
