/*
 * Part I line 7: "Did you have earned income, such as wages, salaries, or
 * self-employment income?" (irs-8379-face-2025::sec::face-part-i::b02). Line 8
 * then asks about the earned income credit and the additional child tax
 * credit, so the engine reads "earned income" as those credits define it:
 * "wages, salaries, tips, and other employee compensation ... plus ... net
 * earnings from self-employment" (usc-26-2025::sec::s32::c-2-A; section 24(d)
 * takes the same meaning). A net loss from self-employment reduces it, so a
 * spouse whose only business lost money has none.
 */

import { sum } from "../../money.js";
import type { ResolverInputs } from "../../resolverInputs.js";
import { disabilityPensions, disabilityWages } from "../1040/disabilityPensions.js";
import { tipIncomeNotOnLine1a } from "../4137/lines.js";
import { resolve4137Info } from "../4137/resolveInfo.js";
import { totalWages } from "../8919/lines.js";
import { resolve8919Info } from "../8919/resolveInfo.js";
import { passThroughEntitiesOnReturn } from "../passThrough/items.js";
import { hasSelfEmployment, selfEmploymentParts } from "../schedule-se/person.js";

type Owner = "taxpayer" | "spouse";

/*
 * The person's Form 8919 line 6 (Form 1040 line 1g); 0 with none, undefined
 * while a firm's pay cannot be placed with a spouse (Form 8919 asks).
 */
function uncollectedWages(inputs: ResolverInputs, owner: Owner): number | undefined {
  const filers = resolve8919Info(inputs).form8919Filers;
  if (filers === undefined) return undefined;
  return sum(
    ...filers.filter((filer) => filer.owner === owner).map((filer) => totalWages(filer.rows)),
  );
}

/*
 * The person's tips not on a W-2 (Form 4137, Form 1040 line 1c); 0 with none,
 * undefined while a tip record cannot be placed. Tips only in months under $20
 * file no Form 4137 and are not counted here.
 */
function unreportedTips(inputs: ResolverInputs, owner: Owner): number | undefined {
  const filers = resolve4137Info(inputs).form4137Filers;
  if (filers === undefined) return undefined;
  return sum(
    ...filers
      .filter((filer) => filer.owner === owner)
      .map((filer) => tipIncomeNotOnLine1a(filer.rows)),
  );
}

/*
 * The person's net earnings from self-employment: Schedule SE lines 4a and 4b
 * (a loss on line 3 stays negative on line 4a); 0 with no business or farm,
 * undefined while a profit is not known (Schedule C or F asks).
 */
function selfEmploymentEarnings(inputs: ResolverInputs, owner: Owner): number | undefined {
  const parts = selfEmploymentParts(inputs, owner);
  if (!hasSelfEmployment(parts)) return 0;
  if (!parts.regularKnown) return undefined;
  return sum(parts.lines.line4a, parts.lines.line4b);
}

/*
 * A partner's net earnings from self-employment, Schedule K-1 (Form 1065)
 * box 14 code A, of each K-1 the holding gives this person (the taxpayer's
 * when it names no one); undefined while a K-1 with that box has no holding.
 */
function partnerEarnings(inputs: ResolverInputs, owner: Owner): number | undefined {
  const { entities } = passThroughEntitiesOnReturn(inputs.facts, true);
  const earning = entities.filter((entity) =>
    entity.items.some((item) => item.type === "self_employment_earnings"),
  );
  if (earning.some((entity) => entity.holding === undefined)) return undefined;
  const own = earning.filter((entity) => (entity.holding?.owner ?? "taxpayer") === owner);
  return sum(
    ...own.flatMap((entity) =>
      entity.items
        .filter((item) => item.type === "self_employment_earnings")
        .map((item) => item.amount),
    ),
  );
}

/*
 * The person's earned income: W-2 box 1, Form 8919 wages, unreported tips, a
 * disability pension before the minimum retirement age (Form 1040 line 1h),
 * and net earnings from self-employment. Undefined while a part waits.
 */
export function earnedIncomeOf(
  inputs: ResolverInputs,
  owner: Owner,
  w2Wages: number,
): number | undefined {
  const parts = [
    w2Wages,
    uncollectedWages(inputs, owner),
    unreportedTips(inputs, owner),
    disabilityWages(disabilityPensions(inputs), owner),
    selfEmploymentEarnings(inputs, owner),
    partnerEarnings(inputs, owner),
  ];
  return parts.some((part) => part === undefined) ? undefined : sum(...parts);
}
