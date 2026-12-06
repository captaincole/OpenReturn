import {
  getIncomeForecastLookBackFact,
  INCOME_FORECAST_LOOK_BACK_FACT_KEY,
} from "../../facts/index.js";
import { resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import { depositOf } from "../8697/deposit.js";
import type { Form8866FilingInfo } from "./filingInfo.js";
import { planForm8866 } from "./plan.js";

/*
 * Who files: "You generally must file Form 8866 to figure interest under the
 * look-back method for each recomputation year for property placed in service
 * after September 13, 1995, that you depreciate under the income forecast
 * method" (irs-8866-inst-2025::sec::who-must-file::b01); an owner of a
 * pass-through entity files for the year that ends with or includes the end of
 * the entity's recomputation year (::pass-through-entities::b01). The income
 * forecast look-back fact says 2025 is such a year; the explicit decision still
 * wins. A decision to file with no fact waits for the fact, so Cade asks for it.
 * Form 8697 (federal/8697/resolveInfo.ts) files the same way.
 */
export function resolve8866Info(inputs: ResolverInputs): Form8866FilingInfo {
  const fact = getIncomeForecastLookBackFact(inputs.facts);
  const mustFile = resolveMustFile(inputs.decisionByKey, {
    explicitKey: "decisions.scope.must_file_8866",
    fallbacks: [
      {
        rule: "fallback: an income forecast look-back fact for a 2025 recomputation year",
        value: fact !== undefined,
        triggeredByFactKeys: fact === undefined ? [] : [fact.key],
      },
    ],
  });
  const filed = { mustFile: { "form-8866": mustFile } };
  if (mustFile.value !== true) return filed;
  if (fact === undefined)
    return { ...filed, missingInputs: { "form-8866": [INCOME_FORECAST_LOOK_BACK_FACT_KEY] } };
  const plan = planForm8866(fact.value);
  const asksForAccount =
    plan.totals?.net.refund !== undefined && depositOf(fact.value.refundDeposit) === "invalid";
  return {
    ...filed,
    missingInputs: { "form-8866": asksForAccount ? [INCOME_FORECAST_LOOK_BACK_FACT_KEY] : [] },
    form8866: plan,
  };
}

/*
 * Whether Schedule 2 files for line 17n: "include any interest due in the
 * appropriate line on your return (for example, 2025 Schedule 2 (Form 1040),
 * Part II, line 17n ...)" (irs-8866-inst-2025::sec::change-of-taxpayer::b02).
 * Net interest owed above 0 or a gap puts a line there; undefined while the
 * form waits for its fact; false when the form does not file or owes none.
 */
export function form8866ReachesSchedule2(info: Form8866FilingInfo): boolean | undefined {
  if (info.mustFile?.["form-8866"]?.value !== true) return false;
  const plan = info.form8866;
  if (plan === undefined) return undefined;
  if (plan.gap !== undefined || plan.interestGap !== undefined) return true;
  return (plan.totals?.net.owed ?? 0) > 0;
}
