/*
 * Schedule CA (540) line 3 column B for a business subject to IRC 280E:
 * "Commercial cannabis activity – Under federal law, deductions for business
 * expenses of a trade or business paid or incurred during the taxable year in
 * conducting commercial cannabis activity are disallowed. California law does
 * not conform. California allows cannabis business licensed under CA MAUCRSA
 * to claim these expenses. Enter the amount of these expenses on line 3,
 * column B" (ca-540-sched-ca-inst-2025::sec::line-3-business-income-or-loss::b04;
 * R&TC 17209(a), ca-rtc-2025::sec::s17209::a). The amount is Schedule C line
 * 28 plus line 30 as figured without the rule (federal/schedule-c/section280E.ts),
 * so California's business income is what it was before the engine applied 280E.
 */

import { getCaCannabisActivityFacts } from "../../../facts/index.js";
import { resolveScheduleCInfo } from "../../../federal/schedule-c/resolveInfo.js";
import { disallowedExpenses } from "../../../federal/schedule-c/section280E.js";
import { deniedBy280E } from "../../../federal/schedule-c/subjectTo280E.js";
import { sum } from "../../../money.js";
import type { ResolverInputs } from "../../../resolverInputs.js";
import { unsupported, type Unsupported } from "../../../types.js";
import type { ScheduleCaFilingInfo } from "./filingInfo.js";

export type Section280EAddBack = number | { gap: string } | { waits: true };

/*
 * With the expenses, California has a loss the federal return does not show,
 * or a larger one. California applies the at-risk and passive loss rules to it
 * (FTB 3801), and the federal Schedule C answers (line G, line 32) were asked
 * for the federal profit only.
 */
export const SECTION_280E_LOSS_GAP =
  "A business subject to IRC 280E has a loss for California once its expenses are allowed (R&TC 17209), and the owner did not materially participate or not all of the investment is at risk: the California loss limits (FTB 3801, the at-risk rules) apply to a loss the federal Schedule C does not show, and the engine does not figure them.";

/*
 * DECISION (2026-12-10, by the author, schedule-ca-3): a business is licensed
 * under CA MAUCRSA when an FTB 4197 cannabis activity fact names it; a
 * business subject to IRC 280E that none names gets no column B amount.
 * - R&TC 17209(a): "Section 280E of the Internal Revenue Code ... shall not
 *   apply to the carrying on of any trade or business that is commercial
 *   cannabis activity by a licensee" (ca-rtc-2025::sec::s17209::a).
 * - R&TC 17201(a): "Part VI of Subchapter B of Chapter 1 of Subtitle A of the
 *   Internal Revenue Code ... shall apply, except as otherwise provided"
 *   (ca-rtc-2025::sec::s17201::a), which brings in section 280E.
 * California conforms to 280E except for a licensee, and FTB 4197 says
 * "Commercial cannabis activities mean businesses licensed under California
 * Medicinal and Adult-Use Cannabis Regulation and Safety Act (CA MAUCRSA)"
 * (ca-4197-inst-2025::sec::taxpayers-operating-a-commercial-cannabis-activity::b01).
 * The activity fact is the engine's statement of a license. Example: an
 * unlicensed seller with $200,000 of expenses keeps a $200,000 larger
 * California income; a licensed one subtracts the $200,000.
 */
function licensedBusinessKeys(inputs: ResolverInputs): Set<string> {
  const activities = getCaCannabisActivityFacts(inputs.facts);
  return new Set(activities.flatMap((fact) => fact.value.businessKey ?? []));
}

/* Column B of line 3 for each licensed business subject to IRC 280E; undefined with none. */
export function section280EAddBack(inputs: ResolverInputs): Section280EAddBack | undefined {
  const schedule = resolveScheduleCInfo(inputs);
  const values = schedule.businesses ?? [];
  const keys = schedule.businessKeys ?? [];
  const licensed = licensedBusinessKeys(inputs);
  const reached = values
    .map((value, index) => ({ value, index }))
    .filter(({ value, index }) => deniedBy280E(value) && licensed.has(keys[index] ?? ""));
  if (reached.length === 0) return undefined;
  const figures = reached.map(({ value, index }) => ({
    value,
    figure: disallowedExpenses(values, index),
  }));
  const gap = figures.find(({ figure }) => figure.kind === "gap")?.figure;
  if (gap?.kind === "gap") return { gap: gap.reason };
  const amounts = figures.flatMap(({ value, figure }) =>
    figure.kind === "amount" ? [{ value, ...figure }] : [],
  );
  const limitedLoss = amounts.some(
    ({ value, profitWithout280E }) =>
      (profitWithout280E ?? 0) < 0 &&
      !(value.materiallyParticipated === true && value.allInvestmentAtRisk === true),
  );
  if (limitedLoss) return { gap: SECTION_280E_LOSS_GAP };
  if (amounts.length < figures.length) return { waits: true };
  return sum(...amounts.map(({ amount }) => amount));
}

/*
 * Line 3 column B (subtraction): the expenses back; nothing in column C.
 *
 * DECISION (2026-12-10, by the author, schedule-ca-4): column B takes the
 * whole of the expenses 280E disallowed, and FTB 3820's reduction stays a
 * column C entry of its own.
 * - Schedule CA: for commercial cannabis, "Enter the amount of these expenses
 *   on line 3, column B" (ca-540-sched-ca-inst-2025::sec::line-3-business-income-or-loss::b04).
 * - FTB 3820: "Any deduction or credit otherwise allowed for any qualified
 *   expenditure must be reduced by the amount of HRCTC credit allowed"
 *   (ca-3820-inst-2025::sec::e-limitations::b01), which FTB 3820 QUESTIONS.md
 *   proposed to net inside column B.
 * Each credit's reduction is its own entry, as for FTB 3548 and FTB 3523
 * (answerLines.ts, decision A149); California AGI is the same either way. In
 * liah: column B $662,622 and column C $74,121, not column B $588,501.
 */
export function section280EColumn(
  info: ScheduleCaFilingInfo,
  side: "subtraction" | "addition",
): number | Unsupported | undefined {
  const addBack = info.caSection280EAddBack;
  if (side === "addition" || addBack === undefined) return 0;
  if (typeof addBack === "number") return addBack;
  return "gap" in addBack ? unsupported(addBack.gap) : undefined;
}
