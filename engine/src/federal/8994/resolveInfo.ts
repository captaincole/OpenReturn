import {
  PAID_LEAVE_POLICY_KEY,
  paidLeaveFigures,
  readPaidLeavePolicy,
  type BusinessFactValue,
  type FarmFactValue,
  type PaidLeaveFigures,
} from "../../facts/index.js";
import { filingStatusOf, resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import { unsupported } from "../../types.js";
import type { Form8994Employer, Form8994Figures, Form8994FilingInfo } from "./filingInfo.js";
import { paidQualifyingLeave } from "./lines.js";

const MUST_FILE_KEY = "decisions.scope.must_file_8994";

const joint = (inputs: ResolverInputs) => {
  const status = filingStatusOf(inputs);
  return status === undefined || status === "married_filing_jointly";
};

/* The business or farm fact of an employer key (paidLeaveFigures found it on the return). */
function activityOf(inputs: ResolverInputs, key: string): BusinessFactValue | FarmFactValue {
  const row = inputs.facts.find((fact) => fact.key === key);
  return row?.value as BusinessFactValue | FarmFactValue;
}

function employersOf(inputs: ResolverInputs, figures: PaidLeaveFigures): Form8994Employer[] {
  return [...figures.creditByEmployer].map(([key, credit]) => {
    const activity = activityOf(inputs, key);
    const name = ("name" in activity && activity.name) || activity.activity;
    return { key, name, credit, passive: activity.materiallyParticipated === false };
  });
}

/* The return's paid leave figures (facts/kinds/paidFamilyLeave.ts). */
export const leaveFiguresOf = (inputs: ResolverInputs) =>
  paidLeaveFigures(inputs.facts, joint(inputs));

/* Questions A to D, line 1 and the employers' shares, or the gap that stops line 1. */
export function form8994FiguresOf(inputs: ResolverInputs): Form8994Figures {
  const figures = leaveFiguresOf(inputs);
  const base = {
    policy: readPaidLeavePolicy(inputs.facts).policy,
    paidQualifyingLeave: figures.employees.some((each) => paidQualifyingLeave(each.value)),
  };
  if (figures.gap !== undefined) return { ...base, line1: unsupported(figures.gap), employers: [] };
  if (figures.line1 === undefined) return { ...base, employers: [] };
  return { ...base, line1: figures.line1, employers: employersOf(inputs, figures) };
}

/* The answers line 1 waits on: the policy, an employee's other credit wages, a fact to record again. */
function waitingOn(figures: PaidLeaveFigures): string[] {
  if (figures.gap !== undefined) return [...figures.malformedKeys];
  return [
    ...(figures.policyMissing ? [PAID_LEAVE_POLICY_KEY] : []),
    ...figures.waitingKeys,
    ...figures.malformedKeys,
  ];
}

/*
 * Whether the taxpayer's own employees give a credit to claim: line 1 above
 * 0, a gap, or an answer it waits on. A "No" to question A, B or D stops the
 * form ("Stop. Do not file Form 8994", face lines A to D), and so does an
 * employee list with no qualifying employee paid for leave (question C).
 */
export function claimsOwnCredit(inputs: ResolverInputs): boolean {
  const figures = leaveFiguresOf(inputs);
  if (figures.gap !== undefined) return true;
  if (figures.stopped) return false;
  if (figures.malformedKeys.length > 0) return true;
  if (!figures.employees.some((each) => paidQualifyingLeave(each.value))) return false;
  const line1 = form8994FiguresOf(inputs).line1;
  return typeof line1 !== "number" || line1 > 0;
}

/*
 * Who files: "Partnerships and S corporations must file this form to claim the
 * credit. All other taxpayers must not complete or file this form if their
 * only source for this credit is a partnership or S corporation. Instead, they
 * must report this credit directly on line 4j in Part III of Form 3800"
 * (irs-8994-inst-2025::sec::general-instructions::b01). So an individual files
 * it for the leave paid to the employees of his own business or farm. The
 * explicit decision still wins.
 */
export function resolve8994Info(inputs: ResolverInputs): Form8994FilingInfo {
  const figures = leaveFiguresOf(inputs);
  const claims = claimsOwnCredit(inputs);
  const keys = [
    ...figures.employees.map((each) => each.key),
    ...figures.unknownEmployerKeys,
    ...figures.malformedKeys,
  ];
  const mustFile = resolveMustFile(inputs.decisionByKey, {
    explicitKey: MUST_FILE_KEY,
    fallbacks: [
      {
        rule: "fallback: family and medical leave wages paid by the taxpayer's own business or farm (line 1)",
        value: claims,
        triggeredByFactKeys: claims ? keys : [],
      },
    ],
  });
  if (mustFile.value !== true) {
    return { mustFile: { "form-8994": mustFile }, missingInputs: { "form-8994": [] } };
  }
  return {
    mustFile: { "form-8994": mustFile },
    missingInputs: { "form-8994": keys.length > 0 ? waitingOn(figures) : [] },
    form8994: form8994FiguresOf(inputs),
  };
}
