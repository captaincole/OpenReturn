/*
 * Live Witness Stress-Test Sweep across Unverified TY2025 OpenReturn Scenarios
 *
 * Tests 1 blind-authored Witness module (0% Lean 4 coverage in engine). `sweep469pl.ts` checks Form 8582,
 * and `sweep1091.ts` checks the wash sales of Form 8949.
 *   1. IRC_461l_ExcessBusinessLoss — Form 461 + Business Activity Witness + NOL Carryforward
 *
 * Plus 2 injected-bug Witness negative tests.
 *
 * Every form field ID is validated against OpenReturn's real form catalog via `sweepHelpers.ts`,
 * and `SweepTracker.finish(...)` exits non-zero on ANY scenario violation or missed
 * negative test.
 */

import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

import scenariosMod from "../../../../engine/tests/scenarios/index.js";
import { evaluateScenarioForms } from "../../scripts/savedReturns.js";
import { optNum as catOptNum, SweepTracker } from "../../scripts/sweepHelpers.js";

const { loadScenarios } =
  scenariosMod as typeof import("../../../../engine/tests/scenarios/index.js");

const __dirname = dirname(fileURLToPath(import.meta.url));
const worktreeRoot = resolve(__dirname, "../../../..");

const bundlePath = resolve(__dirname, "../../generated/IrsChecker.js");
const bundleCode = readFileSync(bundlePath, "utf8");
const formalReq = createRequire(resolve(worktreeRoot, "formal/package.json"));

const dafny: Record<string, any> = vm.runInNewContext(
  `${bundleCode}\n;({ _dafny, BigNumber, TaxCore, IrsChecker, IRC__461l__ExcessBusinessLoss })`,
  { require: formalReq, console, process, Buffer },
);

const bn = (amount: number) => new dafny.BigNumber(Math.trunc(amount));
const toSeq = (items: any[]) => dafny._dafny.Seq.of(...items);
const toStr = (scenarioStatus: string) => dafny._dafny.Seq.UnicodeFromString(scenarioStatus);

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
  IRC_461l_ExcessBusinessLoss: { checked: 0, passed: 0, failed: 0, skipped: 0, us: 0, viols: [] },
};

const tracker = new SweepTracker();

function runCheck(id: string, scenario: string, fn: () => any) {
  const st = stats[id];
  const t0 = performance.now();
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
}

async function main() {
  const all = await loadScenarios();
  const ty2025 = all.filter(
    (scenarioStatus) => scenarioStatus.taxYear === 2025 && !scenarioStatus.skip,
  );
  const targetForms = new Set(["form-461"]);
  const relevant = ty2025.filter((scenarioStatus) =>
    scenarioStatus.forms.some((fact) => targetForms.has(fact.formId)),
  );
  console.log(`Sweeping ${relevant.length} scenarios covering Form 461...\n`);

  for (const scenarioStatus of relevant) {
    const res = await evaluateScenarioForms(scenarioStatus);
    const statusStr = (res as any).filingInfo?.filingStatus ?? "single";
    const status = toDafnyStatus(statusStr);
    const forms = res.forms;

    /*
     * -----------------------------------------------------------------------
     * 1. IRC § 461(l) Excess Business Loss (Form 461)
     * -----------------------------------------------------------------------
     */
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

      const Cat = dafny.IRC__461l__ExcessBusinessLoss.ActivityCategory;
      const Item = dafny.IRC__461l__ExcessBusinessLoss.BusinessActivityItem;
      const capLossAddback = l3 < 0 ? -l3 : 0;
      const extraNonBizLoss = Math.max(0, l11 - capLossAddback);
      const l5Biz = l5 - l10 + extraNonBizLoss;
      const acts: any[] = [];
      if (l2 !== 0)
        acts.push(
          Item.create_BusinessActivityItem(
            toStr("schC"),
            Cat.create_Line2__ScheduleC(),
            bn(l2),
            true,
            false,
          ),
        );
      if (l3 !== 0)
        acts.push(
          Item.create_BusinessActivityItem(
            toStr("cap"),
            Cat.create_Line3__CapitalGainOrLoss(),
            bn(l3),
            true,
            false,
          ),
        );
      if (l4 !== 0)
        acts.push(
          Item.create_BusinessActivityItem(
            toStr("f4797"),
            Cat.create_Line4__Form4797(),
            bn(l4),
            true,
            false,
          ),
        );
      if (l5Biz !== 0)
        acts.push(
          Item.create_BusinessActivityItem(
            toStr("schE_biz"),
            Cat.create_Line5__ScheduleE(),
            bn(l5Biz),
            true,
            false,
          ),
        );
      if (l10 > 0)
        acts.push(
          Item.create_BusinessActivityItem(
            toStr("nb_inc"),
            Cat.create_Line5__ScheduleE(),
            bn(l10),
            false,
            false,
          ),
        );
      if (extraNonBizLoss > 0)
        acts.push(
          Item.create_BusinessActivityItem(
            toStr("nb_loss"),
            Cat.create_Line5__ScheduleE(),
            bn(-extraNonBizLoss),
            false,
            false,
          ),
        );
      if (l6 !== 0)
        acts.push(
          Item.create_BusinessActivityItem(
            toStr("schF"),
            Cat.create_Line6__ScheduleF(),
            bn(l6),
            true,
            false,
          ),
        );
      if (l8 !== 0)
        acts.push(
          Item.create_BusinessActivityItem(
            toStr("other"),
            Cat.create_Line8__OtherTradeOrBusiness(),
            bn(l8),
            true,
            false,
          ),
        );

      const sch1 = fieldsOf(forms, "schedule-1");
      const l8p = num(sch1, "schedule-1.0.line.8p");
      const ebl = l16 < 0 ? -l16 : 0;

      const bizCapGain = Math.max(0, l3);
      const facts = dafny.IRC__461l__ExcessBusinessLoss.Facts.create_Facts(
        status,
        true,
        true,
        true,
        toSeq(acts),
        bn(bizCapGain),
        bn(bizCapGain),
      );
      const snap = dafny.IRC__461l__ExcessBusinessLoss.ReturnSnapshot.create_ReturnSnapshot(
        bn(l2),
        bn(l3),
        bn(l4),
        bn(l5),
        bn(l6),
        bn(l8),
        bn(l9),
        bn(l10),
        bn(l11),
        bn(l12),
        bn(l13),
        bn(l14),
        bn(l15),
        bn(l16),
        bn(l8p > 0 ? l8p : ebl),
        bn(ebl),
        bn(ebl),
      );
      const pol = dafny.IRC__461l__ExcessBusinessLoss.ThresholdRule.create_RevProc2024__40__2025();
      runCheck("IRC_461l_ExcessBusinessLoss", scenarioStatus.name, () =>
        dafny.IRC__461l__ExcessBusinessLoss.__default.Check__IRC__461l(facts, pol, snap),
      );
    }
  }

  /*
   * -------------------------------------------------------------------------
   * 2. Injected-Bug Witness Negative Tests
   * -------------------------------------------------------------------------
   */
  const singleStatus = dafny.TaxCore.FilingStatus.create_Single();
  const negTests: Array<{ id: string; desc: string; run: () => any }> = [
    {
      id: "IRC_461l_ExcessBusinessLoss",
      desc: "Dropped $87,000 excess business loss addback on Single -$400k Sch C",
      run: () => {
        const item =
          dafny.IRC__461l__ExcessBusinessLoss.BusinessActivityItem.create_BusinessActivityItem(
            toStr("c"),
            dafny.IRC__461l__ExcessBusinessLoss.ActivityCategory.create_Line2__ScheduleC(),
            bn(-400000),
            true,
            false,
          );
        const madeFacts = dafny.IRC__461l__ExcessBusinessLoss.Facts.create_Facts(
          singleStatus,
          true,
          true,
          true,
          toSeq([item]),
          bn(0),
          bn(0),
        );
        const snapshot = dafny.IRC__461l__ExcessBusinessLoss.ReturnSnapshot.create_ReturnSnapshot(
          bn(-400000),
          bn(0),
          bn(0),
          bn(0),
          bn(0),
          bn(0),
          bn(-400000),
          bn(0),
          bn(0),
          bn(0),
          bn(0),
          bn(-400000),
          bn(313000),
          bn(-87000),
          bn(0),
          bn(0),
          bn(0),
        );
        return dafny.IRC__461l__ExcessBusinessLoss.__default.Check__IRC__461l(
          madeFacts,
          dafny.IRC__461l__ExcessBusinessLoss.ThresholdRule.create_RevProc2024__40__2025(),
          snapshot,
        );
      },
    },
    {
      id: "IRC_461l_ExcessBusinessLoss",
      desc: "Allowed -$3,000 capital loss into Form 461 business loss without line 11 addback",
      run: () => {
        const code =
          dafny.IRC__461l__ExcessBusinessLoss.BusinessActivityItem.create_BusinessActivityItem(
            toStr("c"),
            dafny.IRC__461l__ExcessBusinessLoss.ActivityCategory.create_Line2__ScheduleC(),
            bn(-350000),
            true,
            false,
          );
        const cap =
          dafny.IRC__461l__ExcessBusinessLoss.BusinessActivityItem.create_BusinessActivityItem(
            toStr("cap"),
            dafny.IRC__461l__ExcessBusinessLoss.ActivityCategory.create_Line3__CapitalGainOrLoss(),
            bn(-3000),
            true,
            false,
          );
        const madeFacts = dafny.IRC__461l__ExcessBusinessLoss.Facts.create_Facts(
          singleStatus,
          true,
          true,
          true,
          toSeq([code, cap]),
          bn(0),
          bn(0),
        );
        const snapshot = dafny.IRC__461l__ExcessBusinessLoss.ReturnSnapshot.create_ReturnSnapshot(
          bn(-350000),
          bn(-3000),
          bn(0),
          bn(0),
          bn(0),
          bn(0),
          bn(-353000),
          bn(0),
          bn(0),
          bn(0),
          bn(0),
          bn(-353000),
          bn(313000),
          bn(-40000),
          bn(40000),
          bn(40000),
          bn(40000),
        );
        return dafny.IRC__461l__ExcessBusinessLoss.__default.Check__IRC__461l(
          madeFacts,
          dafny.IRC__461l__ExcessBusinessLoss.ThresholdRule.create_RevProc2024__40__2025(),
          snapshot,
        );
      },
    },
  ];

  for (const time of negTests) {
    const vs = parseVs(time.run());
    tracker.recordNeg(vs.length > 0, `${time.id}: ${time.desc}`);
  }

  console.log("=== WITNESS STRESS-TEST LIVE SWEEP (UNVERIFIED ENGINE TERRITORY) ===");
  console.log(
    "Statute".padEnd(30) +
      "Checked".padStart(9) +
      "Passed".padStart(9) +
      "Viol.".padStart(8) +
      "Dafny ms".padStart(10),
  );
  console.log("-".repeat(66));
  for (const [id, st] of Object.entries(stats)) {
    console.log(
      id.padEnd(30) +
        String(st.checked).padStart(9) +
        String(st.passed).padStart(9) +
        String(st.failed).padStart(8) +
        (st.us / 1000).toFixed(2).padStart(10),
    );
  }

  tracker.finish("IRS-Witnesses-2");
}

main().catch((problem) => {
  console.error(problem);
  process.exit(1);
});
