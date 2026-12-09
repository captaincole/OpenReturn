import { filingStatusOf, resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import { form5471Totals } from "../5471/corporations.js";
import { form8883Statements, type Form8883Statement } from "./figures.js";
import type { Form8883FilingInfo } from "./filingInfo.js";

const MUST_FILE_KEY = "decisions.scope.must_file_8883";
const FORM_5471_DECISION = "decisions.scope.must_file_5471";

const NO_FACTS =
  "Form 8883 files by decision, but no section 338 fact gives the deemed sale's parties, target, amounts and asset values.";

/* Line 1d's date after a Yes, and each Yes/No question of lines 6 to 8g (8a's box after a No, 8g after a Yes to 8f). */
function questionUnanswered(fact: Form8883Statement["fact"]): boolean {
  const form8023 =
    fact.form8023Filed === undefined ||
    (fact.form8023Filed && fact.form8023DateFiled === undefined);
  const cfc =
    fact.controlledForeignCorporation === undefined ||
    (fact.controlledForeignCorporation === false &&
      fact.controlledForeignCorporationInPrecedingFiveYears === undefined);
  const pfic =
    fact.passiveForeignInvestmentCompany === undefined ||
    (fact.passiveForeignInvestmentCompany && fact.pedigreedQualifiedElectingFund === undefined);
  const others = [
    fact.filerInAffiliatedGroup,
    fact.targetInAffiliatedGroup,
    fact.effectivelyConnectedForeignCorporation,
    fact.qualifyingForeignTarget,
    fact.electingUnder1504dOr953d,
    fact.domesticInternationalSalesCorporation,
  ];
  return form8023 || cfc || pfic || others.some((answer) => answer === undefined);
}

/* The new target's nonrecently purchased stock: its percent, and its basis when the percent is above 0 (line 5d). */
function stockUnanswered(fact: Form8883Statement["fact"]): boolean {
  if (fact.targetRole !== "new_target") return false;
  const percent = fact.nonrecentlyPurchasedPercent;
  return percent === undefined || (percent > 0 && fact.nonrecentlyPurchasedBasis === undefined);
}

/* The answers a statement still needs, so Cade asks for its fact again; on a joint return, whose SSN goes on line 1b. */
function unanswered(statement: Form8883Statement, joint: boolean): boolean {
  const { fact } = statement;
  return questionUnanswered(fact) || stockUnanswered(fact) || (joint && fact.owner === undefined);
}

/*
 * Who files: "For elections under sections 338(g) and 338(h)(10) both the old
 * target and the new target must file Form 8883" (irs-8883-inst-2025::sec::who-must-file::b01).
 * An individual attaches it only as the U.S. shareholder of a foreign target,
 * with the Form 5471 of the old or the new foreign target (::line-1b::b01,
 * ::when-and-how-to-file::b02); an S corporation target's form goes with its
 * Form 1120S (::b01). One fact is one target, a copy each
 * (::elections-for-multiple-targets::b01), so any recorded section 338 fact
 * triggers Form 8883 by fallback (matching Form 8594). The explicit decision
 * still wins, so decisions.scope.must_file_8883 = false opts out.
 */
export function resolve8883Info(inputs: ResolverInputs): Form8883FilingInfo {
  const form5471DecidedOff = inputs.decisionByKey.get(FORM_5471_DECISION) === false;
  const form5471Copies = form5471DecidedOff ? [] : (form5471Totals(inputs)?.copies ?? []);
  const periodsBySlug = new Map(form5471Copies.map((copy) => [copy.slug, copy.fact]));
  const { statements, malformedKeys } = form8883Statements(inputs.facts, {
    periodsBySlug,
    form5471DecidedOff,
  });
  const keys = [...statements.map((statement) => statement.key), ...malformedKeys];
  const resolution = resolveMustFile(inputs.decisionByKey, {
    explicitKey: MUST_FILE_KEY,
    fallbacks: [
      {
        rule: `fallback: ${keys.length} section 338 fact(s)`,
        value: keys.length > 0,
        triggeredByFactKeys: keys,
      },
    ],
  });
  const filed: Form8883FilingInfo = { mustFile: { "form-8883": resolution } };
  if (resolution.value !== true) return filed;
  if (malformedKeys.length > 0 || statements.length === 0) {
    const gap =
      malformedKeys.length > 0
        ? `Malformed Form 8883 fact(s): ${malformedKeys.join(", ")}.`
        : NO_FACTS;
    return { ...filed, form8883Gap: gap, missingInputs: { "form-8883": malformedKeys } };
  }
  const joint = filingStatusOf(inputs) === "married_filing_jointly";
  const asks = statements
    .filter((statement) => unanswered(statement, joint))
    .map((statement) => statement.key);
  return { ...filed, form8883Statements: statements, missingInputs: { "form-8883": asks } };
}
