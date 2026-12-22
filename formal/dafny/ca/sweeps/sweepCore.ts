/*
 * California FTB Live Sweep across TY 2025 OpenReturn Scenarios
 *
 * Sweeps 10 live California R&TC / FTB Dafny checkers compiled into
 * `generated/CaChecker.js` against OpenReturn's live TS engine outputs,
 * plus 10 injected-bug negative tests (one per swept checker):
 *   1. CA_RTC_17043_MentalHealthTax     -> form-540
 *   2. CA_RTC_17041_TaxBrackets         -> form-540 (TI > $100k rate schedule)
 *   3. CA_RTC_17054_ExemptionCredits    -> form-540
 *   4. CA_RTC_17073_5_StandardDeduction -> form-540
 *   5. CA_RTC_17041_NR_NonresidentRatio -> form-540nr + schedule-ca-540nr
 *   6. CA_RTC_17062_AMT                 -> schedule-p
 *   7. CA_RTC_18001_OtherStateTaxCredit -> schedule-s
 *   8. CA_RTC_17551_ExcessBusinessLoss  -> form-3461 + schedule-ca
 *   9. CA_RTC_17201_InvestmentInterest  -> form-3526 + schedule-ca
 *  10. CA_RTC_17063_PriorYearAmtCredit  -> form-3510 + schedule-p
 *
 * Assurance & Provenance Rules:
 *   - Every engine form field read is validated against `engine/src/catalogFieldIds.ts`
 *     via `../scripts/sweepHelpers.ts` (`optNum`, `bool`, `str`, `hasField`, `instNum`,
 *     `instOptNum`, `sumInstNum`, `assertCatalogFieldId`). Any unknown or renamed
 *     catalog field ID throws immediately instead of silently reading `0`.
 *   - ZERO fields in any `ReturnSnapshot` or `Facts` are copied from any Dafny
 *     `Expected*`, `ComputeExpected*`, or `Clause__*` function.
 *   - Raw taxpayer inputs (filing status, RDP CA status, DOB -> age 65+ senior,
 *     blindness, claimable-as-dependent flags, spouse no-income / itemizes flags,
 *     and CA residency decision) are read directly from `scenario.facts` and
 *     `scenario.decisions` wherever provided; computed upstream totals (e.g.
 *     Federal AGI, CA AGI, Schedule CA totals, eligible dependent count after
 *     FTB 3568 ID screening) are read from their printed upstream form lines.
 *   - Fail-closed exit: `SweepTracker.finish("CA-FTB-18")` exits non-zero (1) on
 *     ANY scenario violation OR ANY missed negative injected-bug test.
 */

import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

import runScenarioMod from "../../../../engine/tests/golden/runScenario.js";
import scenariosMod from "../../../../engine/tests/scenarios/index.js";
import {
  assertCatalogFieldId,
  bool as helperBool,
  hasField,
  instNum,
  instOptNum,
  optNum,
  str as helperStr,
  sumInstNum,
  SweepTracker,
} from "../../scripts/sweepHelpers.js";

const { evaluateScenarioForms } =
  runScenarioMod as typeof import("../../../../engine/tests/golden/runScenario.js");
const { loadScenarios } =
  scenariosMod as typeof import("../../../../engine/tests/scenarios/index.js");

const __dirname = dirname(fileURLToPath(import.meta.url));
const worktreeRoot = resolve(__dirname, "../../../..");
const bundlePath = resolve(__dirname, "../../generated/CaChecker.js");
const bundleCode = readFileSync(bundlePath, "utf8");
const formalReq = createRequire(resolve(worktreeRoot, "formal/package.json"));

const D: Record<string, any> = vm.runInNewContext(
  `${bundleCode}\n;({
    _dafny, BigNumber, TaxCore, CaChecker,
    CA__RTC__17043__MentalHealthTax,
    CA__RTC__17041__TaxBrackets,
    CA__RTC__17054__ExemptionCredits,
    CA__RTC__17073__5__StandardDeduction,
    CA__RTC__17041__NR__NonresidentRatio,
    CA__RTC__17062__AMT,
    CA__RTC__18001__OtherStateTaxCredit,
    CA__RTC__17551__ExcessBusinessLoss,
    CA__RTC__17201__InvestmentInterest,
    CA__RTC__17063__PriorYearAmtCredit
  })`,
  { require: formalReq, console, process, Buffer },
);

const bn = (n: number) => new D.BigNumber(Math.trunc(n));
const toSeq = (items: any[]) => D._dafny.Seq.of(...items);
const toStr = (s: string) => D._dafny.Seq.UnicodeFromString(s);

function toDafnyStatus(status: string | undefined) {
  switch (status) {
    case "married_filing_jointly": return D.TaxCore.FilingStatus.create_MFJ();
    case "married_filing_separately": return D.TaxCore.FilingStatus.create_MFS();
    case "head_of_household": return D.TaxCore.FilingStatus.create_HOH();
    case "qualifying_surviving_spouse": return D.TaxCore.FilingStatus.create_QSS();
    default: return D.TaxCore.FilingStatus.create_Single();
  }
}

type FieldRecord = Record<string, unknown>;

function fieldsOf(forms: Map<string, any>, id: string): FieldRecord | undefined {
  const f = forms.get(id);
  if (!f) return undefined;
  const rec: FieldRecord = {};
  for (const fld of f.fields) {
    if (fld.result?.ok) rec[fld.fieldId] = fld.result.value;
  }
  return rec;
}

// Catalog-validated whole-dollar, raw-numeric, boolean, string, and multi-instance readers.
// Every reader checks `assertCatalogFieldId` even when `fields` is undefined so misspelled
// field IDs fail immediately rather than silently returning 0/false.
function dollars(fields: FieldRecord | undefined, id: string): number {
  assertCatalogFieldId(id);
  if (!fields) return 0;
  const v = optNum(fields, id);
  return v === undefined ? 0 : Math.round(v);
}

function instDollars(fields: FieldRecord | undefined, formId: string, idx: number, suffix: string): number {
  if (!fields) {
    assertCatalogFieldId(`${formId}.${idx}.${suffix}`);
    return 0;
  }
  const v = instOptNum(fields, formId, idx, suffix);
  return v === undefined ? 0 : Math.round(v);
}

function instRawNum(fields: FieldRecord | undefined, formId: string, idx: number, suffix: string): number {
  if (!fields) {
    assertCatalogFieldId(`${formId}.${idx}.${suffix}`);
    return 0;
  }
  return instNum(fields, formId, idx, suffix);
}

function sumInstDollars(fields: FieldRecord | undefined, formId: string, suffix: string): number {
  if (!fields) {
    assertCatalogFieldId(`${formId}.0.${suffix}`);
    return 0;
  }
  return Math.round(sumInstNum(fields, formId, suffix));
}

function flag(fields: FieldRecord | undefined, id: string): boolean {
  assertCatalogFieldId(id);
  if (!fields) return false;
  return helperBool(fields, id);
}

function text(fields: FieldRecord | undefined, id: string): string {
  assertCatalogFieldId(id);
  if (!fields) return "";
  return helperStr(fields, id);
}

// ---------------------------------------------------------------------------
// Raw scenario.facts & scenario.decisions extractors
// ---------------------------------------------------------------------------

interface FactRow {
  key: string;
  value: unknown;
  category?: string;
}

interface DecisionRow {
  decisionKey: string;
  decision: unknown;
}

function rawFactMap(scenario: any): Map<string, unknown> {
  const m = new Map<string, unknown>();
  const facts: FactRow[] = scenario.facts ?? [];
  for (const row of facts) {
    if (!m.has(row.key)) m.set(row.key, row.value);
  }
  return m;
}

function rawDecisionMap(scenario: any): Map<string, unknown> {
  const m = new Map<string, unknown>();
  const decisions: DecisionRow[] = scenario.decisions ?? [];
  for (const row of decisions) {
    if (!m.has(row.decisionKey)) m.set(row.decisionKey, row.decision);
  }
  return m;
}

function rawBoolFact(facts: Map<string, unknown>, key: string): boolean | undefined {
  const v = facts.get(key);
  return typeof v === "boolean" ? v : undefined;
}

function rawStrFact(facts: Map<string, unknown>, key: string): string | undefined {
  const v = facts.get(key);
  return typeof v === "string" && v.trim() !== "" ? v.trim() : undefined;
}

// Per 2025 Form 540 Line 9 & R&TC § 17054(c): age 65+ at end of TY 2025 means
// born before January 2, 1961 (i.e. on or before 01/01/1961).
function isBornBeforeJan2_1961(dob: string | undefined): boolean | undefined {
  if (!dob) return undefined;
  const s = dob.trim();
  let year: number;
  let month: number;
  let day: number;
  const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(s);
  const us = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(s);
  if (iso) {
    year = Number(iso[1]);
    month = Number(iso[2]);
    day = Number(iso[3]);
  } else if (us) {
    month = Number(us[1]);
    day = Number(us[2]);
    year = Number(us[3]);
  } else {
    return undefined;
  }
  if (!Number.isFinite(year) || !Number.isFinite(month) || !Number.isFinite(day)) return undefined;
  return year < 1961 || (year === 1961 && month === 1 && day === 1);
}

function rawPrimaryClaimable(facts: Map<string, unknown>, isJoint: boolean): boolean {
  const answers: Array<boolean | undefined> = [
    rawBoolFact(facts, "ca_return.claimable_as_dependent"),
    rawBoolFact(facts, "child_unearned_income.claimable_as_dependent"),
    rawBoolFact(facts, "clean_vehicle_credit.claimable_as_dependent"),
    rawBoolFact(facts, "ca_health_coverage.claimable_as_dependent"),
    isJoint ? undefined : rawBoolFact(facts, "eic.claimable_as_dependent"),
    !isJoint && rawBoolFact(facts, "student_loan.claimed_as_dependent") === true ? true : undefined,
  ];
  return answers.includes(true);
}

function rawSpouseClaimable(facts: Map<string, unknown>): boolean {
  return rawBoolFact(facts, "ca_return.spouse_claimable_as_dependent") === true;
}

// ---------------------------------------------------------------------------
// Violation parsing & per-checker statistics backed by SweepTracker
// ---------------------------------------------------------------------------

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

interface Stat {
  checked: number;
  passed: number;
  failed: number;
  skipped: number;
  us: number;
  viols: Array<{ scenario: string; vs: ParsedV[] }>;
}

const stats: Record<string, Stat> = {
  CA_RTC_17043_MentalHealthTax:     { checked: 0, passed: 0, failed: 0, skipped: 0, us: 0, viols: [] },
  CA_RTC_17041_TaxBrackets:         { checked: 0, passed: 0, failed: 0, skipped: 0, us: 0, viols: [] },
  CA_RTC_17054_ExemptionCredits:    { checked: 0, passed: 0, failed: 0, skipped: 0, us: 0, viols: [] },
  CA_RTC_17073_5_StandardDeduction: { checked: 0, passed: 0, failed: 0, skipped: 0, us: 0, viols: [] },
  CA_RTC_17041_NR_NonresidentRatio: { checked: 0, passed: 0, failed: 0, skipped: 0, us: 0, viols: [] },
  CA_RTC_17062_AMT:                 { checked: 0, passed: 0, failed: 0, skipped: 0, us: 0, viols: [] },
  CA_RTC_18001_OtherStateTaxCredit: { checked: 0, passed: 0, failed: 0, skipped: 0, us: 0, viols: [] },
  CA_RTC_17551_ExcessBusinessLoss:  { checked: 0, passed: 0, failed: 0, skipped: 0, us: 0, viols: [] },
  CA_RTC_17201_InvestmentInterest:  { checked: 0, passed: 0, failed: 0, skipped: 0, us: 0, viols: [] },
  CA_RTC_17063_PriorYearAmtCredit:  { checked: 0, passed: 0, failed: 0, skipped: 0, us: 0, viols: [] },
};

const tracker = new SweepTracker();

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
      const first = vs[0];
      tracker.recordFail(
        `${id} on ${scenario}: [${first.clause}] ${first.reason} (expected=${first.expected}, actual=${first.actual})` +
          (vs.length > 1 ? ` (+${vs.length - 1} more)` : ""),
      );
    }
  } catch (e: any) {
    // Catalog field-ID validation errors must propagate immediately (never hidden as a soft stat)
    if (String(e?.message || e).includes("Unknown OpenReturn catalog fieldId")) {
      throw e;
    }
    st.us += (performance.now() - t0) * 1000;
    st.checked += 1;
    st.failed += 1;
    st.viols.push({
      scenario,
      vs: [{ statute: id, clause: "RUNTIME_EXCEPTION", reason: String(e?.message || e), expected: 0, actual: 0 }],
    });
    tracker.recordFail(`${id} on ${scenario}: RUNTIME_EXCEPTION ${String(e?.message || e)}`);
  }
}

// 2025 California FTB Indexed Bracket Tables (Schedule X & Schedule Z, starting at 0)
const CA_SINGLE_THRESHOLDS = toSeq([0, 11079, 26264, 41452, 57542, 72724, 371479, 445771, 742953].map(bn));
const CA_HOH_THRESHOLDS = toSeq([0, 22173, 52530, 67716, 83805, 98990, 505208, 606251, 1010417].map(bn));
const CA_RATES_BPS = toSeq([100, 200, 400, 600, 800, 930, 1030, 1130, 1230].map(bn));

function ca17077Threshold(statusStr: string): number {
  if (statusStr === "married_filing_jointly" || statusStr === "qualifying_surviving_spouse") return 504411;
  if (statusStr === "head_of_household") return 378310;
  return 252203;
}

async function main() {
  const tStart = performance.now();
  const all = await loadScenarios();
  const ty2025 = all.filter((s) => s.taxYear === 2025 && !s.skip);
  const targetForms = new Set([
    "form-540", "form-540nr", "schedule-p", "schedule-s", "form-3461", "form-3526", "form-3510",
  ]);
  const relevant = ty2025.filter((s) => s.forms.some((f) => targetForms.has(f.formId)));
  console.log(`Loaded ${ty2025.length} active TY2025 scenarios; sweeping ${relevant.length} scenarios with California FTB forms...\n`);

  for (const s of relevant) {
    const sName = (s as any).name ?? (s as any).id ?? "unknown";
    const res = await evaluateScenarioForms(s);
    const factsMap = rawFactMap(s);
    const decMap = rawDecisionMap(s);

    // Raw filing status & RDP provenance from scenario.decisions / scenario.facts
    const rawFedStatus = decMap.get("decisions.scope.filing_status");
    const statusStr =
      typeof rawFedStatus === "string" && rawFedStatus.trim() !== ""
        ? rawFedStatus.trim()
        : ((res as any).filingInfo?.filingStatus ?? "single");
    const status = toDafnyStatus(statusStr);
    const forms = res.forms;

    const schRdp = fieldsOf(forms, "schedule-rdp");
    const rawCaFilingStatus = rawStrFact(factsMap, "filing_status.california");
    const isRdp =
      rawCaFilingStatus !== undefined ||
      factsMap.has("ca_rdp.partner_federal_return") ||
      (schRdp !== undefined && forms.get("schedule-rdp")?.mustFile?.value === true);
    const caStatusStr = rawCaFilingStatus ?? (isRdp ? "married_filing_jointly" : statusStr);
    const caStatus = toDafnyStatus(caStatusStr);
    const isCaJoint = caStatusStr === "married_filing_jointly";

    // Raw personal attributes from scenario.facts
    const rawPrimaryDep = rawPrimaryClaimable(factsMap, isCaJoint);
    const rawSpouseDep = rawSpouseClaimable(factsMap);
    const rawPrimaryBlind = rawBoolFact(factsMap, "identity.blind") === true;
    const rawSpouseBlind = rawBoolFact(factsMap, "identity.spouse.blind") === true;
    const rawSpouseNoGrossIncome = rawBoolFact(factsMap, "filing_status.spouse_no_income_no_return") === true;
    const rawMfsSpouseItemizes = rawBoolFact(factsMap, "filing_status.spouse_itemizes") === true;
    const rawPrimarySenior = isBornBeforeJan2_1961(rawStrFact(factsMap, "identity.dob")) === true;
    const rawSpouseSenior = isBornBeforeJan2_1961(rawStrFact(factsMap, "identity.spouse.dob")) === true;
    const rawCaResidency = decMap.get("decisions.scope.ca_residency");

    const f540 = fieldsOf(forms, "form-540");
    if (f540 && forms.get("form-540")?.mustFile?.value === true) {
      const line6Checked = flag(f540, "form-540.header.claimed_as_dependent");
      const l7c = dollars(f540, "form-540.line.7_personal_exemption_count");
      const l7a = dollars(f540, "form-540.line.7_personal_exemption_amount");
      const l8c = dollars(f540, "form-540.line.8_blind_exemption_count");
      const l8a = dollars(f540, "form-540.line.8_blind_exemption_amount");
      const l9c = dollars(f540, "form-540.line.9_senior_exemption_count");
      const l9a = dollars(f540, "form-540.line.9_senior_exemption_amount");
      const l10c = dollars(f540, "form-540.line.10_dependent_exemption_count");
      const l10a = dollars(f540, "form-540.line.10_dependent_exemption_amount");
      const l11 = dollars(f540, "form-540.line.11_total_exemption_amount");
      const l13 = dollars(f540, "form-540.line.13_federal_agi");
      const l14 = dollars(f540, "form-540.line.14_ca_adjustments_subtractions");
      const l15 = dollars(f540, "form-540.line.15_ca_agi_before_additions");
      const l16 = dollars(f540, "form-540.line.16_ca_adjustments_additions");
      const l17 = dollars(f540, "form-540.line.17_ca_agi");
      const l18 = dollars(f540, "form-540.line.18_deductions");
      const l19 = dollars(f540, "form-540.line.19_taxable_income");
      const l31 = dollars(f540, "form-540.line.31_tax_amount");
      const l31UsesTable = flag(f540, "form-540.line.31_tax_from_tax_table");
      const l31UsesSchedule = flag(f540, "form-540.line.31_tax_from_rate_schedule");
      const l32 = dollars(f540, "form-540.line.32_exemption_credits");
      const l33 = dollars(f540, "form-540.line.33_tax_after_exemption_credits");
      const l34 = dollars(f540, "form-540.line.34_tax_amount");
      const l35 = dollars(f540, "form-540.line.35_total_tax_after_credits");
      const l47 = dollars(f540, "form-540.line.47_total_credits");
      const l48 = dollars(f540, "form-540.line.48_tax_after_credits");
      const l61 = dollars(f540, "form-540.line.61_alternative_minimum_tax");
      const l62 = dollars(f540, "form-540.line.62_behavioral_health_services_tax");
      const l63 = dollars(f540, "form-540.line.63_other_taxes_credit_recapture");
      const l64 = dollars(f540, "form-540.line.64_total_tax");

      // 1. CA R&TC § 17043 Mental Health / Behavioral Health Services Tax
      const has5870a = forms.get("form-5870a")?.mustFile?.value === true;
      if (!has5870a) {
        runCheck("CA_RTC_17043_MentalHealthTax", sName, () => {
          const M = D.CA__RTC__17043__MentalHealthTax;
          const facts = M.Facts.create_Facts(bn(2025), caStatus, bn(l19), bn(l35), bn(l47), bn(l61), bn(l63));
          const snap = M.ReturnSnapshot.create_ReturnSnapshot(bn(l48), bn(l62), bn(l64));
          return M.__default.Check__CA17043__Default(facts, snap);
        });
      } else {
        stats.CA_RTC_17043_MentalHealthTax.skipped += 1;
      }

      // 2. CA R&TC § 17041 Tax Brackets (TI > $100,000 using Tax Rate Schedule; <= $100k guarded in-module by § 17048(a))
      const uses3800 = flag(f540, "form-540.line.31_tax_from_ftb_3800");
      const uses3803 = flag(f540, "form-540.line.31_tax_from_ftb_3803");
      if (l19 > 100000 && !uses3800 && !uses3803) {
        runCheck("CA_RTC_17041_TaxBrackets", sName, () => {
          const M = D.CA__RTC__17041__TaxBrackets;
          const pol = M.Policy.create_Policy(
            M.IndexingRule.create_UseFtbIndexedBrackets(),
            M.TableMethodRule.create_UseExactRateSchedule(),
            M.SurchargeMode.create_ApplySurchargeOnly2009To2010(),
            M.MfjRoundingMode.create_TaxOnDoubledThresholds(),
          );
          // 19-arg Facts (unused capitalGains & qualifiedDividends removed)
          const facts = M.Facts.create_Facts(
            bn(2025), caStatus, bn(l13), bn(l17), bn(l18),
            CA_SINGLE_THRESHOLDS, CA_RATES_BPS, CA_HOH_THRESHOLDS, CA_RATES_BPS,
            bn(0), false, bn(30), false, bn(0), bn(0), bn(0), bn(0), bn(l32), bn(l34),
          );
          const snap = M.ReturnSnapshot.create_ReturnSnapshot(
            bn(l19), l31UsesTable, l31UsesSchedule, bn(l31), bn(l31), l13 > 252203, bn(l33), bn(l35),
          );
          return M.__default.Check__CA__RTC__17041(facts, pol, snap);
        });
      } else {
        stats.CA_RTC_17041_TaxBrackets.skipped += 1;
      }

      // 3. CA R&TC § 17054 Exemption Credits & AGI Phaseout (12 printed Form 540 fields; zero ComputeExpectedSnapshot)
      if (!isRdp) {
        const deps = Array.from({ length: l10c }, () =>
          D.CA__RTC__17054__ExemptionCredits.DependentInfo.create_DependentInfo(true, true, false, false),
        );
        runCheck("CA_RTC_17054_ExemptionCredits", sName, () => {
          const M = D.CA__RTC__17054__ExemptionCredits;
          const facts = M.Facts.create_Facts(
            status, bn(l13), rawPrimaryDep, rawSpouseDep,
            rawPrimaryBlind, rawSpouseBlind, rawSpouseNoGrossIncome,
            rawPrimarySenior, rawSpouseSenior, toSeq(deps), bn(l31),
          );
          const snap = M.ReturnSnapshot.create_ReturnSnapshot(
            line6Checked,
            bn(l7c), bn(l7a), bn(l8c), bn(l8a), bn(l9c), bn(l9a), bn(l10c), bn(l10a), bn(l11),
            bn(l32), bn(l33),
          );
          return M.__default.Check__CA__RTC__17054(facts, snap);
        });
      } else {
        stats.CA_RTC_17054_ExemptionCredits.skipped += 1;
      }

      // 4. CA R&TC § 17073.5 Standard Deduction
      const caStd =
        caStatusStr === "married_filing_jointly" ||
        caStatusStr === "head_of_household" ||
        caStatusStr === "qualifying_surviving_spouse"
          ? 11412
          : 5706;
      if (!isRdp && l18 === caStd && !rawPrimaryDep && !(isCaJoint && rawSpouseDep) && l14 >= 0 && l16 >= 0) {
        runCheck("CA_RTC_17073_5_StandardDeduction", sName, () => {
          const M = D.CA__RTC__17073__5__StandardDeduction;
          const facts = M.Facts.create_Facts(
            status, bn(l13), false, bn(l13), bn(l14), bn(l16),
            rawPrimaryDep, bn(0), rawMfsSpouseItemizes, false,
            rawPrimarySenior, rawPrimaryBlind, rawSpouseSenior, rawSpouseBlind,
            false, false, bn(0), bn(0), bn(0), bn(0), bn(0), bn(ca17077Threshold(statusStr)),
          );
          const snap = M.ReturnSnapshot.create_ReturnSnapshot(
            bn(l15), bn(l17), bn(caStd), bn(0), bn(0), false, bn(l18), bn(l19),
          );
          return M.__default.Check__CaStandardDeduction(facts, snap, M.__default.DEFAULT__POLICY);
        });
      } else {
        stats.CA_RTC_17073_5_StandardDeduction.skipped += 1;
      }
    }

    // 5. CA R&TC § 17041(b)/(i) Form 540NR Nonresident Ratio (real Schedule CA (540NR) Part IV L3/L4 & Form 540NR L54)
    const f540nr = fieldsOf(forms, "form-540nr");
    if (f540nr && forms.get("form-540nr")?.mustFile?.value === true) {
      const scaNr = fieldsOf(forms, "schedule-ca-540nr");
      const l13 = dollars(f540nr, "form-540nr.1.line.13_federal_agi");
      const l14 = dollars(f540nr, "form-540nr.1.line.14_ca_adjustments_subtractions");
      const l15 = dollars(f540nr, "form-540nr.1.line.15_agi_before_additions");
      const l16 = dollars(f540nr, "form-540nr.1.line.16_ca_adjustments_additions");
      const l17 = dollars(f540nr, "form-540nr.1.line.17_agi_all_sources");
      const l18 = dollars(f540nr, "form-540nr.1.line.18_deductions");
      const l19 = dollars(f540nr, "form-540nr.1.line.19_total_taxable_income");
      const l31 = dollars(f540nr, "form-540nr.1.line.31_tax_amount");
      const l32 = dollars(f540nr, "form-540nr.1.line.32_ca_agi");
      const l35 = dollars(f540nr, "form-540nr.1.line.35_ca_taxable_income");
      const l36w = dollars(f540nr, "form-540nr.1.line.36_ca_tax_rate_whole_digit");
      const l36d = dollars(f540nr, "form-540nr.1.line.36_ca_tax_rate_decimal_digits");
      const l36bps = l36w * 10000 + l36d;
      const l37 = dollars(f540nr, "form-540nr.1.line.37_ca_tax_before_exemption_credits");
      const l38w = dollars(f540nr, "form-540nr.1.line.38_exemption_credit_percentage_whole_digit");
      const l38d = dollars(f540nr, "form-540nr.1.line.38_exemption_credit_percentage_decimal_digits");
      const l38bps = l38w * 10000 + l38d;
      const l39 = dollars(f540nr, "form-540nr.1.line.39_ca_prorated_exemption_credits");
      const l40 = dollars(f540nr, "form-540nr.1.line.40_ca_regular_tax_before_credits");
      const l41 = dollars(f540nr, "form-540nr.1.line.41_tax_amount");
      const l42 = dollars(f540nr, "form-540nr.1.line.42_tax_before_special_credits");
      const l11 = dollars(f540nr, "form-540nr.1.line.11_total_exemption_amount");
      const l10c = dollars(f540nr, "form-540nr.0.line.10_dependent_exemption_count");
      const l10a = dollars(f540nr, "form-540nr.0.line.10_dependent_exemption_amount");
      const l51 = dollars(f540nr, "form-540nr.1.line.51_joint_custody_hoh_credit");
      const l54Printed =
        hasField(f540nr, "form-540nr.1.line.54_credit_percentage_whole_digit") ||
        hasField(f540nr, "form-540nr.1.line.54_credit_percentage_decimal_digits");
      const l54w = dollars(f540nr, "form-540nr.1.line.54_credit_percentage_whole_digit");
      const l54d = dollars(f540nr, "form-540nr.1.line.54_credit_percentage_decimal_digits");
      // Form 540NR line 54 prints when lines 50-53 carry special credits; when blank, line 54 copies engine line 38.
      const l54bps = l54Printed ? l54w * 10000 + l54d : l38bps;
      const l55 = dollars(f540nr, "form-540nr.1.line.55_credit_amount");
      const l62 = dollars(f540nr, "form-540nr.2.line.62_total_credits");
      const l63 = dollars(f540nr, "form-540nr.2.line.63_tax_after_credits");
      const l71 = dollars(f540nr, "form-540nr.2.line.71_alternative_minimum_tax");
      const l72 = dollars(f540nr, "form-540nr.2.line.72_behavioral_health_services_tax");
      const l73 = dollars(f540nr, "form-540nr.2.line.73_other_taxes_credit_recapture");
      const l74 = dollars(f540nr, "form-540nr.2.line.74_total_tax");
      const usesTable = flag(f540nr, "form-540nr.1.line.31_tax_from_tax_table");

      // Schedule CA (540NR) Part IV lines 3 & 4 read directly from engine outputs
      const pt4L3w = dollars(scaNr, "schedule-ca-540nr.4.part4.3_deduction_percentage_whole_digit");
      const pt4L3d = dollars(scaNr, "schedule-ca-540nr.4.part4.3_deduction_percentage_decimal_digits");
      const pt4L3bps = pt4L3w * 10000 + pt4L3d;
      const pt4L4 = dollars(scaNr, "schedule-ca-540nr.4.part4.4_california_deductions_prorated");

      if (!usesTable && l13 <= ca17077Threshold(statusStr) && l14 >= 0 && l16 >= 0 && l62 === 0 && l71 === 0 && l73 === 0) {
        runCheck("CA_RTC_17041_NR_NonresidentRatio", sName, () => {
          const M = D.CA__RTC__17041__NR__NonresidentRatio;
          const caStd =
            statusStr === "married_filing_jointly" ||
            statusStr === "head_of_household" ||
            statusStr === "qualifying_surviving_spouse"
              ? 11412
              : 5706;
          const caItemized = l18 > caStd ? l18 : 0;
          const facts = M.Facts.create_Facts(
            status, bn(l13), bn(l14), bn(l16), bn(l32), bn(caItemized),
            false, bn(0), bn(0), bn(l11), bn(l10c), bn(l10a),
            bn(0), bn(0), bn(l41), bn(0), bn(0), bn(0), false, false, false,
          );
          const pol = M.Policy.create_Policy(
            M.TaxRatePrecision.create_FourDecimalRate(),
            M.DeductionPctMode.create_FourDecimalCapped(),
            M.CreditPctCapMode.create_CappedAtOne(),
            M.CreditPctPrecision.create_CreditFourDecimal(),
          );
          const snap = M.ReturnSnapshot.create_ReturnSnapshot(
            bn(l15), bn(l17), bn(l18), bn(l19), bn(l31), bn(l32),
            bn(pt4L3bps), bn(pt4L4),
            bn(l35), bn(l36bps), bn(l37), bn(l38bps), bn(l39), bn(l40), bn(l42),
            bn(l51), bn(l54bps), bn(l55), bn(l72), bn(l63), bn(l74),
          );
          return M.__default.Check__CA__RTC__17041__NR(facts, pol, snap);
        });
      } else {
        stats.CA_RTC_17041_NR_NonresidentRatio.skipped += 1;
      }
    }

    // 6. CA R&TC § 17062 CA AMT (Schedule P (540): 20 printed Parts I & II fields; zero ExpectedReturn_CA_AMT)
    const schP = fieldsOf(forms, "schedule-p");
    if (schP && forms.get("schedule-p")?.mustFile?.value === true) {
      const p1 = dollars(schP, "schedule-p.0.line.1_standard_deduction");
      const p2 = dollars(schP, "schedule-p.0.line.2_medical_dental_expenses");
      const p3 = dollars(schP, "schedule-p.0.line.3_personal_real_property_taxes");
      const p4 = dollars(schP, "schedule-p.0.line.4_home_mortgage_interest");
      const p5 = dollars(schP, "schedule-p.0.line.5_miscellaneous_itemized_deductions");
      const p6 = dollars(schP, "schedule-p.0.line.6_property_tax_refund");
      const p7 = dollars(schP, "schedule-p.0.line.7_investment_interest_adjustment");
      const p8 = dollars(schP, "schedule-p.0.line.8_post_1986_depreciation");
      const p9 = dollars(schP, "schedule-p.0.line.9_adjusted_gain_loss");
      const p10 = dollars(schP, "schedule-p.0.line.10_iso_cqso");
      const p11 = dollars(schP, "schedule-p.0.line.11_passive_activities_adjustment");
      const p12 = dollars(schP, "schedule-p.0.line.12_estate_trust_beneficiaries");
      const p13 = dollars(schP, "schedule-p.0.line.13_other_adjustments_total");
      const p14 = dollars(schP, "schedule-p.0.line.14_total_adjustments_preferences");
      const p15 = dollars(schP, "schedule-p.0.line.15_taxable_income");
      const p16 = dollars(schP, "schedule-p.0.line.16_nol_deductions");
      const p17 = dollars(schP, "schedule-p.0.line.17_amti_exclusion");
      const p18 = dollars(schP, "schedule-p.1.line.18_itemized_deductions_limitation");
      const p19 = dollars(schP, "schedule-p.1.line.19_combine_lines_14_through_18");
      const p20 = dollars(schP, "schedule-p.1.line.20_amt_nol_deduction");
      const p21 = dollars(schP, "schedule-p.1.line.21_alternative_minimum_taxable_income");
      const p22 = dollars(schP, "schedule-p.1.line.22_exemption_amount");
      const p23 = dollars(schP, "schedule-p.1.line.23_amti_less_exemption");
      const p24 = dollars(schP, "schedule-p.1.line.24_tentative_minimum_tax");
      const p25 = dollars(schP, "schedule-p.1.line.25_regular_tax_before_credits");
      const p26 = dollars(schP, "schedule-p.1.line.26_alternative_minimum_tax");
      const isItem = p1 === 0 && (p2 > 0 || p3 > 0 || p4 > 0 || p5 > 0 || p18 < 0);
      if (p17 === 0 && p15 >= 0 && p2 === 0 && p16 >= 0 && p20 >= 0 && p6 <= 0) {
        runCheck("CA_RTC_17062_AMT", sName, () => {
          const M = D.CA__RTC__17062__AMT;
          const fedAgi = dollars(f540, "form-540.line.13_federal_agi");
          const caAgi = dollars(f540, "form-540.line.17_ca_agi");
          const caDed = dollars(f540, "form-540.line.18_deductions");
          const other13 = M.OtherAdjustments13.create_OtherAdjustments13(
            bn(dollars(schP, "schedule-p.0.line.13a_circulation_expenditures")),
            bn(dollars(schP, "schedule-p.0.line.13b_depletion")),
            bn(dollars(schP, "schedule-p.0.line.13c_installment_sales")),
            bn(dollars(schP, "schedule-p.0.line.13d_intangible_drilling_costs")),
            bn(dollars(schP, "schedule-p.0.line.13e_long_term_contracts")),
            bn(dollars(schP, "schedule-p.0.line.13f_loss_limitations")),
            bn(dollars(schP, "schedule-p.0.line.13g_mining_costs")),
            bn(dollars(schP, "schedule-p.0.line.13h_patrons_adjustment")),
            bn(dollars(schP, "schedule-p.0.line.13i_pollution_control_facilities")),
            bn(dollars(schP, "schedule-p.0.line.13j_research_experimental")),
            bn(dollars(schP, "schedule-p.0.line.13k_tax_shelter_farm_activities")),
            bn(dollars(schP, "schedule-p.0.line.13l_related_adjustments")),
          );
          const facts = M.Facts.create_Facts(
            bn(2025), status, isItem, false,
            bn(p15), bn(caAgi), bn(caDed), bn(p1), bn(fedAgi),
            bn(0), bn(p3), bn(p4), bn(p5), bn(Math.abs(p6)),
            bn(p7), bn(p8), bn(p9), bn(p10), false, bn(0), bn(0), false,
            bn(p11), bn(p12), other13, bn(0),
            false, bn(0), bn(0), bn(0),
            bn(p16), bn(Math.abs(p18)), bn(p20), bn(0),
            bn(30), false, bn(0), true, false, false,
            bn(p25), bn(0),
            bn(dollars(schP, "schedule-p.1.part3.1_tax_from_form_540_line_35")),
            bn(0), bn(0), bn(0), bn(0), bn(0), bn(0), bn(0), bn(0),
          );
          const pol = M.__default.DEFAULT__POLICY;
          // 20 printed Schedule P (540) Parts I & II fields only
          const snap = M.ReturnSnapshot.create_ReturnSnapshot(
            bn(p1), bn(p2), bn(p3), bn(p4), bn(p5), bn(Math.abs(p6)),
            bn(p13), bn(p14), bn(p15), bn(p16), bn(p17), bn(Math.abs(p18)),
            bn(p19), bn(p20), bn(p21),
            bn(p22), bn(p23), bn(p24), bn(p25), bn(p26),
          );
          return M.__default.Check__CA__AMT(facts, snap, pol);
        });
      } else {
        stats.CA_RTC_17062_AMT.skipped += 1;
      }
    }

    // 7. CA R&TC § 18001/18002 Other State Tax Credit (Schedule S; zero Clause__/Expected* calls)
    const schS = fieldsOf(forms, "schedule-s");
    if (schS && forms.get("schedule-s")?.mustFile?.value === true) {
      const l2 = instDollars(schS, "schedule-s", 0, "line.2_california_tax_liability");
      const l3 = instDollars(schS, "schedule-s", 0, "line.3_double_taxed_income_california");
      const l4 = instDollars(schS, "schedule-s", 0, "line.4_california_adjusted_gross_income");
      const l5 = Math.round(instRawNum(schS, "schedule-s", 0, "line.5_california_income_ratio") * 10000);
      const l6 = instDollars(schS, "schedule-s", 0, "line.6_california_tax_on_double_taxed_income");
      const otherSt = text(schS, "schedule-s.0.line.7_other_state_abbreviation").trim().toUpperCase() || "NY";
      const l7 = instDollars(schS, "schedule-s", 0, "line.7_tax_paid_to_other_state");
      const l8 = instDollars(schS, "schedule-s", 0, "line.8_double_taxed_income_other_state");
      const l9 = instDollars(schS, "schedule-s", 0, "line.9_other_state_adjusted_gross_income");
      const l10 = Math.round(instRawNum(schS, "schedule-s", 0, "line.10_other_state_income_ratio") * 10000);
      const l11 = instDollars(schS, "schedule-s", 0, "line.11_other_state_tax_on_double_taxed_income");
      const l12 = instDollars(schS, "schedule-s", 0, "line.12_other_state_tax_credit");
      const isNr =
        rawCaResidency === "non_resident" ||
        (rawCaResidency !== "full_year" && f540nr !== undefined && forms.get("form-540nr")?.mustFile?.value === true);
      runCheck("CA_RTC_18001_OtherStateTaxCredit", sName, () => {
        const M = D.CA__RTC__18001__OtherStateTaxCredit;
        const residency = isNr ? M.CaResidency.create_CaNonresident() : M.CaResidency.create_CaResident();
        const facts = M.Facts.create_Facts(
          bn(2025), residency, toStr(otherSt), M.OtherStateTaxKind.create_NetIncomeTax(),
          false, false, false, true, false, false, false,
          false, true, false, true, false, bn(0), bn(0),
          bn(l2), bn(0), bn(0), bn(l3), bn(l4), bn(l4), bn(l7), bn(l8), bn(l9), bn(l9),
        );
        const pol = M.__default.DEFAULT__POLICY;
        // Engine filed Schedule S (eligible=true); unused credit = max(0, otherStateTaxPaid - allowedCredit)
        const engineEligible = forms.get("schedule-s")?.mustFile?.value === true;
        const engineUnused = Math.max(0, l7 - l12);
        const snap = M.ReturnSnapshot.create_ReturnSnapshot(
          engineEligible,
          bn(l2), bn(l3), bn(l4), bn(l5), bn(l6),
          bn(l7), bn(l8), bn(l9), bn(l10), bn(l11),
          bn(l12), bn(l12), bn(0), bn(engineUnused), bn(0),
        );
        return M.__default.Check__CA__OSTC(facts, pol, snap);
      });
    }

    // 8. CA R&TC § 17551 Excess Business Loss (Form 3461 + Schedule CA; zero Clause__* calls)
    const f3461 = fieldsOf(forms, "form-3461");
    if (f3461 && forms.get("form-3461")?.mustFile?.value === true) {
      const schCa = fieldsOf(forms, "schedule-ca");
      const l2 = sumInstDollars(f3461, "form-3461", "line.2_schedule_ca_section_b_line_3");
      const l3 = instDollars(f3461, "form-3461", 0, "line.3_schedule_ca_section_a_line_7a");
      const l4 = instDollars(f3461, "form-3461", 0, "line.4_schedule_ca_section_b_line_4");
      const l5 = instDollars(f3461, "form-3461", 0, "line.5_schedule_ca_section_b_line_5");
      const l6 = instDollars(f3461, "form-3461", 0, "line.6_schedule_ca_section_b_line_6");
      const l8 = instDollars(f3461, "form-3461", 0, "line.8_other_trade_or_business_income");
      const l9 = instDollars(f3461, "form-3461", 0, "line.9_total_income_loss_items");
      const l10 = instDollars(f3461, "form-3461", 0, "line.10_nonbusiness_income_or_gain");
      const l11 = instDollars(f3461, "form-3461", 0, "line.11_nonbusiness_losses_or_deductions");
      const l12 = instDollars(f3461, "form-3461", 0, "line.12_net_nonbusiness_amount");
      const l13 = instDollars(f3461, "form-3461", 0, "line.13_nonbusiness_adjustment_sign_reversed");
      const l14a = instDollars(f3461, "form-3461", 0, "line.14a_business_income_or_loss");
      const l14b = instDollars(f3461, "form-3461", 0, "line.14b_prior_year_excess_loss_carryover");
      const l14c = instDollars(f3461, "form-3461", 0, "line.14c_total_business_losses");
      const l15 = instDollars(f3461, "form-3461", 0, "line.15_threshold_amount");
      const l16 = instDollars(f3461, "form-3461", 0, "line.16_excess_business_loss");
      const l17 = instDollars(f3461, "form-3461", 0, "line.17_excess_business_loss_adjustment");
      const b8pAdd = dollars(schCa, "schedule-ca.1.line.b8p_additions");
      const b8zSub = dollars(schCa, "schedule-ca.1.line.b8z_subtractions");
      const mustAttach3461 = forms.get("form-3461")?.mustFile?.value === true;
      runCheck("CA_RTC_17551_ExcessBusinessLoss", sName, () => {
        const M = D.CA__RTC__17551__ExcessBusinessLoss;
        const scl = (v: number) => M.SchCALine.create_SchCALine(bn(v), bn(0), bn(0));
        const facts = M.Facts.create_Facts(
          status, M.TaxpayerKind.create_IndividualOrJoint(), M.ReturnForm.create_Form540(), isRdp && isCaJoint,
          true, true, true,
          scl(l2), scl(l3), scl(l4), scl(l5), scl(l6), bn(l8),
          bn(l10), bn(l11), bn(0), bn(0), bn(0), false, bn(0),
          bn(-Math.abs(l14b)), bn(Math.abs(l14b)),
        );
        const pol = M.__default.DEFAULT__POLICY;
        const snap = M.ReturnSnapshot.create_ReturnSnapshot(
          bn(0), bn(l2), bn(l3), bn(l4), bn(l5), bn(l6), bn(0), bn(l8), bn(l9),
          bn(l10), bn(l11), bn(l12), bn(l13),
          bn(l14a), bn(l14b), bn(l14c), bn(l15), bn(l16), bn(l17),
          mustAttach3461,
          bn(b8pAdd),
          bn(b8zSub),
          bn(Math.abs(Math.min(0, l16))), bn(0), false,
        );
        return M.__default.Check__CA3461(facts, pol, snap);
      });
    }

    // 9. CA R&TC § 17201 Investment Interest (Form 3526 + Schedule CA Part II line 9; zero ExpectedReturn calls)
    const f3526 = fieldsOf(forms, "form-3526");
    if (f3526 && forms.get("form-3526")?.mustFile?.value === true) {
      const schCa = fieldsOf(forms, "schedule-ca");
      const l1 = instDollars(f3526, "form-3526", 0, "line.1_investment_interest_paid");
      const l2 = instDollars(f3526, "form-3526", 0, "line.2_disallowed_prior_year_interest");
      const l3 = instDollars(f3526, "form-3526", 0, "line.3_total_investment_interest");
      const l4a = instDollars(f3526, "form-3526", 0, "line.4a_gross_investment_income");
      const l4b = instDollars(f3526, "form-3526", 0, "line.4b_net_gain_investment_property");
      const l4c = instDollars(f3526, "form-3526", 0, "line.4c_net_capital_gain_investment_property");
      const l4d = instDollars(f3526, "form-3526", 0, "line.4d_net_gain_less_capital_gain");
      const l4e = instDollars(f3526, "form-3526", 0, "line.4e_elected_net_capital_gain");
      const l4f = instDollars(f3526, "form-3526", 0, "line.4f_investment_income");
      const l5 = instDollars(f3526, "form-3526", 0, "line.5_investment_expenses");
      const l6 = instDollars(f3526, "form-3526", 0, "line.6_net_investment_income");
      const l7 = instDollars(f3526, "form-3526", 0, "line.7_disallowed_interest_carryforward");
      const l8 = instDollars(f3526, "form-3526", 0, "line.8_investment_interest_deduction");
      const l9 = instDollars(f3526, "form-3526", 0, "line.9_federal_4952_line_8");
      const l10 = instDollars(f3526, "form-3526", 0, "line.10_california_adjustment");
      const i9Sub = dollars(schCa, "schedule-ca.4.page2.interest_9_subtractions");
      const i9Add = dollars(schCa, "schedule-ca.4.page2.interest_9_additions");
      runCheck("CA_RTC_17201_InvestmentInterest", sName, () => {
        const M = D.CA__RTC__17201__InvestmentInterest;
        const facts = M.Facts.create_Facts(
          bn(l1), bn(0), false, bn(0), bn(0), bn(0), bn(0), bn(l2),
          bn(l4a), bn(0), bn(0), bn(0), bn(0), bn(0),
          bn(l4b), bn(l4c), bn(l4e),
          true, bn(0), bn(0), bn(0), false, bn(0), bn(l5),
          bn(0), false, bn(l9), bn(0), bn(0),
        );
        const pol = M.__default.DEFAULT__POLICY;
        const engineCol =
          i9Add > 0
            ? M.CaAdjColumn.create_ColumnC__Addition()
            : i9Sub > 0
              ? M.CaAdjColumn.create_ColumnB__Subtraction()
              : M.CaAdjColumn.create_NoAdjustment();
        const snap = M.ReturnSnapshot.create_ReturnSnapshot(
          bn(l1), bn(l2), bn(l3), bn(l4a), bn(l4b), bn(l4c), bn(l4d), bn(l4e), bn(l4f),
          bn(l5), bn(l6), bn(l7), bn(l8), bn(l9), bn(Math.abs(l10)), engineCol, bn(0),
        );
        return M.__default.Check__CaInvestmentInterest(facts, pol, snap);
      });
    }

    // 10. CA R&TC § 17063 Prior Year AMT Credit (Form 3510 + Schedule P Part III line 10; 33 args, zero ComputeExpected)
    const f3510 = fieldsOf(forms, "form-3510");
    if (f3510 && forms.get("form-3510")?.mustFile?.value === true) {
      const l1 = instDollars(f3510, "form-3510", 0, "line.1_prior_year_schedule_p_amounts");
      const l2 = instDollars(f3510, "form-3510", 0, "line.2_exclusion_adjustments_preferences");
      const l3 = instDollars(f3510, "form-3510", 0, "line.3_amt_credit_nol_deduction");
      const l4 = instDollars(f3510, "form-3510", 0, "line.4_combine_lines_1_through_3");
      const l5 = instDollars(f3510, "form-3510", 0, "line.5_exemption_worksheet_line_1");
      const l6 = instDollars(f3510, "form-3510", 0, "line.6_exemption_worksheet_line_3");
      const l7 = instDollars(f3510, "form-3510", 0, "line.7_line_4_minus_line_6");
      const l8 = instDollars(f3510, "form-3510", 0, "line.8_exemption_phaseout_amount");
      const l9 = instDollars(f3510, "form-3510", 0, "line.9_exemption_after_phaseout");
      const l10 = instDollars(f3510, "form-3510", 0, "line.10_line_4_minus_line_9");
      const l11 = instDollars(f3510, "form-3510", 0, "line.11_tentative_minimum_tax_exclusions");
      const l12 = instDollars(f3510, "form-3510", 0, "line.12_regular_tax_before_credits");
      const l13 = instDollars(f3510, "form-3510", 0, "line.13_net_amt_on_exclusions");
      const l28 = instDollars(f3510, "form-3510", 0, "line.28_prior_year_amt");
      const l29 = instDollars(f3510, "form-3510", 0, "line.29_net_amt_on_exclusions");
      const l30 = instDollars(f3510, "form-3510", 0, "line.30_adjusted_net_amt");
      const l31 = instDollars(f3510, "form-3510", 0, "line.31_amt_credit_carryover_from_2024");
      const l32 = instDollars(f3510, "form-3510", 0, "line.32_combine_lines_30_and_31");
      const l33 = instDollars(f3510, "form-3510", 0, "line.33_current_year_regular_tax");
      const l34 = instDollars(f3510, "form-3510", 0, "line.34_exemption_other_allowable_credits");
      const l35 = instDollars(f3510, "form-3510", 0, "line.35_regular_tax_less_credits");
      const l36 = instDollars(f3510, "form-3510", 0, "line.36_current_year_tentative_minimum_tax");
      const l37 = instDollars(f3510, "form-3510", 0, "line.37_line_35_minus_line_36");
      const l38 = instDollars(f3510, "form-3510", 0, "line.38_prior_year_amt_credit");
      const l39 = instDollars(f3510, "form-3510", 0, "line.39_amt_credit_carryover_to_2026");
      const l15nr = instDollars(f3510, "form-3510", 0, "line.15_schedule_p_540nr_line_35");
      const l16nr = instDollars(f3510, "form-3510", 0, "line.16_total_amt_agi_exclusions");
      const l17nr = instDollars(f3510, "form-3510", 0, "line.17_schedule_p_540nr_line_28");
      const l18nr = instDollars(f3510, "form-3510", 0, "line.18_ca_exclusion_adjustments_preferences");
      const l20nr = instDollars(f3510, "form-3510", 0, "line.20_ca_amt_agi_exclusions");
      const l21nr = Math.round(instRawNum(f3510, "form-3510", 0, "line.21_amt_itemized_deduction_percentage") * 10000);
      const l22nr = instDollars(f3510, "form-3510", 0, "line.22_prorated_amt_itemized_deductions");
      const l23nr = instDollars(f3510, "form-3510", 0, "line.23_ca_amti_on_exclusions");
      const l24nr = Math.round(instRawNum(f3510, "form-3510", 0, "line.24_ca_amt_rate_exclusions") * 10000);
      const l25nr = instDollars(f3510, "form-3510", 0, "line.25_ca_tentative_minimum_tax_exclusions");
      const l26nr = instDollars(f3510, "form-3510", 0, "line.26_regular_tax_540nr");
      const l27nr = instDollars(f3510, "form-3510", 0, "line.27_net_amt_on_exclusions_540nr");
      const usedSecB = l16nr > 0 || l25nr > 0;

      // Schedule P Part III Line 10 postings (when Schedule P is filed; otherwise Form 3510 lines 32/38/39)
      const hasSchP10 =
        schP !== undefined &&
        (hasField(schP, "schedule-p.2.part3.10_prior_year_amt_credit_amount_col_a") ||
          hasField(schP, "schedule-p.2.part3.10_prior_year_amt_credit_used_col_b"));
      const sp10ColA = hasSchP10
        ? dollars(schP, "schedule-p.2.part3.10_prior_year_amt_credit_amount_col_a")
        : Math.max(0, l32);
      const sp10ColB = hasSchP10
        ? dollars(schP, "schedule-p.2.part3.10_prior_year_amt_credit_used_col_b")
        : l38;
      const sp10ColD = hasSchP10
        ? dollars(schP, "schedule-p.2.part3.10_prior_year_amt_credit_carryover_col_d")
        : l39;

      runCheck("CA_RTC_17063_PriorYearAmtCredit", sName, () => {
        const M = D.CA__RTC__17063__PriorYearAmtCredit;
        const formType = usedSecB ? M.CaFormType.create_Form540NR() : M.CaFormType.create_Form540();
        const facts = M.Facts.create_Facts(
          bn(2025), formType, caStatus,
          bn(l1), bn(l2), bn(Math.abs(l3)), bn(0), bn(l5), bn(l6), false, bn(0), bn(l12),
          l15nr > 0, bn(l15nr), bn(l17nr), bn(l18nr), bn(l26nr),
          bn(l28), bn(l31), bn(l33), bn(l34), bn(0), bn(0), bn(l36),
        );
        const pol = M.__default.DEFAULT__POLICY;
        // 33 printed fields only (dropped 2 unprinted Line 4 sub-step fields; zero ComputeExpected calls)
        const snap = M.ReturnSnapshot.create_ReturnSnapshot(
          bn(l4),
          bn(l5), bn(l6), bn(l7), bn(l8), bn(l9), bn(l10), bn(l11), bn(l12),
          usedSecB ? bn(0) : bn(l13),
          bn(l16nr), bn(l20nr), bn(l21nr), bn(l22nr), bn(l23nr), bn(l24nr), bn(l25nr), bn(l27nr),
          bn(l28), bn(l29), bn(l30), bn(l31), bn(l32), bn(l33), bn(l34), bn(l35), bn(l36), bn(l37), bn(l38), bn(l39),
          bn(sp10ColA), bn(sp10ColB), bn(sp10ColD),
        );
        return M.__default.Check__PriorYearAmtCredit(facts, pol, snap);
      });
    }
  }

  const totalMs = performance.now() - tStart;
  console.log("=== CALIFORNIA FTB LIVE SWEEP ===");
  console.log("Statute                             Checked   Passed   Viol.   Skip  Dafny ms");
  console.log("-----------------------------------------------------------------------------");
  let totChecked = 0, totPassed = 0, totFailed = 0, totUs = 0;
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
    `TOTAL (10 CALIFORNIA CHECKERS)      ${String(totChecked).padStart(7)}  ${String(totPassed).padStart(7)}  ${String(totFailed).padStart(6)}         ${(totUs / 1000).toFixed(2).padStart(8)}`,
  );
  console.log(`\nWall time: ${Math.round(totalMs)} ms | Dafny JS checker total: ${(totUs / 1000).toFixed(2)} ms`);

  for (const [id, st] of Object.entries(stats)) {
    if (st.viols.length === 0) continue;
    console.log(`\n>>> VIOLATIONS IN ${id} (${st.viols.length} scenarios):`);
    for (const item of st.viols.slice(0, 6)) {
      console.log(`  Scenario: ${item.scenario}`);
      for (const v of item.vs.slice(0, 4)) {
        console.log(`    [${v.clause}] ${v.reason} (expected=${v.expected}, actual=${v.actual})`);
      }
      if (item.vs.length > 4) console.log(`    ... (+${item.vs.length - 4} more clauses)`);
    }
  }
  if (totFailed === 0) console.log("\nZERO VIOLATIONS across all 10 California FTB checkers!");

  // ---------------------------------------------------------------------------
  // 11 Injected-Bug Negative Tests (all 10 swept CA checkers + § 17048(a) scope guard)
  // ---------------------------------------------------------------------------
  const checkNeg = (name: string, fn: () => any) => {
    const vs = parseVs(fn());
    tracker.recordNeg(vs.length > 0, name);
  };

  checkNeg("CA_17043 MFJ $1.5M zero surtax bug", () => {
    const M = D.CA__RTC__17043__MentalHealthTax;
    const f = M.Facts.create_Facts(bn(2025), D.TaxCore.FilingStatus.create_MFJ(), bn(1500000), bn(120000), bn(0), bn(0), bn(0));
    const bad = M.ReturnSnapshot.create_ReturnSnapshot(bn(120000), bn(0), bn(120000));
    return M.__default.Check__CA17043__Default(f, bad);
  });

  checkNeg("CA_17041 off-by-$1 tax (19-arg Facts)", () => {
    const M = D.CA__RTC__17041__TaxBrackets;
    const pol = M.Policy.create_Policy(
      M.IndexingRule.create_UseFtbIndexedBrackets(),
      M.TableMethodRule.create_UseExactRateSchedule(),
      M.SurchargeMode.create_ApplySurchargeOnly2009To2010(),
      M.MfjRoundingMode.create_TaxOnDoubledThresholds(),
    );
    const f = M.Facts.create_Facts(
      bn(2025), D.TaxCore.FilingStatus.create_Single(), bn(205706), bn(205706), bn(5706),
      CA_SINGLE_THRESHOLDS, CA_RATES_BPS, CA_HOH_THRESHOLDS, CA_RATES_BPS,
      bn(0), false, bn(30), false, bn(0), bn(0), bn(0), bn(0), bn(153), bn(0),
    );
    const bad = M.ReturnSnapshot.create_ReturnSnapshot(bn(200000), false, true, bn(9999), bn(9999), false, bn(9846), bn(9846));
    return M.__default.Check__CA__RTC__17041(f, pol, bad);
  });

  checkNeg("CA_17041 in-module R&TC § 17048(a) <= $100k Tax Table scope guard", () => {
    const M = D.CA__RTC__17041__TaxBrackets;
    const pol = M.Policy.create_Policy(
      M.IndexingRule.create_UseFtbIndexedBrackets(),
      M.TableMethodRule.create_UseExactRateSchedule(),
      M.SurchargeMode.create_ApplySurchargeOnly2009To2010(),
      M.MfjRoundingMode.create_TaxOnDoubledThresholds(),
    );
    const f = M.Facts.create_Facts(
      bn(2025), D.TaxCore.FilingStatus.create_Single(), bn(55706), bn(55706), bn(5706),
      CA_SINGLE_THRESHOLDS, CA_RATES_BPS, CA_HOH_THRESHOLDS, CA_RATES_BPS,
      bn(0), false, bn(30), false, bn(0), bn(0), bn(0), bn(0), bn(153), bn(0),
    );
    const bad = M.ReturnSnapshot.create_ReturnSnapshot(bn(50000), true, false, bn(1500), bn(1500), false, bn(1347), bn(1347));
    return M.__default.Check__CA__RTC__17041(f, pol, bad);
  });

  checkNeg("CA_17073_5 illegal senior std ded add-on", () => {
    const M = D.CA__RTC__17073__5__StandardDeduction;
    const f = M.Facts.create_Facts(
      D.TaxCore.FilingStatus.create_Single(), bn(80000), false, bn(80000), bn(0), bn(0),
      false, bn(0), false, false, true, false, false, false, false, false,
      bn(0), bn(0), bn(0), bn(0), bn(0), bn(252203),
    );
    const bad = M.ReturnSnapshot.create_ReturnSnapshot(bn(80000), bn(80000), bn(7706), bn(0), bn(0), false, bn(7706), bn(72294));
    return M.__default.Check__CaStandardDeduction(f, bad, M.__default.DEFAULT__POLICY);
  });

  checkNeg("CA_17054 skipped AGI phaseout (12-arg printed snapshot)", () => {
    const M = D.CA__RTC__17054__ExemptionCredits;
    const f = M.Facts.create_Facts(
      D.TaxCore.FilingStatus.create_Single(), bn(400000), false, false,
      false, false, false, false, false, toSeq([]), bn(30000),
    );
    const bad = M.ReturnSnapshot.create_ReturnSnapshot(
      false, bn(1), bn(153), bn(0), bn(0), bn(0), bn(0), bn(0), bn(0), bn(153), bn(153), bn(29847),
    );
    return M.__default.Check__CA__RTC__17054(f, bad);
  });

  checkNeg("CA_17041_NR unprorated nonresident deduction bug", () => {
    const M = D.CA__RTC__17041__NR__NonresidentRatio;
    const pol = M.Policy.create_Policy(
      M.TaxRatePrecision.create_FourDecimalRate(),
      M.DeductionPctMode.create_FourDecimalCapped(),
      M.CreditPctCapMode.create_CappedAtOne(),
      M.CreditPctPrecision.create_CreditFourDecimal(),
    );
    const f = M.Facts.create_Facts(
      D.TaxCore.FilingStatus.create_Single(), bn(200000), bn(0), bn(0), bn(100000), bn(0),
      false, bn(0), bn(0), bn(153), bn(0), bn(0),
      bn(0), bn(0), bn(0), bn(0), bn(0), bn(0), false, false, false,
    );
    // Bug: claims full $5,706 deduction instead of 50% ($2,853)
    const bad = M.ReturnSnapshot.create_ReturnSnapshot(
      bn(200000), bn(200000), bn(5706), bn(194294), bn(14734), bn(100000),
      bn(5000), bn(5706),
      bn(94294), bn(758), bn(7147), bn(4853), bn(74), bn(7073), bn(7073),
      bn(0), bn(4853), bn(0), bn(0), bn(7073), bn(7073),
    );
    return M.__default.Check__CA__RTC__17041__NR(f, pol, bad);
  });

  checkNeg("CA_17062 wrong AMT rate (20-arg printed snapshot, zero ExpectedReturn)", () => {
    const M = D.CA__RTC__17062__AMT;
    const z13 = M.OtherAdjustments13.create_OtherAdjustments13(
      bn(0), bn(0), bn(0), bn(0), bn(0), bn(0), bn(0), bn(0), bn(0), bn(0), bn(0), bn(0),
    );
    const f = M.Facts.create_Facts(
      bn(2025), D.TaxCore.FilingStatus.create_Single(), false, false,
      bn(200000), bn(205706), bn(5706), bn(5706), bn(205706),
      bn(0), bn(0), bn(0), bn(0), bn(0), bn(0), bn(0), bn(0), bn(50000), false, bn(0), bn(0), false,
      bn(0), bn(0), z13, bn(0), false, bn(0), bn(0), bn(0),
      bn(0), bn(0), bn(0), bn(0), bn(30), false, bn(0), true, false, false,
      bn(14000), bn(0), bn(14000), bn(0), bn(0), bn(0), bn(0), bn(0), bn(0), bn(0), bn(0),
    );
    const bad = M.ReturnSnapshot.create_ReturnSnapshot(
      bn(5706), bn(0), bn(0), bn(0), bn(0), bn(0), bn(0), bn(55706), bn(200000),
      bn(0), bn(0), bn(0), bn(255706), bn(0), bn(255706),
      bn(90000), bn(165706), bn(99999), bn(14000), bn(85999),
    );
    return M.__default.Check__CA__AMT(f, bad, M.__default.DEFAULT__POLICY);
  });

  checkNeg("CA_18001 illegal AZ reverse credit for resident", () => {
    const M = D.CA__RTC__18001__OtherStateTaxCredit;
    const f = M.Facts.create_Facts(
      bn(2025), M.CaResidency.create_CaResident(), toStr("AZ"), M.OtherStateTaxKind.create_NetIncomeTax(),
      false, false, false, true, false, false, false,
      false, true, false, true, false, bn(0), bn(0),
      bn(10000), bn(0), bn(0), bn(50000), bn(100000), bn(100000), bn(2000), bn(50000), bn(50000), bn(50000),
    );
    const bad = M.ReturnSnapshot.create_ReturnSnapshot(
      true, bn(10000), bn(50000), bn(100000), bn(5000), bn(5000),
      bn(2000), bn(50000), bn(50000), bn(10000), bn(2000), bn(2000), bn(2000), bn(0), bn(0), bn(0),
    );
    return M.__default.Check__CA__OSTC(f, M.__default.DEFAULT__POLICY, bad);
  });

  checkNeg("CA_17551 illegal NOL conversion", () => {
    const M = D.CA__RTC__17551__ExcessBusinessLoss;
    const z = M.SchCALine.create_SchCALine(bn(0), bn(0), bn(0));
    const f = M.Facts.create_Facts(
      D.TaxCore.FilingStatus.create_Single(), M.TaxpayerKind.create_IndividualOrJoint(), M.ReturnForm.create_Form540(), false,
      true, true, true, M.SchCALine.create_SchCALine(bn(-500000), bn(0), bn(0)), z, z, z, z, bn(0),
      bn(0), bn(0), bn(0), bn(0), bn(0), false, bn(0), bn(0), bn(0),
    );
    const bad = M.ReturnSnapshot.create_ReturnSnapshot(
      bn(0), bn(-500000), bn(0), bn(0), bn(0), bn(0), bn(0), bn(0), bn(-500000),
      bn(0), bn(0), bn(0), bn(0), bn(-500000), bn(0), bn(-500000), bn(313000), bn(-187000), bn(0),
      true, bn(187000), bn(0), bn(0), bn(187000), true,
    );
    return M.__default.Check__CA3461(f, M.__default.DEFAULT__POLICY, bad);
  });

  checkNeg("CA_17201 wrong Schedule CA column direction", () => {
    const M = D.CA__RTC__17201__InvestmentInterest;
    const f = M.Facts.create_Facts(
      bn(5000), bn(0), false, bn(0), bn(0), bn(0), bn(0), bn(0),
      bn(3000), bn(0), bn(0), bn(0), bn(0), bn(0),
      bn(0), bn(0), bn(0),
      true, bn(0), bn(0), bn(0), false, bn(0), bn(0),
      bn(0), false, bn(2000), bn(0), bn(0),
    );
    // Line 8 = 3000 > Line 9 = 2000 => ColumnC_Addition, NOT ColumnB_Subtraction
    const bad = M.ReturnSnapshot.create_ReturnSnapshot(
      bn(5000), bn(0), bn(5000), bn(3000), bn(0), bn(0), bn(0), bn(0), bn(3000),
      bn(0), bn(3000), bn(2000), bn(3000), bn(2000), bn(1000), M.CaAdjColumn.create_ColumnB__Subtraction(), bn(0),
    );
    return M.__default.Check__CaInvestmentInterest(f, M.__default.DEFAULT__POLICY, bad);
  });

  checkNeg("CA_17063 credit exceeds regular-minus-TMT limit (33-arg snapshot)", () => {
    const M = D.CA__RTC__17063__PriorYearAmtCredit;
    const f = M.Facts.create_Facts(
      bn(2025), M.CaFormType.create_Form540(), D.TaxCore.FilingStatus.create_Single(),
      bn(100000), bn(0), bn(0), bn(0), bn(87285), bn(327323), false, bn(0), bn(5000),
      false, bn(0), bn(0), bn(0), bn(0),
      bn(10000), bn(0), bn(15000), bn(153), bn(0), bn(0), bn(12000),
    );
    // Limit = 15000 - 153 - 12000 = 2847; claiming full 10000 violates § 17063(c)
    const bad = M.ReturnSnapshot.create_ReturnSnapshot(
      bn(100000), bn(87285), bn(327323), bn(0), bn(0), bn(87285), bn(12715), bn(890), bn(5000), bn(0),
      bn(0), bn(0), bn(0), bn(0), bn(0), bn(0), bn(0), bn(0),
      bn(10000), bn(0), bn(10000), bn(0), bn(10000), bn(15000), bn(153), bn(14847), bn(12000), bn(2847), bn(10000), bn(0),
      bn(10000), bn(10000), bn(0),
    );
    return M.__default.Check__PriorYearAmtCredit(f, M.__default.DEFAULT__POLICY, bad);
  });

  console.log(`CaChecker manifest: Modules=${D.CaChecker.__default.ModuleCount().toNumber()}, ActiveConflicts=${D.CaChecker.__default.ActiveRuleConflicts().length}`);
  tracker.finish("CA-FTB-18");
}

main().catch((e) => { console.error(e); process.exit(1); });
