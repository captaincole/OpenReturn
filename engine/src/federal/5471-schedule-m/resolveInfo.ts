import {
  getForeignCorporationTransactionsFacts,
  getForeignDisregardedEntityFacts,
  makeForeignCorporationTransactionsFactKey,
  type ForeignDisregardedEntityFact,
} from "../../facts/index.js";
import { resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import { digitsOf } from "../5471/copy.js";
import { form5471Totals, type Form5471Copy } from "../5471/corporations.js";
import { scheduleMRate } from "./averageRate.js";
import type { Form5471ScheduleMCopy, Form5471ScheduleMFilingInfo } from "./filingInfo.js";
import { SCHEDULE_M_CATEGORIES, scheduleMLines } from "./lines.js";

const normalizedId = (value: string | undefined) => (value ?? "").trim().toUpperCase();
const normalizedDigits = (value: string | undefined) =>
  value === undefined ? "" : digitsOf(value);

function fdeOwnedByCorporation(
  fde: ForeignDisregardedEntityFact,
  corporation: Form5471Copy,
): boolean {
  if ((fde.value.owner ?? "taxpayer") !== corporation.fact.owner) return false;
  if (fde.value.taxOwner.kind !== "cfc") return false;
  const party = fde.value.taxOwner.party;
  const corpEin = normalizedDigits(corporation.fact.ein);
  const partyEin = normalizedDigits(party.usIdentifyingNumber);
  if (corpEin !== "" && partyEin !== "" && corpEin === partyEin) return true;
  const corpRef = normalizedId(corporation.fact.referenceId);
  const partyRef = normalizedId(party.referenceId);
  return corpRef !== "" && partyRef !== "" && corpRef === partyRef;
}

/*
 * "If the foreign corporation is the tax owner of a foreign disregarded entity
 * (FDE) or foreign branch (FB), or a partner in a partnership, the amounts
 * reported on Form 8858, Schedules K-1 and K-3 of Form 1065, or Schedules K-1
 * and K-3 of Form 8865 must be included in determining the amounts reported on
 * Form 5471" (irs-5471-inst-2025::sec::foreign-disregarded-entities-and-branches::b01).
 * The amounts come from the corporation's books, a stated answer: the engine
 * does not combine the entities' books (eliminations between them, and the
 * columns each person falls in, are the books' own). So when the corporation
 * owns such an entity (Schedule G lines 1 and 3a, or a Form 8858 fact whose
 * tax owner it is), Schedule M waits until the answers say that its amounts
 * include the entities' (includesOwnedEntities).
 */
export function ownsPassThroughEntities(
  corporation: Form5471Copy,
  fdes: readonly ForeignDisregardedEntityFact[],
): boolean {
  const otherInfo = corporation.fact.otherInformation;
  return (
    otherInfo?.ownsDisregardedEntitiesOrBranches === true ||
    otherInfo?.ownsForeignPartnershipInterest === true ||
    fdes.some((fde) => fdeOwnedByCorporation(fde, corporation))
  );
}

/*
 * Who files: "Every U.S. person described in Category 4 must file Schedule M"
 * (irs-5471-inst-2025::sec::schedule-m::b01), "a separate Schedule M for each
 * controlled foreign corporation" (irs-5471-schm-face-2025::sec::face-page-1::b01).
 * So one Schedule M for each Form 5471 copy whose categories include 4
 * (federal/5471/corporations.ts). A dormant corporation's summary filing
 * completes page 1 of Form 5471 only (::dormant-foreign-corporations::b01).
 */
export function requiresScheduleM(copy: Form5471Copy): boolean {
  if (copy.fact.dormantSummaryFiling === true) return false;
  return copy.fact.categories.some((category) => SCHEDULE_M_CATEGORIES.includes(category));
}

/*
 * Each required copy, with the corporation's Schedule M fact when stated. The
 * explicit decision still wins. A required copy with no fact waits for it, as
 * does one whose amounts do not yet include its owned entities': its key is in
 * missingInputs and its lines stay blank.
 */
export function resolve5471ScheduleMInfo(inputs: ResolverInputs): Form5471ScheduleMFilingInfo {
  const totals = form5471Totals(inputs);
  const statedFacts = getForeignCorporationTransactionsFacts(inputs.facts);
  const fdes = getForeignDisregardedEntityFacts(inputs.facts);
  const copies: Form5471ScheduleMCopy[] = (totals?.copies ?? [])
    .filter(requiresScheduleM)
    .map((corporation) => {
      const stated = statedFacts.find((fact) => fact.slug === corporation.slug)?.value;
      const waitsForEntities =
        stated !== undefined &&
        stated.includesOwnedEntities !== true &&
        ownsPassThroughEntities(corporation, fdes);
      const transactions = waitsForEntities ? undefined : stated;
      const rate = scheduleMRate(corporation.fact);
      const lines =
        transactions === undefined
          ? undefined
          : scheduleMLines(transactions, rate.ok ? rate.rate : undefined);
      return {
        key: makeForeignCorporationTransactionsFactKey(corporation.slug),
        corporation,
        transactions,
        rate,
        lines,
      };
    });
  const resolution = resolveMustFile(inputs.decisionByKey, {
    explicitKey: "decisions.scope.must_file_5471_schedule_m",
    fallbacks: [
      {
        rule: `fallback: ${copies.length} Form 5471 copy(ies) of a Category 4 filer`,
        value: copies.length > 0,
        triggeredByFactKeys: copies.map((copy) => copy.corporation.key),
      },
    ],
  });
  const waiting = copies.filter((copy) => copy.transactions === undefined).map((copy) => copy.key);
  return {
    mustFile: { "form-5471-schedule-m": resolution },
    missingInputs: { "form-5471-schedule-m": resolution.value === true ? waiting : [] },
    form5471ScheduleM: totals === undefined ? undefined : copies,
  };
}
