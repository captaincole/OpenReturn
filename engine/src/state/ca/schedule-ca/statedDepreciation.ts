/*
 * Schedule CA (540) lines 3, 5 and 6 for an activity whose depreciation is
 * stated as one amount, with no Form 4562 answers: a Schedule C business
 * (line 13), a Schedule E rental (line 18), a Form 4835 farm rental (line 12)
 * or a Schedule F farm (line 14). FTB 3885A cannot figure California's
 * depreciation from one amount, and California's can differ: "Adjustments to
 * federal business income or loss you reported in column A generally are
 * necessary because of the difference between California and federal law
 * relating to depreciation methods, special credits, and accelerated
 * write-offs" (ca-540-sched-ca-inst-2025::sec::line-3-business-income-or-loss::b01;
 * line 5, ::line-5-rental-real-estate-royalties-partnerships-s-corporations-trusts-etc::b01;
 * line 6, ::line-6-farm-income-or-loss::b01). So the taxpayer states
 * California's amount (californiaDepreciation on the activity's fact), and the
 * difference goes to column C when federal is more, column B when California
 * is more, as FTB 3885A line 8a and line 8b do
 * (ca-3885a-inst-2025::sec::line-8a-and-line-8b::b01).
 */

import {
  businessesOnReturn,
  farmsOnReturn,
  getFarmRentalFacts,
  rentalsOnReturn,
} from "../../../facts/index.js";

/* One activity with a stated federal depreciation amount above 0. */
export interface StatedDepreciation {
  /* Line 3 (business), line 5 (rental, farm rental) or line 6 (farm). */
  kind: "business" | "rental" | "farm";
  factKey: string;
  federal: number;
  /* californiaDepreciation; undefined while it is not stated. */
  california: number | undefined;
  /* A business the owner does not materially participate in; undefined while unknown. */
  passive?: boolean;
}

const above0 = (amount: number | undefined): amount is number => amount !== undefined && amount > 0;

/* Every activity of the return whose depreciation is stated as one amount. */
export function statedDepreciationActivities(
  facts: Parameters<typeof businessesOnReturn>[0],
  joint: boolean,
): StatedDepreciation[] {
  const businesses = businessesOnReturn(facts, joint).businesses.flatMap(({ key, value }) => {
    const federal = value.expenses?.depreciation;
    if (value.depreciation !== undefined || !above0(federal)) return [];
    const participated = value.materiallyParticipated;
    const passive = participated === undefined ? undefined : !participated;
    const kind = "business" as const;
    return [{ kind, factKey: key, federal, california: value.californiaDepreciation, passive }];
  });
  const rentals = rentalsOnReturn(facts, joint).properties.flatMap(({ key, value }) => {
    const federal = value.expenses?.depreciationOrDepletion;
    if (value.depreciation !== undefined || !above0(federal)) return [];
    return [
      { kind: "rental" as const, factKey: key, federal, california: value.californiaDepreciation },
    ];
  });
  const farmRentals = getFarmRentalFacts(facts).flatMap(({ key, value }) => {
    const federal = value.expenses?.depreciation;
    if (!above0(federal)) return [];
    return [
      { kind: "rental" as const, factKey: key, federal, california: value.californiaDepreciation },
    ];
  });
  const farms = farmsOnReturn(facts, joint).farms.flatMap(({ key, value }) => {
    const federal = value.expenses?.depreciation;
    if (!above0(federal)) return [];
    return [
      { kind: "farm" as const, factKey: key, federal, california: value.californiaDepreciation },
    ];
  });
  return [...businesses, ...rentals, ...farmRentals, ...farms];
}

/* Federal more is column C (an addition), California more is column B (a subtraction). */
export function statedDifference(activity: StatedDepreciation & { california: number }) {
  const difference = activity.federal - activity.california;
  return {
    subtraction: difference < 0 ? -difference : 0,
    addition: difference > 0 ? difference : 0,
  };
}

/* The activities whose California amount is not stated: their facts are the missing inputs. */
export const unstatedKeys = (activities: StatedDepreciation[]) =>
  activities.filter((activity) => activity.california === undefined).map((each) => each.factKey);
