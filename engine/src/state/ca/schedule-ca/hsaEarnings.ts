/*
 * Lines 2b and 3b column C: the year's interest and dividends inside an HSA,
 * which California taxes as they are earned (facts/kinds/caHsaEarnings.ts).
 *
 * Who has an HSA comes from Form 8889: its holders are the people with HSA
 * answers, a W-2 box 12 code W or a Form 1099-SA (federal/8889/resolveInfo.ts),
 * and only while the form files. An HSA with no 2025 activity at all leaves no
 * fact, so the engine cannot see it (QUESTIONS.md, item 10).
 */

import {
  CA_HSA_EARNINGS_KEYS,
  readCaHsaEarnings,
  type CaHsaEarningsFactValue,
  type HsaOwner,
} from "../../../facts/index.js";
import { resolve8889Info } from "../../../federal/8889/resolveInfo.js";
import { roundDollars, sum } from "../../../money.js";
import type { ResolverInputs } from "../../../resolverInputs.js";

/* Both people's earnings added, cents kept; "waits" while a person with an HSA has not stated them. */
export type CaHsaEarnings = { interest: number; dividends: number } | "waits";

export interface HsaEarningsInfo {
  /** Lines 2b and 3b column C: the HSA earnings; undefined when no one on the return has an HSA. */
  caHsaEarnings?: CaHsaEarnings;
}

/* The people with an HSA on the return: Form 8889's holders. */
function hsaOwners(inputs: ResolverInputs): HsaOwner[] {
  return (resolve8889Info(inputs).hsaHolders ?? []).map((holder) => holder.owner);
}

/* The answer of each person with an HSA, by fact key; undefined while not stated. */
export function hsaEarningsAnswers(
  inputs: ResolverInputs,
): Record<string, CaHsaEarningsFactValue | undefined> {
  return Object.fromEntries(
    hsaOwners(inputs).map((owner) => {
      const key = CA_HSA_EARNINGS_KEYS[owner];
      return [key, readCaHsaEarnings(inputs.factByKey.get(key))];
    }),
  );
}

export function resolveHsaEarnings(inputs: ResolverInputs): HsaEarningsInfo {
  const answers = Object.values(hsaEarningsAnswers(inputs));
  if (answers.length === 0) return {};
  if (answers.some((answer) => answer === undefined)) return { caHsaEarnings: "waits" };
  return {
    caHsaEarnings: {
      interest: sum(...answers.map((answer) => answer?.interest)),
      dividends: sum(...answers.map((answer) => answer?.dividends)),
    },
  };
}

/* A stated amount, rounded; blank when 0. */
const above0 = (amount: number) => {
  const rounded = roundDollars(amount);
  return rounded > 0 ? rounded : undefined;
};

/*
 * DECISION (2026-12-10, by the author, schedule-ca-5): the HSA's interest goes
 * on line 2 column C and its dividends on line 3 column C. Text A, Schedule CA
 * line 2: "Enter in column C the interest ... which you received from: ...
 * Interest or other earnings earned from an HSA are not treated as tax
 * deferred. Interest or earnings in an HSA are taxable in the year earned"
 * (ca-540-sched-ca-inst-2025::sec::line-2-taxable-interest::b03), which puts all
 * the earnings on line 2. Text B, FTB Pub. 1001: "Enter the current year
 * interest earned as an adjustment on Schedule CA (540), Part I ... line 2,
 * column C. Enter the current year taxable dividends as an adjustment on
 * Schedule CA (540), Part I ... line 3, column C"
 * (ftb-pub-1001-2025::sec::health-savings-account-hsa::b01). The engine follows
 * Text B: it names a line for each kind of earning, and California AGI is the
 * same either way.
 */
export function hsaInterestAddition(earnings: CaHsaEarnings | undefined): number | undefined {
  return earnings === undefined || earnings === "waits" ? undefined : above0(earnings.interest);
}

/* Line 3 column C: the HSA's taxable dividends (decision schedule-ca-5 above). */
export function hsaDividendAddition(earnings: CaHsaEarnings | undefined): number | undefined {
  return earnings === undefined || earnings === "waits" ? undefined : above0(earnings.dividends);
}
