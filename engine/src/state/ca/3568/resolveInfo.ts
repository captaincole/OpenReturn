import {
  caNoIdKeyForDependentKey,
  claimantOf,
  getCaNoIdDependentFact,
  getClaimedDependentFacts,
} from "../../../facts/index.js";
import { resolveMustFile, type ResolverInputs } from "../../../resolverInputs.js";
import type { Form3568Dependent, Form3568FilingInfo } from "./filingInfo.js";
import {
  answersComplete,
  bornAndDiedIn,
  documentEligibilityError,
  filledText,
  qualifiesForForm3568,
} from "./lines.js";

const TAX_YEAR = 2025;
const MUST_FILE_KEY = "decisions.scope.must_file_3568";
/* The returns the form attaches to: "Attach to your California Form 540, Form 540 2EZ, or Form 540NR" (the form face). */
const CALIFORNIA_RETURN_KEYS = [
  "decisions.scope.must_file_ca_540",
  "decisions.scope.must_file_540nr",
  "decisions.scope.must_file_540_2ez",
] as const;

/*
 * The claimed dependents (the rows of Form 540 line 10) with no SSN and no
 * ITIN, each with its FTB 3568 answers. The dependent exemption credit needs
 * "the dependent's identification number [i.e., Social Security Number (SSN)
 * or a federal Individual Taxpayer Identification Number (ITIN)]"
 * (ca-3568-inst-2025::sec::general-information::b01). A child born and died
 * in 2025 is not one: line 10 writes "Died" for that child instead (bornAndDiedIn).
 */
function dependentsWithNoId(inputs: ResolverInputs): Form3568Dependent[] {
  return getClaimedDependentFacts(inputs.facts, TAX_YEAR, claimantOf(inputs))
    .filter((fact) => !filledText(fact.dependent.ssn) && !filledText(fact.dependent.tin))
    .filter((fact) => !bornAndDiedIn(fact.dependent, TAX_YEAR))
    .map((fact) => ({
      dependentFactKey: fact.sourceFact.key,
      dependent: fact.dependent,
      answers: getCaNoIdDependentFact(inputs.facts, caNoIdKeyForDependentKey(fact.sourceFact.key)),
    }));
}

const documentGapFor = (copy: Form3568Dependent): string | undefined =>
  qualifiesForForm3568(copy.answers) === true
    ? documentEligibilityError(copy.dependent, copy.answers?.documents, TAX_YEAR)
    : undefined;

/* A copy waits on its answers (missing, incomplete, or failing document rules) and on the dependent's date of birth. */
function missingFor(copy: Form3568Dependent): string[] {
  const answersKey = caNoIdKeyForDependentKey(copy.dependentFactKey);
  const qualifies = qualifiesForForm3568(copy.answers);
  const answersWait =
    copy.answers === undefined ||
    qualifies === undefined ||
    (qualifies && (!answersComplete(copy.answers) || documentGapFor(copy) !== undefined));
  return [
    ...(answersWait ? [answersKey] : []),
    ...(filledText(copy.dependent.dob) === undefined ? [copy.dependentFactKey] : []),
  ];
}

/*
 * Who files: "For each dependent being claimed that does not have an SSN and
 * an ITIN, a form FTB 3568 must be provided along with supporting
 * documentation" (ca-3568-inst-2025::sec::dependent-exemption-credit-with-no-id::b01),
 * and "The taxpayer filing the tax return completes this form each taxable
 * year for each dependent who is ineligible for a federal identifying number"
 * (::b-who-completes-this-form::b01). The form files, one copy per dependent,
 * with a California return that claims a dependent with no SSN and no ITIN,
 * unless lines 2a and 2b say the form cannot identify the dependent (::line-2a::b01,
 * ::line-2b::b01). While a dependent's answers are missing the form files and
 * asks for them. The explicit decision still wins.
 */
export function resolve3568Info(inputs: ResolverInputs): Form3568FilingInfo {
  const noId = dependentsWithNoId(inputs);
  const ineligible = noId.filter((copy) => qualifiesForForm3568(copy.answers) === false);
  const copies = noId.filter((copy) => qualifiesForForm3568(copy.answers) !== false);
  const filesCalifornia = CALIFORNIA_RETURN_KEYS.some(
    (key) => inputs.decisionByKey.get(key) === true,
  );
  const resolution = resolveMustFile(inputs.decisionByKey, {
    explicitKey: MUST_FILE_KEY,
    fallbacks: [
      {
        rule: `fallback: a California return (${filesCalifornia}) claims ${copies.length} dependent(s) with no SSN or ITIN that FTB 3568 may identify`,
        value: filesCalifornia && copies.length > 0,
        triggeredByFactKeys: copies.map((copy) => copy.dependentFactKey),
        triggeredByDecisionKeys: [...CALIFORNIA_RETURN_KEYS],
      },
    ],
  });
  const files = resolution.value === true;
  const documentGaps: Record<string, string> = {};
  if (files) {
    for (const copy of copies) {
      const gap = documentGapFor(copy);
      if (gap !== undefined) documentGaps[copy.dependentFactKey] = gap;
    }
  }
  return {
    mustFile: { "form-3568": resolution },
    missingInputs: { "form-3568": files ? copies.flatMap(missingFor) : [] },
    form3568Dependents: copies,
    form3568NoIdDependentKeys: files
      ? copies
          .filter(
            (copy) =>
              qualifiesForForm3568(copy.answers) === true &&
              copy.answers !== undefined &&
              answersComplete(copy.answers) &&
              !(copy.dependentFactKey in documentGaps),
          )
          .map((copy) => copy.dependentFactKey)
      : [],
    form3568IneligibleDependentKeys: (files ? ineligible : noId).map(
      (copy) => copy.dependentFactKey,
    ),
    ...(Object.keys(documentGaps).length > 0 ? { form3568DocumentGaps: documentGaps } : {}),
  };
}
