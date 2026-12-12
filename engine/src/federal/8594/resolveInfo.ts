import type { AssetClass } from "../../facts/kinds/assetAcquisition.js";
import { makeBusinessFactKey, statedBusinessesOnReturn } from "../../facts/kinds/business.js";
import { sum } from "../../money.js";
import { filingStatusOf, resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import { spousePropertiesOnReturn } from "../rentals/passive.js";
import { form8594Statements, purchaserDisposedChange, type Form8594Statement } from "./figures.js";
import type { Form8594FilingInfo } from "./filingInfo.js";

const MUST_FILE_KEY = "decisions.scope.must_file_8594";

/* The classes whose amount sets the basis of an asset the business uses (figures.ts). */
const BASIS_CLASSES: readonly AssetClass[] = ["IV", "V", "VI", "VII"];

const NO_FACTS =
  "Form 8594 files by decision, but no asset acquisition fact gives the sale's parties, date and amounts.";

/*
 * The answers a statement still needs, so Cade asks for its fact again: the
 * line 5 and line 6 questions of an original statement (the second line 5
 * question only after a yes), and, for a purchaser whose Classes IV to VII
 * hold an amount, the Schedule C business on this return that bought the
 * assets (their basis belongs to it). A purchaser's original statement with
 * an amount in Classes VI and VII also needs the part the anti-churning rules
 * exclude, 0 when none (usc-26-2025::sec::s197::f-9-A; figures.ts). A
 * purchaser's supplemental statement that changes only Classes II and III
 * needs whether an asset they reach was disposed of before the change
 * (irs-8594-inst-2025::sec::when-to-file::b10, ::b11), and after a yes the
 * facts that report its part (disposedChangeReportedIn).
 */
function unanswered(
  statement: Form8594Statement,
  businessKeys: Set<string>,
  factKeys: Set<string>,
): boolean {
  const { fact } = statement;
  const original = fact.supplemental === undefined;
  const lineFive =
    fact.allocationInWrittenDocument === undefined ||
    (fact.allocationInWrittenDocument && fact.fairMarketValuesAgreed === undefined);
  if (original && (lineFive || fact.licenseOrAgreementWithSeller === undefined)) return true;
  const amounts = statement.original?.classAllocation ?? statement.supplemental?.classChange;
  const basis = amounts !== undefined && BASIS_CLASSES.some((each) => amounts[each] !== 0);
  const business = fact.businessId === undefined ? undefined : makeBusinessFactKey(fact.businessId);
  if (fact.role !== "purchaser") return false;
  if (basis && (business === undefined || !businessKeys.has(business))) return true;
  const change = statement.supplemental?.classChange;
  const securitiesOrDebts = change !== undefined && (change.II !== 0 || change.III !== 0);
  if (securitiesOrDebts && !basis && fact.supplemental?.disposedBeforeChange === undefined) {
    return true;
  }
  // An asset already disposed of: the facts that report the change's part (figures.ts).
  if (purchaserDisposedChange(statement)) {
    const named = fact.supplemental?.disposedChangeReportedIn ?? [];
    if (named.length === 0 || named.some((key) => !factKeys.has(key))) return true;
  }
  const intangibles = statement.original === undefined ? 0 : sum(amounts?.VI, amounts?.VII);
  const excluded = fact.antiChurningExcluded;
  return intangibles > 0 && (excluded === undefined || excluded > intangibles);
}

/*
 * Who files: "Both the seller and purchaser of a group of assets that makes up
 * a trade or business must use Form 8594 to report such a sale if goodwill or
 * going concern value attaches, or could attach, to such assets and if the
 * purchaser's basis in the assets is determined only by the amount paid for the
 * assets", and either party files it again for a later increase or decrease
 * (irs-8594-inst-2025::sec::general-instructions::b01). One fact is one sale,
 * so it files one form (a copy each). The explicit decision still wins: a
 * like-kind exchange or a partnership interest, which need no form
 * (::who-must-file::b01), is Cade's question before he records the fact.
 */
export function resolve8594Info(inputs: ResolverInputs): Form8594FilingInfo {
  const { statements, malformedKeys } = form8594Statements(inputs.facts);
  const keys = [...statements.map((statement) => statement.key), ...malformedKeys];
  const resolution = resolveMustFile(inputs.decisionByKey, {
    explicitKey: MUST_FILE_KEY,
    fallbacks: [
      {
        rule: `fallback: ${keys.length} asset acquisition fact(s)`,
        value: keys.length > 0,
        triggeredByFactKeys: keys,
      },
    ],
  });
  const filed: Form8594FilingInfo = { mustFile: { "form-8594": resolution } };
  if (resolution.value !== true) return filed;
  if (malformedKeys.length > 0 || statements.length === 0) {
    const gap =
      malformedKeys.length > 0
        ? `Malformed Form 8594 fact(s): ${malformedKeys.join(", ")}.`
        : NO_FACTS;
    return { ...filed, form8594Gap: gap, missingInputs: { "form-8594": malformedKeys } };
  }
  const joint = spousePropertiesOnReturn(filingStatusOf(inputs));
  const businessKeys = new Set(
    statedBusinessesOnReturn(inputs.facts, joint).businesses.map((each) => each.key),
  );
  const factKeys = new Set(inputs.facts.map((row) => row.key));
  const asks = statements
    .filter((statement) => unanswered(statement, businessKeys, factKeys))
    .map((statement) => statement.key);
  return { ...filed, form8594Statements: statements, missingInputs: { "form-8594": asks } };
}
