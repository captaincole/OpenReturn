import { bornBeforeJan2Of } from "../../../birthDate.js";
import {
  CA_PRIOR_YEAR_AMT_KEYS,
  isCompleteCaPriorYearAmtExclusions,
  type CaPriorYearAmtExclusionsFactValue,
} from "../../../facts/index.js";
import {
  missingInputs,
  num,
  resolveMustFile,
  text,
  type ResolverInputs,
} from "../../../resolverInputs.js";
import type { Form3510FilingInfo } from "./filingInfo.js";
import { line32FromAnswers } from "./lines.js";

/* "If the child was born on January 1, 2001, the child is considered to be age 24 at the end of 2024." */
const CHILD_LIMIT_BIRTH_YEAR = 2001;

/*
 * Line 9's child limit (ca-3510-inst-2025::sec::specific-line-instructions::b03):
 * the 2024 earned income when the limit applies; "none" for a 2024 joint
 * return or a filer 24 or older at the end of 2024; undefined while the date
 * of birth or the answers wait.
 */
function childLimit(
  inputs: ResolverInputs,
  stated: CaPriorYearAmtExclusionsFactValue,
): number | "none" | undefined {
  if (stated.filingStatus === "married_filing_jointly") return "none";
  const adult = bornBeforeJan2Of(text(inputs, "identity.dob"), CHILD_LIMIT_BIRTH_YEAR);
  if (adult === undefined) return undefined;
  if (adult || stated.childLimitApplies === false) return "none";
  if (stated.childLimitApplies === undefined) return undefined;
  return stated.childEarnedIncome;
}

/* The Part I figures, when complete; the child's earned income only when line 9's limit applies. */
function exclusionsOf(inputs: ResolverInputs): CaPriorYearAmtExclusionsFactValue | undefined {
  const stated = inputs.factByKey.get(CA_PRIOR_YEAR_AMT_KEYS.exclusions) as
    CaPriorYearAmtExclusionsFactValue | undefined;
  if (!isCompleteCaPriorYearAmtExclusions(stated)) return undefined;
  const limit = childLimit(inputs, stated);
  if (limit === undefined) return undefined;
  return { ...stated, childEarnedIncome: limit === "none" ? undefined : limit };
}

/*
 * ca-3510-inst-2025::sec::b-who-must-file::b01: the credit needs an AMT credit
 * carryover from 2024, or 2024 AMT paid with adjustments other than exclusions.
 * A stated 2024 AMT or carryover above 0 files the form with a California
 * return, unless line 32 (from the answers alone) is 0 or less: then "you do
 * not have an AMT credit or an AMT credit to carry over"
 * (::specific-line-instructions::b04). While line 32 waits, the form files and
 * asks. Also read by Schedule P (540), which the credit needs through line 24.
 */
export function claimsCaPriorYearAmtCredit(inputs: ResolverInputs): boolean {
  const filesCalifornia =
    inputs.decisionByKey.get("decisions.scope.must_file_ca_540") === true ||
    inputs.decisionByKey.get("decisions.scope.must_file_540nr") === true;
  const amt = num(inputs, CA_PRIOR_YEAR_AMT_KEYS.amt);
  const carryover = num(inputs, CA_PRIOR_YEAR_AMT_KEYS.creditCarryover);
  if (!filesCalifornia || ((amt ?? 0) <= 0 && (carryover ?? 0) <= 0)) return false;
  const line32 = line32FromAnswers(amt, carryover, exclusionsOf(inputs));
  return line32 === undefined || line32 > 0;
}

/* Part I's answers: the figures, or the date of birth line 9's limit waits for. */
function partIAnswers(
  inputs: ResolverInputs,
  exclusions: CaPriorYearAmtExclusionsFactValue | undefined,
): Record<string, unknown> {
  const stated = inputs.factByKey.get(CA_PRIOR_YEAR_AMT_KEYS.exclusions);
  const dob = text(inputs, "identity.dob");
  const waitsForDob =
    exclusions === undefined &&
    isCompleteCaPriorYearAmtExclusions(stated as CaPriorYearAmtExclusionsFactValue | undefined) &&
    (stated as CaPriorYearAmtExclusionsFactValue).filingStatus !== "married_filing_jointly" &&
    bornBeforeJan2Of(dob, CHILD_LIMIT_BIRTH_YEAR) === undefined;
  return waitsForDob
    ? { "identity.dob": dob }
    : { [CA_PRIOR_YEAR_AMT_KEYS.exclusions]: exclusions };
}

export function resolve3510Info(inputs: ResolverInputs): Form3510FilingInfo {
  const amt = num(inputs, CA_PRIOR_YEAR_AMT_KEYS.amt);
  const carryover = num(inputs, CA_PRIOR_YEAR_AMT_KEYS.creditCarryover);
  const exclusions = exclusionsOf(inputs);
  const resolution = resolveMustFile(inputs.decisionByKey, {
    explicitKey: "decisions.scope.must_file_3510",
    fallbacks: [
      {
        rule: `fallback: a California return with a 2024 California AMT ($${amt ?? 0}) or AMT credit carryover ($${carryover ?? 0}) above 0, and line 32 not 0 or less`,
        value: claimsCaPriorYearAmtCredit(inputs),
        triggeredByFactKeys: [CA_PRIOR_YEAR_AMT_KEYS.amt, CA_PRIOR_YEAR_AMT_KEYS.creditCarryover],
        triggeredByDecisionKeys: [
          "decisions.scope.must_file_ca_540",
          "decisions.scope.must_file_540nr",
        ],
      },
    ],
  });
  const files = resolution.value === true;
  return {
    mustFile: { "form-3510": resolution },
    // Line 28 and line 31 always; Part I with a 2024 AMT or a carryover above 0 (line 29 is line 13 either way).
    missingInputs: {
      "form-3510": files
        ? missingInputs({
            [CA_PRIOR_YEAR_AMT_KEYS.amt]: amt,
            [CA_PRIOR_YEAR_AMT_KEYS.creditCarryover]: carryover,
            ...((amt ?? 0) > 0 || (carryover ?? 0) > 0 ? partIAnswers(inputs, exclusions) : {}),
          })
        : [],
    },
    caPriorYearAmt: amt,
    caPriorYearAmtCreditCarryover: carryover,
    caPriorYearAmtExclusions: exclusions,
  };
}
