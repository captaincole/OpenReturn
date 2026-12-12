import { businessesOnReturn, simplifiedHomeAnswerOpen } from "../../facts/index.js";
import {
  filingStatusOf,
  missingInputs,
  resolveMustFile,
  type ResolverInputs,
} from "../../resolverInputs.js";
import { spousePropertiesOnReturn } from "../rentals/passive.js";
import { partOfHomeAnswersOpen } from "../schedule-c/homeOfficeSales.js";
import { deniedBy280E } from "../schedule-c/subjectTo280E.js";
import { ITEMIZE_KEY, waitsOnDeductionChoice, withDeductionChoiceHold } from "./deductionChoice.js";
import type { Form8829FilingInfo } from "./filingInfo.js";
import { homeOfficeActualOpen } from "./lines.js";

const MUST_FILE_KEY = "decisions.scope.must_file_8829";

/*
 * irs-8829-inst-2025::sec::general-instructions::b01: Form 8829 figures the
 * allowable expenses for business use of the home for Schedule C, one form for
 * each home. A business whose home office is by actual expenses
 * (homeOfficeActual) files it; one by the simplified method does not. The fact
 * waits while it does not say whether the taxpayer owns the home or whether all
 * the business's gross income is from the home (line 8), and an owner's fact
 * while it does not give the mortgage interest, the real estate taxes and Part
 * III. An owner's mortgage interest and real estate taxes, and a casualty loss,
 * also wait on the return's deduction choice (deductionChoice.ts).
 */
export function resolve8829Info(inputs: ResolverInputs): Form8829FilingInfo {
  const joint = spousePropertiesOnReturn(filingStatusOf(inputs));
  const onReturn = businessesOnReturn(inputs.facts, joint).businesses;
  const withOffice = withDeductionChoiceHold(
    // MANUAL EDIT: a business subject to IRC 280E claims no line 30 (schedule-c/section280EBindings.ts).
    onReturn.filter(
      (business) => business.value.homeOfficeActual !== undefined && !deniedBy280E(business.value),
    ),
    inputs,
  );
  const resolution = resolveMustFile(inputs.decisionByKey, {
    explicitKey: MUST_FILE_KEY,
    fallbacks: [
      {
        rule: `fallback: ${withOffice.length} business with a home office by actual expenses`,
        value: withOffice.length > 0,
        triggeredByFactKeys: withOffice.map((business) => business.key),
      },
    ],
  });
  // An office of an owner who also has a simplified office says whether it is in that home (facts/kinds/simplifiedHomeElection.ts).
  const values = onReturn.map((business) => business.value);
  const open = withOffice.filter(
    (business) =>
      homeOfficeActualOpen(business.value.homeOfficeActual!) ||
      simplifiedHomeAnswerOpen(business.value, values),
  );
  return {
    mustFile: { "form-8829": resolution },
    missingInputs: {
      "form-8829": missingInputs(
        Object.fromEntries([
          ...open.map((business) => [business.key, undefined]),
          // Line 8 waits on whether a real property sale of the business is the home's (schedule-c/homeOfficeSales.ts).
          ...withOffice.flatMap((business) =>
            partOfHomeAnswersOpen(business.value).map((key) => [key, undefined]),
          ),
          ...(waitsOnDeductionChoice(withOffice) ? [[ITEMIZE_KEY, undefined]] : []),
        ]),
      ),
    },
    form8829Businesses: withOffice.map((business) => business.value),
  };
}
