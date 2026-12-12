import {
  getEmployeeBusinessExpensesFacts,
  type EmployeeBusinessExpensesFact,
} from "../../facts/index.js";
import { sum } from "../../money.js";
import { resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import type { Convention } from "./depreciation.js";
import { fiveYearClassElectedOut } from "./electionOut.js";
import { figure, isWaiting, type Figured, type Waiting } from "./figure.js";
import type { Form2106FilingInfo, Form2106Totals } from "./filingInfo.js";
import { depreciatedIn2025, vehicleConvention } from "./midQuarter.js";
import { recaptureWaits, statedRecaptures } from "./recapture.js";
import { vehicleSection179, type VehicleSection179 } from "./section179.js";
import { standardMileageUnsettled } from "./vehicle.js";

const ONE_COPY =
  "Each person files a Form 2106 for each occupation; the engine prints one copy, so a return with more than one needs a preparer for the forms.";

/* The totals of every form that files. */
function totalsOf(figured: ReadonlyArray<Figured>): Form2106Totals {
  const filing = figured.filter((each) => each.files);
  const filed = filing.map((each) => each.parts);
  const spouses = filing.filter((each) => each.copy.owner === "spouse").map((each) => each.parts);
  return {
    spouseExcessReimbursement: sum(...spouses.map((each) => each.excessReimbursement)),
    scheduleOne: sum(...filed.map((each) => each.scheduleOne)),
    performingArts: sum(...filed.map((each) => each.performingArts)),
    impairment: sum(...filed.map((each) => each.impairment)),
    excessReimbursement: sum(...filed.map((each) => each.excessReimbursement)),
    depreciation: filed.some((each) => each.depreciation),
  };
}

type Outcome = Figured | Waiting | string;

/* What the return decides for the vehicles of every fact (section179.ts, midQuarter.ts). */
interface ReturnScope {
  section179: VehicleSection179;
  convention: Convention | { gap: string } | undefined;
  classElectedOut: boolean;
}

function returnScope(facts: EmployeeBusinessExpensesFact[], inputs: ResolverInputs): ReturnScope {
  const classElectedOut = fiveYearClassElectedOut(facts, inputs);
  const section179 = vehicleSection179(facts, inputs, classElectedOut);
  const allowed = (factKey: string, index: number) =>
    section179.kind === "amounts" ? (section179.amounts.get(factKey)?.get(index) ?? 0) : 0;
  return { section179, convention: vehicleConvention(facts, inputs, allowed), classElectedOut };
}

/* One fact's outcome with what the return decides for its vehicles. */
function outcomeOf(
  fact: EmployeeBusinessExpensesFact,
  inputs: ResolverInputs,
  { section179, convention, classElectedOut }: ReturnScope,
): Outcome {
  if (section179.kind === "gap" && section179.factKeys.includes(fact.key)) return section179.reason;
  if (section179.kind === "waits" && section179.factKeys.includes(fact.key)) {
    return { waits: section179.keys };
  }
  if ((fact.value.vehicles ?? []).some(standardMileageUnsettled)) return { waits: [fact.key] };
  // A car with excess depreciation waits for its Form 4797 Part IV recapture (recapture.ts).
  const recapture = recaptureWaits(fact, inputs.facts);
  if (recapture.length > 0) return { waits: recapture };
  const across = typeof convention === "object" ? convention.gap : undefined;
  if (across !== undefined && depreciatedIn2025(fact).length > 0) return across;
  const amounts = section179.kind === "amounts" ? section179.amounts.get(fact.key) : undefined;
  return figure(fact.value, inputs, {
    section179: amounts ?? new Map(),
    convention: typeof convention === "string" ? convention : undefined,
    classElectedOut,
    recaptureStated: statedRecaptures(inputs.facts, fact.key),
  });
}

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
  const scope = returnScope(facts, inputs);
  const outcomes = facts.map((fact) => outcomeOf(fact, inputs, scope));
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
