import {
  getForm8986Facts,
  getInconsistentTreatmentFacts,
  getPartnerAdjustmentYearFacts,
  nineDigitsOf,
  readK1Facts,
  type Form8986Fact,
  type PartnerAdjustmentYearFactValue,
} from "../../facts/index.js";
import { missingInputs, resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import type { Form8978FilingInfo } from "./filingInfo.js";
import { REPORTING_YEAR } from "./lines.js";
import {
  placeStatement,
  planForms,
  reportingYearOf,
  sourceOf,
  type PlacedStatement,
} from "./plan.js";

/*
 * Who files: "Every partner (except pass-through partners) that receives a
 * Form 8986 from a pass-through entity must file Form 8978"
 * (irs-8978-inst-2025::sec::purpose-of-this-form::b08), with the return for
 * the reporting year (::where-and-when-to-file::b01). An individual is never
 * a pass-through partner. A Form 8986 furnished in another year belongs to
 * that year's return. A statement whose Part II item G date does not read
 * stays on this return, so its gap shows. The explicit decision still wins.
 * A decision to file with no Form 8986 for 2025 is a gap on every amount line
 * and on Form 1040 line 16, so the return does not look final without the
 * statement's amounts (the same as Forms 6252 and 4972 with no fact).
 */
const NO_STATEMENT =
  "Form 8978 files by decision, but no Form 8986 furnished in 2025 gives the partner's share of the adjustments.";

/*
 * A partner who timely files Form 8082 for items adjusted on an AAR Form 8986
 * is not required to report them consistently on Schedule A (Form 8978)
 * (IRC 6222(c); irs-8978-inst-2025::sec::inconsistent-positions::b03).
 * Matches entity EIN and tax year end against the AAR partnership or its
 * pass-through partner (same pattern as federal/8082/whoMayNotFile.ts).
 */
function noticeMatchesAarStatement(
  statement: Form8986Fact,
  ein: string | undefined,
  yearEnd: string | undefined,
): boolean {
  if (ein === undefined || yearEnd === undefined) return false;
  const value = statement.value;
  const partner = value.passThroughPartner;
  const aarEntity = nineDigitsOf(value.partnershipTin) === ein && value.reviewYearEnded === yearEnd;
  const passThrough =
    partner !== undefined && nineDigitsOf(partner.tin) === ein && partner.taxYearEnded === yearEnd;
  return aarEntity || passThrough;
}

function inconsistentAarGap(
  statements: ReadonlyArray<Form8986Fact>,
  facts: ResolverInputs["facts"],
): string | undefined {
  const notices = getInconsistentTreatmentFacts(facts);
  if (notices.length === 0) return undefined;
  const k1EinByKey = new Map(
    readK1Facts(facts).k1s.map(({ key, value }) => [key, nineDigitsOf(value.entityEin)]),
  );
  for (const statement of statements) {
    if (sourceOf(statement) !== "aar") continue;
    const matched = notices.find(({ value }) => {
      const ein =
        (value.k1Key !== undefined ? k1EinByKey.get(value.k1Key) : undefined) ??
        nineDigitsOf(value.entityEin);
      return noticeMatchesAarStatement(statement, ein, value.entityTaxYearEnd);
    });
    if (matched !== undefined) {
      return `Form 8082 (${matched.key}) reports an inconsistent position for AAR Form 8986 from ${statement.value.partnershipName}; overriding Schedule A (Form 8978) items under IRC section 6222(c) is not modeled.`;
    }
  }
  return undefined;
}

export function resolve8978Info(inputs: ResolverInputs): Form8978FilingInfo {
  const statements = getForm8986Facts(inputs.facts).filter((fact) => {
    const year = reportingYearOf(fact);
    return year === undefined || year === REPORTING_YEAR;
  });
  const mustFile = resolveMustFile(inputs.decisionByKey, {
    explicitKey: "decisions.scope.must_file_8978",
    fallbacks: [
      {
        rule: `fallback: ${statements.length} Form(s) 8986 furnished in ${REPORTING_YEAR}`,
        value: statements.length > 0,
        triggeredByFactKeys: statements.map((fact) => fact.key),
      },
    ],
  });
  const filed = { mustFile: { "form-8978": mustFile } };
  if (mustFile.value !== true) return filed;
  if (statements.length === 0) {
    return { ...filed, form8978: { copies: [], gap: NO_STATEMENT, waitingKeys: [] } };
  }
  const placed = statements.map(placeStatement);
  const gap =
    placed.find((each): each is string => typeof each === "string") ??
    inconsistentAarGap(statements, inputs.facts);
  if (gap !== undefined) return { ...filed, form8978: { copies: [], gap, waitingKeys: [] } };
  const years = new Map<number, PartnerAdjustmentYearFactValue>(
    getPartnerAdjustmentYearFacts(inputs.facts).map((fact) => [fact.value.taxYear, fact.value]),
  );
  const plan = planForms(placed as PlacedStatement[], years);
  return {
    ...filed,
    form8978: plan,
    missingInputs: {
      "form-8978": missingInputs(
        Object.fromEntries(plan.waitingKeys.map((key) => [key, undefined])),
      ),
    },
  };
}
