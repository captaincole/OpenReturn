import { businessesOnReturn, rentalsOnReturn } from "../../facts/index.js";
import type { ScopedDepreciation } from "../../facts/kinds/depreciation.js";
import {
  filingStatusOf,
  missingInputs,
  resolveMustFile,
  type ResolverInputs,
} from "../../resolverInputs.js";
import { withDeclinedBuildingGap } from "../7205/declined.js";
import { spousePropertiesOnReturn } from "../rentals/passive.js";
import type { Form4562Activity, Form4562FilingInfo } from "./filingInfo.js";
import { awaitsAnswers, mustFile4562 } from "./lines.js";

const MUST_FILE_KEY = "decisions.scope.must_file_4562";

/*
 * The businesses, then the rentals, of this return that have depreciation
 * answers (the business and rental facts' `depreciation`). A spouse's activity
 * is on this return only when filing jointly, as for Schedules C and E.
 */
export function depreciationActivities(inputs: ResolverInputs): Form4562Activity[] {
  const joint = spousePropertiesOnReturn(filingStatusOf(inputs));
  // MANUAL EDIT: a Form 7205 basis cut the decision keeps off the return is a gap (7205/declined.ts).
  const declined = <T extends { key: string; value: { depreciation?: ScopedDepreciation } }>(
    activities: T[],
  ) => withDeclinedBuildingGap(activities, inputs, joint);
  const businesses = declined(businessesOnReturn(inputs.facts, joint).businesses).flatMap(
    ({ key, value }): Form4562Activity[] =>
      value.depreciation
        ? [
            {
              factKey: key,
              kind: "business",
              business: value,
              name: value.name ?? value.activity,
              depreciation: value.depreciation,
            },
          ]
        : [],
  );
  const rentals = declined(rentalsOnReturn(inputs.facts, joint).properties).flatMap(
    ({ key, value }): Form4562Activity[] =>
      value.depreciation
        ? [
            {
              factKey: key,
              kind: "rental",
              rental: value,
              name: value.address?.street ?? "Rental property",
              depreciation: value.depreciation,
            },
          ]
        : [],
  );
  return [...businesses, ...rentals];
}

/*
 * irs-4562-inst-2025::sec::who-must-file::b01: a separate Form 4562 for each
 * business or activity that claims depreciation of property placed in service in
 * 2025, a section 179 deduction, listed property or amortization that begins in
 * 2025 (lines.ts mustFile4562). Older depreciation or amortization alone needs no
 * form; the activity's line takes it directly. An answer the form needs and the
 * activity does not state (whether an asset was acquired after January 19,
 * 2025, an ADS period, the listed property answers, the section 179 business
 * income) asks for its business or rental fact again.
 */
export function resolve4562Info(inputs: ResolverInputs): Form4562FilingInfo {
  const activities = depreciationActivities(inputs).filter((activity) =>
    mustFile4562(activity.depreciation),
  );
  const resolution = resolveMustFile(inputs.decisionByKey, {
    explicitKey: MUST_FILE_KEY,
    fallbacks: [
      {
        rule: `fallback: ${activities.length} business or rental with 2025 assets, a section 179 carryover or amortization that begins in 2025`,
        value: activities.length > 0,
        triggeredByFactKeys: activities.map((activity) => activity.factKey),
      },
    ],
  });
  // MANUAL EDIT: every answer the form needs (lines.ts awaitsAnswers), asked again on the activity's fact.
  const separate = filingStatusOf(inputs) === "married_filing_separately";
  const waiting = activities.filter((activity) => awaitsAnswers(activity.depreciation, separate));
  // A Form 3468 or Form 8911 property that names no asset, or whose credit waits, is asked on its own fact (creditBasis.ts).
  const creditKeys = activities.flatMap(
    (activity) => (activity.depreciation as ScopedDepreciation).creditBasis?.waiting ?? [],
  );
  const keys = [...waiting.map((activity) => activity.factKey), ...creditKeys];
  return {
    mustFile: { "form-4562": resolution },
    missingInputs: {
      "form-4562": missingInputs(Object.fromEntries(keys.map((key) => [key, undefined]))),
    },
    form4562Activities: activities,
  };
}
