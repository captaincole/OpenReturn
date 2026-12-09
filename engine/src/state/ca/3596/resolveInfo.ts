import {
  CA_EITC_DUE_DILIGENCE_KEYS,
  RETURN_PREPARER_KEY,
  businessesOnReturn,
  farmsOnReturn,
  readSelfEmploymentTaxAnswers,
} from "../../../facts/index.js";
import { passThroughEntitiesOnReturn } from "../../../federal/passThrough/items.js";
import { CHURCH_EMPLOYEE_INCOME_THRESHOLD } from "../../../federal/schedule-se/lines.js";
import {
  californiaFilingStatusOf,
  filesByItsLinesFallback,
  resolveMustFile,
  type ResolverInputs,
} from "../../../resolverInputs.js";
import { caEitcChildren } from "../3514/children.js";
import { resolve3514Info } from "../3514/resolveInfo.js";
import { MUST_FILE_540_2EZ_KEY, files540TwoEZ } from "../540-2ez/mustFile.js";
import { answersOf, preparerOf } from "./facts.js";
import type { Form3596FilingInfo } from "./filingInfo.js";
import { answersStillOpen, preparerStillOpen } from "./lines.js";

const MUST_FILE_KEY = "decisions.scope.must_file_3596";
const MUST_FILE_540_KEY = "decisions.scope.must_file_ca_540";
const MUST_FILE_540NR_KEY = "decisions.scope.must_file_540nr";
const STATED_KEYS = [
  CA_EITC_DUE_DILIGENCE_KEYS.preparer,
  CA_EITC_DUE_DILIGENCE_KEYS.answers,
  RETURN_PREPARER_KEY,
];

/*
 * Schedule SE church employee income (federal/schedule-se/resolveInfo.ts):
 * $108.28 or more files Schedule SE lines 5a/5b unless exempt under an
 * approved Form 4029 or a social security agreement. Checked per spouse on a
 * joint return.
 */
function reportsChurchEmployeeScheduleSE(inputs: ResolverInputs, joint: boolean): boolean {
  const owners: ReadonlyArray<"taxpayer" | "spouse"> = joint
    ? ["taxpayer", "spouse"]
    : ["taxpayer"];
  return owners.some((owner) => {
    const answers = readSelfEmploymentTaxAnswers(inputs.facts, owner);
    if (answers.form4029Approved === true || answers.socialSecurityAgreementExempt === true) {
      return false;
    }
    return (answers.churchEmployeeIncome ?? 0) >= CHURCH_EMPLOYEE_INCOME_THRESHOLD;
  });
}

/*
 * Line 8 (ca-3596-inst-2025::sec::line-8::b01): self-employment income or net
 * farm profit (loss) on Schedule C, Schedule F, Schedule SE, or Schedule K-1
 * (Form 1065) box 14 code A. A business or a farm fact puts Schedule C or F
 * on the return; church employee income ($108.28+, not exempt) puts Schedule SE
 * on the return; a K-1 counts with a box 14 code A amount that is not 0.
 */
function selfEmploymentReported(inputs: ResolverInputs, joint: boolean): boolean {
  if (businessesOnReturn(inputs.facts, joint).businesses.length > 0) return true;
  if (farmsOnReturn(inputs.facts, joint).farms.length > 0) return true;
  if (reportsChurchEmployeeScheduleSE(inputs, joint)) return true;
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
 * Foster Youth Tax Credit". A California return with a paid preparer fact
 * (either due-diligence fact or return_preparer.paid_preparer) is a candidate;
 * whoFilesByLines.ts then decides from FTB 3514 lines 20 and 22 (and Form
 * 540NR line 85), keeping gaps and waits visible while omitting YCTC-only and
 * no-EITC returns. A self-prepared return states none and files no FTB 3596.
 * The explicit decision always wins and is never overridden.
 */
export function resolve3596Info(inputs: ResolverInputs): Form3596FilingInfo {
  const filesCalifornia =
    inputs.decisionByKey.get(MUST_FILE_540_KEY) === true ||
    inputs.decisionByKey.get(MUST_FILE_540NR_KEY) === true ||
    files540TwoEZ(inputs);
  const stated = STATED_KEYS.filter((key) => inputs.factByKey.has(key));
  const mayFile = filesCalifornia && stated.length > 0;
  const resolution = resolveMustFile(inputs.decisionByKey, {
    explicitKey: MUST_FILE_KEY,
    fallbacks: [
      {
        ...filesByItsLinesFallback(inputs, "form-3596"),
        triggeredByFactKeys: stated,
        triggeredByDecisionKeys: [MUST_FILE_540_KEY, MUST_FILE_540NR_KEY, MUST_FILE_540_2EZ_KEY],
      },
    ],
  });
  const explicitFalse =
    resolution.value === false &&
    (resolution.derivation?.triggeredByDecisionKeys ?? []).includes(resolution.decisionKey);
  /*
   * List missing inputs on a candidate while FTB 3514 files, so a wait on FTB
   * 3514 line 20 still asks FTB 3596's own due-diligence facts (filesWhenItsLines.ts).
   */
  const asks =
    resolution.value === true ||
    (mayFile && !explicitFalse && resolve3514Info(inputs).mustFile?.["form-3514"]?.value === true);
  const filed = { mustFile: { "form-3596": resolution }, form3596MayFile: mayFile };
  if (!asks) {
    return { ...filed, missingInputs: { "form-3596": [] } };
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
    ...filed,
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
