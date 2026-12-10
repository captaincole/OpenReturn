import {
  makeForeignPartnershipStatementsKey,
  readForeignPartnershipFacts,
} from "../../facts/index.js";
import {
  missingInputs,
  resolveMustFile,
  type MustFileFallback,
  type ResolverInputs,
} from "../../resolverInputs.js";
import { booksStatementsWait } from "./booksBindings.js";
import { filesForm8865, filingExceptionApplied } from "./categories.js";
import { form8865CopyOf, type Form8865Copy, type Form8865GapCopy } from "./copy.js";
import type { Form8865FilingInfo } from "./filingInfo.js";
import { isOwnedOnReturn } from "./ownership.js";

const DECISION_KEY = "decisions.scope.must_file_8865";
const TAX_YEAR = 2025;

const NO_FILER =
  "Form 8865 files by decision, but no foreign_partnership fact puts the filer in a category of filers.";

const malformedGap = (key: string): string =>
  `The fact ${key} lacks an answer every foreign partnership states (its identity, the filer's ` +
  "interest, or the yes-or-no items of page 1): Form 8865 cannot be filled.";

const filingExceptionGap = (key: string): string =>
  `The fact ${key} claims a Form 8865 filing exception, which requires attaching a ` +
  '"Controlled Foreign Partnership Reporting" statement under 26 CFR 1.6038-3(c)(1)(ii)(B) or ' +
  "(c)(2)(ii); the engine does not write that attachment statement.";

/*
 * Who files: "A U.S. person qualifying under one or more of the Categories of
 * Filers ... must complete and file Form 8865", one "for each foreign
 * partnership" (irs-8865-inst-2025::sec::who-must-file::b01). Each
 * foreign_partnership fact whose filer is in a category after the filing
 * exceptions (categories.ts) files one copy; the explicit decision
 * decisions.scope.must_file_8865 wins over the facts, as before. A fact that
 * lacks a required answer files a copy whose fields are all unsupported, so it
 * is never dropped.
 *
 * What it reads: the partnership facts and, for a Category 1 or 2 filer, the
 * partnership's statements fact (foreign_partnership.<slug>.statements). A
 * filer who must state them and has not waits on that key, and so does a
 * Category 1 filer whose statements leave out the balance sheet or the
 * capital accounts that Schedules L and M-2 need (booksBindings.ts).
 *
 * What it sends: nothing. Form 8865 is an information return: no amount on it
 * reaches another form. The filer's share of the partnership's income reaches
 * Form 1040 only through a Schedule K-1 fact and the pass-through layers
 * (federal/passThrough/README.md); the engine never prepares the
 * partnership's own return. A Category 1 or 2 filer with a direct interest
 * completes his own Schedule K-1 (irs-8865-inst-2025::sec::schedule-k-1::b01),
 * so the form waits until the partnership fact names that K-1 fact (k1Key),
 * a Schedule K-1 (Form 8865) or, when the partnership files Form 1065, its
 * Form 1065 K-1, and the fact is recorded (ownK1.ts). It reads no amount from
 * the K-1.
 */
export function resolve8865Info(inputs: ResolverInputs): Form8865FilingInfo {
  const { partnerships: allPartnerships, malformedKeys } = readForeignPartnershipFacts(
    inputs.facts,
  );
  const partnerships = allPartnerships.filter((fact) => isOwnedOnReturn(fact.value.owner, inputs));
  const active = partnerships.filter(
    (fact) => filesForm8865(fact.value) || filingExceptionApplied(fact.value),
  );
  const signalKeys = [...active.map((fact) => fact.key), ...malformedKeys];
  const fallbacks: MustFileFallback[] = [
    {
      rule: "fact: the filer is in a category of filers for a foreign partnership",
      value: signalKeys.length > 0,
      triggeredByFactKeys: signalKeys,
    },
  ];
  const mustFile = resolveMustFile(inputs.decisionByKey, { explicitKey: DECISION_KEY, fallbacks });
  const filed = { mustFile: { "form-8865": mustFile } };
  if (mustFile.value !== true) return filed;
  if (signalKeys.length === 0) return { ...filed, form8865Gap: NO_FILER };
  const copies: Array<Form8865Copy | Form8865GapCopy> = [
    ...active.map((fact) =>
      filingExceptionApplied(fact.value)
        ? { key: fact.key, gap: filingExceptionGap(fact.key) }
        : form8865CopyOf(fact, inputs.facts, TAX_YEAR),
    ),
    ...malformedKeys.map((key) => ({ key, gap: malformedGap(key) })),
  ];
  const printed = copies.filter((copy): copy is Form8865Copy => "slug" in copy);
  const statementsWaits = printed
    .filter((copy) => copy.statementsWait || booksStatementsWait(copy))
    .map((copy) => makeForeignPartnershipStatementsKey(copy.slug));
  const k1Waits = printed.flatMap((copy) => copy.k1WaitsOn ?? []);
  const required = Object.fromEntries(
    [...statementsWaits, ...k1Waits].map((key) => [key, undefined]),
  );
  return {
    ...filed,
    form8865Copies: copies,
    missingInputs: { "form-8865": missingInputs(required) },
  };
}
