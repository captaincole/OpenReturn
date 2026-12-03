/*
 * FilingInfo joins every form's slots on one object. A form declares its slots
 * in its own filingInfo.ts and fills them in its resolver, and its spec.ts names
 * the resolver. Nothing here names a form: the type is the join of the return
 * types of the resolvers in the registries, and the resolvers run in registry
 * order. Identity or cross-form scope goes on BaseFilingInfo.
 */

import type { BaseFilingInfo } from "./baseFilingInfo.js";
import type { FEDERAL_SPECS } from "./federal/index.js";
import type { QbiFilingInfo } from "./federal/qbi/filingInfo.js";
import { resolveQbiInfo } from "./federal/qbi/resolveInfo.js";
import { makeResolverInputs, resolveBaseInfo, type ResolverInputs } from "./filingInfoResolvers.js";
import type { DeclaredFormSpec, FormSpec } from "./formSpec.js";
import { FORMS } from "./registry.js";
import type { CA_SPECS } from "./state/ca/index.js";

export type { BaseFilingInfo, MustFileResolution } from "./baseFilingInfo.js";

type SpecOfRegistry = (typeof FEDERAL_SPECS)[number] | (typeof CA_SPECS)[number];
type InfoOf<Spec> = Spec extends DeclaredFormSpec<infer TInfo> ? TInfo : never;
/* (A | B | C) → A & B & C. */
type AllOf<Union> = (Union extends unknown ? (part: Union) => void : never) extends (
  all: infer All,
) => void
  ? All
  : never;

export type FilingInfo = BaseFilingInfo & QbiFilingInfo & AllOf<InfoOf<SpecOfRegistry>>;

/* A slot that two resolvers return on purpose, and why they always agree. */
export interface SharedSlot {
  slot: keyof FilingInfo;
  earlier: string;
  later: string;
  why: string;
}

/*
 * Every other slot has one resolver: the merge keeps the later of two, so a
 * second form that picks a slot's name replaces the first form's value
 * (tests/unit/filingInfoSlots.test.ts fails). The later form of each slot
 * below runs last, in this order, whatever the registry's order.
 */
export const SHARED_SLOTS: ReadonlyArray<SharedSlot> = [
  {
    slot: "pub590aWorksheets",
    earlier: "form-1040",
    later: "schedule-1",
    why: "both call needsPub590AWorksheets",
  },
  {
    slot: "isoExerciseSpread",
    earlier: "schedule-p",
    later: "form-6251",
    why: "both take resolveIsoSpread's spread",
  },
  {
    slot: "isoSharesSoldInYear",
    earlier: "schedule-p",
    later: "form-6251",
    why: "both take resolveIsoSpread's soldInYear",
  },
  {
    slot: "rentalProperties",
    earlier: "form-8960",
    later: "schedule-e",
    why: "Form 8960 copies Schedule E's slot, or leaves it undefined; Schedule E's value stands",
  },
  {
    slot: "passThroughInterest",
    earlier: "form-1040",
    later: "schedule-b",
    why: "both call receivedAt(routedOnReturn(inputs), 'interest_list')",
  },
];

function specOf(formId: string): FormSpec {
  const spec = FORMS.find((candidate) => candidate.formId === formId);
  if (!spec) throw new Error(`SHARED_SLOTS names "${formId}", which is not a registered form`);
  return spec;
}

const RESOLVED_LAST: ReadonlyArray<FormSpec> = [
  ...new Set(SHARED_SLOTS.map((shared) => shared.later)),
].map(specOf);

/* Each resolver with a name: the form's id, or "base" and "qbi". */
export interface NamedResolver {
  name: string;
  resolve: (inputs: ResolverInputs) => BaseFilingInfo;
}

const namedSpec = (spec: FormSpec): NamedResolver => ({
  name: spec.formId,
  resolve: spec.resolveInfo,
});

/* The resolvers in the order resolveFilingInfo runs them. */
export const RESOLVERS: ReadonlyArray<NamedResolver> = [
  { name: "base", resolve: resolveBaseInfo },
  { name: "qbi", resolve: resolveQbiInfo },
  ...FORMS.filter((spec) => !RESOLVED_LAST.includes(spec)).map(namedSpec),
  ...RESOLVED_LAST.map(namedSpec),
];

export function resolveFilingInfo(opts: Parameters<typeof makeResolverInputs>[0]): FilingInfo {
  const inputs = makeResolverInputs(opts);
  return mergeInfo(RESOLVERS.map((resolver) => resolver.resolve(inputs)));
}

function mergeInfo(parts: ReadonlyArray<BaseFilingInfo>): FilingInfo {
  return parts.reduce<FilingInfo>(
    (acc, part) => ({
      ...acc,
      ...part,
      mustFile: { ...acc.mustFile, ...part.mustFile },
      missingInputs: { ...acc.missingInputs, ...part.missingInputs },
    }),
    {} as FilingInfo,
  );
}
