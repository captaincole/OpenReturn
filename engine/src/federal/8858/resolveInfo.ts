import { getForeignDisregardedEntityFacts } from "../../facts/index.js";
import { resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import { form8858Copies, isEntityValue } from "./copies.js";
import type { Form8858FilingInfo } from "./filingInfo.js";

const MUST_FILE_KEY = "decisions.scope.must_file_8858";

const NO_FACTS =
  "Form 8858 files by decision, but no foreign disregarded entity or foreign branch fact gives its lines.";

/*
 * Who files: "A U.S. person that is directly a tax owner of an FDE or operates
 * an FB", one "indirectly through one or more tiers of FDEs", a U.S. person
 * who files Form 5471 or Form 8865 for a CFC or CFP that is a tax owner, and a
 * partner who recognizes the section 987 gain or loss
 * (irs-8858-inst-2025::sec::who-must-file::b01, b03, b04). Each entity fact is
 * one of those, so it files the form, unless another person files it for the
 * filer (who-must-file::b04; exceptions-to-filing-form-8858::b01). The explicit
 * decision still wins.
 *
 * The form sends no amount to another form. The income of an entity the
 * individual owns is the individual's own income: it is on Schedule C, E or F
 * from its own facts, so this form adds nothing to the return and nothing is
 * counted twice. A section 987 gain or loss (Schedule C-1 line 2) is a stated
 * answer the engine does not figure; the owner states it again as other income
 * when it is taxable (QUESTIONS.md).
 */
export function resolve8858Info(inputs: ResolverInputs): Form8858FilingInfo {
  const facts = getForeignDisregardedEntityFacts(inputs.facts);
  const malformed = facts.filter((fact) => !isEntityValue(fact.value)).map((fact) => fact.key);
  const filed = facts.filter(
    (fact) => isEntityValue(fact.value) && fact.value.anotherPersonFiles !== true,
  );
  const keys = [...filed.map((fact) => fact.key), ...malformed];
  const resolution = resolveMustFile(inputs.decisionByKey, {
    explicitKey: MUST_FILE_KEY,
    fallbacks: [
      {
        rule: `fallback: ${keys.length} foreign disregarded entity or foreign branch fact(s)`,
        value: keys.length > 0,
        triggeredByFactKeys: keys,
      },
    ],
  });
  const mustFile = { "form-8858": resolution };
  if (resolution.value !== true) return { mustFile };
  const copies = form8858Copies(filed);
  const gap =
    malformed.length > 0
      ? `Malformed foreign disregarded entity fact(s): ${malformed.join(", ")}.`
      : copies.length === 0
        ? NO_FACTS
        : undefined;
  const waiting = [
    ...new Set(copies.filter((copy) => copy.missing.length > 0).map((copy) => copy.key)),
  ];
  return {
    mustFile,
    form8858Copies: copies,
    form8858Gap: gap,
    missingInputs: { "form-8858": waiting },
  };
}
