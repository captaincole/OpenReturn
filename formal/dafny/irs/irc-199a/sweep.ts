/*
 * IRC § 199A, pure statute checker (26 U.S.C. § 199A):
 * checks Forms 8995 and 8995-A and Form 1040 line 13a of every TY 2025
 * OpenReturn scenario with the module IRC_199A_QBI compiled independently
 * to JavaScript, plus synthetic boundary checks and injected-bug negative tests.
 *
 *   npx tsx formal/dafny/irs/irc-199a/sweep.ts
 *
 * Scope & upstream inputs (NOT checked by this statute sweep):
 *   - Business QBI, W-2 wages, UBIA, and patron allocations are taken as upstream
 *     inputs from the engine's Forms 8995 / 8995-A / Schedules A, C, D after
 *     regulation-only rules (26 CFR § 1.199A-3(b)(1)(vi) business deductions,
 *     § 1.199A-3(b)(1)(iv)(A) suspended loss ordering, § 1.199A-4 aggregation,
 *     and § 1.199A-1(d)(2)(iii) pro-rata loss netting, including spreading any
 *     prior-year QBI loss carryforward across businesses above the threshold or
 *     with a patron). For specified service businesses inside the phase-in range,
 *     pre-applicable-percentage inputs from Schedule A lines 2–4 are passed so
 *     this module checks § 199A(d)(3) itself.
 *   - Net capital gain is an input from IRC § 1222 / § 1(h) (line 12 / line 34).
 *   - Taxable income before the § 199A deduction is an input from Form 1040.
 *   - Qualified REIT dividends and PTP net income (after § 1.199A-1(d)(3) carryforward
 *     rules) are taken as an upstream input (line 8 / line 30).
 *   - Regulation-only engine issues (#1252, #1253) remain open as GitHub issues
 *     for a future 26 CFR § 1.199A regulation checker and are out of scope here.
 */

import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

import engineMod from "../../../../engine/src/engine.js";
import registryMod from "../../../../engine/src/registry.js";
import scenariosMod from "../../../../engine/tests/scenarios/index.js";
import { evaluateScenarioForms } from "../../scripts/savedReturns.js";
import { assertCatalogFieldId, SweepTracker } from "../../scripts/sweepHelpers.js";

const { evaluateForm } = engineMod as typeof import("../../../../engine/src/engine.js");
const { getFormSpec } = registryMod as typeof import("../../../../engine/src/registry.js");
const { loadScenarios } =
  scenariosMod as typeof import("../../../../engine/tests/scenarios/index.js");

const TAX_YEAR = 2025;
const MODULE_NAME = "IRC_199A_QBI";
const COLUMNS = ["a", "b", "c"] as const;

const EXPECTED_LEFT_OUT: ReadonlySet<string> = new Set(["garen", "ila", "romanda", "tcb-ca-007"]);
const MIN_TOTAL_CHECKED = 350;
const MIN_FILED_CHECKED = 130;

/* === The compiled module === */

const here = dirname(fileURLToPath(import.meta.url));
const bundle = readFileSync(resolve(here, "../../generated/irs/irc-199a.js"), "utf8");
const dafny = vm.runInNewContext(`${bundle}\n;({ _dafny, BigNumber, TaxCore, IRC__199A__QBI })`, {
  require: createRequire(resolve(here, "../../../package.json")),
  console,
  process,
  Buffer,
});

const bn = (value: number) => new dafny.BigNumber(Math.round(value));
const qbiMod = dafny.IRC__199A__QBI;
const checks = qbiMod.__default;

const STATUS_CONSTRUCTORS: Record<string, () => unknown> = {
  single: () => dafny.TaxCore.FilingStatus.create_Single(),
  married_filing_jointly: () => dafny.TaxCore.FilingStatus.create_MFJ(),
  married_filing_separately: () => dafny.TaxCore.FilingStatus.create_MFS(),
  head_of_household: () => dafny.TaxCore.FilingStatus.create_HOH(),
  qualifying_surviving_spouse: () => dafny.TaxCore.FilingStatus.create_QSS(),
};

type RangeRule = "PreAmendment2025Range" | "Enacted2026Range";
type SumFloorRule = "FloorQbiSumAtZero" | "AllowNegativeQbiSum";
type PatronFloorRule = "AllowNegativeBusinessAfterPatron" | "FloorBusinessAfterPatronAtZero";

function makePolicy(
  rangeRule: RangeRule = "PreAmendment2025Range",
  sumFloorRule: SumFloorRule = "FloorQbiSumAtZero",
  patronFloorRule: PatronFloorRule = "AllowNegativeBusinessAfterPatron",
) {
  return qbiMod.Policy.create_Policy(
    rangeRule === "PreAmendment2025Range"
      ? qbiMod.PhaseInRangeRule.create_PreAmendment2025Range()
      : qbiMod.PhaseInRangeRule.create_Enacted2026Range(),
    sumFloorRule === "FloorQbiSumAtZero"
      ? qbiMod.SumFloorRule.create_FloorQbiSumAtZero()
      : qbiMod.SumFloorRule.create_AllowNegativeQbiSum(),
    patronFloorRule === "AllowNegativeBusinessAfterPatron"
      ? qbiMod.PatronFloorRule.create_AllowNegativeBusinessAfterPatron()
      : qbiMod.PatronFloorRule.create_FloorBusinessAfterPatronAtZero(),
  );
}

interface BusinessInput {
  isSpecifiedService?: boolean;
  qbi: number;
  w2Wages?: number;
  ubia?: number;
  patronQbi?: number;
  patronWages?: number;
}

interface QbiInput {
  filingStatus: string;
  taxableIncomeBeforeQbi: number;
  netCapitalGain: number;
  businesses: BusinessInput[];
  qbiBeforeNetting?: number;
  priorQbiLossCarryforward?: number;
  reitAndPtpIncome?: number;
  cooperativePassedThrough?: number;
}

interface QbiSnapshot {
  qbiComponent: number;
  reitPtpComponent: number;
  combinedAmount: number;
  incomeLimit: number;
  deduction: number;
  cooperativeDeduction: number;
  totalDeduction: number;
  lossCarryforwardOut: number;
}

function makeFacts(input: QbiInput) {
  const statusFn = STATUS_CONSTRUCTORS[input.filingStatus];
  if (!statusFn) throw new Error(`Unknown filing status: ${input.filingStatus}`);
  const businesses = dafny._dafny.Seq.of(
    ...input.businesses.map((biz) =>
      qbiMod.TradeOrBusiness.create_TradeOrBusiness(
        biz.isSpecifiedService === true,
        bn(biz.qbi),
        bn(biz.w2Wages ?? 0),
        bn(biz.ubia ?? 0),
        bn(biz.patronQbi ?? 0),
        bn(biz.patronWages ?? 0),
      ),
    ),
  );
  const qbiBeforeNetting =
    input.qbiBeforeNetting ?? input.businesses.reduce((sum, biz) => sum + biz.qbi, 0);
  return qbiMod.Facts.create_Facts(
    statusFn(),
    bn(input.taxableIncomeBeforeQbi),
    bn(input.netCapitalGain),
    businesses,
    bn(qbiBeforeNetting),
    bn(input.priorQbiLossCarryforward ?? 0),
    bn(input.reitAndPtpIncome ?? 0),
    bn(input.cooperativePassedThrough ?? 0),
  );
}

function makeSnapshot(snap: QbiSnapshot) {
  return qbiMod.ReturnSnapshot.create_ReturnSnapshot(
    bn(snap.qbiComponent),
    bn(snap.reitPtpComponent),
    bn(snap.combinedAmount),
    bn(snap.incomeLimit),
    bn(snap.deduction),
    bn(snap.cooperativeDeduction),
    bn(snap.totalDeduction),
    bn(snap.lossCarryforwardOut),
  );
}

function checkQbi(
  input: QbiInput,
  snap: QbiSnapshot,
  rangeRule: RangeRule = "PreAmendment2025Range",
  sumFloorRule: SumFloorRule = "FloorQbiSumAtZero",
  patronFloorRule: PatronFloorRule = "AllowNegativeBusinessAfterPatron",
) {
  return checks.Check__IRC__199A(
    makeFacts(input),
    makeSnapshot(snap),
    makePolicy(rangeRule, sumFloorRule, patronFloorRule),
  );
}

/* === Engine field helpers === */

class EngineGap extends Error {}

interface FieldResultLike {
  ok?: boolean;
  value?: unknown;
  unsupported?: boolean;
  assumedNone?: boolean;
  reason?: string;
  behindGap?: { reason?: string } | null;
}

interface FormFieldEntry {
  fieldId: string;
  result?: FieldResultLike;
}

type Evaluated = Awaited<ReturnType<typeof evaluateScenarioForms>>;

function getForm(result: Evaluated, formId: string) {
  return result.forms.get(formId) as
    { mustFile?: { ok?: boolean; value?: boolean }; fields: readonly FormFieldEntry[] } | undefined;
}

function filesForm(result: Evaluated, formId: string): boolean {
  const mustFile = getForm(result, formId)?.mustFile;
  return mustFile?.ok === true && mustFile.value === true;
}

function copyOf(result: Evaluated, formId: string, copy: number): readonly FormFieldEntry[] {
  if (copy === 0) return getForm(result, formId)?.fields ?? [];
  const spec = getFormSpec(formId);
  const shared = {
    fieldResults: new Map(),
    formMustFiles: new Map(),
    settling: true,
  };
  for (const [otherId, other] of result.forms) {
    shared.formMustFiles.set(otherId, other.mustFile);
    if (otherId === formId) continue;
    for (const field of other.fields) shared.fieldResults.set(field.fieldId, field.result);
  }
  const filingInfo = spec.copies?.select(result.filingInfo, copy);
  const ctx = { ...result.ctx, filingInfo };
  return evaluateForm(formId, ctx, result.catalog, shared).fields as FormFieldEntry[];
}

function fieldRaw(result: Evaluated, formId: string, suffix: string, copy = 0): unknown {
  const fieldId = `${formId}.${suffix}`;
  assertCatalogFieldId(fieldId);
  if (formId !== "form-1040" && !filesForm(result, formId)) return undefined;
  const found = copyOf(result, formId, copy).find((item) => item.fieldId === fieldId)?.result;
  if (found === undefined) return undefined;
  const gap = found.behindGap ?? (found.unsupported === true && !found.assumedNone ? found : null);
  if (gap) throw new EngineGap(`${fieldId}: ${gap.reason ?? "unsupported"}`);
  return found.ok ? found.value : undefined;
}

function fieldNum(result: Evaluated, formId: string, suffix: string, copy = 0): number {
  const val = fieldRaw(result, formId, suffix, copy);
  return typeof val === "number" && Number.isFinite(val) ? val : 0;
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
): boolean {
  const violations = run();
  if (violations.length === 0) {
    tracker.recordPass();
    return true;
  }
  tracker.recordFail(`${MODULE_NAME} [${caseName}]: ${formatViolations(violations)}`);
  return false;
}

function readForm8995(
  result: Evaluated,
  filingStatus: string,
): { input: QbiInput; snap: QbiSnapshot } {
  const form = "form-8995";
  const businesses: BusinessInput[] = [];
  for (const row of ["i", "ii", "iii", "iv", "v"]) {
    const amount = fieldRaw(result, form, `0.line.1${row}_c`);
    if (typeof amount === "number") businesses.push({ qbi: amount });
  }
  const qbiBeforeNetting = businesses.reduce((sum, biz) => sum + biz.qbi, 0);
  const input: QbiInput = {
    filingStatus,
    taxableIncomeBeforeQbi: fieldNum(result, form, "0.line.11"),
    netCapitalGain: fieldNum(result, form, "0.line.12"),
    businesses,
    qbiBeforeNetting,
    priorQbiLossCarryforward: Math.abs(fieldNum(result, form, "0.line.3")),
    reitAndPtpIncome: fieldNum(result, form, "0.line.8"),
    cooperativePassedThrough: 0,
  };
  const snap: QbiSnapshot = {
    qbiComponent: fieldNum(result, form, "0.line.5"),
    reitPtpComponent: fieldNum(result, form, "0.line.9"),
    combinedAmount: fieldNum(result, form, "0.line.10"),
    incomeLimit: fieldNum(result, form, "0.line.14"),
    deduction: fieldNum(result, form, "0.line.15"),
    cooperativeDeduction: 0,
    totalDeduction: fieldNum(result, "form-1040", "line.13a"),
    lossCarryforwardOut: fieldNum(result, form, "0.line.16"),
  };
  return { input, snap };
}

function readForm8995A(
  result: Evaluated,
  filingStatus: string,
): { input: QbiInput; snap: QbiSnapshot } {
  const form = "form-8995-a";
  const schA = "form-8995-a-schedule-a";
  const schC = "form-8995-a-schedule-c";
  const schD = "form-8995-a-schedule-d";

  const copyCount = getFormSpec(form).copies?.count(result.filingInfo) ?? 1;
  const columns: Array<{ copy: number; column: string }> = [];
  for (let copy = 0; copy < copyCount; copy++) {
    for (const column of COLUMNS) {
      if (typeof fieldRaw(result, form, `0.part1.business_${column}_name`, copy) === "string") {
        columns.push({ copy, column });
      }
    }
  }

  const hasSchA = filesForm(result, schA);
  const hasSchC = filesForm(result, schC);
  const hasSchD = filesForm(result, schD);
  const carryOut = hasSchC ? fieldNum(result, schC, "0.line.6_net_loss_carryforward") : 0;

  let patronIndex = 0;
  let serviceIndex = 0;
  const businesses: BusinessInput[] = [];

  for (const { copy, column } of columns) {
    let isPatron = false;
    try {
      isPatron = fieldRaw(result, form, `0.part1.business_${column}_patron`, copy) === true;
    } catch (error) {
      if (!(error instanceof EngineGap)) throw error;
    }

    let isService = false;
    try {
      isService =
        fieldRaw(result, form, `0.part1.business_${column}_specified_service`, copy) === true;
    } catch (error) {
      if (!(error instanceof EngineGap)) throw error;
    }

    let qbi: number;
    let w2Wages: number;
    let ubia: number;

    if (isService && hasSchA && serviceIndex < COLUMNS.length) {
      const sCol = COLUMNS[serviceIndex++];
      qbi = fieldNum(result, schA, `0.line.2_qualified_business_income_col_${sCol}`);
      w2Wages = fieldNum(result, schA, `0.line.3_allocable_w2_wages_col_${sCol}`);
      ubia = fieldNum(result, schA, `0.line.4_allocable_ubia_col_${sCol}`);
    } else {
      qbi = fieldNum(result, form, `0.line.2_${column}`, copy);
      w2Wages = fieldNum(result, form, `0.line.4_${column}`, copy);
      ubia = fieldNum(result, form, `0.line.7_${column}`, copy);
    }

    let patronQbi = 0;
    let patronWages = 0;
    if (isPatron && hasSchD && patronIndex < COLUMNS.length) {
      const pCol = COLUMNS[patronIndex++];
      patronQbi = fieldNum(result, schD, `0.line.2_qbi_qualified_payments_${pCol}`);
      patronWages = fieldNum(result, schD, `0.line.4_w2_wages_qualified_payments_${pCol}`);
    }

    businesses.push({
      isSpecifiedService: isService && hasSchA,
      qbi,
      w2Wages,
      ubia,
      patronQbi,
      patronWages,
    });
  }

  let qbiBeforeNetting = 0;
  if (hasSchC) {
    const schCCopies = getFormSpec(schC).copies?.count(result.filingInfo) ?? 1;
    for (let copy = 0; copy < schCCopies; copy++) {
      for (const column of COLUMNS) {
        qbiBeforeNetting += fieldNum(result, schC, `0.line.1_col_a_qbi_${column}`, copy);
      }
    }
  } else {
    for (const { copy, column } of columns) {
      qbiBeforeNetting += fieldNum(result, form, `0.line.2_${column}`, copy);
    }
  }

  const priorLoss = hasSchC
    ? Math.abs(fieldNum(result, schC, "0.line.2_prior_year_carryforward"))
    : 0;

  const input: QbiInput = {
    filingStatus,
    taxableIncomeBeforeQbi: fieldNum(result, form, "1.line.33"),
    netCapitalGain: fieldNum(result, form, "1.line.34"),
    businesses,
    qbiBeforeNetting,
    priorQbiLossCarryforward: priorLoss,
    reitAndPtpIncome: fieldNum(result, form, "1.line.30"),
    cooperativePassedThrough: fieldNum(result, form, "1.line.38"),
  };
  const snap: QbiSnapshot = {
    qbiComponent: fieldNum(result, form, "1.line.27"),
    reitPtpComponent: fieldNum(result, form, "1.line.31"),
    combinedAmount: fieldNum(result, form, "1.line.32"),
    incomeLimit: fieldNum(result, form, "1.line.36"),
    deduction: fieldNum(result, form, "1.line.37"),
    cooperativeDeduction: fieldNum(result, form, "1.line.38"),
    totalDeduction: fieldNum(result, "form-1040", "line.13a"),
    lossCarryforwardOut: carryOut,
  };
  return { input, snap };
}

async function main(): Promise<void> {
  const scenarios = (await loadScenarios()).filter(
    (scenario) => scenario.taxYear === TAX_YEAR && !scenario.skip,
  );
  const tracker = new SweepTracker();

  let form8995Count = 0;
  let form8995ACount = 0;
  let noneCount = 0;
  const leftOut: string[] = [];
  const leftOutNames: string[] = [];

  for (const scenario of scenarios) {
    const filingStatus = scenario.decisions.find(
      (dec) => dec.decisionKey === "decisions.scope.filing_status",
    )?.decision as string | undefined;

    if (!filingStatus) {
      leftOut.push(`${scenario.name}: no Form 1040 files, so there is no filing status`);
      leftOutNames.push(scenario.name);
      continue;
    }

    const result = await evaluateScenarioForms(scenario);
    try {
      /* Check for upstream Form 1040 AGI gap (e.g., Form 8854 expatriation). */
      fieldRaw(result, "form-1040", "line.11a");

      if (filesForm(result, "form-8995")) {
        const { input, snap } = readForm8995(result, filingStatus);
        recordCheck(tracker, scenario.name, () => checkQbi(input, snap));
        form8995Count += 1;
      } else if (filesForm(result, "form-8995-a")) {
        const { input, snap } = readForm8995A(result, filingStatus);
        recordCheck(tracker, scenario.name, () => checkQbi(input, snap));
        form8995ACount += 1;
      } else {
        const line13a = fieldNum(result, "form-1040", "line.13a");
        if (line13a === 0) {
          tracker.recordPass();
        } else {
          tracker.recordFail(
            `${MODULE_NAME} [${scenario.name}]: neither Form 8995 nor 8995-A files, but Form 1040 line 13a = ${line13a}`,
          );
        }
        noneCount += 1;
      }
    } catch (error) {
      if (error instanceof EngineGap) {
        leftOut.push(`${scenario.name}: engine gap, ${error.message}`);
        leftOutNames.push(scenario.name);
      } else {
        tracker.recordFail(`${MODULE_NAME} [${scenario.name}]: ${(error as Error).message}`);
      }
    }
  }

  const actualLeftOut = new Set(leftOutNames);
  const unexpected = leftOutNames.filter((name) => !EXPECTED_LEFT_OUT.has(name));
  const resolved = [...EXPECTED_LEFT_OUT].filter((name) => !actualLeftOut.has(name));
  if (unexpected.length > 0) {
    tracker.recordFail(`Unexpected left-out scenario(s): ${unexpected.join(", ")}`);
  }
  if (resolved.length > 0) {
    tracker.recordFail(
      `Expected left-out scenario(s) now checked (update EXPECTED_LEFT_OUT): ${resolved.join(", ")}`,
    );
  }
  const filedCount = form8995Count + form8995ACount;
  const totalChecked = filedCount + noneCount;
  if (totalChecked < MIN_TOTAL_CHECKED || filedCount < MIN_FILED_CHECKED) {
    tracker.recordFail(
      `Checked only ${totalChecked} total returns (${filedCount} filing 8995/8995-A; floors are ${MIN_TOTAL_CHECKED} / ${MIN_FILED_CHECKED})`,
    );
  }

  /* === Synthetic statutory boundary & conflict-zone positive checks === */

  const syntheticCases: Array<{
    name: string;
    input: QbiInput;
    snap: QbiSnapshot;
    rangeRule?: RangeRule;
    sumFloorRule?: SumFloorRule;
    patronFloorRule?: PatronFloorRule;
  }> = [
    {
      name: "synth:below_threshold_income_limit_binds",
      input: {
        filingStatus: "single",
        taxableIncomeBeforeQbi: 81_000,
        netCapitalGain: 0,
        businesses: [{ qbi: 100_000 }],
      },
      snap: {
        qbiComponent: 20_000,
        reitPtpComponent: 0,
        combinedAmount: 20_000,
        incomeLimit: 16_200,
        deduction: 16_200,
        cooperativeDeduction: 0,
        totalDeduction: 16_200,
        lossCarryforwardOut: 0,
      },
    },
    {
      name: "synth:above_range_ubia_2_5_pct_limit",
      input: {
        filingStatus: "single",
        taxableIncomeBeforeQbi: 400_000,
        netCapitalGain: 0,
        businesses: [{ qbi: 200_000, w2Wages: 0, ubia: 1_000_000 }],
      },
      snap: {
        qbiComponent: 25_000,
        reitPtpComponent: 0,
        combinedAmount: 25_000,
        incomeLimit: 80_000,
        deduction: 25_000,
        cooperativeDeduction: 0,
        totalDeduction: 25_000,
        lossCarryforwardOut: 0,
      },
    },
    {
      name: "synth:sstb_mid_range_2025_50k",
      input: {
        filingStatus: "single",
        taxableIncomeBeforeQbi: 222_300,
        netCapitalGain: 0,
        businesses: [{ isSpecifiedService: true, qbi: 100_000, w2Wages: 60_000 }],
      },
      snap: {
        qbiComponent: 10_000,
        reitPtpComponent: 0,
        combinedAmount: 10_000,
        incomeLimit: 44_460,
        deduction: 10_000,
        cooperativeDeduction: 0,
        totalDeduction: 10_000,
        lossCarryforwardOut: 0,
      },
    },
    {
      name: "synth:sstb_mid_range_2026_75k_policy",
      input: {
        filingStatus: "single",
        taxableIncomeBeforeQbi: 222_300,
        netCapitalGain: 0,
        businesses: [{ isSpecifiedService: true, qbi: 100_000, w2Wages: 60_000 }],
      },
      snap: {
        qbiComponent: 13_333,
        reitPtpComponent: 0,
        combinedAmount: 13_333,
        incomeLimit: 44_460,
        deduction: 13_333,
        cooperativeDeduction: 0,
        totalDeduction: 13_333,
        lossCarryforwardOut: 0,
      },
      rangeRule: "Enacted2026Range",
    },
    {
      name: "synth:sstb_above_range_excluded",
      input: {
        filingStatus: "single",
        taxableIncomeBeforeQbi: 260_000,
        netCapitalGain: 0,
        businesses: [{ isSpecifiedService: true, qbi: 150_000, w2Wages: 100_000 }],
        qbiBeforeNetting: 0,
      },
      snap: {
        qbiComponent: 0,
        reitPtpComponent: 0,
        combinedAmount: 0,
        incomeLimit: 52_000,
        deduction: 0,
        cooperativeDeduction: 0,
        totalDeduction: 0,
        lossCarryforwardOut: 0,
      },
    },
    {
      name: "synth:patron_reduction_negative_business_statute_default",
      input: {
        filingStatus: "single",
        taxableIncomeBeforeQbi: 150_000,
        netCapitalGain: 0,
        businesses: [{ qbi: 20_000, patronQbi: 100_000, patronWages: 50_000 }, { qbi: 100_000 }],
      },
      snap: {
        qbiComponent: 15_000,
        reitPtpComponent: 0,
        combinedAmount: 15_000,
        incomeLimit: 30_000,
        deduction: 15_000,
        cooperativeDeduction: 0,
        totalDeduction: 15_000,
        lossCarryforwardOut: 0,
      },
      patronFloorRule: "AllowNegativeBusinessAfterPatron",
    },
    {
      name: "synth:patron_reduction_floored_form_policy",
      input: {
        filingStatus: "single",
        taxableIncomeBeforeQbi: 150_000,
        netCapitalGain: 0,
        businesses: [{ qbi: 20_000, patronQbi: 100_000, patronWages: 50_000 }, { qbi: 100_000 }],
      },
      snap: {
        qbiComponent: 20_000,
        reitPtpComponent: 0,
        combinedAmount: 20_000,
        incomeLimit: 30_000,
        deduction: 20_000,
        cooperativeDeduction: 0,
        totalDeduction: 20_000,
        lossCarryforwardOut: 0,
      },
      patronFloorRule: "FloorBusinessAfterPatronAtZero",
    },
    {
      name: "synth:net_loss_carryforward_and_coop_199A_g2",
      input: {
        filingStatus: "married_filing_jointly",
        taxableIncomeBeforeQbi: 100_000,
        netCapitalGain: 20_000,
        businesses: [{ qbi: -40_000 }],
        priorQbiLossCarryforward: 10_000,
        reitAndPtpIncome: 5_000,
        cooperativePassedThrough: 3_000,
      },
      snap: {
        qbiComponent: 0,
        reitPtpComponent: 1_000,
        combinedAmount: 1_000,
        incomeLimit: 16_000,
        deduction: 1_000,
        cooperativeDeduction: 3_000,
        totalDeduction: 4_000,
        lossCarryforwardOut: 50_000,
      },
    },
  ];

  for (const testCase of syntheticCases) {
    recordCheck(tracker, testCase.name, () =>
      checkQbi(
        testCase.input,
        testCase.snap,
        testCase.rangeRule,
        testCase.sumFloorRule,
        testCase.patronFloorRule,
      ),
    );
  }

  /* === Injected-bug negative tests === */

  const baseSnap = syntheticCases[0].snap;
  const baseInput = syntheticCases[0].input;
  const negativeCases: Array<{ name: string; run: () => unknown }> = [
    {
      name: "qbiComponent_off_by_1",
      run: () => checkQbi(baseInput, { ...baseSnap, qbiComponent: baseSnap.qbiComponent + 1 }),
    },
    {
      name: "reitPtpComponent_off_by_1",
      run: () =>
        checkQbi(baseInput, { ...baseSnap, reitPtpComponent: baseSnap.reitPtpComponent + 1 }),
    },
    {
      name: "combinedAmount_off_by_1",
      run: () => checkQbi(baseInput, { ...baseSnap, combinedAmount: baseSnap.combinedAmount + 1 }),
    },
    {
      name: "incomeLimit_ignores_20pct_cap",
      run: () => checkQbi(baseInput, { ...baseSnap, incomeLimit: 20_000 }),
    },
    {
      name: "deduction_exceeds_income_limit",
      run: () => checkQbi(baseInput, { ...baseSnap, deduction: 20_000, totalDeduction: 20_000 }),
    },
    {
      name: "cooperativeDeduction_exceeds_passed_through",
      run: () =>
        checkQbi(syntheticCases[7].input, {
          ...syntheticCases[7].snap,
          cooperativeDeduction: 3_001,
          totalDeduction: 4_001,
        }),
    },
    {
      name: "lossCarryforwardOut_omits_prior_carryforward",
      run: () =>
        checkQbi(syntheticCases[7].input, {
          ...syntheticCases[7].snap,
          lossCarryforwardOut: 40_000,
        }),
    },
    {
      name: "2026_wider_75k_range_rejected_for_2025",
      run: () => checkQbi(syntheticCases[2].input, syntheticCases[3].snap, "PreAmendment2025Range"),
    },
    {
      name: "sstb_above_range_cannot_claim_deduction",
      run: () =>
        checkQbi(syntheticCases[4].input, {
          ...syntheticCases[4].snap,
          qbiComponent: 30_000,
          combinedAmount: 30_000,
          deduction: 30_000,
          totalDeduction: 30_000,
        }),
    },
    {
      name: "wage_ubia_limit_bypass_rejected_above_range",
      run: () =>
        checkQbi(syntheticCases[1].input, {
          ...syntheticCases[1].snap,
          qbiComponent: 40_000,
          combinedAmount: 40_000,
          deduction: 40_000,
          totalDeduction: 40_000,
        }),
    },
    {
      name: "patron_reduction_omitted_rejected",
      run: () => checkQbi(syntheticCases[5].input, syntheticCases[6].snap),
    },
  ];

  for (const neg of negativeCases) {
    const violations = neg.run() as { length: number };
    tracker.recordNeg(violations.length > 0, `${MODULE_NAME} [${neg.name}]`);
  }

  console.log(
    `IRC § 199A scenarios: ${form8995Count} Form 8995, ${form8995ACount} Form 8995-A, ` +
      `${noneCount} neither (${totalChecked} total checked); ${leftOut.length} left out; ` +
      `${syntheticCases.length} synthetic checks; ${negativeCases.length} negative tests.`,
  );
  for (const reason of leftOut) console.log(`  - ${reason}`);

  tracker.finish("IRC 199A");
}

void main();
