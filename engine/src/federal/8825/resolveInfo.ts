import {
  ENTITY_RENTAL_ENTITY_KEY,
  getEntityRentalEntityFact,
  getEntityRentalPropertyFacts,
  nineDigitsOf,
  type EntityRentalEntityValue,
  type EntityRentalPropertyFact,
} from "../../facts/index.js";
import { resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import type { Form8825Figures, Form8825FilingInfo, Form8825Property } from "./filingInfo.js";
import {
  form8825Totals,
  otherInformationText,
  pageTwoCount,
  propertyColumn,
  propertyLetter,
  propertyTypeText,
} from "./lines.js";
import { isEntityComplete, isPropertyComplete } from "./rows.js";

const MUST_FILE_KEY = "decisions.scope.must_file_8825";

/* Line 22b has three rows: "Attach a statement if more space is needed" (irs-8825-face-2025::sec::face-page-1::b02). */
const SOURCE_ROWS = 3;

const TOO_MANY_PROPERTIES =
  "More than 702 properties: the page 2 letter box holds two letters (A to ZZ), and the instructions name no letters past that.";
const TOO_MANY_SOURCES =
  "More than three partnerships, estates or trusts on line 22a: the rest go on an attached statement (irs-8825-face-2025::sec::face-page-1::b02), which the engine does not write.";

function propertyOf(fact: EntityRentalPropertyFact, index: number): Form8825Property {
  const { value } = fact;
  return {
    key: fact.key,
    letter: propertyLetter(index) ?? "",
    address: value.address.trim(),
    typeText: propertyTypeText(value),
    otherInfoText: otherInformationText(value),
    fairRentalDays: value.fairRentalDays,
    personalUseDays: value.personalUseDays,
    column: propertyColumn(value),
  };
}

function figuresOf(
  entity: EntityRentalEntityValue,
  facts: EntityRentalPropertyFact[],
): Form8825Figures {
  const properties = facts.map(propertyOf);
  return {
    name: entity.name.trim(),
    ein: nineDigitsOf(entity.ein) ?? "",
    properties,
    sources: entity.passThroughSources ?? [],
    totals: form8825Totals(
      properties.map((property) => property.column),
      entity,
    ),
    pageTwoCount: pageTwoCount(properties.length),
  };
}

/*
 * Who files: "Partnerships and S corporations use Form 8825 to report income
 * and deductible expenses from rental real estate activities, including net
 * income (loss) from rental real estate activities that flow through from
 * partnerships, estates, or trusts" (irs-8825-inst-2025::sec::general-instructions::b01),
 * attached to Form 1065 or 1120-S (irs-8825-face-2025::sec::face-page-1::b01).
 *
 * It is the entity's form, not the individual's. The engine never prepares the
 * entity's return, so the form files ONLY by the explicit decision
 * decisions.scope.must_file_8825, never from facts: an individual's rental
 * properties (rental.property.*) are Schedule E's and are not read here. The
 * entity's properties are their own stated answers (facts/kinds/entityRental.ts):
 * one entity fact and one fact per property, in recorded order (columns A, B,
 * C, ...; four on page 1, four on each page 2 copy, spec.ts). Line 23 goes to
 * the entity's Schedule K line 2 and to nothing on this return: the owner's
 * share reaches Schedule E and Form 1040 only through a Schedule K-1
 * (federal/passThrough/). QUESTIONS.md says the same.
 */
export function resolve8825Info(inputs: ResolverInputs): Form8825FilingInfo {
  const mustFile = resolveMustFile(inputs.decisionByKey, {
    explicitKey: MUST_FILE_KEY,
    fallbacks: [{ rule: "fallback: an entity's form, filed only by the decision", value: false }],
  });
  const filed = { mustFile: { "form-8825": mustFile } };
  if (mustFile.value !== true) return { ...filed, missingInputs: { "form-8825": [] } };
  const entity = getEntityRentalEntityFact(inputs.facts);
  const facts = getEntityRentalPropertyFacts(inputs.facts);
  const waiting = [
    ...(isEntityComplete(entity) ? [] : [ENTITY_RENTAL_ENTITY_KEY]),
    ...facts.filter((fact) => !isPropertyComplete(fact.value)).map((fact) => fact.key),
  ];
  const missingInputs = { "form-8825": waiting };
  if (waiting.length > 0 || entity === undefined) return { ...filed, missingInputs };
  if (propertyLetter(facts.length - 1) === undefined && facts.length > 0) {
    return { ...filed, missingInputs, form8825Gap: TOO_MANY_PROPERTIES };
  }
  const figures = figuresOf(entity, facts);
  return {
    ...filed,
    missingInputs,
    form8825: figures,
    form8825SourcesGap: figures.sources.length > SOURCE_ROWS ? TOO_MANY_SOURCES : undefined,
  };
}
