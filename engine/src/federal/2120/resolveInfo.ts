import {
  getClaimedDependentFacts,
  getMultipleSupportFacts,
  makeMultipleSupportFactKey,
  type DependentFact,
} from "../../facts/index.js";
import { missingInputs, resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import type { Form2120FilingInfo } from "./filingInfo.js";
import { TAX_YEAR, pagesOf, supportRows, type Form2120Copy } from "./lines.js";
import { otherDependencyTests } from "./relativeTests.js";

/*
 * "If the support of the child is determined under a multiple support
 * agreement, this special support test for divorced or separated parents ...
 * doesn't apply" (irs-pub-501-2025::sec::support-test-for-children-of::b10),
 * so a child claimed through a Form 8332 release is not claimed under one.
 */
export const releasedAndMultipleSupport = (name: string) =>
  `${name} is claimed through a Form 8332 release and under a multiple support agreement; the release rule does not apply when support is determined under a multiple support agreement.`;

export const dependencyTestFails = (reason: string) =>
  `The other dependency tests are not met (condition 4): ${reason}.`;

interface RelativeForm {
  copy: Form2120Copy;
  missing: string[];
}

/* The copy's rows from the support answer; a missing or incomplete answer waits. */
function withSupport(inputs: ResolverInputs, copy: Form2120Copy, slug: string): RelativeForm {
  const read = getMultipleSupportFacts(inputs.facts);
  const support = read.facts.find((row) => row.dependentSlug === slug)?.value;
  if (support === undefined) return { copy, missing: [copy.factKey] };
  const found = supportRows(copy.qualifyingRelativeName, support);
  if (found.gap !== undefined) return { copy: { ...copy, gap: found.gap }, missing: [] };
  return { copy: { ...copy, rows: found.rows }, missing: found.waits ? [copy.factKey] : [] };
}

/*
 * One relative's copy: the header names the relative and the year; the rows
 * list the other eligible persons who paid over 10%. A failed condition
 * makes the copy a gap with its reason.
 */
function relativeForm(inputs: ResolverInputs, fact: DependentFact): RelativeForm {
  const { dependent, dependentSlug } = fact;
  const name = `${dependent.firstName} ${dependent.lastName}`;
  const copy: Form2120Copy = {
    dependentKey: fact.sourceFact.key,
    factKey: makeMultipleSupportFactKey(dependentSlug),
    qualifyingRelativeName: name,
    calendarYear: String(TAX_YEAR),
    rows: undefined,
  };
  if (dependent.form8332Release === true) {
    return { copy: { ...copy, gap: releasedAndMultipleSupport(name) }, missing: [] };
  }
  const tests = otherDependencyTests(dependent, name);
  if (tests.result === "fails") {
    return { copy: { ...copy, gap: dependencyTestFails(tests.reason) }, missing: [] };
  }
  if (tests.result === "unsettled") return { copy: { ...copy, gap: tests.reason }, missing: [] };
  const supported = withSupport(inputs, copy, dependentSlug);
  if (supported.copy.gap !== undefined || tests.result === "pass") return supported;
  return { ...supported, missing: [copy.dependentKey, ...supported.missing] };
}

/*
 * DECISION (2026-11-28, by the author): Form 2120 goes with the return of
 * the taxpayer who claims the relative. Pub 501's Example 3 says "The one who
 * claims your parent as a dependent must attach Form 2120, or a similar
 * declaration, to your parent's return" (irs-pub-501-2025::sec::multiple-support-agreement::b03).
 * The form says "Attach to Form 1040 or 1040-SR" of the filer whose name and
 * SSN head it (irs-2120-form-2025::sec::form-2120-rev-december-2025::b01),
 * and Pub 501 says it "must be attached to the return of the person claiming
 * the person as a dependent" (::b01). The form's own text decides, and the
 * example's "your parent's return" reads as a slip for the claimer's return.
 *
 * Who files: a taxpayer who claims a qualifying relative under a multiple
 * support agreement attaches the form, one for each such relative ("A
 * multiple support declaration identifying each of the others who agreed not
 * to claim the person as a dependent must be attached to the return",
 * irs-pub-501-2025::sec::multiple-support-agreement::b01). The dependent
 * fact's multipleSupportAgreement answer turns it on; the decision still wins.
 */
export function resolve2120Info(inputs: ResolverInputs): Form2120FilingInfo {
  const forms = getClaimedDependentFacts(inputs.facts, TAX_YEAR)
    .filter((fact) => fact.dependent.multipleSupportAgreement === true)
    .map((fact) => relativeForm(inputs, fact));
  const copies = forms.map((form) => form.copy);
  const mustFile = resolveMustFile(inputs.decisionByKey, {
    explicitKey: "decisions.scope.must_file_2120",
    fallbacks: [
      {
        rule: `fallback: ${copies.length} qualifying relative(s) claimed under a multiple support agreement`,
        value: copies.length > 0,
        triggeredByFactKeys: copies.flatMap((copy) =>
          inputs.factByKey.has(copy.factKey)
            ? [copy.dependentKey, copy.factKey]
            : [copy.dependentKey],
        ),
      },
    ],
  });
  const files = mustFile.value === true;
  const missing = files ? forms.flatMap((form) => form.missing) : [];
  return {
    mustFile: { "form-2120": mustFile },
    missingInputs: {
      "form-2120": missingInputs(Object.fromEntries(missing.map((key) => [key, undefined]))),
    },
    // A relative with more than four listed persons takes a second copy (pagesOf).
    form2120Copies: files ? copies.flatMap(pagesOf) : undefined,
  };
}
