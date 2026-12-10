import {
  getInconsistentTreatmentFacts,
  isK1FactKey,
  isPartnerK1,
  nineDigitsOf,
  type InconsistentEntityType,
  type InconsistentTreatmentFact,
  type K1FactValue,
} from "../../facts/index.js";
import {
  filingStatusOf,
  missingInputs,
  resolveMustFile,
  type ResolverInputs,
} from "../../resolverInputs.js";
import { entityTitle, passThroughEntitiesOnReturn } from "../passThrough/items.js";
import { spousePropertiesOnReturn } from "../rentals/passive.js";
import type { Form8082Copy, Form8082FilingInfo, Form8082Notice } from "./filingInfo.js";
import { copyStartsOf } from "./lines.js";
import { auditStatementOnReturn, whoMayNotFile } from "./whoMayNotFile.js";

const NO_NOTICE =
  "Form 8082 files by decision, but no inconsistent treatment fact states the items it reports.";

const SPOUSE_K1 =
  "The K-1 this notice names is the spouse's, and the spouse files a separate return: the notice goes with that return.";

/* Line 2 from the K-1's form: a trust K-1 says estate or trust only when the fact holds isEstate. */
function entityTypeOfK1(k1: K1FactValue): InconsistentEntityType | undefined {
  if (k1.form === "1120-S") return "s_corporation";
  // "All partnerships with tax years beginning after 2017 are BBA partnerships" (irs-8082-inst-2025::sec::general-instructions::b04), a foreign one too.
  if (isPartnerK1(k1)) return "bba_partnership";
  if (k1.isEstate === undefined) return undefined;
  return k1.isEstate ? "estate" : "trust";
}

type Entities = ReturnType<typeof passThroughEntitiesOnReturn>;

/*
 * Part III names the schedule not received (part-iii-explanations::b01): a
 * trust with no K-1 named may have given a K-1 or a foreign trust statement,
 * so that notice asks which.
 */
function needsDocuments(
  value: InconsistentTreatmentFact["value"],
  entityType: InconsistentEntityType | undefined,
): boolean {
  const ambiguous = entityType === "trust" && value.k1Key === undefined;
  return ambiguous && value.k1Status === "not_received" && value.documentsNotReceived === undefined;
}

/* One notice with what the form reads from its K-1. */
function noticeOf(
  fact: InconsistentTreatmentFact,
  entities: Entities,
  facts: ResolverInputs["facts"],
): Form8082Notice {
  const { key, value } = fact;
  const entity = entities.entities.find((each) => each.key === value.k1Key);
  const spouseOnly = value.k1Key !== undefined && entities.spouseKeys.includes(value.k1Key);
  const k1Waiting = value.k1Key !== undefined && entity === undefined && !spouseOnly;
  const entityType = (entity && entityTypeOfK1(entity.k1)) ?? value.entityType;
  const needsType = entityType === undefined && !k1Waiting && !fact.missing.includes("entityType");
  const entityEin = nineDigitsOf(entity ? entity.ein : value.entityEin);
  const audit = auditStatementOnReturn(facts, entityEin, value.entityTaxYearEnd);
  const bar = whoMayNotFile(value, entityType, audit);
  return {
    key,
    value,
    missing: [
      ...fact.missing,
      ...(needsType ? ["entityType"] : []),
      ...(needsDocuments(value, entityType) ? ["documentsNotReceived"] : []),
      ...bar.missing,
    ],
    k1: entity && { title: entityTitle(entity), boxes: entity.k1.boxes },
    k1Waiting,
    entityType,
    entityEin,
    spouseOwnsK1: entity?.holding?.owner === "spouse",
    gap: spouseOnly ? SPOUSE_K1 : bar.gap,
  };
}

/*
 * What one notice waits on: the notice itself while an answer is missing, or
 * while it names a key that is no K-1 key; the K-1 it names while that K-1 is
 * not recorded.
 */
function waitsOn(notice: Form8082Notice): string[] {
  const named = notice.value.k1Key ?? "";
  const k1Key = notice.k1Waiting && isK1FactKey(named) ? [named] : [];
  const badKey = notice.k1Waiting && !isK1FactKey(named);
  return [...(notice.missing.length > 0 || badKey ? [notice.key] : []), ...k1Key];
}

/*
 * Who files: "Generally, file Form 8082 if any of the following apply": an
 * item not properly reported on the schedule received, an incorrect item that
 * is not otherwise reported on the return, or no return or schedule by the
 * due date (irs-8082-inst-2025::sec::who-must-file::b01, ::b02). Whether the
 * taxpayer reports an item differently is the taxpayer's answer, so each
 * inconsistent treatment fact files one notice. The AAR (::b03) is the
 * partnership's filing, not the individual's. The decision still wins, both
 * ways.
 */
export function resolve8082Info(inputs: ResolverInputs): Form8082FilingInfo {
  const facts = getInconsistentTreatmentFacts(inputs.facts);
  const mustFile = resolveMustFile(inputs.decisionByKey, {
    explicitKey: "decisions.scope.must_file_8082",
    fallbacks: [
      {
        rule: `fallback: ${facts.length} notice(s) of inconsistent treatment to file`,
        value: facts.length > 0,
        triggeredByFactKeys: facts.map((fact) => fact.key),
      },
    ],
  });
  const files = mustFile.value === true;
  const joint = spousePropertiesOnReturn(filingStatusOf(inputs));
  const entities = passThroughEntitiesOnReturn(inputs.facts, joint);
  const notices = files ? facts.map((fact) => noticeOf(fact, entities, inputs.facts)) : [];
  const waiting = notices.flatMap(waitsOn);
  const copies: Form8082Copy[] = notices.flatMap((notice) =>
    copyStartsOf(notice.value.items.length).map((firstItem) => ({ notice, firstItem })),
  );
  return {
    mustFile: { "form-8082": mustFile },
    missingInputs: {
      "form-8082": missingInputs(Object.fromEntries(waiting.map((key) => [key, undefined]))),
    },
    form8082Copies: files ? copies : undefined,
    form8082Gap: files && facts.length === 0 ? NO_NOTICE : undefined,
  };
}
