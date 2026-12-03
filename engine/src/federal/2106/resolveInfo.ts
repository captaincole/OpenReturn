import {
  getEmployeeBusinessExpensesFacts,
  type EmployeeBusinessExpensesFact,
} from "../../facts/index.js";
import { sum } from "../../money.js";
import { resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import { figure, isWaiting, type Figured, type Waiting } from "./figure.js";
import type { Form2106FilingInfo, Form2106Totals } from "./filingInfo.js";

const ONE_COPY =
  "Each person files a Form 2106 for each occupation; the engine prints one copy, so a return with more than one needs a preparer for the forms.";

/* The totals of every form that files. */
function totalsOf(figured: ReadonlyArray<Figured>): Form2106Totals {
  const filed = figured.filter((each) => each.files).map((each) => each.parts);
  return {
    scheduleOne: sum(...filed.map((each) => each.scheduleOne)),
    performingArts: sum(...filed.map((each) => each.performingArts)),
    impairment: sum(...filed.map((each) => each.impairment)),
    excessReimbursement: sum(...filed.map((each) => each.excessReimbursement)),
    depreciation: filed.some((each) => each.depreciation),
  };
}

type Outcome = Figured | Waiting | string;

/* A fact files unless its figures say it does not; a fact with a gap or a wait files (its lines are unsupported or blank). */
const factFiles = (outcome: Outcome) =>
  typeof outcome === "string" || isWaiting(outcome) || outcome.files;

/*
 * Who files: the explicit decision, else a fact whose expenses the form deducts
 * (filesForm). The printed copy is the return's one form. While a fact waits
 * for an answer, its lines and the totals are blank and the form asks for it.
 */
export function resolve2106Info(inputs: ResolverInputs): Form2106FilingInfo {
  const facts: EmployeeBusinessExpensesFact[] = getEmployeeBusinessExpensesFacts(inputs.facts);
  const outcomes: Outcome[] = facts.map((fact) => figure(fact.value, inputs));
  const filing = facts.filter((_, index) => factFiles(outcomes[index]!));
  const mustFile = resolveMustFile(inputs.decisionByKey, {
    explicitKey: "decisions.scope.must_file_2106",
    fallbacks: [
      {
        rule: `fallback: ${filing.length} Form 2106 fact(s) with deductible expenses`,
        value: filing.length > 0,
        triggeredByFactKeys: filing.map((fact) => fact.key),
      },
    ],
  });
  const filed = { mustFile: { "form-2106": mustFile } };
  if (mustFile.value !== true || filing.length === 0) return filed;
  const gap = outcomes.find((each): each is string => typeof each === "string");
  const waits = [...new Set(outcomes.filter(isWaiting).flatMap((each) => each.waits))];
  const forms = outcomes.filter(
    (each): each is Figured => typeof each !== "string" && !isWaiting(each) && each.files,
  );
  const known = !gap && waits.length === 0;
  return {
    ...filed,
    missingInputs: { "form-2106": waits },
    form2106: filing.length === 1 && known ? forms[0]?.copy : undefined,
    form2106Gap: filing.length > 1 ? ONE_COPY : gap,
    form2106Totals: known ? totalsOf(forms) : undefined,
    form2106TotalsGap: gap,
  };
}
