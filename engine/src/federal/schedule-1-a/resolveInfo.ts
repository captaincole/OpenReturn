import { bornBeforeJan2_1961 } from "../../birthDate.js";
import {
  getBusinessQualifiedTipsFacts,
  getCarLoanFacts,
  getEmployeeQualifiedOvertimeFacts,
  getEmployeeQualifiedTipsFacts,
  getNonemployeeQualifiedOvertimeFacts,
  SPOUSE_KEYS,
} from "../../facts/index.js";
import type { MustFileResolution } from "../../filingInfo.js";
import { sum } from "../../money.js";
import {
  filingStatusOf,
  resolveMustFile,
  text,
  type ResolverInputs,
} from "../../resolverInputs.js";
import { gatherAnswers, unansweredTipJobKeys } from "./answers.js";
import type { Schedule1AFilingInfo } from "./filingInfo.js";
import { qualifiedOvertime } from "./lines.js";

const MUST_FILE_KEY = "decisions.scope.must_file_schedule_1_a";

const keysOf = (facts: Array<{ key: string }>): string[] => facts.map((fact) => fact.key);

/* Part II: "Fill out Part II only if ... You ... received qualified tips in 2025" (irs-1040-inst-2025::sec::part-ii::b02). */
function statedTipKeys(inputs: ResolverInputs): string[] {
  const employee = getEmployeeQualifiedTipsFacts(inputs.facts).filter(
    (fact) => sum(fact.value.reportedTips, fact.value.form4137Tips) > 0,
  );
  const business = getBusinessQualifiedTipsFacts(inputs.facts).filter(
    (fact) => fact.value.tipsOnForms1099 > 0,
  );
  return keysOf([...employee, ...business]);
}

/* Part III: "only if ... You ... received qualified overtime compensation in 2025" (part-iii::b01). */
function statedOvertimeKeys(inputs: ResolverInputs): string[] {
  const facts = [
    ...getEmployeeQualifiedOvertimeFacts(inputs.facts),
    ...getNonemployeeQualifiedOvertimeFacts(inputs.facts),
  ];
  // An amount that cannot be figured counts too: the form files and asks for it (answers.ts).
  const stated = (amount: number | undefined) => amount === undefined || amount > 0;
  return keysOf(facts.filter((fact) => stated(qualifiedOvertime(fact.value.overtime))));
}

/* Part IV: "only if you paid or accrued QPVLI in 2025" (part-iv::b01). */
function statedCarLoanKeys(inputs: ResolverInputs, joint: boolean): string[] {
  const loans = getCarLoanFacts(inputs.facts).filter(
    (loan) =>
      loan.value.meetsRequirements &&
      loan.value.interestPaid > 0 &&
      (joint || loan.value.owner !== "spouse"),
  );
  return keysOf(loans);
}

/*
 * Who files: a person who fills a part. Part V (irs-1040-inst-2025::sec::part-v::b01):
 * born before January 2, 1961 (the spouse too on a joint return). Parts II and
 * III: stated qualified tips or overtime; a married filer must file jointly
 * (part-ii::b01, part-iii::b01). Part IV: qualified car loan interest, any status.
 * Cash tips with no answer about which are qualified leave the question open,
 * so the engine asks it; the explicit decision still wins.
 */
export function resolveSchedule1AInfo(inputs: ResolverInputs): Schedule1AFilingInfo {
  const status = filingStatusOf(inputs);
  const separate = status === "married_filing_separately";
  const joint = status === "married_filing_jointly";
  const taxpayerSenior = bornBeforeJan2_1961(text(inputs, "identity.dob")) === true;
  const spouseSenior = joint && bornBeforeJan2_1961(text(inputs, SPOUSE_KEYS.dob)) === true;
  const tips = separate ? [] : statedTipKeys(inputs);
  const overtime = separate ? [] : statedOvertimeKeys(inputs);
  const carLoans = statedCarLoanKeys(inputs, joint);
  const resolution = resolveMustFile(inputs.decisionByKey, {
    explicitKey: MUST_FILE_KEY,
    fallbacks: [
      {
        rule: "fallback: a filer born before January 2, 1961, not married filing separately (Part V)",
        value: !separate && (taxpayerSenior || spouseSenior),
        triggeredByFactKeys: ["identity.dob", SPOUSE_KEYS.dob],
      },
      {
        rule: "fallback: stated qualified tips (Part II)",
        value: tips.length > 0,
        triggeredByFactKeys: tips,
      },
      {
        rule: "fallback: stated qualified overtime compensation (Part III)",
        value: overtime.length > 0,
        triggeredByFactKeys: overtime,
      },
      {
        rule: "fallback: qualified passenger vehicle loan interest (Part IV)",
        value: carLoans.length > 0,
        triggeredByFactKeys: carLoans,
      },
    ],
  });
  const decided = typeof inputs.decisionByKey.get(MUST_FILE_KEY) === "boolean";
  const asksAboutTips =
    status !== undefined && !separate && unansweredTipJobKeys(inputs).length > 0;
  const mustFile: MustFileResolution =
    resolution.value === false && !decided && asksAboutTips
      ? { decisionKey: MUST_FILE_KEY, value: undefined, derivation: undefined }
      : resolution;
  const { answers, missing } = gatherAnswers(inputs);
  return {
    mustFile: { "schedule-1-a": mustFile },
    missingInputs: { "schedule-1-a": mustFile.value === true ? missing : [] },
    schedule1A: answers,
  };
}
