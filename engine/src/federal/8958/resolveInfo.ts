import {
  CA_FILING_STATUS_KEY,
  COMMUNITY_PROPERTY_KEYS,
  getCommunityPropertyItemFacts,
  getEstimatedTaxPaymentFacts,
  SPOUSE_KEYS,
  type CommunityPropertyItemFact,
} from "../../facts/index.js";
import { roundDollars, sum } from "../../money.js";
import {
  filingStatusOf,
  missingInputs,
  resolveMustFile,
  text,
  type ResolverInputs,
} from "../../resolverInputs.js";
import type { FilingStatus } from "../../values.js";
import type { Form8958FilingInfo } from "./filingInfo.js";
import { form8958Table, itemsThatWait, type ContextState } from "./form.js";
import {
  COMMUNITY_PROPERTY_STATES,
  isPriorCpDomicileItem,
  statesFor,
  US_STATES_AND_DC,
  type Relationship,
} from "./lines.js";
import { form8958Shares } from "./shares.js";

const FILING_STATUS_KEY = "decisions.scope.filing_status";

/*
 * The form is for people who "Are subject to community property laws, and File
 * separate federal income tax returns" (irs-8958-form-2025::sec::purpose-of-form::b01).
 * A married person files separately as married filing separately; RDPs "aren't
 * married for federal tax purposes" and file as single or head of household
 * (irs-pub-555-2025::sec::publication-555::b05).
 *
 * A married person can file a separate return as head of household "under rules
 * for married taxpayers living apart", and must still include the spouse's
 * community earnings "in your gross income"
 * (irs-pub-555-2025::sec::credits-taxes-and-payments::b04–b05); a person
 * divorced during the year is taxed on "half the community income for the part
 * of the year before the community ends" (end-of-the-community::b03). Both are
 * spouses: the 1040 lived-apart answers mark the first, the fact
 * marriedDuringYear either. Without marriedDuringYear (and not already marked
 * as a California RDP via filing_status.california), a single or head of
 * household filer waits so Form 8958 asks whether they were married during the
 * year instead of silently defaulting to RDP.
 */
const MARRIED_HOH_KEYS = [
  SPOUSE_KEYS.livedApartAllYear,
  SPOUSE_KEYS.livedApartLastSixMonths,
  SPOUSE_KEYS.legallySeparatedApartAtYearEnd,
];

const CALIFORNIA_RDP_STATUSES: ReadonlySet<unknown> = new Set<FilingStatus>([
  "married_filing_jointly",
  "married_filing_separately",
]);

type RelationshipState =
  { kind: "known"; relationship: Relationship } | { kind: "waits" } | { kind: "not_separate" };

function relationshipOf(
  inputs: ResolverInputs,
  status: FilingStatus | undefined,
): RelationshipState {
  if (status === undefined) return { kind: "waits" };
  if (status === "married_filing_separately") return { kind: "known", relationship: "spouse" };
  if (status !== "single" && status !== "head_of_household") return { kind: "not_separate" };
  const married = inputs.factByKey.get(COMMUNITY_PROPERTY_KEYS.marriedDuringYear);
  if (married === true) return { kind: "known", relationship: "spouse" };
  if (married === false) return { kind: "known", relationship: "registered_domestic_partner" };
  if (
    status === "head_of_household" &&
    MARRIED_HOH_KEYS.some((key) => inputs.factByKey.get(key) === true)
  ) {
    return { kind: "known", relationship: "spouse" };
  }
  if (CALIFORNIA_RDP_STATUSES.has(inputs.factByKey.get(CA_FILING_STATUS_KEY))) {
    return { kind: "known", relationship: "registered_domestic_partner" };
  }
  return { kind: "waits" };
}

const NOT_SEPARATE =
  "Form 8958 is for separate returns (irs-8958-form-2025::sec::purpose-of-form::b01); on a joint return nothing is allocated.";

function isSubjectDomicile(
  items: ReadonlyArray<CommunityPropertyItemFact>,
  relationshipState: RelationshipState,
  domicileState: string | undefined,
): boolean {
  if (relationshipState.kind === "not_separate") return false;
  if (domicileState === undefined) return true;
  // Foreign country or U.S. possession (IRC § 66(d)(3)): keep mustFile = true so contextOf reports a gap.
  if (!US_STATES_AND_DC.has(domicileState)) return true;
  const cpStates =
    relationshipState.kind === "known"
      ? statesFor(relationshipState.relationship)
      : COMMUNITY_PROPERTY_STATES;
  if (cpStates.has(domicileState)) return true;
  // Non-CP U.S. state: subject when an item carries prior-CP-domicile character (e.g., pension or part_community).
  return items.some((item) => isPriorCpDomicileItem(item.value));
}

function contextOf(
  inputs: ResolverInputs,
  relationshipState: RelationshipState,
  domicileState: string | undefined,
): ContextState {
  if (relationshipState.kind === "not_separate") return { gap: NOT_SEPARATE };
  if (relationshipState.kind === "waits") return { waits: true };
  if (domicileState === undefined) return { waits: true };
  const { relationship } = relationshipState;
  if (!US_STATES_AND_DC.has(domicileState)) {
    return {
      gap: `Community property law of ${domicileState} (a foreign country or U.S. possession, 26 U.S.C. § 66(d)(3)) is not modeled by the engine.`,
    };
  }
  const livingApart =
    inputs.factByKey.get(COMMUNITY_PROPERTY_KEYS.spousesLivingApartRules) === true;
  return {
    relationship,
    domicileState,
    livingApartRules: relationship === "spouse" && livingApart,
  };
}

/* The filer's stated 2025 estimated tax payments (Form 1040 line 26's facts). */
const estimatedPaid = (inputs: ResolverInputs) =>
  roundDollars(sum(...getEstimatedTaxPaymentFacts(inputs.facts).map((fact) => fact.value?.amount)));

/*
 * Who files: a separate return with community property items, domiciled in a
 * community property jurisdiction (spouses: the nine states; RDPs: Nevada,
 * Washington and California; foreign countries and U.S. possessions file with
 * a named gap under IRC § 66(d)(3)), or domiciled in a non-CP U.S. state with
 * a CP-earned pension or part-community item. The form files while the domicile
 * or married-during-year answer is not stated yet, and asks for it. The
 * explicit decision still wins.
 */
export function resolve8958Info(inputs: ResolverInputs): Form8958FilingInfo {
  const items = getCommunityPropertyItemFacts(inputs.facts);
  const status = filingStatusOf(inputs);
  const relationshipState = relationshipOf(inputs, status);
  const domicileState = text(inputs, COMMUNITY_PROPERTY_KEYS.domicileState)?.trim().toUpperCase();
  const subject = isSubjectDomicile(items, relationshipState, domicileState);
  const mustFile = resolveMustFile(inputs.decisionByKey, {
    explicitKey: "decisions.scope.must_file_8958",
    fallbacks: [
      {
        rule: `fallback: ${items.length} community property item(s) on a separate return subject to community property law`,
        value: items.length > 0 && subject,
        triggeredByFactKeys: items.map((item) => item.key),
      },
    ],
  });
  const filed = { mustFile: { "form-8958": mustFile } };
  if (mustFile.value !== true) return filed;
  const context = contextOf(inputs, relationshipState, domicileState);
  const needsMarriedDuringYear =
    relationshipState.kind === "waits" && (status === "single" || status === "head_of_household");
  const marriedDuringYearRaw = inputs.factByKey.get(COMMUNITY_PROPERTY_KEYS.marriedDuringYear);
  const answers: Record<string, unknown> = {
    [FILING_STATUS_KEY]: status,
    [COMMUNITY_PROPERTY_KEYS.domicileState]: domicileState,
    ...(needsMarriedDuringYear
      ? {
          [COMMUNITY_PROPERTY_KEYS.marriedDuringYear]:
            typeof marriedDuringYearRaw === "boolean" ? marriedDuringYearRaw : undefined,
        }
      : {}),
    [SPOUSE_KEYS.firstName]: text(inputs, SPOUSE_KEYS.firstName),
    [SPOUSE_KEYS.lastName]: text(inputs, SPOUSE_KEYS.lastName),
    [SPOUSE_KEYS.ssn]: text(inputs, SPOUSE_KEYS.ssn),
  };
  return {
    ...filed,
    form8958: form8958Table(items, context),
    form8958Shares: form8958Shares(items, context, estimatedPaid(inputs)),
    missingInputs: {
      "form-8958": [...missingInputs(answers), ...itemsThatWait(items, context)],
    },
  };
}
