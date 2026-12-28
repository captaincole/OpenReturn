/*
 * IRC § 164(b)(6)–(7), the 2025 SALT deduction cap:
 * checks Schedule A lines 5d and 5e of every TY 2025 OpenReturn scenario with
 * the module IRC_164_SaltCap compiled independently to JavaScript, plus
 * boundary/policy tests and injected-bug negative tests.
 *
 *   npx tsx formal/dafny/irs/irc-164/sweep.ts
 *
 * Where each field of `Facts` comes from:
 *   - Scenario facts and decisions: filingStatus, Puerto Rico exclusion (§ 933),
 *     American Samoa exclusion (§ 931, Form 4563), and Schedule A lines 5a–5c
 *     (which pass through stated taxes paid on Schedule A).
 *   - Engine amounts (computed by other sections):
 *       agi: Form 1040 line 11b (§ 62).
 *       excludedForeignEarnedIncome911: Form 2555 lines 45 and 50 (when filed;
 *       the engine currently marks Schedule A line 5e unsupported when Form 2555
 *       or Form 4563 is filed, so those scenarios are counted explicitly as
 *       engine-unsupported rather than silently skipped).
 */

import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

import scenariosMod from "../../../../engine/tests/scenarios/index.js";
import { puertoRicoIncome, samoaIncome } from "../../scripts/excludedIncome.js";
import { evaluateScenarioForms } from "../../scripts/savedReturns.js";
import { assertCatalogFieldId, num, str, SweepTracker } from "../../scripts/sweepHelpers.js";

const { loadScenarios } =
  scenariosMod as typeof import("../../../../engine/tests/scenarios/index.js");

const TAX_YEAR = 2025;
const MODULE_NAME = "IRC_164_SaltCap";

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

function makePolicy(rule: "HalveAfterFloor" | "HalveEachConstant" = "HalveAfterFloor") {
  /* Single-field datatype `Policy` is unboxed by Dafny JS to its `MfsPhaseoutRule`. */
  return rule === "HalveAfterFloor"
    ? salt.MfsPhaseoutRule.create_HalveAfterFloor()
    : salt.MfsPhaseoutRule.create_HalveEachConstant();
}

interface SaltInput {
  filingStatus: string;
  agi: number;
  excl911?: number;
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
  rule: "HalveAfterFloor" | "HalveEachConstant" = "HalveAfterFloor",
) {
  return checks.Check__IRC__164(makeFacts(input), makeSnapshot(line5d, line5e), makePolicy(rule));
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

async function main(): Promise<void> {
  const scenarios = (await loadScenarios()).filter((scenario) => scenario.taxYear === TAX_YEAR);
  const tracker = new SweepTracker();

  let checked = 0;
  let noScheduleA = 0;
  let disasterStdDedSkipped = 0;
  let noSaltLinesSkipped = 0;
  let engineUnsupportedSkipped = 0;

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
      disasterStdDedSkipped += 1;
      continue;
    }

    if (isUnsupportedField(evaluated.forms, "schedule-a", "schedule-a.0.line.5e_salt_cap")) {
      engineUnsupportedSkipped += 1;
      continue;
    }

    const line5a = num(schA, "schedule-a.0.line.5a_state_local_income_or_sales_tax");
    const line5b = num(schA, "schedule-a.0.line.5b_real_estate_taxes");
    const line5c = num(schA, "schedule-a.0.line.5c_personal_property_taxes");
    const line5d = num(schA, "schedule-a.0.line.5d_total_state_local_taxes");
    const line5e = num(schA, "schedule-a.0.line.5e_salt_cap");

    if (line5a === 0 && line5b === 0 && line5c === 0 && line5d === 0 && line5e === 0) {
      noSaltLinesSkipped += 1;
      continue;
    }

    const f2555 = formFieldsObj(evaluated.forms, "form-2555");
    const f4563 = formFieldsObj(evaluated.forms, "form-4563");
    const excl911 = f2555
      ? num(f2555, "form-2555.2.line.45_net_exclusion") +
        num(f2555, "form-2555.2.line.50_housing_deduction")
      : 0;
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
      excl931,
      excl933,
      line5a,
      line5b,
      line5c,
    };

    recordCheck(tracker, scenario.name, () => checkSalt(input, line5d, line5e));
    checked += 1;
  }

  /* === Synthetic boundary & conflict-zone positive checks === */

  const syntheticCases: Array<{
    name: string;
    input: SaltInput;
    line5d: number;
    line5e: number;
    rule?: "HalveAfterFloor" | "HalveEachConstant";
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
      rule: "HalveAfterFloor",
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
      rule: "HalveEachConstant",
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
      checkSalt(testCase.input, testCase.line5d, testCase.line5e, testCase.rule),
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
      `${disasterStdDedSkipped} disaster-std-ded skipped, ${noSaltLinesSkipped} blank-SALT skipped, ` +
      `${engineUnsupportedSkipped} engine-unsupported (Form 2555/4563); ` +
      `${syntheticCases.length} synthetic checks; ${negativeCases.length} negative tests.`,
  );

  tracker.finish("IRC 164");
}

void main();
