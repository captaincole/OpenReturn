/*
 * Two inputs of Form 2441 that come from the people on the return: the
 * nontaxable combat pay each person may elect to count as earned income, and
 * the care providers whose payments cannot count because the provider is a
 * barred relative.
 */

import {
  getDependentFacts,
  isW2FactKey,
  SPOUSE_KEYS,
  type DependentCareProviderFact,
  type W2FactValue,
} from "../../facts/index.js";
import { atLeast, sum } from "../../money.js";
import { factsInCategory, text, w2Owner, type ResolverInputs } from "../../resolverInputs.js";
import { ssnOf } from "../../values.js";
import type { DependentCarePersonRow } from "./filingInfo.js";

const COMBAT_PAY_CODE = "Q";

export interface CombatPay {
  taxpayer: number;
  spouse: number;
}

/*
 * "The amount of your nontaxable combat pay should be shown in box 12 of your
 * Form(s) W-2 with code Q" (irs-2441-inst-2025::sec::lines-4-and-5::b02): each
 * person's total, by w2Owner on a joint return (all the taxpayer's otherwise).
 * Undefined with no code Q; a W-2 that cannot be placed waits elsewhere.
 */
export function combatPayByOwner(inputs: ResolverInputs, joint: boolean): CombatPay | undefined {
  const w2s = factsInCategory(inputs, "wages")
    .filter((row) => isW2FactKey(row.key))
    .map((row) => row.value as W2FactValue);
  const codeQ = (w2: W2FactValue) =>
    sum(
      ...(w2.box12 ?? [])
        .filter((entry) => entry.code === COMBAT_PAY_CODE)
        .map((entry) => entry.amount),
    );
  if (!w2s.some((w2) => codeQ(w2) > 0)) return undefined;
  const ownerOf = (w2: W2FactValue) => (joint ? w2Owner(inputs, w2) : "taxpayer");
  const total = (owner: "taxpayer" | "spouse") =>
    sum(...w2s.filter((w2) => ownerOf(w2) === owner).map(codeQ));
  return { taxpayer: total("taxpayer"), spouse: total("spouse") };
}

/*
 * Lines 4, 5, 18 and 19 with the election: "Nontaxable combat pay if you elect
 * to include it in earned income. However, including this income will only
 * give you a larger credit if your (or your spouse's) other earned income is
 * less than the amount entered on line 3" (::lines-4-and-5::b02; line 17 for
 * the exclusion, ::line-18::b01; 26 U.S.C. 21(d)(2)(B) by 32(c)(2)(B)(vi)).
 * Each person elects on their own, so each line takes its person's combat pay
 * when the other earned income is under the limit, and not otherwise.
 */
export function withCombatPay(
  income: { yours: number; spouse: number },
  combatPay: CombatPay | undefined,
  limit: number | undefined,
  joint: boolean,
): { yours: number; spouse: number } {
  if (combatPay === undefined || limit === undefined) return income;
  const elect = (other: number, pay: number) => (pay > 0 && other < limit ? other + pay : other);
  const yours = elect(income.yours, combatPay.taxpayer);
  return { yours, spouse: joint ? elect(income.spouse, combatPay.spouse) : yours };
}

/*
 * A provider whose payments are not qualified expenses: "The person who
 * provided the care wasn't your spouse, the parent of your qualifying child
 * under age 13, or a person you can claim as a dependent", nor "your child who
 * was under age 19" (irs-2441-inst-2025::sec::who-can-take-the-credit-or-exclude::b01;
 * 26 U.S.C. 21(e)(6), 129(c); Treas. Reg. 1.21-4(a)). The return shows the
 * spouse and the dependents by their SSN; the answer barredRelative names the
 * others (the child's other parent, a child under 19 claimed by no one here).
 */
export function barredProviders(
  inputs: ResolverInputs,
  providers: ReadonlyArray<DependentCareProviderFact>,
): DependentCareProviderFact[] {
  const known = new Set(
    [
      ssnOf(text(inputs, SPOUSE_KEYS.ssn)),
      ...getDependentFacts(inputs.facts).map(({ dependent }) =>
        ssnOf(dependent.ssn ?? dependent.tin),
      ),
    ].filter((each): each is NonNullable<typeof each> => each !== undefined),
  );
  const isKnown = (tin: string | undefined) => {
    const number = ssnOf(tin);
    return number !== undefined && known.has(number);
  };
  return providers.filter(
    ({ provider }) => provider.barredRelative === true || isKnown(provider.tin),
  );
}

export const BARRED_SPLIT_GAP =
  "A care provider is a barred relative (the spouse, a dependent, a child under 19 or the child's other parent) and there are two or more qualifying persons: which person's expenses on line 2 column (d) the payments were part of is not recorded.";

/* Line 2 column (d) asks for each person's cost, including a stated zero (2025 instructions, p. 4). */
export function needsCareCost(row: DependentCarePersonRow): boolean {
  return !Number.isFinite(row.expensesPaid);
}

/*
 * Line 2 column (d) less the payments to barred providers: with one qualifying
 * person, that person's expenses less the payments (not below 0); with more,
 * unchanged, and the split is a gap (BARRED_SPLIT_GAP).
 */
export function lessBarredPayments(
  rows: DependentCarePersonRow[],
  barred: ReadonlyArray<DependentCareProviderFact>,
): { rows: DependentCarePersonRow[]; splitGap: boolean } {
  const paid = sum(...barred.map(({ provider }) => provider.amountPaid));
  if (paid === 0) return { rows, splitGap: false };
  if (rows.length !== 1) return { rows, splitGap: rows.length > 1 };
  const [only] = rows as [DependentCarePersonRow];
  if (needsCareCost(only)) return { rows, splitGap: false };
  return {
    rows: [{ ...only, expensesPaid: atLeast(0, only.expensesPaid - paid) }],
    splitGap: false,
  };
}
