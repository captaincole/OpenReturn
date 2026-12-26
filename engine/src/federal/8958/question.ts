/*
 * The question that finds community income. The other person's documents are not
 * on a separate return, so nothing on file shows the half the filer owes tax on:
 * "you must report half of all community income and all of your separate income"
 * (irs-pub-555-2025::sec::community-or-separate::b01). Form 1040 waits for the
 * answer when the facts name both another person and a community property state.
 *
 * Living apart all year does not settle it. The special rule also needs that
 * the spouses passed no earned income between them, and it leaves the income of
 * what they own together as community income (community-property-laws::b04-b06).
 */

import {
  CA_FILING_STATUS_KEY,
  CA_RESIDENCY,
  CA_RESIDENCY_DECISION_KEY,
  COMMUNITY_PROPERTY_KEYS,
  FEDERAL_RETURN_KEYS,
  getCommunityPropertyItemFacts,
  HEAD_OF_HOUSEHOLD_KEYS,
  isW2FactKey,
  PRIOR_YEAR_MINIMUM_TAX_KEYS,
  type CaHohMaritalStatus,
  type W2FactValue,
} from "../../facts/index.js";
import {
  californiaFilingStatusOf,
  factsInCategory,
  filingStatusOf,
  type ResolverInputs,
} from "../../resolverInputs.js";
import { statesFor, type Relationship } from "./lines.js";
import { CALIFORNIA_RDP_STATUSES, MUST_FILE_8958_KEY, relationshipOf } from "./resolveInfo.js";

/* FTB 3532 line 1, boxes c to f: a marriage that ended, perhaps in the year, or one that lasts. */
const CA_HOH_MARRIAGE: ReadonlySet<unknown> = new Set<CaHohMaritalStatus>([
  "annulled",
  "divorced_or_separated",
  "married_lived_apart",
  "married_lived_together",
]);

/*
 * The person who may own half of the filer's income. A marriage that ended in
 * the year counts: "Each spouse (or each RDP) is taxed on half the community
 * income for the part of the year before the community ends"
 * (end-of-the-community::b03). Without the answer marriedDuringYear, an
 * unmarried filer who was married on December 31, 2024 may be such a person.
 * With no sign of a marriage the filer is not asked here: Cade asks.
 */
function otherPersonOf(inputs: ResolverInputs): Relationship | undefined {
  const status = filingStatusOf(inputs);
  const state = relationshipOf(inputs, status);
  const { factByKey } = inputs;
  if (status === undefined || state.kind === "not_separate") return undefined;
  if (state.kind === "known") {
    const isRdp = CALIFORNIA_RDP_STATUSES.has(factByKey.get(CA_FILING_STATUS_KEY));
    // An unmarried filer who was not married in the year is an RDP only when a fact says so.
    return state.relationship === "spouse" || isRdp ? state.relationship : undefined;
  }
  const signOfMarriage =
    // The 2024 return was joint or separate, or line 26 names a former spouse.
    CALIFORNIA_RDP_STATUSES.has(factByKey.get(PRIOR_YEAR_MINIMUM_TAX_KEYS.filingStatus)) ||
    CA_HOH_MARRIAGE.has(factByKey.get(HEAD_OF_HOUSEHOLD_KEYS.caMaritalStatus)) ||
    factByKey.has(FEDERAL_RETURN_KEYS.formerSpouseSsn);
  return signOfMarriage ? "spouse" : undefined;
}

/*
 * The states the facts name for the year: the stated domicile alone when there
 * is one, else the home address, the address and the state box of each W-2, and
 * California for a resident of all or part of the year. An old address counts:
 * "If you move into or out of a community property state during the year, you
 * may or may not have community income" (useful-items::b02).
 */
function statesOnFile(inputs: ResolverInputs): string[] {
  const domicile = inputs.factByKey.get(COMMUNITY_PROPERTY_KEYS.domicileState);
  const w2s = factsInCategory(inputs, "wages")
    .filter((row) => isW2FactKey(row.key))
    .map((row) => row.value as W2FactValue);
  const residency = inputs.decisionByKey.get(CA_RESIDENCY_DECISION_KEY);
  const named =
    domicile === undefined
      ? [
          inputs.factByKey.get("identity.address.state"),
          ...w2s.flatMap((w2) => [w2.box15, w2.employee?.address?.state]),
          residency === CA_RESIDENCY.fullYear || residency === CA_RESIDENCY.partYear
            ? "CA"
            : undefined,
        ]
      : [domicile];
  return named
    .filter((state) => typeof state === "string")
    .map((state) => state.trim().slice(0, 2).toUpperCase());
}

/* A California return that divides the income itself asks an RDP the same thing (ca_rdp.community_income_split). */
const scheduleRdpAsks = (inputs: ResolverInputs, person: Relationship): boolean =>
  person === "registered_domestic_partner" &&
  californiaFilingStatusOf(inputs) === "married_filing_separately";

/* What Form 1040 waits for; empty when the question does not concern this filer, or an item or a decision answers it. */
export function communityIncomeQuestion(inputs: ResolverInputs): Record<string, unknown> {
  const decided = typeof inputs.decisionByKey.get(MUST_FILE_8958_KEY) === "boolean";
  if (decided || getCommunityPropertyItemFacts(inputs.facts).length > 0) return {};
  const person = otherPersonOf(inputs);
  if (person === undefined || scheduleRdpAsks(inputs, person)) return {};
  if (!statesOnFile(inputs).some((state) => statesFor(person).has(state))) return {};
  const answer = inputs.factByKey.get(COMMUNITY_PROPERTY_KEYS.splitsIncome);
  return {
    [COMMUNITY_PROPERTY_KEYS.splitsIncome]: typeof answer === "boolean" ? answer : undefined,
  };
}
