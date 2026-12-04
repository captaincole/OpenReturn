import { getLookBackFact, LOOK_BACK_FACT_KEY } from "../../facts/index.js";
import { resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import { depositOf } from "./deposit.js";
import type { Form8697FilingInfo } from "./filingInfo.js";
import { planForm8697 } from "./plan.js";

/*
 * Who files: "You must file Form 8697 for each tax year in which you completed
 * a long-term contract" accounted for under the percentage of completion
 * method, and for a later year in which the contract price or costs are
 * adjusted (irs-8697-inst-2025::sec::who-must-file::b01); an owner of a
 * pass-through entity files for the year that holds the end of the entity's
 * year of completion (::pass-through-entities::b02). The look-back fact says
 * the method applies in 2025; the explicit decision still wins. A decision to
 * file with no fact waits for the fact, so Cade asks for it.
 */
export function resolve8697Info(inputs: ResolverInputs): Form8697FilingInfo {
  const fact = getLookBackFact(inputs.facts);
  const mustFile = resolveMustFile(inputs.decisionByKey, {
    explicitKey: "decisions.scope.must_file_8697",
    fallbacks: [
      {
        rule: "fallback: a look-back fact for contracts completed or adjusted in 2025",
        value: fact !== undefined,
        triggeredByFactKeys: fact === undefined ? [] : [fact.key],
      },
    ],
  });
  const filed = { mustFile: { "form-8697": mustFile } };
  if (mustFile.value !== true) return filed;
  if (fact === undefined) return { ...filed, missingInputs: { "form-8697": [LOOK_BACK_FACT_KEY] } };
  const plan = planForm8697(fact.value);
  const asksForAccount =
    plan.totals?.net.refund !== undefined && depositOf(fact.value.refundDeposit) === "invalid";
  return {
    ...filed,
    missingInputs: { "form-8697": asksForAccount ? [LOOK_BACK_FACT_KEY] : [] },
    form8697: plan,
  };
}

/*
 * Whether Schedule 2 files for line 17n: "For individuals, include any
 * interest due on the appropriate line of Schedule 2 (Form 1040), Part II"
 * (irs-8697-inst-2025::sec::filing-instructions::b01). Net interest owed above
 * 0 or a gap puts a line there; undefined while the form waits for its fact;
 * false when the form does not file or owes none. Form 8866 does the same.
 */
export function form8697ReachesSchedule2(info: Form8697FilingInfo): boolean | undefined {
  if (info.mustFile?.["form-8697"]?.value !== true) return false;
  const plan = info.form8697;
  if (plan === undefined) return undefined;
  if (plan.gap !== undefined || plan.interestGap !== undefined) return true;
  return (plan.totals?.net.owed ?? 0) > 0;
}
