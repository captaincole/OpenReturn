/*
 * FilingInfo joins every form's slots on one object. A form declares its slots
 * in its own filingInfo.ts and fills them in its resolver, and its spec.ts names
 * the resolver. Nothing here names a form: the type is the join of the return
 * types of the resolvers in the registries, and the resolvers run in registry
 * order. Identity or cross-form scope goes on BaseFilingInfo.
 */

import type { BaseFilingInfo } from "./baseFilingInfo.js";
import { form4952Spec } from "./federal/4952/spec.js";
import { form6251Spec } from "./federal/6251/spec.js";
import type { FEDERAL_SPECS } from "./federal/index.js";
import type { QbiFilingInfo } from "./federal/qbi/filingInfo.js";
import { resolveQbiInfo } from "./federal/qbi/resolveInfo.js";
import { schedule1Spec } from "./federal/schedule-1/spec.js";
import { schedule8812Spec } from "./federal/schedule-8812/spec.js";
import { scheduleBSpec } from "./federal/schedule-b/spec.js";
import { scheduleESpec } from "./federal/schedule-e/spec.js";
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

/*
 * Two resolvers return each slot below, and the merge keeps the later one, so
 * these resolvers run last, in this order, whatever the registry's order:
 * w2MedicareTaxWithheld (Form 8959, then Schedule 8812), qualifiedDividends
 * (Form 1040, then Form 4952), pub590aWorksheets (Form 1040, then Schedule 1),
 * isoExerciseSpread and isoSharesSoldInYear (Schedule P (540), then Form 6251),
 * rentalProperties (Form 8960, then Schedule E), passThroughInterest (Form
 * 1040, then Schedule B). Every scenario gives both resolvers the same value;
 * an input that no scenario has can give two values.
 */
const RESOLVED_LAST: ReadonlyArray<FormSpec> = [
  schedule8812Spec,
  form4952Spec,
  schedule1Spec,
  form6251Spec,
  scheduleESpec,
  scheduleBSpec,
];

const RESOLVERS: ReadonlyArray<(inputs: ResolverInputs) => BaseFilingInfo> = [
  resolveBaseInfo,
  resolveQbiInfo,
  ...FORMS.filter((spec) => !RESOLVED_LAST.includes(spec)).map((spec) => spec.resolveInfo),
  ...RESOLVED_LAST.map((spec) => spec.resolveInfo),
];

export function resolveFilingInfo(opts: Parameters<typeof makeResolverInputs>[0]): FilingInfo {
  const inputs = makeResolverInputs(opts);
  return mergeInfo(RESOLVERS.map((resolve) => resolve(inputs)));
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
