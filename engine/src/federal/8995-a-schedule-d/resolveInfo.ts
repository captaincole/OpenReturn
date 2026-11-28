import { resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import { farmsWithoutPatronAllocation, farmsWithQualifiedPayments } from "../qbi/farms.js";
import { qbiMustFile } from "../qbi/whichForm.js";
import type { Form8995AScheduleDFilingInfo } from "./filingInfo.js";

const MUST_FILE_KEY = "decisions.scope.must_file_8995_a_schedule_d";

/*
 * Who files: "You must complete Schedule D (Form 8995-A) if you're a patron in a
 * specified agricultural or horticultural cooperative and are claiming a QBI
 * deduction in relation to your trade or business conducted with the
 * cooperative" (irs-8995a-inst-2025::sec::schedule-d-form-8995-a-special-rules-for::b01).
 * Only a specified cooperative reports qualified payments (Form 1099-PATR box 7),
 * so a farm with an amount there files it, with Form 8995-A. A farm whose box 7
 * answer is open files nothing yet: Form 8995-A asks for it, and its QBI waits.
 * Lines 2 and 4 are the farmer's allocations, asked here.
 */
export function resolve8995AScheduleDInfo(inputs: ResolverInputs): Form8995AScheduleDFilingInfo {
  const form8995A = qbiMustFile(inputs, "form-8995-a").value;
  const patrons = farmsWithQualifiedPayments(inputs);
  return {
    mustFile: {
      "form-8995-a-schedule-d": resolveMustFile(inputs.decisionByKey, {
        explicitKey: MUST_FILE_KEY,
        fallbacks:
          patrons.length > 0 && form8995A === undefined
            ? []
            : [
                {
                  rule: "fallback: Form 8995-A files and a farm received qualified payments (Form 1099-PATR box 7)",
                  value: patrons.length > 0 && form8995A === true,
                  triggeredByFactKeys: patrons,
                },
              ],
      }),
    },
    missingInputs: {
      "form-8995-a-schedule-d": patrons.length > 0 ? farmsWithoutPatronAllocation(inputs) : [],
    },
  };
}
