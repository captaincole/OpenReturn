/*
 * What Form 4684 Section B sends to Form 4797 (4684/receivers.ts): line 39 to
 * line 3, lines 31 and 38a to line 14, and line 35 column (b)(ii) for line 18a.
 * Line 39's gain makes Form 4797 file; lines 31 and 38a reach it only when it is
 * otherwise required, else Schedule 1 line 4 takes them (line-31::b01, line-38a::b01).
 */

import type { ResolverInputs } from "../../resolverInputs.js";
import { sectionBNeedsForm4797, sectionBSends } from "../4684/receivers.js";
import { resolve4684Info } from "../4684/resolveInfo.js";
import type { Form4797Activities } from "./activities.js";
import type { CasualtyAmounts } from "./lines.js";

/*
 * A casualty amount on line 3 or 14 names no Schedule C business or rental, so
 * QBI and Form 8960 line 5b cannot place it (4684/QUESTIONS.md, Pattern change).
 */
export const CASUALTY_ACTIVITY_GAP =
  "Form 4684 Section B sends an amount to Form 4797 lines 3 or 14, and the casualty fact names no activity, so its share of a business's QBI or of Form 8960 line 5b is not known.";

export interface CasualtyFeeds {
  /* The Section B and Section C fact keys, for the must-file rule and the fact count. */
  keys: string[];
  /* Line 39's gain: Form 4797 must file. */
  requiresForm4797: boolean;
  /* What lines 3, 14 and 18a take; undefined with no Section B. */
  amounts: CasualtyAmounts | undefined;
  /* Section B's gap: lines 3, 7–18b and what they send are a gap. */
  gap: string | undefined;
}

export function casualtyFeeds(inputs: ResolverInputs): CasualtyFeeds {
  const info = resolve4684Info(inputs);
  const totals = info.form4684SectionB;
  const sends = sectionBSends(totals);
  const keys = [
    ...(info.ponziThefts ?? []).map((scheme) => scheme.factKey),
    ...(info.businessCasualtyEvents ?? []).map((event) => event.factKey),
  ];
  const amounts = sends && {
    line3: sends.form4797Line3,
    line14: sends.ordinary,
    line35IncomeProducing: sends.line35IncomeProducing,
    waits: sends.waits && sends.gap === undefined,
  };
  return { keys, requiresForm4797: sectionBNeedsForm4797(totals), amounts, gap: sends?.gap };
}

/* A casualty amount on line 3 or 14 holds every activity's amounts. */
export function withCasualtyGap<T extends Pick<Form4797Activities, "ordinaryGap" | "totalGap">>(
  activities: T,
  amounts: CasualtyAmounts | undefined,
): T {
  if (amounts?.line3 === undefined && amounts?.line14 === undefined) return activities;
  return {
    ...activities,
    ordinaryGap: activities.ordinaryGap ?? CASUALTY_ACTIVITY_GAP,
    totalGap: activities.totalGap ?? CASUALTY_ACTIVITY_GAP,
  };
}
