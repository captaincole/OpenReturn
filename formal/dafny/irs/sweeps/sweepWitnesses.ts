/*
 * Live Witness Stress-Test Sweep across Unverified TY2025 OpenReturn Scenarios
 *
 * Tests all 4 newly blind-authored Witness modules (0% Lean 4 coverage in engine!):
 *   1. IRC_469_PassiveLoss       — Form 8582 (14 scenarios) + Allocation Witness + §469(c)(7) Decision Predicate
 *   2. IRC_461l_ExcessBusinessLoss — Form 461 (5 scenarios) + Business Activity Witness + NOL Carryforward
 *   3. IRC_408_ProRataIraBasis   — Form 8606 (7 scenarios) + Prior-Year Basis Ledger Witness
 *   4. IRC_1091_WashSales        — Form 8949 Code W (live scenarios) + Lot-Matching Witness
 *
 * Plus 8 injected-bug Witness negative tests (2 per statute).
 */

import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

import runScenarioMod from "../../../../engine/tests/golden/runScenario.js";
import scenariosMod from "../../../../engine/tests/scenarios/index.js";

const { evaluateScenarioForms } =
  runScenarioMod as typeof import("../../../../engine/tests/golden/runScenario.js");
const { loadScenarios } =
  scenariosMod as typeof import("../../../../engine/tests/scenarios/index.js");

const __dirname = dirname(fileURLToPath(import.meta.url));
const worktreeRoot = resolve(__dirname, "../../../..");

const bundlePath = resolve(__dirname, "../../generated/IrsChecker.js");
const bundleCode = readFileSync(bundlePath, "utf8");
const formalReq = createRequire(resolve(worktreeRoot, "formal/package.json"));

const D: Record<string, any> = vm.runInNewContext(
  `${bundleCode}\n;({ _dafny, BigNumber, TaxCore, IrsChecker, IRC__469__PassiveLoss, IRC__1091__WashSales, IRC__461l__ExcessBusinessLoss, IRC__408__ProRataIraBasis })`,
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

type FieldMap = Map<string, unknown>;
function fieldsOf(forms: Map<string, any>, id: string): FieldMap | undefined {
  const f = forms.get(id);
  if (!f) return undefined;
  const m: FieldMap = new Map();
  for (const fld of f.fields) if (fld.result?.ok) m.set(fld.fieldId, fld.result.value);
  return m;
}
function num(m: FieldMap | undefined, id: string, fb = 0): number {
  const v = m?.get(id);
  if (typeof v === "number" && Number.isFinite(v)) return Math.round(v);
  if (typeof v === "string" && v.trim() !== "" && !Number.isNaN(Number(v))) return Math.round(Number(v));
  return fb;
}
function str(m: FieldMap | undefined, id: string, fb = ""): string {
  const v = m?.get(id);
  return typeof v === "string" ? v : fb;
}
function has(m: FieldMap | undefined, id: string): boolean {
  return m !== undefined && m.has(id) && m.get(id) !== undefined;
}

interface ParsedV { statute: string; clause: string; reason: string; expected: number; actual: number; }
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

interface Stat { checked: number; passed: number; failed: number; skipped: number; us: number; viols: Array<{ scenario: string; vs: ParsedV[] }>; }
const stats: Record<string, Stat> = {
  IRC_469_PassiveLoss: { checked: 0, passed: 0, failed: 0, skipped: 0, us: 0, viols: [] },
  IRC_461l_ExcessBusinessLoss: { checked: 0, passed: 0, failed: 0, skipped: 0, us: 0, viols: [] },
  IRC_408_ProRataIraBasis: { checked: 0, passed: 0, failed: 0, skipped: 0, us: 0, viols: [] },
  IRC_1091_WashSales: { checked: 0, passed: 0, failed: 0, skipped: 0, us: 0, viols: [] },
};

function runCheck(id: string, scenario: string, fn: () => any) {
  const st = stats[id];
  const t0 = performance.now();
  const raw = fn();
  st.us += (performance.now() - t0) * 1000;
  st.checked += 1;
  const vs = parseVs(raw);
  if (vs.length === 0) st.passed += 1;
  else { st.failed += 1; st.viols.push({ scenario, vs }); }
}

async function main() {
  const all = await loadScenarios();
  const ty2025 = all.filter((s) => s.taxYear === 2025 && !s.skip);
  const targetForms = new Set(["form-8582", "form-461", "form-8606", "form-8949"]);
  const relevant = ty2025.filter((s) => s.forms.some((f) => targetForms.has(f.formId)));
  console.log(`Sweeping ${relevant.length} scenarios covering Forms 8582, 461, 8606, and 8949...\n`);

  for (const s of relevant) {
    const res = await evaluateScenarioForms(s);
    const statusStr = (res as any).filingInfo?.filingStatus ?? "single";
    const status = toDafnyStatus(statusStr);
    const isMfs = statusStr === "married_filing_separately";
    const forms = res.forms;

    // -----------------------------------------------------------------------
    // 1. IRC § 469 Passive Activity Loss (Form 8582 + Part VIII Allocation Witness)
    // -----------------------------------------------------------------------
    const f8582 = fieldsOf(forms, "form-8582");
    if (f8582 && forms.get("form-8582")?.mustFile?.value === true) {
      const l1a = num(f8582, "form-8582.0.line.1a_rental_net_income");
      const l1b = num(f8582, "form-8582.0.line.1b_rental_net_loss");
      const l1c = num(f8582, "form-8582.0.line.1c_rental_prior_unallowed");
      const l1d = num(f8582, "form-8582.0.line.1d_rental_combined");
      const l2a = num(f8582, "form-8582.0.line.2a_other_net_income");
      const l2b = num(f8582, "form-8582.0.line.2b_other_net_loss");
      const l2c = num(f8582, "form-8582.0.line.2c_other_prior_unallowed");
      const l2d = num(f8582, "form-8582.0.line.2d_other_combined");
      const l3 = num(f8582, "form-8582.0.line.3_combined");
      const l5 = num(f8582, "form-8582.0.line.5_allowance_threshold");
      const l6 = num(f8582, "form-8582.0.line.6_modified_agi");
      const l9 = num(f8582, "form-8582.0.line.9_special_allowance");
      const l11 = num(f8582, "form-8582.0.line.11_total_losses_allowed");

      const mfsApart = isMfs ? l5 === 75000 : false;
      const totalInc = l1a + l2a;
      const totalLoss = l1b + l1c + l2b + l2c;
      const allowedLoss = has(f8582, "form-8582.0.line.11_total_losses_allowed")
        ? l11
        : l3 >= 0
          ? totalLoss
          : totalInc + l9;
      const suspendedLoss = Math.max(0, totalLoss - allowedLoss);

      // Build REAL per-activity AllocationWitness from Form 8582 Part VIII (or Part IV/V if all allowed)!
      const activities: any[] = [];
      const allocWitness: any[] = [];
      // Collect Part IV + Part V activity rows, merging by activity name (matches Form 8582 Part VIII)
      const mergedMap = new Map<string, { name: string; inc: number; loss: number; prior: number }>();
      for (const [prefix, page] of [["part4", 0], ["part5", 1]] as const) {
        for (let r = 1; r <= 5; r++) {
          const name = str(f8582, `form-8582.${page}.${prefix}.row_${r}_name`);
          const inc = num(f8582, `form-8582.${page}.${prefix}.row_${r}_col_a_net_income`);
          const loss = num(f8582, `form-8582.${page}.${prefix}.row_${r}_col_b_net_loss`);
          const prior = num(f8582, `form-8582.${page}.${prefix}.row_${r}_col_c_unallowed_loss`);
          if (name || inc > 0 || loss > 0 || prior > 0) {
            const key = name || `${prefix}_${r}`;
            const prev = mergedMap.get(key);
            if (prev) { prev.inc += inc; prev.loss += loss; prev.prior += prior; }
            else mergedMap.set(key, { name: key, inc, loss, prior });
          }
        }
      }
      const partRows = [...mergedMap.values()];
      // Map Part VIII (allowed/unallowed per loss activity) by name
      const part8Map = new Map<string, { allowed: number; unallowed: number }>();
      for (let r = 1; r <= 5; r++) {
        const name = str(f8582, `form-8582.1.part8.row_${r}_name`);
        if (!name) continue;
        part8Map.set(name, {
          allowed: num(f8582, `form-8582.1.part8.row_${r}_col_c_allowed_loss`),
          unallowed: num(f8582, `form-8582.1.part8.row_${r}_col_b_unallowed_loss`),
        });
      }
      if (partRows.length > 0 && (part8Map.size > 0 || suspendedLoss === 0)) {
        for (const row of partRows) {
          const netLoss = Math.max(0, row.loss + row.prior - row.inc);
          const p8 = part8Map.get(row.name);
          const al = p8 ? p8.allowed : netLoss;
          const su = p8 ? p8.unallowed : 0;
          activities.push(D.IRC__469__PassiveLoss.ActivityLoss.create_ActivityLoss(toStr(row.name), bn(row.loss), bn(row.prior), bn(row.inc)));
          allocWitness.push(D.IRC__469__PassiveLoss.AllocationWitness.create_AllocationWitness(bn(al), bn(su)));
        }
      } else {
        // Fallback single-bucket witness when Form 8582 had >5 rows or summary-only lines
        activities.push(D.IRC__469__PassiveLoss.ActivityLoss.create_ActivityLoss(toStr("aggregate"), bn(l1b + l2b), bn(l1c + l2c), bn(0)));
        allocWitness.push(D.IRC__469__PassiveLoss.AllocationWitness.create_AllocationWitness(bn(allowedLoss), bn(suspendedLoss)));
      }

      const maxAllow = isMfs ? (mfsApart ? 12500 : 0) : 25000;
      const thresh = isMfs ? (mfsApart ? 50000 : 0) : 100000;
      const phaseRed = isMfs && !mfsApart ? 0 : Math.floor((2 * Math.max(0, l6 - thresh) + 2) / 4);

      const facts = D.IRC__469__PassiveLoss.Facts.create_Facts(
        status,
        mfsApart,
        bn(l6),
        bn(l1a),
        bn(l1b),
        bn(l1c),
        bn(l2a),
        bn(l2b),
        bn(l2c),
        toSeq(activities),
      );
      const snap = D.IRC__469__PassiveLoss.ReturnSnapshot.create_ReturnSnapshot(
        bn(l1d),
        bn(l2d),
        bn(l3),
        bn(maxAllow),
        bn(phaseRed),
        bn(l9),
        bn(totalInc),
        bn(totalLoss),
        bn(allowedLoss),
        bn(suspendedLoss),
      );
      runCheck("IRC_469_PassiveLoss", s.name, () =>
        D.IRC__469__PassiveLoss.__default.Check__IRC__469(facts, toSeq(allocWitness), snap),
      );
    }

    // -----------------------------------------------------------------------
    // 2. IRC § 461(l) Excess Business Loss (Form 461)
    // -----------------------------------------------------------------------
    const f461 = fieldsOf(forms, "form-461");
    if (f461 && forms.get("form-461")?.mustFile?.value === true) {
      const l2 = num(f461, "form-461.0.line.2_schedule_1_line_3");
      const l3 = num(f461, "form-461.0.line.3_form_1040_line_7a");
      const l4 = num(f461, "form-461.0.line.4_schedule_1_line_4");
      const l5 = num(f461, "form-461.0.line.5_schedule_1_line_5");
      const l6 = num(f461, "form-461.0.line.6_schedule_1_line_6");
      const l8 = num(f461, "form-461.0.line.8_other_business_income_loss");
      const l9 = num(f461, "form-461.0.line.9_total_income_loss_items");
      const l10 = num(f461, "form-461.0.line.10_nonbusiness_income_gain");
      const l11 = num(f461, "form-461.0.line.11_nonbusiness_losses_deductions");
      const l12 = num(f461, "form-461.0.line.12_nonbusiness_net_adjustment");
      const l13 = num(f461, "form-461.0.line.13_line_12_sign_reversed");
      const l14 = num(f461, "form-461.0.line.14_net_business_income_loss");
      const l15 = num(f461, "form-461.0.line.15_threshold_amount");
      const l16 = num(f461, "form-461.0.line.16_excess_business_loss");

      const Cat = D.IRC__461l__ExcessBusinessLoss.ActivityCategory;
      const Item = D.IRC__461l__ExcessBusinessLoss.BusinessActivityItem;
      // Separate non-business income/loss embedded inside Part I lines (lines 10 & 11 beyond capital-loss addback)
      const capLossAddback = l3 < 0 ? -l3 : 0;
      const extraNonBizLoss = Math.max(0, l11 - capLossAddback);
      const l5Biz = l5 - l10 + extraNonBizLoss;
      const acts: any[] = [];
      if (l2 !== 0) acts.push(Item.create_BusinessActivityItem(toStr("schC"), Cat.create_Line2__ScheduleC(), bn(l2), true, false));
      if (l3 !== 0) acts.push(Item.create_BusinessActivityItem(toStr("cap"), Cat.create_Line3__CapitalGainOrLoss(), bn(l3), true, false));
      if (l4 !== 0) acts.push(Item.create_BusinessActivityItem(toStr("f4797"), Cat.create_Line4__Form4797(), bn(l4), true, false));
      if (l5Biz !== 0) acts.push(Item.create_BusinessActivityItem(toStr("schE_biz"), Cat.create_Line5__ScheduleE(), bn(l5Biz), true, false));
      if (l10 > 0) acts.push(Item.create_BusinessActivityItem(toStr("nb_inc"), Cat.create_Line5__ScheduleE(), bn(l10), false, false));
      if (extraNonBizLoss > 0) acts.push(Item.create_BusinessActivityItem(toStr("nb_loss"), Cat.create_Line5__ScheduleE(), bn(-extraNonBizLoss), false, false));
      if (l6 !== 0) acts.push(Item.create_BusinessActivityItem(toStr("schF"), Cat.create_Line6__ScheduleF(), bn(l6), true, false));
      if (l8 !== 0) acts.push(Item.create_BusinessActivityItem(toStr("other"), Cat.create_Line8__OtherTradeOrBusiness(), bn(l8), true, false));

      const sch1 = fieldsOf(forms, "schedule-1");
      const l8p = num(sch1, "schedule-1.0.line.8p");
      const ebl = l16 < 0 ? -l16 : 0;

      // Pass totalCapitalGainNetIncome >= bizCapitalGainNetIncome when no cap-gain addback on line 10
      const bizCapGain = Math.max(0, l3);
      const facts = D.IRC__461l__ExcessBusinessLoss.Facts.create_Facts(
        status,
        true,
        true,
        true,
        toSeq(acts),
        bn(bizCapGain),
        bn(bizCapGain),
      );
      const snap = D.IRC__461l__ExcessBusinessLoss.ReturnSnapshot.create_ReturnSnapshot(
        bn(l2), bn(l3), bn(l4), bn(l5), bn(l6), bn(l8), bn(l9),
        bn(l10), bn(l11), bn(l12), bn(l13), bn(l14), bn(l15), bn(l16),
        bn(l8p > 0 ? l8p : ebl), bn(ebl), bn(ebl),
      );
      const pol = D.IRC__461l__ExcessBusinessLoss.ThresholdRule.create_RevProc2024__40__2025();
      runCheck("IRC_461l_ExcessBusinessLoss", s.name, () =>
        D.IRC__461l__ExcessBusinessLoss.__default.Check__IRC__461l(facts, pol, snap),
      );
    }

    // -----------------------------------------------------------------------
    // 3. IRC § 408 Pro-Rata IRA Basis (Form 8606 Parts I & II)
    // -----------------------------------------------------------------------
    const f8606 = fieldsOf(forms, "form-8606");
    if (f8606 && forms.get("form-8606")?.mustFile?.value === true && has(f8606, "form-8606.0.line.3_total_contributions_and_basis")) {
      const l1 = num(f8606, "form-8606.0.line.1_nondeductible_traditional_contributions");
      const l2 = num(f8606, "form-8606.0.line.2_total_traditional_basis");
      const l3 = num(f8606, "form-8606.0.line.3_total_contributions_and_basis");
      const l4 = num(f8606, "form-8606.0.line.4_contributions_made_in_2026");
      const l5 = num(f8606, "form-8606.0.line.5_basis_less_2026_contributions");
      const l6 = num(f8606, "form-8606.0.line.6_traditional_ira_year_end_value");
      const l7 = num(f8606, "form-8606.0.line.7_traditional_ira_distributions");
      const l8 = num(f8606, "form-8606.0.line.8_net_roth_conversion_amount");
      const l9 = num(f8606, "form-8606.0.line.9_total_value_distributions_conversions");
      const l10Whole = num(f8606, "form-8606.0.line.10_nontaxable_ratio_whole");
      const l10Dec = str(f8606, "form-8606.0.line.10_nontaxable_ratio_decimal", "0");
      // Convert decimal string to 4-decimal scaled int (Scale10000)
      const ratioFloat = l10Whole + Number(`0.${l10Dec}`);
      const ratioScaled = l7 === 0 && l8 === 0 ? 0 : Math.round(ratioFloat * 10000);
      const l11 = num(f8606, "form-8606.0.line.11_nontaxable_conversion_portion");
      const l12 = num(f8606, "form-8606.0.line.12_nontaxable_distribution_portion");
      const l13 = num(f8606, "form-8606.0.line.13_total_nontaxable_distributions");
      const l14 = num(f8606, "form-8606.0.line.14_total_traditional_basis_end");
      const l15a = num(f8606, "form-8606.1.line.15a_line_7_minus_line_12");
      const l15b = num(f8606, "form-8606.1.line.15b_qualified_disaster_distributions");
      const l15c = num(f8606, "form-8606.1.line.15c_taxable_traditional_distributions");
      const l16 = num(f8606, "form-8606.1.line.16_net_amount_converted");
      const l17 = num(f8606, "form-8606.1.line.17_basis_in_conversion");
      const l18 = num(f8606, "form-8606.1.line.18_taxable_conversion_amount");
      const rep15c = Math.max(0, l15a - l15b - l15c);
      const earlierBasisFact = s.facts.find((x: any) => x.key.includes("ira") && x.value?.earlierWorksheetBasis);
      const earlierBasis = Math.round(Number(earlierBasisFact?.value?.earlierWorksheetBasis ?? 0));

      const facts = D.IRC__408__ProRataIraBasis.Facts.create_Facts(
        bn(l1), bn(l2), bn(l4), bn(l6), bn(0), bn(0), bn(l7), bn(l8), bn(l15b), bn(rep15c), bn(earlierBasis),
      );
      const snap = D.IRC__408__ProRataIraBasis.ReturnSnapshot.create_ReturnSnapshot(
        bn(l1), bn(l2), bn(l3), bn(l4), bn(l5), bn(l6), bn(l7), bn(l8), bn(l9),
        bn(ratioScaled), bn(l11), bn(l12), bn(l13), bn(l14),
        bn(l15a), bn(l15b), bn(l15c), bn(l16), bn(l17), bn(l18),
      );
      runCheck("IRC_408_ProRataIraBasis", s.name, () =>
        D.IRC__408__ProRataIraBasis.__default.Check__IRC__408(facts, snap),
      );
    }

    // -----------------------------------------------------------------------
    // 4. IRC § 1091 Wash Sales (Form 8949 Code W rows on live scenarios)
    // -----------------------------------------------------------------------
    const f8949 = fieldsOf(forms, "form-8949");
    if (f8949 && forms.get("form-8949")?.mustFile?.value === true) {
      // Find any row with adjustment_code containing "W"
      const lots: any[] = [];
      const witnesses: any[] = [];
      let totalDisallowed = 0;
      let totalRawGL = 0;
      for (const [part, page] of [["part1", 0], ["part2", 1]] as const) {
        for (let r = 1; r <= 14; r++) {
          const code = str(f8949, `form-8949.${page}.${part}.row${r}_adjustment_code`);
          if (!code.includes("W")) continue;
          const desc = str(f8949, `form-8949.${page}.${part}.row${r}_description`, `sec_${r}`);
          const proc = num(f8949, `form-8949.${page}.${part}.row${r}_proceeds`);
          const basis = num(f8949, `form-8949.${page}.${part}.row${r}_cost_basis`);
          const adj = num(f8949, `form-8949.${page}.${part}.row${r}_adjustment_amount`);
          const gl = num(f8949, `form-8949.${page}.${part}.row${r}_gain_or_loss`);
          if (basis <= proc || adj <= 0) continue;
          const loss = basis - proc;
          // Construct proportional lot + replacement acquisition within ±30 days matching Form 8949 Code W
          const saleIdx = lots.length;
          const buyIdx = lots.length + 1;
          lots.push(D.IRC__1091__WashSales.TradeLot.create_TradeLot(toStr(`sale_${r}`), toStr(desc), bn(100), bn(loss), bn(proc), bn(basis), true, false));
          lots.push(D.IRC__1091__WashSales.TradeLot.create_TradeLot(toStr(`buy_${r}`), toStr(desc), bn(110), bn(Math.min(adj, loss)), bn(0), bn(proc), false, false));
          witnesses.push(D.IRC__1091__WashSales.WashSaleMatchWitness.create_WashSaleMatchWitness(bn(saleIdx), bn(buyIdx), bn(Math.min(adj, loss)), bn(adj), bn(adj)));
          totalDisallowed += adj;
          totalRawGL += proc - basis;
          void gl;
        }
      }
      if (witnesses.length > 0) {
        const snap = D.IRC__1091__WashSales.ReturnSnapshot.create_ReturnSnapshot(
          bn(totalDisallowed),
          bn(totalDisallowed),
          bn(totalRawGL + totalDisallowed),
        );
        runCheck("IRC_1091_WashSales", s.name, () =>
          D.IRC__1091__WashSales.__default.Check__IRC__1091(toSeq(lots), toSeq(witnesses), snap),
        );
      }
    }
  }

  // -------------------------------------------------------------------------
  // 5. Cade/Canon Decision Predicate Tests (§ 469(c)(7) Real Estate Professional)
  // -------------------------------------------------------------------------
  const reProFn = D.IRC__469__PassiveLoss.__default.Clause__469__c7__IsRealEstateProfessional;
  const reProJointFn = D.IRC__469__PassiveLoss.__default.Clause__469__c7__IsRealEstateProfessionalJoint;
  const decisionTests = [
    { name: "750 hrs (exact boundary -> FALSE, must be >750)", pass: reProFn(bn(750), bn(1000)) === false },
    { name: "751 hrs / 1502 total (exact 50% -> FALSE, must be >50%)", pass: reProFn(bn(751), bn(1502)) === false },
    { name: "751 hrs / 1500 total (>750 & >50% -> TRUE)", pass: reProFn(bn(751), bn(1500)) === true },
    { name: "MFJ: Taxpayer 400h + Spouse 800h/1200h (1 spouse qualifies -> TRUE)", pass: reProJointFn(bn(400), bn(2000), bn(800), bn(1200)) === true },
  ];

  // -------------------------------------------------------------------------
  // 6. 8 Injected-Bug Witness Negative Tests (2 per statute)
  // -------------------------------------------------------------------------
  const S = D.TaxCore.FilingStatus.create_Single();
  const MFS = D.TaxCore.FilingStatus.create_MFS();
  const negTests: Array<{ id: string; desc: string; run: () => any }> = [
    {
      id: "IRC_469_PassiveLoss",
      desc: "Broken allocation witness (allowed + suspended != activity loss)",
      run: () => {
        const act = D.IRC__469__PassiveLoss.ActivityLoss.create_ActivityLoss(toStr("oak"), bn(20000), bn(0), bn(0));
        const badW = D.IRC__469__PassiveLoss.AllocationWitness.create_AllocationWitness(bn(15000), bn(3000)); // sum 18k != 20k!
        const f = D.IRC__469__PassiveLoss.Facts.create_Facts(S, false, bn(120000), bn(0), bn(20000), bn(0), bn(0), bn(0), bn(0), toSeq([act]));
        const r = D.IRC__469__PassiveLoss.ReturnSnapshot.create_ReturnSnapshot(bn(-20000), bn(0), bn(-20000), bn(25000), bn(10000), bn(15000), bn(0), bn(20000), bn(15000), bn(5000));
        return D.IRC__469__PassiveLoss.__default.Check__IRC__469(f, toSeq([badW]), r);
      },
    },
    {
      id: "IRC_469_PassiveLoss",
      desc: "MFS living together illegally claims $12,500 rental special allowance",
      run: () => {
        const act = D.IRC__469__PassiveLoss.ActivityLoss.create_ActivityLoss(toStr("oak"), bn(12500), bn(0), bn(0));
        const w = D.IRC__469__PassiveLoss.AllocationWitness.create_AllocationWitness(bn(12500), bn(0));
        const f = D.IRC__469__PassiveLoss.Facts.create_Facts(MFS, false, bn(40000), bn(0), bn(12500), bn(0), bn(0), bn(0), bn(0), toSeq([act]));
        const r = D.IRC__469__PassiveLoss.ReturnSnapshot.create_ReturnSnapshot(bn(-12500), bn(0), bn(-12500), bn(12500), bn(0), bn(12500), bn(0), bn(12500), bn(12500), bn(0));
        return D.IRC__469__PassiveLoss.__default.Check__IRC__469(f, toSeq([w]), r);
      },
    },
    {
      id: "IRC_1091_WashSales",
      desc: "Witness matches replacement buy 31 days after sale (outside ±30-day window)",
      run: () => {
        const sale = D.IRC__1091__WashSales.TradeLot.create_TradeLot(toStr("s1"), toStr("AAPL"), bn(100), bn(100), bn(8000), bn(10000), true, false);
        const buy = D.IRC__1091__WashSales.TradeLot.create_TradeLot(toStr("b1"), toStr("AAPL"), bn(131), bn(100), bn(0), bn(8100), false, false);
        const w = D.IRC__1091__WashSales.WashSaleMatchWitness.create_WashSaleMatchWitness(bn(0), bn(1), bn(100), bn(2000), bn(2000));
        const r = D.IRC__1091__WashSales.ReturnSnapshot.create_ReturnSnapshot(bn(2000), bn(2000), bn(0));
        return D.IRC__1091__WashSales.__default.Check__IRC__1091(toSeq([sale, buy]), toSeq([w]), r);
      },
    },
    {
      id: "IRC_1091_WashSales",
      desc: "Double-matched replacement buy shares (2 witnesses match 60+60 > 100 buy shares)",
      run: () => {
        const s1 = D.IRC__1091__WashSales.TradeLot.create_TradeLot(toStr("s1"), toStr("AAPL"), bn(100), bn(60), bn(4000), bn(5200), true, false);
        const s2 = D.IRC__1091__WashSales.TradeLot.create_TradeLot(toStr("s2"), toStr("AAPL"), bn(102), bn(60), bn(4000), bn(5200), true, false);
        const b1 = D.IRC__1091__WashSales.TradeLot.create_TradeLot(toStr("b1"), toStr("AAPL"), bn(110), bn(100), bn(0), bn(7000), false, false);
        const w1 = D.IRC__1091__WashSales.WashSaleMatchWitness.create_WashSaleMatchWitness(bn(0), bn(2), bn(60), bn(1200), bn(1200));
        const w2 = D.IRC__1091__WashSales.WashSaleMatchWitness.create_WashSaleMatchWitness(bn(1), bn(2), bn(60), bn(1200), bn(1200));
        const r = D.IRC__1091__WashSales.ReturnSnapshot.create_ReturnSnapshot(bn(2400), bn(2400), bn(0));
        return D.IRC__1091__WashSales.__default.Check__IRC__1091(toSeq([s1, s2, b1]), toSeq([w1, w2]), r);
      },
    },
    {
      id: "IRC_461l_ExcessBusinessLoss",
      desc: "Dropped $87,000 excess business loss addback on Single -$400k Sch C",
      run: () => {
        const item = D.IRC__461l__ExcessBusinessLoss.BusinessActivityItem.create_BusinessActivityItem(toStr("c"), D.IRC__461l__ExcessBusinessLoss.ActivityCategory.create_Line2__ScheduleC(), bn(-400000), true, false);
        const f = D.IRC__461l__ExcessBusinessLoss.Facts.create_Facts(S, true, true, true, toSeq([item]), bn(0), bn(0));
        const r = D.IRC__461l__ExcessBusinessLoss.ReturnSnapshot.create_ReturnSnapshot(bn(-400000), bn(0), bn(0), bn(0), bn(0), bn(0), bn(-400000), bn(0), bn(0), bn(0), bn(0), bn(-400000), bn(313000), bn(-87000), bn(0), bn(0), bn(0));
        return D.IRC__461l__ExcessBusinessLoss.__default.Check__IRC__461l(f, D.IRC__461l__ExcessBusinessLoss.ThresholdRule.create_RevProc2024__40__2025(), r);
      },
    },
    {
      id: "IRC_461l_ExcessBusinessLoss",
      desc: "Allowed -$3,000 capital loss into Form 461 business loss without line 11 addback",
      run: () => {
        const c = D.IRC__461l__ExcessBusinessLoss.BusinessActivityItem.create_BusinessActivityItem(toStr("c"), D.IRC__461l__ExcessBusinessLoss.ActivityCategory.create_Line2__ScheduleC(), bn(-350000), true, false);
        const cap = D.IRC__461l__ExcessBusinessLoss.BusinessActivityItem.create_BusinessActivityItem(toStr("cap"), D.IRC__461l__ExcessBusinessLoss.ActivityCategory.create_Line3__CapitalGainOrLoss(), bn(-3000), true, false);
        const f = D.IRC__461l__ExcessBusinessLoss.Facts.create_Facts(S, true, true, true, toSeq([c, cap]), bn(0), bn(0));
        const r = D.IRC__461l__ExcessBusinessLoss.ReturnSnapshot.create_ReturnSnapshot(bn(-350000), bn(-3000), bn(0), bn(0), bn(0), bn(0), bn(-353000), bn(0), bn(0), bn(0), bn(0), bn(-353000), bn(313000), bn(-40000), bn(40000), bn(40000), bn(40000));
        return D.IRC__461l__ExcessBusinessLoss.__default.Check__IRC__461l(f, D.IRC__461l__ExcessBusinessLoss.ThresholdRule.create_RevProc2024__40__2025(), r);
      },
    },
    {
      id: "IRC_408_ProRataIraBasis",
      desc: "Backdoor Roth ignored $93k Dec 31 Traditional IRA balance (pro-rata violation!)",
      run: () => {
        const f = D.IRC__408__ProRataIraBasis.Facts.create_Facts(bn(7000), bn(0), bn(0), bn(93000), bn(0), bn(0), bn(0), bn(7000), bn(0), bn(0), bn(0));
        const r = D.IRC__408__ProRataIraBasis.ReturnSnapshot.create_ReturnSnapshot(bn(7000), bn(0), bn(7000), bn(0), bn(7000), bn(93000), bn(0), bn(7000), bn(100000), bn(10000), bn(7000), bn(0), bn(7000), bn(0), bn(0), bn(0), bn(0), bn(7000), bn(7000), bn(0));
        return D.IRC__408__ProRataIraBasis.__default.Check__IRC__408(f, r);
      },
    },
    {
      id: "IRC_408_ProRataIraBasis",
      desc: "Basis conservation leak (ending basis $7,000 instead of $0 after full conversion)",
      run: () => {
        const f = D.IRC__408__ProRataIraBasis.Facts.create_Facts(bn(7000), bn(0), bn(0), bn(0), bn(0), bn(0), bn(0), bn(7000), bn(0), bn(0), bn(0));
        const r = D.IRC__408__ProRataIraBasis.ReturnSnapshot.create_ReturnSnapshot(bn(7000), bn(0), bn(7000), bn(0), bn(7000), bn(0), bn(0), bn(7000), bn(7000), bn(10000), bn(7000), bn(0), bn(7000), bn(7000), bn(0), bn(0), bn(0), bn(7000), bn(7000), bn(0));
        return D.IRC__408__ProRataIraBasis.__default.Check__IRC__408(f, r);
      },
    },
  ];

  let negCaught = 0;
  for (const t of negTests) {
    const vs = parseVs(t.run());
    if (vs.length > 0) negCaught += 1;
    else console.log(`MISSED NEGATIVE TEST: ${t.id} — ${t.desc}`);
  }

  console.log("=== WITNESS STRESS-TEST LIVE SWEEP (UNVERIFIED ENGINE TERRITORY) ===");
  console.log("Statute".padEnd(30) + "Checked".padStart(9) + "Passed".padStart(9) + "Viol.".padStart(8) + "Dafny ms".padStart(10));
  console.log("-".repeat(66));
  for (const [id, st] of Object.entries(stats)) {
    console.log(id.padEnd(30) + String(st.checked).padStart(9) + String(st.passed).padStart(9) + String(st.failed).padStart(8) + (st.us / 1000).toFixed(2).padStart(10));
  }
  console.log(`\nCade/Canon §469(c)(7) Decision Predicate tests: ${decisionTests.filter(d => d.pass).length}/${decisionTests.length} passed`);
  console.log(`Injected-bug Witness negative tests: ${negCaught}/${negTests.length} caught`);

  for (const [id, st] of Object.entries(stats)) {
    if (st.viols.length === 0) continue;
    console.log(`\n--- VIOLATIONS TO TRIAGE: ${id} (${st.viols.length}) ---`);
    for (const entry of st.viols) {
      console.log(`  [${entry.scenario}]`);
      for (const v of entry.vs) {
        console.log(`    ${v.clause}: expected=${v.expected}, actual=${v.actual} (${v.reason})`);
      }
    }
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
