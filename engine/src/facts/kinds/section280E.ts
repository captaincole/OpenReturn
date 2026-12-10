/*
 * Which businesses IRC 280E applies to: "No deduction or credit shall be
 * allowed for any amount paid or incurred during the taxable year in carrying
 * on any trade or business if such trade or business ... consists of
 * trafficking in controlled substances (within the meaning of schedule I and
 * II of the Controlled Substances Act) which is prohibited by Federal law"
 * (usc-26-2025::sec::s280e::text). The business fact states it
 * (subjectToSection280E); federal/schedule-c/section280E.ts applies it.
 */

import {
  CA_HIGH_ROAD_CANNABIS_KEYS,
  type CaHighRoadCannabisBusinessFactValue,
} from "./caHighRoadCannabis.js";
import type { CaCannabisActivityFactValue } from "./caTaxExpenditure.js";

type FactRow = { key: string; value: unknown; category: string };

interface BusinessRow {
  key: string;
  value: { subjectToSection280E?: boolean };
}

/*
 * DECISION (2026-12-10, by the author, facts-4): the business that earns
 * FTB 3820's credit is subject to IRC 280E without its own answer.
 * - FTB 3820: "A qualified taxpayer is a commercial cannabis business that
 *   possesses a Type-10 (retailer) or a Type-12 (micro-business) license"
 *   (ca-3820-inst-2025::sec::b-qualified-taxpayer::b01), and the credit fact
 *   names its business through its FTB 4197 activity (caHighRoadCannabis.ts).
 * - IRC 280E: the rule applies to a business that "consists of trafficking in
 *   controlled substances" (usc-26-2025::sec::s280e::text); a cannabis license
 *   alone does not say that (FTB 4197 QUESTIONS.md item 8: a testing
 *   laboratory is licensed and sells none).
 * A retailer and a micro-business are licensed to sell cannabis, which was a
 * schedule I substance for all of 2025, so the credit fact settles the answer
 * and the engine does not ask it twice; it wins over a stated false. The FTB
 * 4197 activity fact alone does not.
 */
function highRoadBusinessKey(facts: ReadonlyArray<FactRow>): string | undefined {
  const credit = facts.find((row) => row.key === CA_HIGH_ROAD_CANNABIS_KEYS.business)?.value as
    CaHighRoadCannabisBusinessFactValue | undefined;
  if (credit === undefined) return undefined;
  const activity = facts.find((row) => row.key === credit.activityKey)?.value as
    CaCannabisActivityFactValue | undefined;
  return activity?.businessKey;
}

/* Each business, with subjectToSection280E true when FTB 3820's credit fact names it. */
export function withSection280E<T extends BusinessRow>(
  businesses: T[],
  facts: ReadonlyArray<FactRow>,
): T[] {
  const licensedRetailer = highRoadBusinessKey(facts);
  if (licensedRetailer === undefined) return businesses;
  return businesses.map((business) =>
    business.key === licensedRetailer
      ? { ...business, value: { ...business.value, subjectToSection280E: true } }
      : business,
  );
}
