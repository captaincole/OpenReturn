import {
  empowermentZoneFigures,
  getEmpowermentZoneEmployeeFacts,
  type BusinessFactValue,
  type EmpowermentZoneFigures,
  type FarmFactValue,
} from "../../facts/index.js";
import { filingStatusOf, resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import { unsupported } from "../../types.js";
import type { Form8844Employer, Form8844Figures, Form8844FilingInfo } from "./filingInfo.js";

/* The business or farm fact of an employer key (empowermentZoneFigures found it on the return). */
function activityOf(inputs: ResolverInputs, key: string): BusinessFactValue | FarmFactValue {
  const row = inputs.facts.find((fact) => fact.key === key);
  return row?.value as BusinessFactValue | FarmFactValue;
}

function employersOf(inputs: ResolverInputs, figures: EmpowermentZoneFigures): Form8844Employer[] {
  return [...figures.creditByEmployer].map(([key, credit]) => {
    const activity = activityOf(inputs, key);
    const name = ("name" in activity && activity.name) || activity.activity;
    return { key, name, credit, passive: activity.materiallyParticipated === false };
  });
}

const zoneFiguresOf = (inputs: ResolverInputs) => {
  const status = filingStatusOf(inputs);
  return empowermentZoneFigures(
    inputs.facts,
    status === undefined || status === "married_filing_jointly",
  );
};

/* Lines 1 and 2 and the employers' shares, the gap that stops them, or blank while an answer waits. */
export function form8844FiguresOf(inputs: ResolverInputs): Form8844Figures {
  const figures = zoneFiguresOf(inputs);
  if (figures.gap !== undefined) {
    const gap = unsupported(figures.gap);
    return { line1: gap, line2: gap, employers: [] };
  }
  if (figures.waitingKeys.length > 0) return { employers: [] };
  return { line1: figures.line1, line2: figures.line2, employers: employersOf(inputs, figures) };
}

/*
 * Who files: "Partnerships and S corporations must file this form to claim the
 * credit. All others are generally not required to complete or file this form
 * if their only source for this credit is a partnership, S corporation,
 * estate, trust, or cooperative" (irs-8844-inst-2025::sec::general-instructions::b01).
 * So an individual files it for the wages of the employees of his own
 * business or farm: line 1 above 0, or a gap that stops it. A K-1 credit
 * alone goes straight to Form 3800 Part III line 3. The explicit decision
 * still wins.
 */
export function resolve8844Info(inputs: ResolverInputs): Form8844FilingInfo {
  const figures = form8844FiguresOf(inputs);
  const employeeKeys = getEmpowermentZoneEmployeeFacts(inputs.facts).map((each) => each.key);
  // A blank line 1 waits on an answer (the missing inputs), so the form files to ask it.
  const claims = typeof figures.line1 !== "number" || figures.line1 > 0;
  const waiting = figures.line1 === undefined ? zoneFiguresOf(inputs).waitingKeys : [];
  const mustFile = resolveMustFile(inputs.decisionByKey, {
    explicitKey: "decisions.scope.must_file_8844",
    fallbacks: [
      {
        rule: "fallback: qualified empowerment zone wages paid by the taxpayer's own business or farm (line 1)",
        value: claims,
        triggeredByFactKeys: claims ? employeeKeys : [],
      },
    ],
  });
  if (mustFile.value !== true) {
    return { mustFile: { "form-8844": mustFile }, missingInputs: { "form-8844": [] } };
  }
  return {
    mustFile: { "form-8844": mustFile },
    missingInputs: { "form-8844": waiting },
    form8844: figures,
  };
}
