/*
 * The income a boycott adds to the return: Schedule C (Form 5713) lines 3a(5)
 * and 3b, a controlled foreign corporation's boycott income, which is subpart
 * F income (section 952(a)(3)), and lines 4a(3) and 4b, an IC-DISC's boycott
 * income, which is a deemed distribution taxable as a dividend (section
 * 995(b)(1)(F)(ii)). Pure functions of the resolver inputs over the Form 5713
 * family (family.ts), the same arithmetic as the schedule's lines
 * (bindings.ts, lines.ts), so the forms that take the income (Form 5471,
 * Schedule 1, Form 1040 and its Schedule B) read it with no import cycle.
 */

import {
  participatesInBoycott,
  type InternationalBoycottReportValue,
} from "../../facts/kinds/internationalBoycott.js";
import { readInternationalBoycottTaxEffect } from "../../facts/kinds/internationalBoycottTaxEffect.js";
import { roundDollars } from "../../money.js";
import type { ResolverInputs } from "../../resolverInputs.js";
import { resolve5713ScheduleBInfo } from "../5713-schedule-b/resolveInfo.js";
import type { ScheduleBColumnTotals } from "../5713-schedule-b/totals.js";
import { anyControlledForeignCorporation } from "../5713/lines.js";
import { resolve5713Info } from "../5713/resolveInfo.js";
import { boycottSchedulesOf, scheduleCFiles, type BoycottSchedules } from "./family.js";
import { icDiscLines, subpartFLines } from "./lines.js";

/* An amount (0 with none), the reason it is a gap, or "waits" while an answer is missing. */
export type BoycottIncome = { amount: number } | { gap: string } | "waits";

/* Line 3b's part from the operations of one entity of the report, with its cents (Schedule B column (5)). */
export interface EntityBoycottIncome {
  entityId: string;
  amount: number;
}

/* The CFC boycott income; with specific attribution, the parts of each entity too. */
export type CfcBoycottIncome =
  { amount: number; byEntity?: EntityBoycottIncome[] } | { gap: string } | "waits";

const NONE = { amount: 0 };

/* The income is an amount: not a gap, not a wait. */
export const hasAmount = (income: BoycottIncome): income is { amount: number } =>
  typeof income === "object" && "amount" in income;

const NO_REPORT =
  "Schedule C (Form 5713) files by decision, but Form 5713 has no report it can read, so the income the boycott adds (lines 3 and 4) is not known (irs-5713-schc-form-2025::sec::face-page-1::b01).";
const MALFORMED =
  "The international_boycott.tax_effect fact is malformed, so Schedule C (Form 5713) cannot figure the income the boycott adds (lines 3 and 4): record it again.";

interface Participation {
  report: InternationalBoycottReportValue;
  schedules: BoycottSchedules;
}

/* Schedule C files for a boycott participation; else what the income is. */
function participationOf(inputs: ResolverInputs): Participation | BoycottIncome {
  const schedules = boycottSchedulesOf(inputs);
  if (!scheduleCFiles(inputs, schedules)) return NONE;
  const report = resolve5713Info(inputs).form5713?.value;
  if (report === undefined) return { gap: NO_REPORT };
  if (!participatesInBoycott(report)) return NONE;
  if (readInternationalBoycottTaxEffect(inputs.facts).malformedKey !== undefined) {
    return { gap: MALFORMED };
  }
  return { report, schedules };
}

const isParticipation = (value: Participation | BoycottIncome): value is Participation =>
  typeof value === "object" && "report" in value;

/* The factor of Schedule A line 3 (family.ts): a gap's reason, a wait, or the amount it gives. */
function byFactor(
  factor: number | string | undefined,
  use: (factor: number) => number,
): BoycottIncome {
  if (typeof factor === "string") return { gap: factor };
  return factor === undefined ? "waits" : { amount: use(factor) };
}

/* Schedule B line o (federal/5713-schedule-b/totals.ts): a gap's reason, a wait, or one column rounded. */
function byTotals(
  totals: BoycottSchedules["totals"],
  pick: (totals: ScheduleBColumnTotals) => number | undefined,
): BoycottIncome {
  if (typeof totals === "string") return { gap: totals };
  return totals === undefined ? "waits" : { amount: roundDollars(pick(totals) ?? 0) };
}

/*
 * Line 3b's parts by entity: each Schedule B row's column (5), added for the
 * entity that has the operation (Form 5713's report names it). A row with no
 * entity is the taxpayer's own operation.
 */
function entityParts(
  inputs: ResolverInputs,
  report: InternationalBoycottReportValue,
): EntityBoycottIncome[] {
  const copies = resolve5713ScheduleBInfo(inputs).form5713ScheduleB?.copies ?? [];
  const parts = new Map<string, number>();
  for (const row of copies.flatMap((copy) => copy.rows)) {
    const operation = report.operations.find((each) => each.id === row.operationId);
    const entityId = operation?.entityId;
    if (entityId === undefined || row.subpartFIncome === undefined) continue;
    parts.set(entityId, (parts.get(entityId) ?? 0) + row.subpartFIncome);
  }
  return [...parts].map(([entityId, amount]) => ({ entityId, amount }));
}

/*
 * Line 3a(5) or 3b: "Prorated share of subpart F international boycott
 * income" (irs-5713-schc-form-2025::sec::face-page-1::b02, b03), with a Yes on
 * Form 5713 line 7b. 0 with no participation, no CFC, or no amount; waits
 * while the method, the factor, the shares or Schedule B wait.
 */
export function cfcBoycottIncome(inputs: ResolverInputs): CfcBoycottIncome {
  const participation = participationOf(inputs);
  if (!isParticipation(participation)) return participation;
  const { report, schedules } = participation;
  const cfc = anyControlledForeignCorporation(report);
  if (cfc === false) return NONE;
  if (cfc === undefined || schedules.method === undefined) return "waits";
  if (schedules.method === "boycott_factor") {
    const { taxEffect } = readInternationalBoycottTaxEffect(inputs.facts);
    const total = taxEffect?.value.cfcTotalIncomeShare;
    const included = taxEffect?.value.cfcIncludedIncomeShare;
    if (total === undefined || included === undefined) return "waits";
    return byFactor(schedules.factor, (factor) => subpartFLines(total, included, factor).line3a5);
  }
  const amount = byTotals(schedules.totals, (totals) => totals.subpartFIncome);
  if (!hasAmount(amount)) return amount;
  return { amount: amount.amount, byEntity: entityParts(inputs, report) };
}

/*
 * Line 4a(3) or 4b, the IC-DISC's boycott income, before the question of who
 * reports it: with a Yes on Form 5713 line 7c (ownsIcDiscStock), "Multiply
 * line 4a(1) by line 4a(2)", or Schedule B line o, column (6)
 * (irs-5713-schc-form-2025::sec::face-page-1::b03).
 */
export function icDiscBoycottAmount(inputs: ResolverInputs): BoycottIncome {
  const participation = participationOf(inputs);
  if (!isParticipation(participation)) return participation;
  const { report, schedules } = participation;
  if (report.ownsIcDiscStock === false) return NONE;
  if (report.ownsIcDiscStock === undefined || schedules.method === undefined) return "waits";
  if (schedules.method === "boycott_factor") {
    const share = report.icDiscDeferralShare;
    if (share === undefined) return "waits";
    return byFactor(schedules.factor, (factor) => icDiscLines(share, factor).line4a3);
  }
  return byTotals(schedules.totals, (totals) => totals.icDiscIncome);
}

/* The IC-DISC amount waits for the question of who reports it: an amount above 0 and no answer. */
export function icDiscAnswerMissing(inputs: ResolverInputs): boolean {
  const amount = icDiscBoycottAmount(inputs);
  if (!hasAmount(amount) || amount.amount <= 0) return false;
  const { taxEffect } = readInternationalBoycottTaxEffect(inputs.facts);
  return taxEffect?.value.icDiscReportsBoycottIncome === undefined;
}

/*
 * The IC-DISC's boycott income that the shareholder reports as a dividend on
 * Form 1040 line 3b. The schedule: "Enter this amount here and the IC-DISC
 * will include it on line 10, Part I, Schedule J, Form 1120-IC-DISC"
 * (irs-5713-schc-form-2025::sec::face-page-1::b03), so the IC-DISC's own
 * deemed distribution carries it; but an IC-DISC whose tax year differs from
 * its controlled group's "does not need to amend its return ... the
 * shareholder must include in income the prorated share of income
 * attributable to boycott operations shown on line 4a(3)"
 * (::other-requirements::b01). The tax-effect fact says which: 0 when the
 * IC-DISC reports it, the amount when it does not, and waits for the answer.
 *
 * DECISION (2026-12-11, by the author, 5713-schedule-c-3): the shareholder
 * includes the whole line 4a(3) or 4b amount, with no cap at the IC-DISC's
 * earnings and profits. The schedule says "the shareholder must include in
 * income the prorated share of income attributable to boycott operations
 * shown on line 4a(3)" (irs-5713-schc-form-2025::sec::other-requirements::b01).
 * The statute treats the shareholder as receiving "his pro rata share of the
 * sum (or, if smaller, the earnings and profits for the taxable year)" of the
 * deemed distribution items (usc-26-2025::sec::s995::b-1). The engine follows
 * the schedule, the form's own text, and line 4b counts the same as line
 * 4a(3): the specifically attributable amount replaces the factor's amount
 * (usc-26-2025::sec::s999::c-2). The cap is the IC-DISC's computation on its
 * Schedule J, which the engine does not have.
 */
export function icDiscBoycottDividend(inputs: ResolverInputs): BoycottIncome {
  const amount = icDiscBoycottAmount(inputs);
  if (!hasAmount(amount) || amount.amount <= 0) return amount;
  const { taxEffect } = readInternationalBoycottTaxEffect(inputs.facts);
  const reported = taxEffect?.value.icDiscReportsBoycottIncome;
  if (reported === undefined) return "waits";
  return reported ? NONE : amount;
}

/* For Form 8960's who-must-file bounds: the dividend, or Infinity while it waits or is a gap. */
export function icDiscBoycottDividendUpperBound(inputs: ResolverInputs): number {
  const income = icDiscBoycottDividend(inputs);
  return hasAmount(income) ? income.amount : Infinity;
}
