import {
  foreignPartnershipSchedulePOf,
  makeForeignPartnershipFactKey,
  makeForeignPartnershipSchedulePKey,
  readForeignPartnershipFacts,
  schedulePSlugs,
  type ForeignPartnershipFact,
} from "../../facts/index.js";
import {
  missingInputs,
  resolveMustFile,
  type MustFileFallback,
  type ResolverInputs,
} from "../../resolverInputs.js";
import { categoriesFiled } from "../8865/categories.js";
import { isOwnedOnReturn } from "../8865/ownership.js";
import type {
  Form8865SchedulePCopy,
  Form8865SchedulePFilingInfo,
  Form8865SchedulePGapCopy,
} from "./filingInfo.js";
import { schedulePPrinted } from "./lines.js";

const FORM_ID = "form-8865-schedule-p";
const DECISION_KEY = "decisions.scope.must_file_8865_schedule_p";

const NO_FILER =
  "Schedule P (Form 8865) files by decision, but no foreign_partnership fact makes the filer a " +
  "Category 4 filer for a partnership.";

const malformedGap = (key: string): string =>
  `The fact ${key} has a row without an answer Schedule P prints (a date, a value, a basis, the ` +
  "percentages, the person or the description, or the section 1.751-1(a)(3) answer).";

const withoutPartnershipGap = (key: string, slug: string): string =>
  `The fact ${key} states Schedule P events, but ${makeForeignPartnershipFactKey(slug)} is not ` +
  "recorded with every answer Form 8865 needs: the header and the filer's category come from it.";

const notCategory4Gap = (key: string): string =>
  `The fact ${key} states Schedule P events, but Form 8865's answers do not make the filer a ` +
  "Category 4 filer for the partnership (section6046AEvent, or a contribution reported under " +
  "Category 3: exceptions-to-filing::b06); the two answers disagree.";

/* "Every Category 4 filer must complete Schedule P, unless ..." (acquisitions-dispositions-and::b01). */
const isCategory4 = (fact: ForeignPartnershipFact): boolean =>
  categoriesFiled(fact.value).category4;

function copyOf(
  fact: ForeignPartnershipFact,
  facts: ResolverInputs["facts"],
): Form8865SchedulePCopy | Form8865SchedulePGapCopy {
  const lookup = foreignPartnershipSchedulePOf(facts, fact.slug);
  const base = { key: fact.key, slug: fact.slug, partnership: fact.value };
  if (!lookup.found) return base;
  if ("malformed" in lookup) {
    return { key: fact.key, gap: malformedGap(makeForeignPartnershipSchedulePKey(fact.slug)) };
  }
  return { ...base, printed: schedulePPrinted(lookup.value) };
}

/* A Schedule P fact whose partnership has no Category 4 filer is never dropped: it prints a gap copy. */
function strayCopies(
  inputs: ResolverInputs,
  filing: ForeignPartnershipFact[],
  excludedSlugs: ReadonlySet<string>,
): Form8865SchedulePGapCopy[] {
  const { partnerships } = readForeignPartnershipFacts(inputs.facts);
  const filingSlugs = new Set(filing.map((fact) => fact.slug));
  return schedulePSlugs(inputs.facts)
    .filter((slug) => !filingSlugs.has(slug) && !excludedSlugs.has(slug))
    .map((slug) => {
      const key = makeForeignPartnershipSchedulePKey(slug);
      const known = partnerships.some((fact) => fact.slug === slug);
      return { key, gap: known ? notCategory4Gap(key) : withoutPartnershipGap(key, slug) };
    });
}

/*
 * Who files: "Every Category 4 filer must complete Schedule P, unless they
 * qualify under the exception for certain Category 4 filers"
 * (irs-8865-inst-2025::sec::acquisitions-dispositions-and::b01). Form 8865's
 * categories decide it (federal/8865/categories.ts, after the filing
 * exceptions): one copy for each partnership whose filer is a Category 4
 * filer, in the order recorded, and one gap copy for each Schedule P fact of a
 * partnership that is not. The explicit decision
 * decisions.scope.must_file_8865_schedule_p wins over the facts.
 *
 * What it reads: the partnership facts and each one's Schedule P fact,
 * foreign_partnership.<slug>.schedule_p. A copy whose fact is not recorded
 * prints its header, leaves its rows blank, and waits on that key.
 *
 * What it sends: nothing. Schedule P is an information schedule; a gain on a
 * disposition reaches the return through the sale's own facts.
 */
export function resolve8865SchedulePInfo(inputs: ResolverInputs): Form8865SchedulePFilingInfo {
  const allPartnerships = readForeignPartnershipFacts(inputs.facts).partnerships;
  const excludedSlugs = new Set(
    allPartnerships
      .filter((fact) => !isOwnedOnReturn(fact.value.owner, inputs))
      .map((fact) => fact.slug),
  );
  const filing = allPartnerships
    .filter((fact) => isOwnedOnReturn(fact.value.owner, inputs))
    .filter(isCategory4);
  const strays = strayCopies(inputs, filing, excludedSlugs);
  const signalKeys = [...filing.map((fact) => fact.key), ...strays.map((copy) => copy.key)];
  const fallbacks: MustFileFallback[] = [
    {
      rule: "fact: the filer is a Category 4 filer for a foreign partnership",
      value: signalKeys.length > 0,
      triggeredByFactKeys: signalKeys,
    },
  ];
  const mustFile = resolveMustFile(inputs.decisionByKey, { explicitKey: DECISION_KEY, fallbacks });
  const filed = { mustFile: { [FORM_ID]: mustFile } };
  if (mustFile.value !== true) return filed;
  if (signalKeys.length === 0) return { ...filed, form8865SchedulePGap: NO_FILER };
  const copies = [...filing.map((fact) => copyOf(fact, inputs.facts)), ...strays];
  const waiting = copies.filter(
    (copy): copy is Form8865SchedulePCopy => "slug" in copy && copy.printed === undefined,
  );
  const required = Object.fromEntries(
    waiting.map((copy) => [makeForeignPartnershipSchedulePKey(copy.slug), undefined]),
  );
  return {
    ...filed,
    form8865SchedulePCopies: copies,
    missingInputs: { [FORM_ID]: missingInputs(required) },
  };
}
