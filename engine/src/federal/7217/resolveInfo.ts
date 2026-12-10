import {
  isPartnershipK1Form,
  readPropertyDistributionFacts,
  type PropertyDistributionFact,
} from "../../facts/index.js";
import { filingStatusOf, resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import { passThroughEntitiesOnReturn, type PassThroughEntity } from "../passThrough/items.js";
import { partnerDistributions } from "../passThrough/partnerBasis.js";
import { spousePropertiesOnReturn } from "../rentals/passive.js";
import type { Form7217Copy, Form7217FilingInfo, Form7217Outcome } from "./filingInfo.js";

const NOT_A_PARTNERSHIP =
  "the distribution names a K-1 that is not from a partnership (Form 1065); Form 7217 is a partner's form (irs-7217-inst-2025::sec::purpose-of-form::b01).";

/*
 * "Do not file Form 7217 if the distribution consisted only of money or
 * marketable securities treated as money under section 731(c)"
 * (irs-7217-inst-2025::sec::who-must-file::b01).
 */
const hasPropertyOtherThanMoney = (fact: PropertyDistributionFact) =>
  fact.value.properties.some((property) => property.kind !== "marketable_security");

/* One form's computed lines: from the Partner's Basis Worksheet's chain of the K-1 (partnerBasis.ts). */
function outcomeOf(fact: PropertyDistributionFact, entity: PassThroughEntity): Form7217Outcome {
  if (!isPartnershipK1Form(entity.form)) return { kind: "unsupported", reason: NOT_A_PARTNERSHIP };
  const chain = partnerDistributions(entity);
  if (chain.kind === "waiting") return { kind: "waiting" };
  if (chain.kind === "unsupported") return chain;
  const index = (entity.propertyDistributions ?? []).findIndex((entry) => entry.key === fact.key);
  return { kind: "figured", figures: chain.forms[index] };
}

/* What a waiting form asks for: the K-1 it names, or the worksheet's answers. */
function waitingKeys(copy: Form7217Copy): string[] {
  if (copy.entity === undefined) return [copy.distribution.k1Key];
  const chain = isPartnershipK1Form(copy.entity.form)
    ? partnerDistributions(copy.entity)
    : undefined;
  return chain?.kind === "waiting" ? chain.factKeys : [];
}

/*
 * Who files (irs-7217-inst-2025::sec::who-must-file::b01): a partner who
 * received property subject to section 732 from a partnership, one form for
 * each date. Each distribution fact of this return files one, unless it holds
 * only marketable securities treated as money; a spouse's K-1 off this
 * return files none here. The explicit decision still wins.
 */
export function resolve7217Info(inputs: ResolverInputs): Form7217FilingInfo {
  const joint = spousePropertiesOnReturn(filingStatusOf(inputs));
  const { entities, spouseKeys } = passThroughEntitiesOnReturn(inputs.facts, joint);
  const { distributions, malformedKeys } = readPropertyDistributionFacts(inputs.facts);
  const filed = distributions
    .filter((fact) => !spouseKeys.includes(fact.value.k1Key))
    .filter(hasPropertyOtherThanMoney);
  const mustFile = resolveMustFile(inputs.decisionByKey, {
    explicitKey: "decisions.scope.must_file_7217",
    fallbacks: [
      {
        rule: `fallback: ${filed.length} distribution(s) of property from a partnership`,
        value: filed.length > 0,
        triggeredByFactKeys: filed.map((fact) => fact.key),
      },
    ],
  });
  const copies = filed.map((fact): Form7217Copy => {
    const entity = entities.find((candidate) => candidate.key === fact.value.k1Key);
    return {
      factKey: fact.key,
      distribution: fact.value,
      entity,
      outcome: entity === undefined ? { kind: "waiting" } : outcomeOf(fact, entity),
    };
  });
  const waiting = copies.filter((copy) => copy.outcome.kind === "waiting").flatMap(waitingKeys);
  return {
    mustFile: { "form-7217": mustFile },
    missingInputs: { "form-7217": [...new Set([...malformedKeys, ...waiting])] },
    form7217Copies: copies.length > 0 ? copies : undefined,
  };
}
