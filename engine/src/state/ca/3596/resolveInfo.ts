import {
  CA_EITC_DUE_DILIGENCE_KEYS,
  businessesOnReturn,
  farmsOnReturn,
} from "../../../facts/index.js";
import { passThroughEntitiesOnReturn } from "../../../federal/passThrough/items.js";
import {
  californiaFilingStatusOf,
  resolveMustFile,
  type ResolverInputs,
} from "../../../resolverInputs.js";
import { caEitcChildren } from "../3514/children.js";
import { answersOf, preparerOf } from "./facts.js";
import type { Form3596FilingInfo } from "./filingInfo.js";
import { answersStillOpen, preparerStillOpen } from "./lines.js";

const MUST_FILE_KEY = "decisions.scope.must_file_3596";
const MUST_FILE_540_KEY = "decisions.scope.must_file_ca_540";
const MUST_FILE_540NR_KEY = "decisions.scope.must_file_540nr";
const STATED_KEYS = [CA_EITC_DUE_DILIGENCE_KEYS.preparer, CA_EITC_DUE_DILIGENCE_KEYS.answers];

/*
 * Line 8 (ca-3596-inst-2025::sec::line-8::b01): self-employment income or net
 * farm profit (loss) on Schedule C, Schedule F, Schedule SE, or Schedule K-1
 * (Form 1065) box 14 code A. A business or a farm fact puts Schedule C or F
 * on the return; a K-1 counts with a box 14 code A amount that is not 0.
 */
function selfEmploymentReported(inputs: ResolverInputs, joint: boolean): boolean {
  if (businessesOnReturn(inputs.facts, joint).businesses.length > 0) return true;
  if (farmsOnReturn(inputs.facts, joint).farms.length > 0) return true;
  return passThroughEntitiesOnReturn(inputs.facts, joint).entities.some((entity) =>
    entity.items.some(
      (item) => item.type === "self_employment_earnings" && (item.amount ?? 0) !== 0,
    ),
  );
}

/*
 * Who files: "Only paid preparers have to complete this form. If you were
 * paid to complete a tax return for any taxpayer claiming the EITC, attach
 * the completed form FTB 3596 to the original or amended Form 540 or Form 540
 * 2EZ ... or Form 540NR" (ca-3596-inst-2025::sec::purpose::b01). The same
 * block: the form "does not apply to the Young Child Tax Credit and the
 * Foster Youth Tax Credit". The form files with a California return when a
 * paid preparer's statement is stated (either fact), and FTB 3514 line 20
 * then holds an EITC above 0 (filesOnlyWithAmountOn in bindings.ts). A
 * self-prepared return states neither and files no FTB 3596. The explicit
 * decision still wins.
 */
export function resolve3596Info(inputs: ResolverInputs): Form3596FilingInfo {
  const filesCalifornia =
    inputs.decisionByKey.get(MUST_FILE_540_KEY) === true ||
    inputs.decisionByKey.get(MUST_FILE_540NR_KEY) === true;
  const stated = STATED_KEYS.filter((key) => inputs.factByKey.has(key));
  const resolution = resolveMustFile(inputs.decisionByKey, {
    explicitKey: MUST_FILE_KEY,
    fallbacks: [
      {
        rule: `fallback: a California return (${filesCalifornia}) with ${stated.length} paid preparer statement(s) for FTB 3596; FTB 3514 line 20 must then hold an EITC`,
        value: filesCalifornia && stated.length > 0,
        triggeredByFactKeys: stated,
        triggeredByDecisionKeys: [MUST_FILE_540_KEY, MUST_FILE_540NR_KEY],
      },
    ],
  });
  if (resolution.value !== true) {
    return { mustFile: { "form-3596": resolution }, missingInputs: { "form-3596": [] } };
  }
  // A joint California return, which an RDP couple files married (baseFilingInfo.ts).
  const joint = californiaFilingStatusOf(inputs) === "married_filing_jointly";
  const { listed, open } = caEitcChildren(inputs);
  const preparer = preparerOf(inputs);
  const answers = answersOf(inputs);
  const context = {
    selfEmploymentReported: selfEmploymentReported(inputs, joint),
    children: open.length > 0 ? undefined : listed.length,
  };
  const preparerOpen = preparer === undefined || preparerStillOpen(preparer).length > 0;
  const answersOpen = answers === undefined || answersStillOpen(answers, context).length > 0;
  return {
    mustFile: { "form-3596": resolution },
    /* Each fact while it is not stated, or while a part this return asks for is missing. */
    missingInputs: {
      "form-3596": [
        ...(preparerOpen ? [CA_EITC_DUE_DILIGENCE_KEYS.preparer] : []),
        ...(answersOpen ? [CA_EITC_DUE_DILIGENCE_KEYS.answers] : []),
      ],
    },
    caEitcPreparer: preparer,
    caEitcDueDiligence: answers,
    caEitcSelfEmploymentReported: context.selfEmploymentReported,
    caEitcQualifyingChildren: context.children,
  };
}
