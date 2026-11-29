import { EIC_KEYS, FORM_8862_KEYS, FORM_8867_KEYS, businessesOnReturn } from "../../facts/index.js";
import { filingStatusOf, resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import { resolve8863Info } from "../8863/resolveInfo.js";
import { resolveSchedule8812Info } from "../schedule-8812/resolveInfo.js";
import { eicMayApply } from "../schedule-eic/possible.js";
import { eicQualifyingChildren } from "../schedule-eic/qualifyingChild.js";
import { answersOf, preparerOf } from "./facts.js";
import type { Form8867FilingInfo } from "./filingInfo.js";
import { answersStillOpen, preparerStillOpen, type ReturnContext } from "./lines.js";

const FORM_ID = "form-8867";
const STATED_KEYS = [FORM_8867_KEYS.preparer, FORM_8867_KEYS.answers];
const DENIAL_KEYS = [
  EIC_KEYS.deniedInEarlierYear,
  FORM_8862_KEYS.ctcDeniedInEarlierYear,
  FORM_8862_KEYS.aotcDeniedInEarlierYear,
];

/*
 * Which benefits the return may claim, from facts alone (resolvers cannot
 * read lines). Each test errs toward asking, as the EIC's own test does: the
 * Part I boxes then read the lines and settle what the form shows.
 */
function returnContext(inputs: ResolverInputs): ReturnContext {
  const joint = filingStatusOf(inputs) === "married_filing_jointly";
  const eic = eicQualifyingChildren(inputs);
  const schedule8812 = resolveSchedule8812Info(inputs);
  const form8863 = resolve8863Info(inputs);
  const eicPossible = eicMayApply(inputs, eic.withSsn.length);
  const ctcPossible = schedule8812.mustFile?.["schedule-8812"]?.value === true;
  const aotcPossible =
    form8863.mustFile?.["form-8863"]?.value === true &&
    (form8863.form8863?.americanOpportunity === true ||
      form8863.form8863?.studentsMissing === true);
  return {
    creditPossible: eicPossible || ctcPossible || aotcPossible,
    eicPossible,
    eicChildren: eic.childrenOpen ? undefined : eic.children.length,
    ctcPossible,
    ctcChildren: schedule8812.childTaxCreditCount,
    aotcPossible,
    hoh: filingStatusOf(inputs) === "head_of_household",
    scheduleC: businessesOnReturn(inputs.facts, joint).businesses.length > 0,
  };
}

/*
 * Who files: "Only paid tax return preparers should complete this form. If
 * you were paid to prepare a return for any taxpayer claiming the EIC, the
 * CTC/ACTC/ODC, the AOTC, and/or HOH filing status, you must complete Form
 * 8867" (irs-8867-inst-2025::sec::general-instructions::b01). The form files
 * when a paid preparer's statement for it is stated (either fact) and the
 * return may claim one of the four benefits; Part I's boxes then decide,
 * after the lines settle, whether it stays on the return
 * (filesOnlyWithAmountOn in bindings.ts). A self-prepared return states
 * neither fact and files no Form 8867. The explicit decision still wins.
 */
export function resolve8867Info(inputs: ResolverInputs): Form8867FilingInfo {
  const stated = STATED_KEYS.filter((key) => inputs.factByKey.has(key));
  const context = stated.length > 0 ? returnContext(inputs) : undefined;
  const benefitPossible = context !== undefined && (context.creditPossible || context.hoh);
  const resolution = resolveMustFile(inputs.decisionByKey, {
    explicitKey: "decisions.scope.must_file_8867",
    fallbacks: [
      {
        rule: `fallback: ${stated.length} paid preparer statement(s) for Form 8867, and the return may claim the EIC, the CTC/ACTC/ODC, the AOTC or HOH (${benefitPossible})`,
        value: benefitPossible,
        triggeredByFactKeys: stated,
      },
    ],
  });
  if (resolution.value !== true) {
    return { mustFile: { [FORM_ID]: resolution }, missingInputs: { [FORM_ID]: [] } };
  }
  const settled = context ?? returnContext(inputs);
  const preparer = preparerOf(inputs);
  const answers = answersOf(inputs);
  const answersOpen = answers === undefined || answersStillOpen(answers, settled).length > 0;
  return {
    mustFile: { [FORM_ID]: resolution },
    /* Each fact while it is not stated, or while a part this return asks for is missing. */
    missingInputs: {
      [FORM_ID]: [
        ...(preparerStillOpen(preparer).length > 0 ? [FORM_8867_KEYS.preparer] : []),
        ...(answersOpen ? [FORM_8867_KEYS.answers] : []),
      ],
    },
    form8867: {
      preparer,
      answers,
      scheduleC: settled.scheduleC,
      eicChildren: settled.eicChildren,
      ctcChildren: settled.ctcChildren,
      denialStated: DENIAL_KEYS.some((key) => inputs.factByKey.get(key) === true),
    },
  };
}
