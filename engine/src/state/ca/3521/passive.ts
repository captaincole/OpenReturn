/*
 * FTB 3521 line 5 as FTB 3801-CR rows. "If any part of the amount on line 4
 * is from a passive activity, you must complete form FTB 3801-CR ... to
 * determine your allowable credit. Complete form FTB 3801-CR ... before
 * completing the rest of this form" (ca-3521-inst-2025::sec::part-i-available-credit::b02).
 * Each passive credit of line 5 becomes a 2025 credit (column (a)) of code 172
 * on FTB 3801-CR, so the credit has one source: FTB 3521.
 *
 * A building the taxpayer owns is a rental real estate activity, so its credit
 * is passive (resolveInfo.ts) and goes on Worksheet 2 or 3 by the year it was
 * placed in service (ca-3801cr-inst-2025::sec::line-2a-through-line-2c::b01,
 * ::line-3a-through-line-3c::b01). Each building is its own activity, named
 * with its BIN, as federal Form 8586 does (federal/8586/form3800.ts). A K-1
 * credit is an activity named for its entity.
 */

import {
  CA_LOW_INCOME_HOUSING_CODE,
  type CaPassiveCreditFact,
  type PassiveCreditActivity,
} from "../../../facts/index.js";
import type { ResolverInputs } from "../../../resolverInputs.js";
import { yearOfMonth } from "./lines.js";
import { resolve3521Info } from "./resolveInfo.js";

/* Worksheet 2 takes a building "placed in service before 1990" (::line-2a-through-line-2c::b01). */
const FIRST_YEAR_OF_WORKSHEET_3 = 1990;

const factOf = (
  key: string,
  amount: number,
  activity: PassiveCreditActivity,
): CaPassiveCreditFact => ({
  key,
  value: { creditCode: CA_LOW_INCOME_HOUSING_CODE, column: "current", amount, activity },
});

/* The name of a building's activity on FTB 3801-CR's worksheets. */
export const buildingActivityName = (bin: string) => `Low-income housing building ${bin}`;

/*
 * Line 5's credits as FTB 3801-CR facts, while FTB 3521 files and line 5 is
 * known; none while it waits or has a gap (line 5 shows why).
 */
export function lowIncomeHousingPassiveFacts(inputs: ResolverInputs): CaPassiveCreditFact[] {
  const form = resolve3521Info(inputs).form3521;
  if (form === undefined || form.figures.line5 === undefined) return [];
  const buildings = form.buildings.flatMap((row) => {
    if ((row.credit ?? 0) <= 0) return [];
    const year = yearOfMonth(row.placedInService ?? "");
    const activity = {
      name: buildingActivityName(row.buildingIdentificationNumber ?? ""),
      rentalRealEstate: true,
      before1990: year === undefined ? undefined : year < FIRST_YEAR_OF_WORKSHEET_3,
    };
    return [factOf(row.factKey, row.credit as number, activity)];
  });
  const passThrough = form.passThroughRows.flatMap((row) =>
    row.passive === true && (row.credit ?? 0) > 0
      ? [
          factOf(row.factKey, row.credit as number, {
            name: row.entityName ?? "",
            rentalRealEstate: true,
            before1990: row.before1990,
            publiclyTradedPartnership: row.publiclyTradedPartnership,
          }),
        ]
      : [],
  );
  return [...buildings, ...passThrough];
}

/* FTB 3521 line 5 while it is not a number: its gap, or the facts it waits on. */
export interface LowIncomeHousingHold {
  gap?: string;
  waitingKeys: string[];
}

/*
 * Why line 5's credits are not on FTB 3801-CR yet (lowIncomeHousingPassiveFacts
 * gives none then): undefined when FTB 3521 does not file or line 5 is known.
 * FTB 3801-CR shows the gap, or waits on the same facts, so its totals never
 * leave the credit out.
 */
export function lowIncomeHousingHold(inputs: ResolverInputs): LowIncomeHousingHold | undefined {
  const form = resolve3521Info(inputs).form3521;
  if (form === undefined || form.figures.line5 !== undefined) return undefined;
  if (form.passiveGap) return { gap: form.passiveGap, waitingKeys: [] };
  const waitingKeys = [
    ...form.buildings.filter((row) => row.credit === undefined).map((row) => row.factKey),
    ...form.passThroughRows
      .filter((row) => row.passive === undefined || row.credit === undefined)
      .map((row) => row.factKey),
  ];
  return { waitingKeys };
}
