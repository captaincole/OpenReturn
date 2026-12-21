/*
 * Live TY2025 OpenReturn Sweep + 19 Injected-Bug Negative Tests (Core 19 Federal IRC Statutes)
 *
 * Loads the compiled standalone Dafny JS bundle (`formal/dafny/generated/IrsChecker.js`),
 * evaluates all active TY2025 OpenReturn scenarios through the real TypeScript engine,
 * checks every applicable statute among all 19 core Federal Dafny checkers, and runs
 * 19 injected-bug negative tests (1 per statute).
 *
 * Catalog-ID validation & fail-closed exit:
 *   Every form field read passes through `sweepHelpers.ts` (`optNum`, `bool`, `str`, `hasField`),
 *   which asserts the field ID exists in OpenReturn's real form catalog before reading.
 *   `SweepTracker.finish(...)` exits non-zero on ANY scenario violation OR missed negative test.
 *
 * Input provenance (raw `scenario.facts` vs upstream computed form lines):
 *   - Raw `scenario.facts` (used directly wherever present in the scenario):
 *       * Taxpayer & spouse DOB (`identity.dob`, `identity.spouse.dob`) -> exact age / age 65+
 *       * Blindness & TIN/SSN (`identity.blind`, `identity.spouse.blind`, `identity.ssn_is_itin`)
 *       * Filing elections (`filing_status.spouse_itemizes`, `filing_status.lived_apart_from_spouse_all_year`)
 *       * Schedule A inputs (`medical.expenses_total`, `charitable.cash`,
 *         `state_local_tax.real_estate`, `state_local_tax.personal_property`)
 *       * Adjustments (`adjustments.educator_expenses.{taxpayer,spouse}`, `*.student_loan_interest`,
 *         `student_loan.claimed_as_dependent`)
 *       * Dependent care (`dependent_care.qualifying_person.*` count & expensesPaid)
 *       * Social Security (`payer.*.social_security` box5 net benefits)
 *       * EIC eligibility flags (`eic.nonresident_alien`, `eic.main_home_in_us`,
 *         `eic.claimable_as_dependent`, `eic.qualifying_child_of_another`, `eic.barred_by_irs`)
 *       * PTC MFS exception (`health_coverage.ptc.mfs_exception`)
 *   - Upstream computed form lines (used only for cross-schedule computed totals not present as
 *     raw facts, e.g. Form 1040 AGI / taxable income / line 18 tax, Schedule 3 prior credits,
 *     Schedule D net capital gains, Form 6251 AMTI / regular tax, Schedule SE net earnings,
 *     Form 8960 gross NII, Form 8995 QBI).
 *   - ZERO fields in `ReturnSnapshot` are copied from any Dafny `Clause_*` or `Expected*` call.
 */

import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

import runScenarioMod from "../../../../engine/tests/golden/runScenario.js";
import scenariosMod from "../../../../engine/tests/scenarios/index.js";
import {
  bool as catBool,
  hasField as catHasField,
  optNum as catOptNum,
  str as catStr,
  SweepTracker,
} from "../../scripts/sweepHelpers.js";

const { evaluateScenarioForms } =
  runScenarioMod as typeof import("../../../../engine/tests/golden/runScenario.js");
const { loadScenarios } =
  scenariosMod as typeof import("../../../../engine/tests/scenarios/index.js");

const __dirname = dirname(fileURLToPath(import.meta.url));
const worktreeRoot = resolve(__dirname, "../../../..");

// ---------------------------------------------------------------------------
// 1. Load compiled Dafny JS bundle in-process
// ---------------------------------------------------------------------------
const bundlePath = resolve(__dirname, "../../generated/IrsChecker.js");
const bundleCode = readFileSync(bundlePath, "utf8");
const formalReq = createRequire(resolve(worktreeRoot, "formal/package.json"));

const moduleNames = [
  "_dafny",
  "BigNumber",
  "TaxCore",
  "IrsChecker",
  "IRC__001h__CapitalGains",
  "IRC__001j__RateSchedule",
  "IRC__021__DependentCare",
  "IRC__024__ChildTaxCredit",
  "IRC__025A__Education",
  "IRC__025B__SaversCredit",
  "IRC__032__EarnedIncome",
  "IRC__036B__PremiumTaxCredit",
  "IRC__055__AMT",
  "IRC__062__Adjustments",
  "IRC__063__StandardDeduction",
  "IRC__086__SocialSecurity",
  "IRC__1401__SelfEmployment",
  "IRC__1411__NIIT",
  "IRC__164__SaltCap",
  "IRC__199A__QBI",
  "IRC__213__170__MedicalCharity",
  "IRC__3101__AdditionalMedicare",
  "IRC__OBBBA__Schedule1A",
];

const D: Record<string, any> = vm.runInNewContext(
  `${bundleCode}\n;({ ${moduleNames.join(", ")} })`,
  { require: formalReq, console, process, Buffer },
);

const bn = (n: number) => new D.BigNumber(Math.trunc(n));
const toSeq = (items: any[]) => D._dafny.Seq.of(...items);

function toDafnyStatus(status: string | undefined) {
  switch (status) {
    case "single":
      return D.TaxCore.FilingStatus.create_Single();
    case "married_filing_jointly":
    case "mfj":
      return D.TaxCore.FilingStatus.create_MFJ();
    case "married_filing_separately":
    case "mfs":
      return D.TaxCore.FilingStatus.create_MFS();
    case "head_of_household":
    case "hoh":
      return D.TaxCore.FilingStatus.create_HOH();
    case "qualifying_surviving_spouse":
    case "qss":
      return D.TaxCore.FilingStatus.create_QSS();
    default:
      return D.TaxCore.FilingStatus.create_Single();
  }
}

interface ParsedViolation {
  statute: string;
  clause: string;
  reason: string;
  expected: number;
  actual: number;
}

function parseViolations(seq: any): ParsedViolation[] {
  const out: ParsedViolation[] = [];
  for (let i = 0; i < seq.length; i++) {
    const v = seq[i];
    out.push({
      statute: v.dtor_statute.toVerbatimString(false),
      clause: v.dtor_clause.toVerbatimString(false),
      reason: v.dtor_reason.toVerbatimString(false),
      expected: v.dtor_expected.toNumber(),
      actual: v.dtor_actual.toNumber(),
    });
  }
  return out;
}

// ---------------------------------------------------------------------------
// 2. Catalog-validated form field helpers & raw scenario.facts readers
// ---------------------------------------------------------------------------
type FieldObj = Record<string, unknown>;
const EMPTY_FIELDS: FieldObj = {};

function formFieldsObj(forms: Map<string, any>, formId: string): FieldObj | undefined {
  const form = forms.get(formId);
  if (!form) return undefined;
  const obj: FieldObj = {};
  for (const field of form.fields) {
    if (field.result?.ok) {
      obj[field.fieldId] = field.result.value;
    }
  }
  return obj;
}

function num(f: FieldObj | undefined, id: string, fallback = 0): number {
  const v = catOptNum(f ?? EMPTY_FIELDS, id);
  return v === undefined ? fallback : Math.round(v);
}

function hasField(f: FieldObj | undefined, id: string): boolean {
  return catHasField(f ?? EMPTY_FIELDS, id);
}

function bool(f: FieldObj | undefined, id: string, fallback = false): boolean {
  const src = f ?? EMPTY_FIELDS;
  if (!catHasField(src, id)) return fallback;
  return catBool(src, id);
}

function str(f: FieldObj | undefined, id: string, fallback = ""): string {
  const src = f ?? EMPTY_FIELDS;
  if (!catHasField(src, id)) return fallback;
  return catStr(src, id);
}

function factVal(scenario: any, key: string): any {
  const f = scenario.facts.find((x: any) => x.key === key);
  return f?.value;
}

function factNum(scenario: any, key: string): number | undefined {
  const v = factVal(scenario, key);
  if (typeof v === "number" && Number.isFinite(v)) return Math.round(v);
  return undefined;
}

function factBool(scenario: any, key: string): boolean | undefined {
  const v = factVal(scenario, key);
  return typeof v === "boolean" ? v : undefined;
}

function parseDob(dob: unknown): { year: number; month: number; day: number } | undefined {
  if (typeof dob !== "string") return undefined;
  const mdy = dob.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (mdy) return { year: Number(mdy[3]), month: Number(mdy[1]), day: Number(mdy[2]) };
  const ymd = dob.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (ymd) return { year: Number(ymd[1]), month: Number(ymd[2]), day: Number(ymd[3]) };
  return undefined;
}

/* IRS TY 2025 age-65 rule: born before January 2, 1961 (i.e. on or before Jan 1, 1961). */
function bornBeforeJan2_1961(dob: unknown): boolean | undefined {
  const d = parseDob(dob);
  if (!d) return undefined;
  return d.year < 1961 || (d.year === 1961 && d.month === 1 && d.day === 1);
}

/* Age at end of TY 2025 (on Dec 31, 2025; IRS treats Jan 1 birthday as turning age on Dec 31 prior year). */
function ageAtEndOf2025(dob: unknown): number | undefined {
  const d = parseDob(dob);
  if (!d) return undefined;
  const jan1Bonus = d.month === 1 && d.day === 1 ? 1 : 0;
  return 2025 - d.year + jan1Bonus;
}

// ---------------------------------------------------------------------------
// 3. Stats & fail-closed tracker
// ---------------------------------------------------------------------------
interface StatuteStats {
  checked: number;
  passed: number;
  failed: number;
  skipped: number;
  dafnyUs: number;
  violations: Array<{ scenario: string; violations: ParsedViolation[] }>;
}

const STATUTE_IDS = [
  "IRC_001j_RateSchedule",
  "IRC_001h_CapitalGains",
  "IRC_021_DependentCare",
  "IRC_024_ChildTaxCredit",
  "IRC_025A_Education",
  "IRC_025B_SaversCredit",
  "IRC_032_EarnedIncome",
  "IRC_036B_PremiumTaxCredit",
  "IRC_055_AMT",
  "IRC_062_Adjustments",
  "IRC_063_StandardDeduction",
  "IRC_086_SocialSecurity",
  "IRC_1401_SelfEmployment",
  "IRC_1411_NIIT",
  "IRC_164_SaltCap",
  "IRC_199A_QBI",
  "IRC_213_170_MedicalCharity",
  "IRC_3101_AdditionalMedicare",
  "IRC_OBBBA_Schedule1A",
] as const;

const stats: Record<string, StatuteStats> = Object.fromEntries(
  STATUTE_IDS.map((id) => [
    id,
    { checked: 0, passed: 0, failed: 0, skipped: 0, dafnyUs: 0, violations: [] },
  ]),
);

const tracker = new SweepTracker();

function runCheck(statuteId: string, scenarioName: string, fn: () => any) {
  const st = stats[statuteId];
  const t0 = performance.now();
  const raw = fn();
  const elapsedUs = (performance.now() - t0) * 1000;
  st.checked += 1;
  st.dafnyUs += elapsedUs;
  const vs = parseViolations(raw);
  if (vs.length === 0) {
    st.passed += 1;
    tracker.recordPass();
  } else {
    st.failed += 1;
    st.violations.push({ scenario: scenarioName, violations: vs });
    tracker.recordFail(
      `${statuteId} [${scenarioName}]: ${vs.map((v) => `${v.clause} exp=${v.expected} act=${v.actual} (${v.reason})`).join("; ")}`,
    );
  }
}

// ---------------------------------------------------------------------------
// 4. Per-statute scenario adapters
// ---------------------------------------------------------------------------
async function runSweep() {
  const allScenarios = await loadScenarios();
  const ty2025 = allScenarios.filter((s) => s.taxYear === 2025 && !s.skip);
  console.log(`Loaded ${ty2025.length} active TY2025 scenarios.\n`);

  const engineT0 = performance.now();
  let evaluatedCount = 0;

  for (const scenario of ty2025) {
    const res = await evaluateScenarioForms(scenario);
    evaluatedCount += 1;
    const forms = res.forms;

    const filingInfo = (res as any).filingInfo ?? {};
    const statusStr = filingInfo.filingStatus ?? "single";
    const status = toDafnyStatus(statusStr);
    const isMfj = statusStr === "married_filing_jointly";
    const isMfs = statusStr === "married_filing_separately";

    const f1040 = formFieldsObj(forms, "form-1040");
    const schA = formFieldsObj(forms, "schedule-a");
    const sch1 = formFieldsObj(forms, "schedule-1");
    const sch1A = formFieldsObj(forms, "schedule-1-a");
    const sch3 = formFieldsObj(forms, "schedule-3");
    const schSE = formFieldsObj(forms, "schedule-se");
    const sch8812 = formFieldsObj(forms, "schedule-8812");
    const schEic = formFieldsObj(forms, "schedule-eic");
    const schD = formFieldsObj(forms, "schedule-d");
    const f2441 = formFieldsObj(forms, "form-2441");
    const f2555 = formFieldsObj(forms, "form-2555");
    const f4563 = formFieldsObj(forms, "form-4563");
    const f6251 = formFieldsObj(forms, "form-6251");
    const f8863 = formFieldsObj(forms, "form-8863");
    const f8880 = formFieldsObj(forms, "form-8880");
    const f8959 = formFieldsObj(forms, "form-8959");
    const f8960 = formFieldsObj(forms, "form-8960");
    const f8962 = formFieldsObj(forms, "form-8962");
    const f8995 = formFieldsObj(forms, "form-8995");
    const f8995A = formFieldsObj(forms, "form-8995-a");
    const f7203 = formFieldsObj(forms, "form-7203");

    // Raw scenario.facts taxpayer profile
    const rawTpAge = ageAtEndOf2025(factVal(scenario, "identity.dob"));
    const rawSpAge = ageAtEndOf2025(factVal(scenario, "identity.spouse.dob"));
    const rawTp65 = bornBeforeJan2_1961(factVal(scenario, "identity.dob"));
    const rawSp65 = bornBeforeJan2_1961(factVal(scenario, "identity.spouse.dob"));
    const rawTpBlind = factBool(scenario, "identity.blind");
    const rawSpBlind = factBool(scenario, "identity.spouse.blind");
    const rawSsnIsItin = factBool(scenario, "identity.ssn_is_itin") ?? false;
    const rawSpouseItemizes = factBool(scenario, "filing_status.spouse_itemizes");
    const rawLivedApartAllYear = factBool(scenario, "filing_status.lived_apart_from_spouse_all_year");

    const hasSpecialTaxCalc =
      forms.get("form-2555")?.mustFile?.value === true ||
      forms.get("form-8615")?.mustFile?.value === true ||
      forms.get("schedule-j")?.mustFile?.value === true ||
      bool(f1040, "form-1040.line.16_from_form_8814") ||
      bool(f1040, "form-1040.line.16_from_form_4972") ||
      bool(f1040, "form-1040.line.16_from_other_form");

    const excl911 =
      num(f2555, "form-2555.2.line.45_net_exclusion") +
      num(f2555, "form-2555.2.line.50_housing_deduction");
    const excl931 = num(f4563, "form-4563.0.line.15_total_exclusion");
    const excl933 = num(sch8812, "schedule-8812.0.line.2a_puerto_rico_income_excluded");

    // -----------------------------------------------------------------------
    // 1. IRC § 1(j) Rate Schedule (ordinary income scenarios >= $100k or $0)
    // -----------------------------------------------------------------------
    if (f1040 && hasField(f1040, "form-1040.line.15") && hasField(f1040, "form-1040.line.16")) {
      const ti = num(f1040, "form-1040.line.15");
      const qd = num(f1040, "form-1040.line.3a");
      const cg = num(f1040, "form-1040.line.7a");
      const schDLine15 = num(schD, "schedule-d.0.line.15_net_long_term_gain_loss");
      const schDLine16 = num(schD, "schedule-d.1.line.16_combined_gain_loss");
      const schDLine18 = num(schD, "schedule-d.1.line.18_rate_gain_worksheet_amount");
      const schDLine19 = num(schD, "schedule-d.1.line.19_unrecaptured_sec1250_gain");
      const schDLine20No = bool(schD, "schedule-d.1.line.20_use_qual_div_worksheet_no");
      const hasPreferential = qd > 0 || (schD ? schDLine15 > 0 && schDLine16 > 0 : cg > 0);
      const line16 = num(f1040, "form-1040.line.16");

      if (!hasSpecialTaxCalc && !hasPreferential && (ti >= 100000 || ti === 0)) {
        const facts = D.IRC__001j__RateSchedule.Facts.create_Facts(status, bn(ti));
        runCheck("IRC_001j_RateSchedule", scenario.name, () =>
          D.IRC__001j__RateSchedule.__default.Check__IRC__001j(facts, bn(line16)),
        );
      } else {
        stats.IRC_001j_RateSchedule.skipped += 1;
      }

      // ---------------------------------------------------------------------
      // 2. IRC § 1(h) Capital Gains (QDCG Worksheet cases without 25%/28% rates)
      //    Uses 1-field ReturnSnapshot(reportedTax) — ZERO Clause_1h_* calls!
      // ---------------------------------------------------------------------
      const netCapGain = schD
        ? Math.max(0, Math.min(schDLine15, schDLine16))
        : Math.max(0, cg);
      const uses28Or25 = schDLine18 > 0 || schDLine19 > 0 || schDLine20No;
      const pref = qd + netCapGain;
      const ordInc = Math.max(0, ti - pref);
      const noTableDelta = (ti === 0 || ti >= 100000) && (ordInc === 0 || ordInc >= 100000);
      if (!hasSpecialTaxCalc && hasPreferential && !uses28Or25 && noTableDelta) {
        const ordTax = D.IRC__001j__RateSchedule.__default.Clause__1j__2__RegularTax(bn(ordInc), status);
        const regTax = D.IRC__001j__RateSchedule.__default.Clause__1j__2__RegularTax(bn(ti), status);
        const f001h = D.IRC__001h__CapitalGains.Facts.create_Facts(
          status,
          bn(ti),
          bn(qd),
          bn(netCapGain),
          ordTax,
          regTax,
        );
        runCheck("IRC_001h_CapitalGains", scenario.name, () =>
          D.IRC__001h__CapitalGains.__default.Check__IRC__001h__FinalTax(f001h, bn(line16)),
        );
      } else {
        stats.IRC_001h_CapitalGains.skipped += 1;
      }
    }

    // -----------------------------------------------------------------------
    // 3. IRC § 21 Dependent Care (Form 2441)
    // -----------------------------------------------------------------------
    if (f2441 && forms.get("form-2441")?.mustFile?.value === true && hasField(f2441, "form-2441.0.line.11_dependent_care_credit")) {
      const priorYr = num(f2441, "form-2441.0.line.9b_prior_year_expenses");
      const moreThan3 = bool(f2441, "form-2441.0.line.2_more_than_three_persons");
      if (priorYr === 0 && !moreThan3) {
        // Read raw dependent_care.qualifying_person.* from scenario.facts when available
        const rawQpFacts = scenario.facts.filter((x: any) =>
          x.key.startsWith("dependent_care.qualifying_person."),
        );
        let qCount = 0;
        let totalExp = 0;
        if (rawQpFacts.length > 0) {
          for (const qp of rawQpFacts) {
            const e = Math.round(Number(qp.value?.expensesPaid ?? 0));
            qCount += 1;
            totalExp += e;
          }
        } else {
          for (const r of [1, 2, 3]) {
            const fn = str(f2441, `form-2441.0.line.2_row_${r}_first_name`);
            const e = num(f2441, `form-2441.0.line.2_row_${r}_expenses`);
            if (fn || e > 0) {
              qCount += 1;
              totalExp += e;
            }
          }
        }
        const sec129 = num(f2441, "form-2441.1.line.28_add_lines_24_25");
        const rawCap = qCount >= 2 ? 6000 : qCount === 1 ? 3000 : 0;
        const capAfter = hasField(f2441, "form-2441.1.line.29_line_27_minus_28")
          ? num(f2441, "form-2441.1.line.29_line_27_minus_28")
          : Math.max(0, rawCap - sec129);
        const tpEi = num(f2441, "form-2441.0.line.4_earned_income");
        const spEi = num(f2441, "form-2441.0.line.5_spouse_earned_income");
        const agi = num(f2441, "form-2441.0.line.7_agi");
        const mfsEx = bool(f2441, "form-2441.0.line.a_mfs_requirements_met");
        const limit = num(f2441, "form-2441.0.line.10_tax_liability_limit");
        const pctStr = str(f2441, "form-2441.0.line.8_decimal_amount", "20");
        const pctInt = pctStr.includes(".") ? Math.round(Number(pctStr) * 100) : Math.round(Number(pctStr));
        const earnedCap = isMfj ? Math.min(tpEi, spEi) : tpEi;

        const facts = D.IRC__021__DependentCare.Facts.create_Facts(
          status,
          bn(qCount),
          bn(totalExp),
          bn(sec129),
          bn(tpEi),
          bn(spEi),
          bn(agi),
          mfsEx,
          true,
          bn(limit),
        );
        const snap = D.IRC__021__DependentCare.ReturnSnapshot.create_ReturnSnapshot(
          bn(capAfter),
          bn(num(f2441, "form-2441.0.line.3_qualified_expenses_total")),
          bn(earnedCap),
          bn(num(f2441, "form-2441.0.line.6_smallest_of_3_4_5")),
          bn(pctInt),
          bn(num(f2441, "form-2441.0.line.9a_line_6_times_line_8")),
          bn(num(f2441, "form-2441.0.line.11_dependent_care_credit")),
        );
        runCheck("IRC_021_DependentCare", scenario.name, () =>
          D.IRC__021__DependentCare.__default.Check__IRC__021(facts, snap),
        );
      } else {
        stats.IRC_021_DependentCare.skipped += 1;
      }
    }

    // -----------------------------------------------------------------------
    // 4. IRC § 24 Child Tax Credit (Schedule 8812)
    // -----------------------------------------------------------------------
    if (sch8812 && forms.get("schedule-8812")?.mustFile?.value === true) {
      const agi = num(sch8812, "schedule-8812.0.line.1_form_1040_line_11a");
      const pr = num(sch8812, "schedule-8812.0.line.2a_puerto_rico_income_excluded");
      const f2555Ex = num(sch8812, "schedule-8812.0.line.2b_form_2555_lines_45_50");
      const f4563Ex = num(sch8812, "schedule-8812.0.line.2c_form_4563_line_15");
      const qc = num(sch8812, "schedule-8812.0.line.4_qualifying_children_under_17");
      const od = num(sch8812, "schedule-8812.0.line.6_other_dependents");
      const taxLim = num(sch8812, "schedule-8812.0.line.13_credit_limit_worksheet_a");
      const ei = num(sch8812, "schedule-8812.1.line.18a_earned_income");
      const ssTax = num(sch8812, "schedule-8812.1.line.23_total_lines_21_22");
      const eic = num(sch8812, "schedule-8812.1.line.24_eic_and_schedule_3_line_11");
      const elects911 = forms.get("form-2555")?.mustFile?.value === true;
      const bonaFidePr = pr > 0;
      const hasValidTaxpayerTIN = true;
      const hasValidTaxpayerSSN = !rawSsnIsItin;

      const facts = D.IRC__024__ChildTaxCredit.Facts.create_Facts(
        status,
        bn(agi),
        bn(f2555Ex),
        bn(f4563Ex),
        bn(pr),
        bn(qc),
        bn(od),
        bn(taxLim),
        bn(ei),
        bn(ssTax),
        bn(eic),
        elects911,
        bonaFidePr,
        hasValidTaxpayerTIN,
        hasValidTaxpayerSSN,
        true,
        false,
        false,
      );
      const snap = D.IRC__024__ChildTaxCredit.ReturnSnapshot.create_ReturnSnapshot(
        bn(num(sch8812, "schedule-8812.0.line.3_modified_agi")),
        bn(num(sch8812, "schedule-8812.0.line.5_qualifying_children_times_2200")),
        bn(num(sch8812, "schedule-8812.0.line.7_other_dependents_times_500")),
        bn(num(sch8812, "schedule-8812.0.line.8_total_credit_before_limit")),
        bn(num(sch8812, "schedule-8812.0.line.9_filing_status_threshold")),
        bn(num(sch8812, "schedule-8812.0.line.11_phaseout_amount")),
        bn(num(sch8812, "schedule-8812.0.line.12_credit_after_phaseout")),
        bn(num(sch8812, "schedule-8812.0.line.14_child_tax_credit_and_other_dependents")),
        bn(num(sch8812, "schedule-8812.1.line.27_additional_child_tax_credit")),
      );
      runCheck("IRC_024_ChildTaxCredit", scenario.name, () =>
        D.IRC__024__ChildTaxCredit.__default.Check__IRC__024(facts, snap),
      );
    }

    // -----------------------------------------------------------------------
    // 5. IRC § 25A Education Credits (Form 8863)
    //    Passes real Form 1040 line 18 tax and real Schedule 3 prior credits
    //    (lines 1, 2, 6d, 6l) and real Form 8863 line 12 tentative LLC.
    // -----------------------------------------------------------------------
    if (f8863 && forms.get("form-8863")?.mustFile?.value === true) {
      const magi = hasField(f8863, "form-8863.0.line.3_modified_agi")
        ? num(f8863, "form-8863.0.line.3_modified_agi")
        : num(f8863, "form-8863.0.line.14_modified_agi", num(f1040, "form-1040.line.11b"));
      const agi1040 = num(f1040, "form-1040.line.11b", magi);
      const aotcExp = num(f8863, "form-8863.1.line.27_aoc_adjusted_qualified_expenses");
      const llcExp = num(f8863, "form-8863.1.line.31_llc_adjusted_qualified_expenses");
      const electAotc = aotcExp > 0 || num(f8863, "form-8863.0.line.1_total_part3_line_30") > 0;
      const student = D.IRC__025A__Education.StudentFacts.create_StudentFacts(
        bn(aotcExp),
        bn(llcExp),
        bn(0),
        bn(bool(f8863, "form-8863.1.line.23_aoc_claimed_4_prior_years_yes") ? 4 : 0),
        !bool(f8863, "form-8863.1.line.24_enrolled_at_least_half_time_no"),
        bool(f8863, "form-8863.1.line.25_completed_first_4_years_yes"),
        bool(f8863, "form-8863.1.line.26_felony_drug_conviction_yes"),
        true,
        true,
        true,
        electAotc,
      );
      const refAotc = num(f8863, "form-8863.0.line.8_refundable_american_opportunity_credit");
      const nonrefAotc = num(f8863, "form-8863.0.line.9_nonrefundable_american_opportunity_credit");
      const phasedAotc = num(f8863, "form-8863.0.line.7_tentative_american_opportunity_credit");
      const tentLlc = num(f8863, "form-8863.0.line.12_tentative_lifetime_learning_credit");
      const phasedLlc = num(f8863, "form-8863.0.line.18_lifetime_learning_credit_after_phaseout");
      const nonrefCredit = num(f8863, "form-8863.0.line.19_nonrefundable_education_credits");
      const line18Tax = num(f1040, "form-1040.line.18");
      const priorCreditsSched3 =
        num(sch3, "schedule-3.0.line.1") +
        num(sch3, "schedule-3.0.line.2") +
        num(sch3, "schedule-3.0.line.6d") +
        num(sch3, "schedule-3.0.line.6l");
      const kiddie = bool(f8863, "form-8863.0.line.7_under_24_no_refundable_credit");
      const exclDiff = Math.max(0, magi - agi1040);

      // Single-student Form 8863 check (multi-student requires reading all Part III copies)
      const part3Sum = num(f8863, "form-8863.1.line.30_aoc_tentative_credit_student");
      const line1Total = num(f8863, "form-8863.0.line.1_total_part3_line_30");
      const line10Total = num(f8863, "form-8863.0.line.10_total_part3_line_31");
      if (part3Sum === line1Total && llcExp === line10Total) {
        const facts = D.IRC__025A__Education.Facts.create_Facts(
          status,
          bn(agi1040),
          bn(exclDiff),
          bn(0),
          bn(0),
          bool(f1040, "form-1040.line.12a_you_as_dependent"),
          false,
          !rawSsnIsItin,
          false,
          kiddie,
          bn(line18Tax),
          bn(priorCreditsSched3),
          toSeq([student]),
        );
        const snap = D.IRC__025A__Education.ReturnSnapshot.create_ReturnSnapshot(
          bn(magi),
          bn(line1Total),
          bn(phasedAotc),
          bn(refAotc),
          bn(nonrefAotc),
          bn(line10Total),
          bn(tentLlc),
          bn(phasedLlc),
          bn(nonrefCredit),
          bn(refAotc + nonrefCredit),
        );
        runCheck("IRC_025A_Education", scenario.name, () =>
          D.IRC__025A__Education.__default.Check__IRC__025A(facts, snap),
        );
      } else {
        stats.IRC_025A_Education.skipped += 1;
      }
    }

    // -----------------------------------------------------------------------
    // 6. IRC § 25B Saver's Credit (Form 8880)
    // -----------------------------------------------------------------------
    if (f8880 && forms.get("form-8880")?.mustFile?.value === true) {
      const p1 = num(f8880, "form-8880.0.line.1_ira_able_contributions_col_a");
      const p2 = num(f8880, "form-8880.0.line.2_elective_deferrals_col_a");
      const p4 = num(f8880, "form-8880.0.line.4_certain_distributions_col_a");
      const s1 = num(f8880, "form-8880.0.line.1_ira_able_contributions_col_b");
      const s2 = num(f8880, "form-8880.0.line.2_elective_deferrals_col_b");
      const s4 = num(f8880, "form-8880.0.line.4_certain_distributions_col_b");
      const agi8880 = num(f8880, "form-8880.0.line.8_adjusted_gross_income");
      const pctRaw = str(f8880, "form-8880.0.line.9_applicable_decimal_amount", "0").trim();
      const pct = pctRaw.includes(".")
        ? Math.round(Number(pctRaw) * 100)
        : pctRaw.length === 1
          ? Number(pctRaw) * 10
          : Math.round(Number(pctRaw));
      const limit11 = num(f8880, "form-8880.0.line.11_tax_liability_limitation");
      const credit12 = num(f8880, "form-8880.0.line.12_retirement_savings_credit");

      const primary = D.IRC__025B__SaversCredit.IndividualFacts.create_IndividualFacts(
        bn(rawTpAge ?? 35),
        false,
        bool(f1040, "form-1040.line.12a_you_as_dependent"),
        bn(p1),
        bn(p2),
        bn(p4),
      );
      const spouse = D.IRC__025B__SaversCredit.IndividualFacts.create_IndividualFacts(
        bn(rawSpAge ?? 35),
        false,
        bool(f1040, "form-1040.line.12a_spouse_as_dependent"),
        bn(s1),
        bn(s2),
        bn(s4),
      );
      const facts = D.IRC__025B__SaversCredit.Facts.create_Facts(
        status,
        bn(agi8880),
        bn(0),
        primary,
        spouse,
        bn(limit11),
        bn(0),
      );
      const snap = D.IRC__025B__SaversCredit.ReturnSnapshot.create_ReturnSnapshot(
        bn(agi8880),
        bn(num(f8880, "form-8880.0.line.3_total_contributions_col_a")),
        bn(num(f8880, "form-8880.0.line.3_total_contributions_col_b")),
        bn(num(f8880, "form-8880.0.line.6_smaller_of_line_5_or_2000_col_a")),
        bn(num(f8880, "form-8880.0.line.6_smaller_of_line_5_or_2000_col_b")),
        bn(num(f8880, "form-8880.0.line.7_total_line_6")),
        bn(pct),
        bn(num(f8880, "form-8880.0.line.10_line_7_times_line_9")),
        bn(limit11),
        bn(credit12),
      );
      runCheck("IRC_025B_SaversCredit", scenario.name, () =>
        D.IRC__025B__SaversCredit.__default.Check__IRC__025B(facts, snap),
      );
    }

    // -----------------------------------------------------------------------
    // 7. IRC § 32 Earned Income Credit (Form 1040 line 27a + Schedule EIC)
    //    Default `Check_IRC_032` now uses `Irs50DollarTable` directly!
    // -----------------------------------------------------------------------
    if (f1040 && num(f1040, "form-1040.line.27a") > 0) {
      let eicChildren = 0;
      if (schEic) {
        for (const c of [1, 2, 3]) {
          if (str(schEic, `schedule-eic.0.line.1_name_child_${c}`)) eicChildren += 1;
        }
      } else if (sch8812) {
        eicChildren = Math.min(3, num(sch8812, "schedule-8812.0.line.4_qualifying_children_under_17"));
      }
      const agi = num(f1040, "form-1040.line.11a");
      const wages = num(f1040, "form-1040.line.1z");
      const schC = formFieldsObj(forms, "schedule-c");
      const schCNet = num(schC, "schedule-c.0.line.31");
      const seLine3 = hasField(schSE, "schedule-se.0.line.3") ? num(schSE, "schedule-se.0.line.3") : schCNet;
      const seNet = seLine3 - num(schSE, "schedule-se.0.line.13");
      const earnedInc = wages + seNet;
      const invInc =
        num(f1040, "form-1040.line.2a") +
        num(f1040, "form-1040.line.2b") +
        num(f1040, "form-1040.line.3b") +
        Math.max(0, num(f1040, "form-1040.line.7a"));
      const eicClaimed = num(f1040, "form-1040.line.27a");

      const facts = D.IRC__032__EarnedIncome.Facts.create_Facts(
        status,
        bn(eicChildren),
        bn(earnedInc),
        bn(agi),
        bn(invInc),
        bn(rawTpAge ?? 35),
        bn(rawSpAge ?? 35),
        forms.get("form-2555")?.mustFile?.value === true,
        factBool(scenario, "eic.nonresident_alien") ?? false,
        !rawSsnIsItin,
        factBool(scenario, "eic.claimable_as_dependent") ?? bool(f1040, "form-1040.line.12a_you_as_dependent"),
        factBool(scenario, "eic.qualifying_child_of_another") ?? false,
        factBool(scenario, "eic.main_home_in_us") ?? true,
        false,
        true,
        factBool(scenario, "eic.barred_by_irs") ?? false,
      );
      runCheck("IRC_032_EarnedIncome", scenario.name, () =>
        D.IRC__032__EarnedIncome.__default.Check__IRC__032(facts, bn(eicClaimed)),
      );
    }

    // -----------------------------------------------------------------------
    // 8. IRC § 36B Premium Tax Credit (Form 8962)
    // -----------------------------------------------------------------------
    if (f8962 && forms.get("form-8962")?.mustFile?.value === true) {
      const region = bool(f8962, "form-8962.0.line.4_alaska")
        ? D.IRC__036B__PremiumTaxCredit.PovertyRegion.create_Alaska()
        : bool(f8962, "form-8962.0.line.4_hawaii")
          ? D.IRC__036B__PremiumTaxCredit.PovertyRegion.create_Hawaii()
          : D.IRC__036B__PremiumTaxCredit.PovertyRegion.create_Contiguous48();
      const famSize = num(f8962, "form-8962.0.line.1_tax_family_size", 1);
      const tpMagi = num(f8962, "form-8962.0.line.2a_modified_agi");
      const depMagi = num(f8962, "form-8962.0.line.2b_dependents_modified_agi");
      const useAnnual = bool(f8962, "form-8962.0.line.10_use_annual_calc_yes");
      const annEnroll = num(f8962, "form-8962.0.line.11_col_a");
      const annSlcsp = num(f8962, "form-8962.0.line.11_col_b");
      const aptc = num(f8962, "form-8962.0.line.25_advance_payment_ptc");
      const fplPct = num(f8962, "form-8962.0.line.5_household_income_percent_fpl");

      if (useAnnual) {
        const policy = D.IrsChecker.__default.DefaultPtcPolicy();
        const mfsEx8962 =
          factBool(scenario, "health_coverage.ptc.mfs_exception") ??
          bool(f8962, "form-8962.0.header.a_mfs_exception");
        const est100Exception = fplPct < 100 && aptc > 0;
        const facts = D.IRC__036B__PremiumTaxCredit.Facts.create_Facts(
          status,
          mfsEx8962,
          bool(f1040, "form-1040.line.12a_you_as_dependent"),
          bn(famSize),
          region,
          bn(tpMagi),
          bn(depMagi),
          bn(12),
          bn(annEnroll),
          bn(annSlcsp),
          bn(aptc),
          true,
          false,
          est100Exception,
          false,
        );
        const appFigStr = str(f8962, "form-8962.0.line.7_applicable_figure", "");
        const appFigBps = appFigStr ? Math.round(Number(appFigStr) * 10000) : 0;
        const capApplies = fplPct < 400;
        const repCap = num(f8962, "form-8962.0.line.28_repayment_limitation");
        const snap = D.IRC__036B__PremiumTaxCredit.ReturnSnapshot.create_ReturnSnapshot(
          bn(num(f8962, "form-8962.0.line.3_household_income")),
          bn(num(f8962, "form-8962.0.line.4_federal_poverty_line")),
          bn(fplPct),
          bn(appFigBps),
          bn(num(f8962, "form-8962.0.line.8a_annual_contribution_amount")),
          bn(num(f8962, "form-8962.0.line.8b_monthly_contribution_amount")),
          bn(num(f8962, "form-8962.0.line.24_total_ptc")),
          bn(num(f8962, "form-8962.0.line.26_net_ptc")),
          bn(num(f8962, "form-8962.0.line.27_excess_advance_ptc")),
          capApplies,
          bn(repCap),
          bn(num(f8962, "form-8962.0.line.29_excess_advance_ptc_repayment")),
        );
        runCheck("IRC_036B_PremiumTaxCredit", scenario.name, () =>
          D.IRC__036B__PremiumTaxCredit.__default.Check__IRC__036B(facts, policy, snap),
        );
      } else {
        stats.IRC_036B_PremiumTaxCredit.skipped += 1;
      }
    }

    // -----------------------------------------------------------------------
    // 9. IRC § 55 AMT (Form 6251 — Part I AMTI, Part II, AND Part III capital gains!)
    //    Uses `Check_IRC_055_Form6251` checking all 8 printed Form 6251 lines (1a, 1b, 4, 5, 6, 7, 9, 11).
    // -----------------------------------------------------------------------
    if (f6251 && forms.get("form-6251")?.mustFile?.value === true) {
      if (
        !hasField(f6251, "form-6251.0.line.9_tentative_minimum_tax") ||
        !hasField(f6251, "form-6251.0.line.11_amt")
      ) {
        // Blocked behind an upstream engine gap (e.g. Form 5713 international boycott)
        stats.IRC_055_AMT.skipped += 1;
      } else {
        const part3Triggered = hasField(f6251, "form-6251.1.line.40_smaller_line_38_or_39");
        const f1040L11b = num(f1040, "form-1040.line.11b");
        const f1040L14 = num(f1040, "form-1040.line.14");
        const sch1AL37 = num(sch1A, "schedule-1-a.1.line.37_enhanced_senior_deduction");
        const line1a = num(f6251, "form-6251.0.line.1a_deductions_less_schedule_1a");
        const line1b = num(f6251, "form-6251.0.line.1b_taxable_income_start");
        const line2a = num(f6251, "form-6251.0.line.2a_taxes_or_standard_deduction");
        const line2b = Math.abs(num(f6251, "form-6251.0.line.2b_tax_refund"));
        const line2c = num(f6251, "form-6251.0.line.2c_investment_interest_expense");
        const line2d = num(f6251, "form-6251.0.line.2d_depletion");
        const line2e = num(f6251, "form-6251.0.line.2e_net_operating_loss_deduction");
        const line2f = Math.abs(num(f6251, "form-6251.0.line.2f_alternative_tax_nol_deduction"));
        const line2g = num(f6251, "form-6251.0.line.2g_private_activity_bond_interest");
        const line2h = num(f6251, "form-6251.0.line.2h_qualified_small_business_stock");
        const line2i = num(f6251, "form-6251.0.line.2i_incentive_stock_options");
        const line2j = num(f6251, "form-6251.0.line.2j_estates_and_trusts");
        const line2k = num(f6251, "form-6251.0.line.2k_disposition_of_property");
        const line2l = num(f6251, "form-6251.0.line.2l_post_1986_depreciation");
        const line2mTo2t =
          num(f6251, "form-6251.0.line.2m_passive_activities") +
          num(f6251, "form-6251.0.line.2n_loss_limitations") +
          num(f6251, "form-6251.0.line.2o_circulation_costs") +
          num(f6251, "form-6251.0.line.2p_long_term_contracts") +
          num(f6251, "form-6251.0.line.2q_mining_costs") +
          num(f6251, "form-6251.0.line.2r_research_experimental_costs") +
          num(f6251, "form-6251.0.line.2s_pre_1987_installment_sales") +
          num(f6251, "form-6251.0.line.2t_intangible_drilling_costs");
        const line3 = num(f6251, "form-6251.0.line.3_other_adjustments");
        const effAmti = num(f6251, "form-6251.0.line.4_alternative_minimum_taxable_income");
        const ftc = num(f6251, "form-6251.0.line.8_amt_foreign_tax_credit");
        const regTax = num(f6251, "form-6251.0.line.10_regular_tax_less_credits");
        const line5 = num(f6251, "form-6251.0.line.5_exemption");
        const line6 = num(f6251, "form-6251.0.line.6_amti_less_exemption");
        const line7 = num(f6251, "form-6251.0.line.7_tax_on_line_6");
        const line9 = num(f6251, "form-6251.0.line.9_tentative_minimum_tax");
        const line11 = num(f6251, "form-6251.0.line.11_amt");

        const p3L13 = part3Triggered ? num(f6251, "form-6251.1.line.13_qualified_dividends_gain_amount") : 0;
        const p3L14 = part3Triggered ? num(f6251, "form-6251.1.line.14_schedule_d_line_19") : 0;
        const p3L15 = part3Triggered ? num(f6251, "form-6251.1.line.15_adjusted_net_capital_gain") : 0;
        const p3L20 = part3Triggered ? num(f6251, "form-6251.1.line.20_regular_tax_taxable_income") : 0;
        const p3L27 = part3Triggered ? num(f6251, "form-6251.1.line.27_regular_tax_taxable_income") : 0;

        const policy = D.IrsChecker.__default.DefaultAmtPolicy();
        const facts = D.IRC__055__AMT.Facts.create_Facts(
          status,
          bn(f1040L11b),
          bn(f1040L14),
          bn(sch1AL37),
          bn(line2a),
          bn(line2b),
          bn(line2c),
          bn(line2d),
          bn(line2e),
          bn(line2f),
          bn(line2g),
          bn(line2h),
          bn(line2i),
          bn(line2j),
          bn(line2k),
          bn(line2l),
          bn(line2mTo2t),
          bn(line3),
          false,
          bn(0),
          bn(ftc),
          bn(regTax),
          part3Triggered,
          bn(p3L13),
          bn(p3L14),
          bn(p3L15),
          bn(p3L20),
          bn(p3L27),
        );
        runCheck("IRC_055_AMT", scenario.name, () =>
          D.IRC__055__AMT.__default.Check__IRC__055__Form6251(
            facts,
            policy,
            bn(line1a),
            bn(line1b),
            bn(effAmti),
            bn(line5),
            bn(line6),
            bn(line7),
            bn(line9),
            bn(line11),
          ),
        );
      }
    }

    // -----------------------------------------------------------------------
    // 10. IRC § 62/219/221 Adjustments (Schedule 1 lines 11, 20, 21)
    // -----------------------------------------------------------------------
    if (sch1) {
      const ed11 = num(sch1, "schedule-1.1.line.11");
      const ira20 = num(sch1, "schedule-1.1.line.20");
      const sl21 = num(sch1, "schedule-1.1.line.21");
      const rawEdTp = factNum(scenario, "adjustments.educator_expenses.taxpayer") ?? 0;
      const rawEdSp = factNum(scenario, "adjustments.educator_expenses.spouse") ?? 0;
      const rawSlFacts = scenario.facts
        .filter((x: any) => x.key.endsWith(".student_loan_interest"))
        .reduce((acc: number, x: any) => acc + Math.round(Number(x.value?.box1 ?? x.value ?? 0)), 0);
      const rawSl = rawSlFacts || (factNum(scenario, "adjustments.student_loan_interest") ?? 0);
      if ((ed11 > 0 || rawEdTp > 0 || rawEdSp > 0 || sl21 > 0 || rawSl > 0) && ira20 === 0) {
        const agi1040 = num(f1040, "form-1040.line.11a");
        const slMagi = agi1040 + sl21 + excl911 + excl931 + excl933;
        const tpEdDed = Math.min(rawEdTp > 0 ? rawEdTp : ed11, 300);
        const spEdDed = isMfj ? Math.min(rawEdSp, 300) : 0;
        const facts = D.IRC__062__Adjustments.Facts.create_Facts(
          status,
          rawLivedApartAllYear ?? bool(sch1, "schedule-1.1.line.20_mfs_lived_apart"),
          rawEdTp > 0 || ed11 > 0,
          bn(rawEdTp > 0 ? rawEdTp : ed11),
          isMfj && rawEdSp > 0,
          bn(rawEdSp),
          false,
          false,
          bn(0),
          bn(0),
          bn(0),
          bn(0),
          bn(0),
          false,
          false,
          bn(0),
          bn(0),
          bn(0),
          bn(0),
          factBool(scenario, "student_loan.claimed_as_dependent") ?? bool(f1040, "form-1040.line.12a_you_as_dependent"),
          bn(rawSl > 0 ? rawSl : sl21),
          bn(slMagi),
        );
        const snap = D.IRC__062__Adjustments.ReturnSnapshot.create_ReturnSnapshot(
          bn(tpEdDed),
          bn(spEdDed),
          bn(ed11),
          bn(0),
          bn(0),
          bn(0),
          bn(sl21),
          bn(ed11 + sl21),
        );
        runCheck("IRC_062_Adjustments", scenario.name, () =>
          D.IRC__062__Adjustments.__default.Check__IRC__062__Adjustments(facts, snap),
        );
      }
    }

    // -----------------------------------------------------------------------
    // 11. IRC § 63 Standard Deduction (Form 1040 line 12e when not itemizing)
    // -----------------------------------------------------------------------
    if (f1040 && hasField(f1040, "form-1040.line.12e")) {
      const schAFiled = forms.get("schedule-a")?.mustFile?.value === true;
      const line12e = num(f1040, "form-1040.line.12e");
      const schA17 = num(schA, "schedule-a.0.line.17_total_itemized_deductions");
      const itemizing = schAFiled && schA17 === line12e && schA17 > 0;
      const youDep = bool(f1040, "form-1040.line.12a_you_as_dependent");
      const spDep = bool(f1040, "form-1040.line.12a_spouse_as_dependent");
      const possessionProration =
        forms.get("form-4563")?.mustFile?.value === true || excl933 > 0;
      const disasterStdDed = str(schA, "schedule-a.0.line.16_other_itemized_deductions_description").includes(
        "Standard Deduction Claimed With Qualified Disaster Loss",
      );
      if (!itemizing && !youDep && !spDep && !possessionProration && !disasterStdDed) {
        const spItemizes = rawSpouseItemizes ?? bool(f1040, "form-1040.line.12b_spouse_itemizes_separate");
        const dualAlien = bool(f1040, "form-1040.line.12b_dual_status_alien");
        const tp65 = rawTp65 ?? bool(f1040, "form-1040.line.12d_you_born_before_jan2_1961");
        const tpBlind = rawTpBlind ?? bool(f1040, "form-1040.line.12d_you_blind");
        const sp65 = rawSp65 ?? bool(f1040, "form-1040.line.12d_spouse_born_before_jan2_1961");
        const spBlind = rawSpBlind ?? bool(f1040, "form-1040.line.12d_spouse_blind");
        const facts = D.IRC__063__StandardDeduction.Facts.create_Facts(
          status,
          youDep,
          spDep,
          bn(num(f1040, "form-1040.line.1z")),
          spItemizes,
          dualAlien,
          false,
          false,
          false,
          tp65,
          tpBlind,
          sp65,
          spBlind,
          isMfj,
        );
        const disq = (isMfs && spItemizes) || dualAlien;
        const basic = disq
          ? 0
          : isMfj || statusStr === "qualifying_surviving_spouse"
            ? 31500
            : statusStr === "head_of_household"
              ? 23625
              : 15750;
        const addl = disq ? 0 : Math.max(0, line12e - basic);
        const snap = D.IRC__063__StandardDeduction.ReturnSnapshot.create_ReturnSnapshot(
          bn(basic),
          bn(addl),
          disq,
          bn(line12e),
        );
        runCheck("IRC_063_StandardDeduction", scenario.name, () =>
          D.IRC__063__StandardDeduction.__default.Check__IRC__063(facts, snap),
        );
      } else {
        stats.IRC_063_StandardDeduction.skipped += 1;
      }
    }

    // -----------------------------------------------------------------------
    // 12. IRC § 86 Social Security Benefits (Form 1040 lines 6a, 6b)
    //     Uses `Check_IRC_086_Taxable` — ZERO Clause_86_* calls!
    // -----------------------------------------------------------------------
    if (f1040 && num(f1040, "form-1040.line.6a") > 0 && !bool(f1040, "form-1040.line.6c_lump_sum_election")) {
      const rawSsFacts = scenario.facts.filter((x: any) => x.key.endsWith(".social_security"));
      const rawGrossSS = rawSsFacts.reduce(
        (acc: number, x: any) => acc + Math.round(Number(x.value?.box5 ?? 0)),
        0,
      );
      const grossSS = rawSsFacts.length > 0 ? rawGrossSS : num(f1040, "form-1040.line.6a");
      const taxSS = num(f1040, "form-1040.line.6b");
      const mfsLivedApart = rawLivedApartAllYear ?? bool(f1040, "form-1040.line.6d_mfs_lived_apart");
      const agi1040 = num(f1040, "form-1040.line.11a");
      const agiNoSS = agi1040 - taxSS;
      const taxExemptInt = num(f1040, "form-1040.line.2a");
      const slDed = num(sch1, "schedule-1.1.line.21");
      const addBack = slDed + excl911 + excl931 + excl933;

      const facts = D.IRC__086__SocialSecurity.Facts.create_Facts(
        status,
        isMfs ? !mfsLivedApart : false,
        bn(grossSS),
        bn(0),
        bn(0),
        bn(agiNoSS),
        bn(addBack),
        bn(taxExemptInt),
      );
      runCheck("IRC_086_SocialSecurity", scenario.name, () =>
        D.IRC__086__SocialSecurity.__default.Check__IRC__086__Taxable(facts, bn(taxSS)),
      );
    }

    // -----------------------------------------------------------------------
    // 13. IRC § 1401 Self-Employment Tax (Schedule SE)
    // -----------------------------------------------------------------------
    if (schSE && forms.get("schedule-se")?.mustFile?.value === true) {
      const line3 = num(schSE, "schedule-se.0.line.3");
      const church = num(schSE, "schedule-se.0.line.5a");
      const optMethod = num(schSE, "schedule-se.0.line.4b");
      if (church === 0 && optMethod === 0 && hasField(schSE, "schedule-se.0.line.12")) {
        const line8d = hasField(schSE, "schedule-se.0.line.8d")
          ? num(schSE, "schedule-se.0.line.8d")
          : num(schSE, "schedule-se.0.line.8a");
        const line6 = num(schSE, "schedule-se.0.line.6");
        const line9 = num(schSE, "schedule-se.0.line.9");
        const line10 = num(schSE, "schedule-se.0.line.10");
        const line11 = num(schSE, "schedule-se.0.line.11");
        const line12 = num(schSE, "schedule-se.0.line.12");
        const line13 = num(schSE, "schedule-se.0.line.13");
        const oasdiBase = line6 >= 400 ? Math.min(line6, line9) : 0;

        const facts = D.IRC__1401__SelfEmployment.Facts.create_Facts(bn(line3), bn(line8d));
        const snap = D.IRC__1401__SelfEmployment.ReturnSnapshot.create_ReturnSnapshot(
          bn(line6),
          bn(line9),
          bn(oasdiBase),
          bn(line10),
          bn(line11),
          bn(line12),
          bn(line13),
        );
        runCheck("IRC_1401_SelfEmployment", scenario.name, () =>
          D.IRC__1401__SelfEmployment.__default.Check__IRC__1401(facts, snap),
        );
      } else {
        stats.IRC_1401_SelfEmployment.skipped += 1;
      }
    }

    // -----------------------------------------------------------------------
    // 14. IRC § 1411 Net Investment Income Tax (Form 8960)
    // -----------------------------------------------------------------------
    if (f8960 && forms.get("form-8960")?.mustFile?.value === true) {
      const line8 = num(f8960, "form-8960.0.line.8");
      const line11 = num(f8960, "form-8960.0.line.11");
      const line12 = num(f8960, "form-8960.0.line.12");
      const line13 = num(f8960, "form-8960.0.line.13");
      const line14 = num(f8960, "form-8960.0.line.14");
      const line15 = num(f8960, "form-8960.0.line.15");
      const line16 = num(f8960, "form-8960.0.line.16");
      const line17 = num(f8960, "form-8960.0.line.17");
      const agi1040 = num(f1040, "form-1040.line.11b", line13);
      const sec911Diff = Math.max(0, line13 - agi1040);

      const item = D.IRC__1411__NIIT.NiiItem.create_NiiItem(
        D.IRC__1411__NIIT.NiiItemKind.create_InterestDividendsAnnuitiesRoyaltiesRents(),
        bn(line8),
        false,
        false,
        false,
      );
      const facts = D.IRC__1411__NIIT.Facts.create_Facts(
        status,
        false,
        false,
        false,
        bn(agi1040),
        bn(sec911Diff),
        bn(0),
        toSeq([item]),
        bn(line11),
      );
      const snap = D.IRC__1411__NIIT.ReturnSnapshot.create_ReturnSnapshot(
        bn(line8),
        bn(line11),
        bn(line12),
        bn(line13),
        bn(line14),
        bn(line15),
        bn(line16),
        bn(line17),
        true,
      );
      runCheck("IRC_1411_NIIT", scenario.name, () =>
        D.IRC__1411__NIIT.__default.Check__IRC__1411(facts, snap),
      );
    }

    // -----------------------------------------------------------------------
    // 15. IRC § 164 SALT Cap (Schedule A lines 5a-5e)
    //     Uses 2-field ReturnSnapshot(saltPaid5d, saltDeduction5e) — ZERO Clause_164_* calls!
    // -----------------------------------------------------------------------
    const schADisasterStdDed = str(schA, "schedule-a.0.line.16_other_itemized_deductions_description").includes(
      "Standard Deduction Claimed With Qualified Disaster Loss",
    );
    if (schA && forms.get("schedule-a")?.mustFile?.value === true && !schADisasterStdDed) {
      const agi = hasField(schA, "schedule-a.0.line.2_agi_from_1040")
        ? num(schA, "schedule-a.0.line.2_agi_from_1040")
        : num(f1040, "form-1040.line.11b");
      const l5a = num(schA, "schedule-a.0.line.5a_state_local_income_or_sales_tax");
      const l5b = factNum(scenario, "state_local_tax.real_estate") ?? num(schA, "schedule-a.0.line.5b_real_estate_taxes");
      const l5c = factNum(scenario, "state_local_tax.personal_property") ?? num(schA, "schedule-a.0.line.5c_personal_property_taxes");
      const l5d = num(schA, "schedule-a.0.line.5d_total_state_local_taxes");
      const l5e = num(schA, "schedule-a.0.line.5e_salt_cap");
      const policy = D.IrsChecker.__default.DefaultSaltPolicy();

      const facts = D.IRC__164__SaltCap.Facts.create_Facts(
        status,
        bn(agi),
        bn(excl911),
        bn(excl931),
        bn(excl933),
        bn(l5a),
        bn(l5b),
        bn(l5c),
      );
      const snap = D.IRC__164__SaltCap.ReturnSnapshot.create_ReturnSnapshot(
        bn(l5d),
        bn(l5e),
      );
      runCheck("IRC_164_SaltCap", scenario.name, () =>
        D.IRC__164__SaltCap.__default.Check__IRC__164(facts, snap, policy),
      );

      // ---------------------------------------------------------------------
      // 16. IRC §§ 213 & 170 Medical & Cash Charity (Schedule A lines 1-4, 11-14)
      //     Uses 3-field ReturnSnapshot(medFloor3, medDed4, charDed14) — ZERO Clause_* calls!
      // ---------------------------------------------------------------------
      const med1 = factNum(scenario, "medical.expenses_total") ?? num(schA, "schedule-a.0.line.1_medical_dental_expenses");
      const med3 = num(schA, "schedule-a.0.line.3_agi_multiplied");
      const med4 = num(schA, "schedule-a.0.line.4_net_medical_dental");
      const rawDirectCash = factNum(scenario, "charitable.cash");
      const k1SCorpCharity =
        num(f7203, "form-7203.1.line.42_charitable_contributions_col_c") +
        num(f7203, "form-7203.1.line.42_charitable_contributions_col_d");
      const cash11 =
        rawDirectCash !== undefined
          ? rawDirectCash + k1SCorpCharity
          : num(schA, "schedule-a.0.line.11_gifts_cash_check");
      const nonCash12 = num(schA, "schedule-a.0.line.12_gifts_other_than_cash");
      const carry13 = num(schA, "schedule-a.0.line.13_gifts_carryover");
      const total14 = num(schA, "schedule-a.0.line.14_total_gifts");

      if (nonCash12 === 0 && carry13 === 0) {
        const f213 = D.IRC__213__170__MedicalCharity.Facts.create_Facts(bn(agi), bn(med1), bn(cash11));
        const r213 = D.IRC__213__170__MedicalCharity.ReturnSnapshot.create_ReturnSnapshot(
          bn(med3),
          bn(med4),
          bn(total14),
        );
        runCheck("IRC_213_170_MedicalCharity", scenario.name, () =>
          D.IRC__213__170__MedicalCharity.__default.Check__IRC__213__170(f213, r213),
        );
      } else {
        stats.IRC_213_170_MedicalCharity.skipped += 1;
      }
    } else if (schA && forms.get("schedule-a")?.mustFile?.value === true && schADisasterStdDed) {
      stats.IRC_164_SaltCap.skipped += 1;
      stats.IRC_213_170_MedicalCharity.skipped += 1;
    }

    // -----------------------------------------------------------------------
    // 17. IRC § 199A QBI Deduction (Form 8995 & single-business Form 8995-A)
    // -----------------------------------------------------------------------
    if (f8995 && forms.get("form-8995")?.mustFile?.value === true) {
      const negMag = (v: number) => -Math.abs(v);
      const facts = D.IRC__199A__QBI.Facts.create_Facts(
        status,
        bn(num(f8995, "form-8995.0.line.11")),
        bn(num(f8995, "form-8995.0.line.12")),
        false,
        bn(num(f8995, "form-8995.0.line.2")),
        bn(negMag(num(f8995, "form-8995.0.line.3"))),
        bn(0),
        bn(0),
        bn(num(f8995, "form-8995.0.line.6")),
        bn(negMag(num(f8995, "form-8995.0.line.7"))),
      );
      const snap = D.IRC__199A__QBI.ReturnSnapshot.create_ReturnSnapshot(
        true,
        bn(num(f8995, "form-8995.0.line.5")),
        bn(num(f8995, "form-8995.0.line.9")),
        bn(num(f8995, "form-8995.0.line.10")),
        bn(num(f8995, "form-8995.0.line.14")),
        bn(num(f8995, "form-8995.0.line.15")),
        bn(negMag(num(f8995, "form-8995.0.line.16"))),
        bn(negMag(num(f8995, "form-8995.0.line.17"))),
      );
      runCheck("IRC_199A_QBI", scenario.name, () =>
        D.IRC__199A__QBI.__default.Check__IRC__199A(facts, snap),
      );
    } else if (f8995A && forms.get("form-8995-a")?.mustFile?.value === true) {
      const hasBizB = str(f8995A, "form-8995-a.0.part1.business_b_name") !== "";
      const hasBizC = str(f8995A, "form-8995-a.0.part1.business_c_name") !== "";
      const patronRed = num(f8995A, "form-8995-a.0.line.14_a");
      const dpad = num(f8995A, "form-8995-a.1.line.38");
      const schCFiled = forms.get("form-8995-a-schedule-c")?.mustFile?.value === true;
      const isSstb = bool(f8995A, "form-8995-a.0.part1.business_a_specified_service");
      if (!hasBizB && !hasBizC && patronRed === 0 && dpad === 0 && !schCFiled && !isSstb) {
        const negMag = (v: number) => -Math.abs(v);
        const facts = D.IRC__199A__QBI.Facts.create_Facts(
          status,
          bn(num(f8995A, "form-8995-a.1.line.33")),
          bn(num(f8995A, "form-8995-a.1.line.34")),
          false,
          bn(num(f8995A, "form-8995-a.0.line.2_a")),
          bn(0),
          bn(num(f8995A, "form-8995-a.0.line.4_a")),
          bn(num(f8995A, "form-8995-a.0.line.7_a")),
          bn(num(f8995A, "form-8995-a.1.line.28")),
          bn(negMag(num(f8995A, "form-8995-a.1.line.29"))),
        );
        const snap = D.IRC__199A__QBI.ReturnSnapshot.create_ReturnSnapshot(
          false,
          bn(num(f8995A, "form-8995-a.0.line.16")),
          bn(num(f8995A, "form-8995-a.1.line.31")),
          bn(num(f8995A, "form-8995-a.1.line.32")),
          bn(num(f8995A, "form-8995-a.1.line.36")),
          bn(num(f8995A, "form-8995-a.1.line.37")),
          bn(0),
          bn(negMag(num(f8995A, "form-8995-a.1.line.40"))),
        );
        runCheck("IRC_199A_QBI", scenario.name, () =>
          D.IRC__199A__QBI.__default.Check__IRC__199A(facts, snap),
        );
      } else {
        stats.IRC_199A_QBI.skipped += 1;
      }
    }

    // -----------------------------------------------------------------------
    // 18. IRC § 3101 Additional Medicare Tax (Form 8959)
    // -----------------------------------------------------------------------
    if (f8959 && forms.get("form-8959")?.mustFile?.value === true) {
      const l1 = num(f8959, "form-8959.0.line.1_medicare_wages_tips");
      const l2 = num(f8959, "form-8959.0.line.2_unreported_tips");
      const l3 = num(f8959, "form-8959.0.line.3_wages_form_8919");
      const l4 = num(f8959, "form-8959.0.line.4_total_medicare_wages");
      const l5 = num(f8959, "form-8959.0.line.5_filing_status_threshold_wages");
      const l6 = num(f8959, "form-8959.0.line.6_excess_medicare_wages");
      const l7 = num(f8959, "form-8959.0.line.7_additional_medicare_tax_wages");
      const l8 = num(f8959, "form-8959.0.line.8_self_employment_income");
      const l11 = num(f8959, "form-8959.0.line.11_threshold_reduced_by_wages");
      const l12 = num(f8959, "form-8959.0.line.12_excess_se_income");
      const l13 = num(f8959, "form-8959.0.line.13_additional_medicare_tax_se");
      const l14 = num(f8959, "form-8959.0.line.14_rrta_compensation_tips");
      const l16 = num(f8959, "form-8959.0.line.16_excess_rrta_compensation");
      const l17 = num(f8959, "form-8959.0.line.17_additional_medicare_tax_rrta");
      const l18 = num(f8959, "form-8959.0.line.18_total_additional_medicare_tax");
      const l19 = num(f8959, "form-8959.0.line.19_medicare_tax_withheld");
      const l21 = num(f8959, "form-8959.0.line.21_regular_medicare_tax_on_wages");
      const l22 = num(f8959, "form-8959.0.line.22_additional_medicare_tax_withholding_wages");
      const l23 = num(f8959, "form-8959.0.line.23_additional_medicare_tax_withholding_rrta");
      const l24 = num(f8959, "form-8959.0.line.24_total_additional_medicare_tax_withholding");

      const facts = D.IRC__3101__AdditionalMedicare.Facts.create_Facts(
        status,
        bn(l1),
        bn(l2),
        bn(l3),
        bn(l8),
        bn(l14),
        bn(l19),
        bn(l23),
      );
      const expL11 = hasField(f8959, "form-8959.0.line.11_threshold_reduced_by_wages")
        ? l11
        : Math.max(0, (isMfj ? 250000 : isMfs ? 125000 : 200000) - l4);
      const expL5 = hasField(f8959, "form-8959.0.line.5_filing_status_threshold_wages")
        ? l5
        : isMfj
          ? 250000
          : isMfs
            ? 125000
            : 200000;
      const snap = D.IRC__3101__AdditionalMedicare.ReturnSnapshot.create_ReturnSnapshot(
        bn(l4),
        bn(expL5),
        bn(l6),
        bn(l7),
        bn(Math.max(0, l8)),
        bn(expL11),
        bn(l12),
        bn(l13),
        bn(l16),
        bn(l17),
        bn(l18),
        bn(l21),
        bn(l22),
        bn(l24),
      );
      runCheck("IRC_3101_AdditionalMedicare", scenario.name, () =>
        D.IRC__3101__AdditionalMedicare.__default.Check__IRC__3101(facts, snap),
      );
    }

    // -----------------------------------------------------------------------
    // 19. OBBBA Schedule 1-A (Tips, Overtime, Car Loan Interest, Senior)
    // -----------------------------------------------------------------------
    if (sch1A && forms.get("schedule-1-a")?.mustFile?.value === true) {
      const magi = num(sch1A, "schedule-1-a.0.line.3_modified_agi");
      const tips = num(sch1A, "schedule-1-a.0.line.6_total_qualified_tips");
      const ot = num(sch1A, "schedule-1-a.0.line.14c_total_qualified_overtime");
      const car = num(sch1A, "schedule-1-a.1.line.23_total_car_loan_interest");
      const tp65 = rawTp65 ?? bool(f1040, "form-1040.line.12d_you_born_before_jan2_1961");
      const sp65 = rawSp65 ?? bool(f1040, "form-1040.line.12d_spouse_born_before_jan2_1961");

      const facts = D.IRC__OBBBA__Schedule1A.Facts.create_Facts(
        bn(2025),
        status,
        bn(magi),
        bn(tips),
        true,
        bn(ot),
        true,
        bn(car),
        car > 0,
        car > 0,
        false,
        car > 0,
        car > 0,
        tp65,
        !rawSsnIsItin,
        sp65,
        true,
      );
      const snap = D.IRC__OBBBA__Schedule1A.ReturnSnapshot.create_ReturnSnapshot(
        bn(num(sch1A, "schedule-1-a.0.line.13_qualified_tips_deduction")),
        bn(num(sch1A, "schedule-1-a.0.line.21_qualified_overtime_deduction")),
        bn(num(sch1A, "schedule-1-a.1.line.30_car_loan_interest_deduction")),
        bn(num(sch1A, "schedule-1-a.1.line.37_enhanced_senior_deduction")),
        bn(num(sch1A, "schedule-1-a.1.line.38_total_additional_deductions")),
      );
      runCheck("IRC_OBBBA_Schedule1A", scenario.name, () =>
        D.IRC__OBBBA__Schedule1A.__default.Check__IRC__OBBBA__Schedule1A(facts, snap),
      );
    }
  }

  const engineMs = Math.round(performance.now() - engineT0);

  // -------------------------------------------------------------------------
  // 5. 19 Injected-Bug Negative Tests (1 per statute; ZERO self-copied fields)
  // -------------------------------------------------------------------------
  const S = D.TaxCore.FilingStatus.create_Single();
  const M = D.TaxCore.FilingStatus.create_MFJ();
  const MFS = D.TaxCore.FilingStatus.create_MFS();

  const negativeTests: Array<{ id: string; desc: string; run: () => any }> = [
    {
      id: "IRC_001j_RateSchedule",
      desc: "Wrong bracket math ($1 off on Single $100k)",
      run: () =>
        D.IRC__001j__RateSchedule.__default.Check__IRC__001j(
          D.IRC__001j__RateSchedule.Facts.create_Facts(S, bn(100000)),
          bn(16915),
        ),
    },
    {
      id: "IRC_001h_CapitalGains",
      desc: "Taxed 0%-bracket LTCG at 15%",
      run: () => {
        const f = D.IRC__001h__CapitalGains.Facts.create_Facts(S, bn(40000), bn(0), bn(10000), bn(3362), bn(4562));
        return D.IRC__001h__CapitalGains.__default.Check__IRC__001h__FinalTax(f, bn(4862));
      },
    },
    {
      id: "IRC_021_DependentCare",
      desc: "MFS without §21(e)(4) exception claims $600 credit",
      run: () =>
        D.IRC__021__DependentCare.__default.Check__IRC__021(
          D.IRC__021__DependentCare.Facts.create_Facts(MFS, bn(1), bn(3000), bn(0), bn(50000), bn(50000), bn(50000), false, true, bn(5000)),
          D.IRC__021__DependentCare.ReturnSnapshot.create_ReturnSnapshot(bn(3000), bn(3000), bn(50000), bn(3000), bn(20), bn(600), bn(600)),
        ),
    },
    {
      id: "IRC_024_ChildTaxCredit",
      desc: "Forgot $50/thousand phaseout above $400k MFJ",
      run: () =>
        D.IRC__024__ChildTaxCredit.__default.Check__IRC__024(
          D.IRC__024__ChildTaxCredit.Facts.create_Facts(M, bn(405000), bn(0), bn(0), bn(0), bn(1), bn(0), bn(50000), bn(405000), bn(0), bn(0), false, false, true, true, true, false, false),
          D.IRC__024__ChildTaxCredit.ReturnSnapshot.create_ReturnSnapshot(bn(405000), bn(2200), bn(0), bn(2200), bn(400000), bn(0), bn(2200), bn(2200), bn(0)),
        ),
    },
    {
      id: "IRC_025A_Education",
      desc: "Allowed AOTC on MFS return (§25A(g)(6) violation)",
      run: () => {
        const st = D.IRC__025A__Education.StudentFacts.create_StudentFacts(bn(4000), bn(0), bn(0), bn(0), true, false, false, true, true, true, true);
        return D.IRC__025A__Education.__default.Check__IRC__025A(
          D.IRC__025A__Education.Facts.create_Facts(MFS, bn(50000), bn(0), bn(0), bn(0), false, false, true, false, false, bn(5000), bn(0), toSeq([st])),
          D.IRC__025A__Education.ReturnSnapshot.create_ReturnSnapshot(bn(50000), bn(2500), bn(2500), bn(1000), bn(1500), bn(0), bn(0), bn(0), bn(1500), bn(2500)),
        );
      },
    },
    {
      id: "IRC_025B_SaversCredit",
      desc: "Full-time student claimed $1,000 Saver's Credit (§25B(c)(2)(B))",
      run: () => {
        const ind = D.IRC__025B__SaversCredit.IndividualFacts.create_IndividualFacts(bn(22), true, false, bn(2000), bn(0), bn(0));
        const empty = D.IRC__025B__SaversCredit.IndividualFacts.create_IndividualFacts(bn(0), false, false, bn(0), bn(0), bn(0));
        return D.IRC__025B__SaversCredit.__default.Check__IRC__025B(
          D.IRC__025B__SaversCredit.Facts.create_Facts(S, bn(20000), bn(0), ind, empty, bn(2000), bn(0)),
          D.IRC__025B__SaversCredit.ReturnSnapshot.create_ReturnSnapshot(bn(20000), bn(2000), bn(0), bn(2000), bn(0), bn(2000), bn(50), bn(1000), bn(2000), bn(1000)),
        );
      },
    },
    {
      id: "IRC_032_EarnedIncome",
      desc: "Claimed EIC despite investment income > $11,950 (§32(i))",
      run: () =>
        D.IRC__032__EarnedIncome.__default.Check__IRC__032(
          D.IRC__032__EarnedIncome.Facts.create_Facts(S, bn(1), bn(15000), bn(27000), bn(12000), bn(30), bn(0), false, false, true, false, false, true, false, true, false),
          bn(3745),
        ),
    },
    {
      id: "IRC_036B_PremiumTaxCredit",
      desc: "Uncapped repayment for lawfully present 250% FPL taxpayer",
      run: () => {
        const pol = D.IrsChecker.__default.DefaultPtcPolicy();
        const f = D.IRC__036B__PremiumTaxCredit.Facts.create_Facts(S, false, false, bn(1), D.IRC__036B__PremiumTaxCredit.PovertyRegion.create_Contiguous48(), bn(38000), bn(0), bn(12), bn(6000), bn(6000), bn(5500), true, false, false, false);
        const badSnap = D.IRC__036B__PremiumTaxCredit.ReturnSnapshot.create_ReturnSnapshot(
          bn(38000), bn(15060), bn(252), bn(407), bn(1547), bn(129),
          bn(4453), bn(0), bn(1047), true, bn(975), bn(1047),
        );
        return D.IRC__036B__PremiumTaxCredit.__default.Check__IRC__036B(f, pol, badSnap);
      },
    },
    {
      id: "IRC_055_AMT",
      desc: "Used 50% post-2025 phaseout instead of 25% TY2025 phaseout",
      run: () => {
        const f = D.IRC__055__AMT.Facts.create_Facts(
          S,
          bn(715750), bn(15750), bn(0),
          bn(0), bn(0), bn(0), bn(0), bn(0), bn(0), bn(0), bn(0), bn(0), bn(0), bn(0), bn(0), bn(0), bn(0),
          false, bn(0),
          bn(0), bn(150000),
          false, bn(0), bn(0), bn(0), bn(0), bn(0),
        );
        const p25 = D.IrsChecker.__default.DefaultAmtPolicy();
        const wrongSnap = D.IRC__055__AMT.ReturnSnapshot.create_ReturnSnapshot(
          bn(15750), bn(700000),
          bn(700000), bn(88100), bn(36825), bn(51275), bn(648725), bn(176861), bn(176861), bn(26861),
        );
        return D.IRC__055__AMT.__default.Check__IRC__055(f, p25, wrongSnap);
      },
    },
    {
      id: "IRC_062_Adjustments",
      desc: "Deducted $500 single educator expenses over $300 cap (§62(a)(2)(D))",
      run: () =>
        D.IRC__062__Adjustments.__default.Check__IRC__062__Adjustments(
          D.IRC__062__Adjustments.Facts.create_Facts(S, false, true, bn(500), false, bn(0), false, false, bn(0), bn(0), bn(0), bn(0), bn(0), false, false, bn(0), bn(0), bn(0), bn(0), false, bn(0), bn(0)),
          D.IRC__062__Adjustments.ReturnSnapshot.create_ReturnSnapshot(bn(500), bn(0), bn(500), bn(0), bn(0), bn(0), bn(0), bn(500)),
        ),
    },
    {
      id: "IRC_063_StandardDeduction",
      desc: "Allowed standard deduction when MFS spouse itemizes (§63(c)(6)(A))",
      run: () =>
        D.IRC__063__StandardDeduction.__default.Check__IRC__063(
          D.IRC__063__StandardDeduction.Facts.create_Facts(MFS, false, false, bn(50000), true, false, false, false, false, false, false, false, false, false),
          D.IRC__063__StandardDeduction.ReturnSnapshot.create_ReturnSnapshot(bn(15750), bn(0), false, bn(15750)),
        ),
    },
    {
      id: "IRC_086_SocialSecurity",
      desc: "Applied $25k base instead of $0 for MFS living with spouse (§86(c)(1)(C))",
      run: () => {
        const f = D.IRC__086__SocialSecurity.Facts.create_Facts(MFS, true, bn(20000), bn(0), bn(0), bn(10000), bn(0), bn(0));
        return D.IRC__086__SocialSecurity.__default.Check__IRC__086__Taxable(f, bn(0));
      },
    },
    {
      id: "IRC_1401_SelfEmployment",
      desc: "Ignored $176,100 OASDI wage base cap on SE tax",
      run: () =>
        D.IRC__1401__SelfEmployment.__default.Check__IRC__1401(
          D.IRC__1401__SelfEmployment.Facts.create_Facts(bn(100000), bn(176100)),
          D.IRC__1401__SelfEmployment.ReturnSnapshot.create_ReturnSnapshot(bn(92350), bn(0), bn(92350), bn(11451), bn(2678), bn(14129), bn(7065)),
        ),
    },
    {
      id: "IRC_1411_NIIT",
      desc: "8960-F1: Dropped passive rental from NII base",
      run: () => {
        const rent = D.IRC__1411__NIIT.NiiItem.create_NiiItem(D.IRC__1411__NIIT.NiiItemKind.create_InterestDividendsAnnuitiesRoyaltiesRents(), bn(40000), false, true, false);
        return D.IRC__1411__NIIT.__default.Check__IRC__1411(
          D.IRC__1411__NIIT.Facts.create_Facts(M, false, false, false, bn(300000), bn(0), bn(0), toSeq([rent]), bn(0)),
          D.IRC__1411__NIIT.ReturnSnapshot.create_ReturnSnapshot(bn(0), bn(0), bn(0), bn(300000), bn(250000), bn(50000), bn(0), bn(0), false),
        );
      },
    },
    {
      id: "IRC_164_SaltCap",
      desc: "Used old $10,000 TCJA SALT cap instead of 2025 OBBBA $40,000 cap",
      run: () =>
        D.IRC__164__SaltCap.__default.Check__IRC__164(
          D.IRC__164__SaltCap.Facts.create_Facts(M, bn(300000), bn(0), bn(0), bn(0), bn(25000), bn(15000), bn(0)),
          D.IRC__164__SaltCap.ReturnSnapshot.create_ReturnSnapshot(bn(40000), bn(10000)),
          D.IrsChecker.__default.DefaultSaltPolicy(),
        ),
    },
    {
      id: "IRC_199A_QBI",
      desc: "Allowed full 20% QBI on SSTB above phase-in range",
      run: () =>
        D.IRC__199A__QBI.__default.Check__IRC__199A(
          D.IRC__199A__QBI.Facts.create_Facts(S, bn(300000), bn(0), true, bn(200000), bn(0), bn(100000), bn(0), bn(0), bn(0)),
          D.IRC__199A__QBI.ReturnSnapshot.create_ReturnSnapshot(false, bn(40000), bn(0), bn(40000), bn(60000), bn(40000), bn(0), bn(0)),
        ),
    },
    {
      id: "IRC_213_170_MedicalCharity",
      desc: "Allowed $5,000 cash charity with negative AGI (-$10k)",
      run: () =>
        D.IRC__213__170__MedicalCharity.__default.Check__IRC__213__170(
          D.IRC__213__170__MedicalCharity.Facts.create_Facts(bn(-10000), bn(0), bn(5000)),
          D.IRC__213__170__MedicalCharity.ReturnSnapshot.create_ReturnSnapshot(bn(0), bn(0), bn(5000)),
        ),
    },
    {
      id: "IRC_3101_AdditionalMedicare",
      desc: "Applied Single $200k threshold to MFS ($125k threshold)",
      run: () =>
        D.IRC__3101__AdditionalMedicare.__default.Check__IRC__3101(
          D.IRC__3101__AdditionalMedicare.Facts.create_Facts(MFS, bn(180000), bn(0), bn(0), bn(0), bn(0), bn(2610), bn(0)),
          D.IRC__3101__AdditionalMedicare.ReturnSnapshot.create_ReturnSnapshot(bn(180000), bn(200000), bn(0), bn(0), bn(0), bn(20000), bn(0), bn(0), bn(0), bn(0), bn(0), bn(2610), bn(0), bn(0)),
        ),
    },
    {
      id: "IRC_OBBBA_Schedule1A",
      desc: "Allowed $25,000 Tips deduction on MFS return",
      run: () =>
        D.IRC__OBBBA__Schedule1A.__default.Check__IRC__OBBBA__Schedule1A(
          D.IRC__OBBBA__Schedule1A.Facts.create_Facts(bn(2025), MFS, bn(80000), bn(25000), true, bn(0), false, bn(0), false, false, false, false, false, false, true, false, false),
          D.IRC__OBBBA__Schedule1A.ReturnSnapshot.create_ReturnSnapshot(bn(25000), bn(0), bn(0), bn(0), bn(25000)),
        ),
    },
  ];

  for (const t of negativeTests) {
    const vs = parseViolations(t.run());
    tracker.recordNeg(vs.length > 0, `${t.id}: ${t.desc}`);
  }

  // -------------------------------------------------------------------------
  // 6. Print Report & Fail-Closed Exit
  // -------------------------------------------------------------------------
  let totalChecked = 0;
  let totalPassed = 0;
  let totalFailed = 0;
  let totalDafnyUs = 0;

  console.log("=== 19-STATUTE LIVE SWEEP ACROSS TY2025 SCENARIOS ===");
  console.log(
    "Statute".padEnd(30) +
      "Checked".padStart(9) +
      "Passed".padStart(9) +
      "Viol.".padStart(8) +
      "Skip".padStart(7) +
      "Dafny ms".padStart(10),
  );
  console.log("-".repeat(73));
  for (const id of STATUTE_IDS) {
    const s = stats[id];
    totalChecked += s.checked;
    totalPassed += s.passed;
    totalFailed += s.failed;
    totalDafnyUs += s.dafnyUs;
    console.log(
      id.padEnd(30) +
        String(s.checked).padStart(9) +
        String(s.passed).padStart(9) +
        String(s.failed).padStart(8) +
        String(s.skipped).padStart(7) +
        (s.dafnyUs / 1000).toFixed(2).padStart(10),
    );
  }
  console.log("-".repeat(73));
  console.log(
    "TOTAL".padEnd(30) +
      String(totalChecked).padStart(9) +
      String(totalPassed).padStart(9) +
      String(totalFailed).padStart(8) +
      "".padStart(7) +
      (totalDafnyUs / 1000).toFixed(2).padStart(10),
  );
  console.log(
    `\nEvaluated ${evaluatedCount} TY2025 scenarios in ${engineMs} ms (Dafny JS checker total: ${(totalDafnyUs / 1000).toFixed(2)} ms, avg ${(totalDafnyUs / Math.max(1, totalChecked)).toFixed(1)} µs/check).`,
  );

  tracker.finish("IRS-Core-19");
}

runSweep().catch((err) => {
  console.error(err);
  process.exit(1);
});
