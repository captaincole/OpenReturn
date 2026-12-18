/*
 * The Form 7220 check that every credit form shares. A credit fact that claims
 * the increased amount for the prevailing wage and apprenticeship (PWA)
 * requirements needs a filed Form 7220 that covers it: "you must file Form
 * 7220 ... for each facility" (irs-7220-inst-2025::sec::purpose-of-form::b01).
 *
 * The credit form decides WHETHER its fact needs one (its own instructions,
 * and the two exceptions of
 * irs-7220-inst-2025::sec::beginning-of-construction-boc-and-one::b01). This
 * file decides what the return does when it does:
 *   - no Form 7220 fact covers the credit fact: `wait`, the key to ask for;
 *   - the decision decisions.scope.must_file_7220 is false: `gap`, because an
 *     unfiled Form 7220 covers nothing;
 *   - a covering Form 7220 checks another form on line 6: `gap`, because Form
 *     4255 takes its penalties on the line of the line 6 form (penalties.ts).
 */
import {
  getPwaFacilityFacts,
  MUST_FILE_7220_DECISION,
  pwaFacilitiesFor,
  pwaFacilityKeyFor,
  type PwaCreditForm,
  type PwaFacilityFact,
} from "../../facts/kinds/pwaVerification.js";

export interface Form7220Check {
  /* The fact key the credit fact waits for: pwa.facility.<its slug>. */
  wait?: string;
  /* Why the increased amount cannot be figured. */
  gap?: string;
}

/* What a credit form reads once for all of its facts: the Forms 7220 stated, and whether the return declines to file them. */
export interface Form7220Inputs {
  pwaFacts: readonly PwaFacilityFact[];
  declined: boolean;
}

export const form7220Inputs = (
  facts: Parameters<typeof getPwaFacilityFacts>[0],
  decisionByKey: ReadonlyMap<string, unknown>,
): Form7220Inputs => ({
  pwaFacts: getPwaFacilityFacts(facts),
  declined: decisionByKey.get(MUST_FILE_7220_DECISION) === false,
});

const declinedGap = (creditForm: string) =>
  `The ${creditForm} claims the increased amount for the prevailing wage and apprenticeship requirements, which needs a filed Form 7220 (irs-7220-inst-2025::sec::purpose-of-form::b01), but the decision ${MUST_FILE_7220_DECISION} is false.`;

const lineSixGap = (key: string, claimedOn: string, expected: string) =>
  `The Form 7220 ${key} covers this credit but checks line 6 "${claimedOn}"; the credit is claimed on "${expected}", and Form 4255 takes the penalties on the line of the line 6 form.`;

/*
 * The check for one credit fact that needs a Form 7220. `expected` is the
 * line 6 box of the form that claims the credit; `creditForm` names that form
 * in a gap's reason ("Form 8835 facility"). Call it only for a fact that
 * claims the increased amount and is not excepted.
 */
export function form7220CheckFor(
  creditFactKey: string,
  expected: PwaCreditForm,
  creditForm: string,
  inputs: Form7220Inputs,
): Form7220Check {
  if (inputs.declined) return { gap: declinedGap(creditForm) };
  const covering = pwaFacilitiesFor(inputs.pwaFacts, creditFactKey);
  if (covering.length === 0) return { wait: pwaFacilityKeyFor(creditFactKey) };
  // A Form 7220 with no line 6 answer waits on its own form (plan.ts).
  const other = covering.find(
    (each) => each.value.claimedOn !== undefined && each.value.claimedOn !== expected,
  );
  return other === undefined ? {} : { gap: lineSixGap(other.key, other.value.claimedOn, expected) };
}
