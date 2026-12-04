import { getOtherStateTaxFacts, type OtherStateTaxFact } from "../../../facts/index.js";
import {
  californiaFilingStatusOf,
  resolveMustFile,
  type ResolverInputs,
} from "../../../resolverInputs.js";
import type { OtherStateCreditInput, ScheduleSFilingInfo } from "./filingInfo.js";
import { asksTaxKind, residentCreditAllowed } from "./lines.js";

const finite = (value: unknown) =>
  typeof value === "number" && Number.isFinite(value) ? value : undefined;

/* A Part I list with each row's description and two amounts, or undefined. */
function completeItems(fact: OtherStateTaxFact): OtherStateCreditInput["items"] {
  const items = fact.value.items;
  if (!Array.isArray(items) || items.length === 0) return undefined;
  const complete = items.every(
    (item) =>
      typeof item.description === "string" &&
      finite(item.californiaAmount) !== undefined &&
      finite(item.otherStateAmount) !== undefined,
  );
  return complete ? items : undefined;
}

/*
 * "When a joint tax return is filed in the other state and separate
 * California tax returns are filed, the credit is allowed in proportion to the
 * income reported on each California tax return"
 * (ca-540-sched-s-inst-2025::sec::b-application-of-the-credit::b01). On a
 * separate California return the copy asks whether the other state's return is
 * joint, and then the spouse's California income: the spouse's income, or
 * "missing", or undefined when line 7 keeps the whole tax.
 */
function jointShareAnswer(
  fact: OtherStateTaxFact,
  separateReturn: boolean,
): number | "missing" | undefined {
  if (!separateReturn) return undefined;
  const joint = fact.value.jointOtherStateReturn;
  if (joint === undefined) return "missing";
  if (!joint) return undefined;
  return finite(fact.value.spouseCaliforniaIncome) ?? "missing";
}

function creditInput(fact: OtherStateTaxFact, separateReturn: boolean): OtherStateCreditInput {
  const share = jointShareAnswer(fact, separateReturn);
  const kindMissing = asksTaxKind(fact.value.state) && fact.value.taxKind === undefined;
  return {
    factKey: fact.key,
    state: fact.value.state.toUpperCase(),
    items: completeItems(fact),
    taxPaid: finite(fact.value.taxPaid),
    otherStateAdjustedGrossIncome: finite(fact.value.otherStateAdjustedGrossIncome),
    answersMissing: kindMissing || share === "missing",
    spouseCaliforniaIncome: typeof share === "number" ? share : undefined,
  };
}

const complete = (input: OtherStateCreditInput) =>
  input.items !== undefined &&
  input.taxPaid !== undefined &&
  input.otherStateAdjustedGrossIncome !== undefined &&
  input.answersMissing !== true;

/*
 * The states California allows the credit for, with tax paid above 0 or not
 * stated yet: one copy each. Schedule P (540) counts the credit from them.
 */
export function otherStateCreditInputs(inputs: ResolverInputs): OtherStateCreditInput[] {
  const separateReturn = californiaFilingStatusOf(inputs) === "married_filing_separately";
  return getOtherStateTaxFacts(inputs.facts)
    .filter((fact) => typeof fact.value?.state === "string" && residentCreditAllowed(fact.value))
    .map((fact) => creditInput(fact, separateReturn))
    .filter((input) => input.taxPaid === undefined || input.taxPaid > 0);
}

/*
 * Who files (ca-540-sched-s-inst-2025::sec::a-purpose::b01, ::c-california-residents::b01–b02):
 * a California resident (Form 540 files) who paid net income tax to a state
 * California allows the credit for, on income California also taxes. One copy
 * for each such state with tax paid (a tax not stated yet counts, so it is
 * asked). A state outside the list, or a stated tax of 0, files no copy. The
 * explicit decision still wins.
 */
export function resolveScheduleSInfo(inputs: ResolverInputs): ScheduleSFilingInfo {
  const files540 = inputs.decisionByKey.get("decisions.scope.must_file_ca_540") === true;
  const credits = otherStateCreditInputs(inputs);
  const resolution = resolveMustFile(inputs.decisionByKey, {
    explicitKey: "decisions.scope.must_file_schedule_s",
    fallbacks: [
      {
        rule: `fallback: Form 540 files (${files540}) and ${credits.length} other state(s) California allows the credit for, with tax paid`,
        value: files540 && credits.length > 0,
        triggeredByFactKeys: credits.map((input) => input.factKey),
        triggeredByDecisionKeys: ["decisions.scope.must_file_ca_540"],
      },
    ],
  });
  const filed = resolution.value === true;
  return {
    mustFile: { "schedule-s": resolution },
    missingInputs: {
      "schedule-s": filed
        ? credits.filter((input) => !complete(input)).map((input) => input.factKey)
        : [],
    },
    otherStateCredits: filed ? credits : [],
  };
}
