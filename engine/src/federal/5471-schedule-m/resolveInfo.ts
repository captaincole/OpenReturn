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
 * Those pass-through related-party amounts cannot be mechanically summed into
 * Form 5471 Schedule M (eliminations and counterparty classifications depend
 * on entity structure), so report a named gap whenever any indicator is present.
 */
function passThroughGapOf(
  corporation: Form5471Copy,
  fdes: readonly ForeignDisregardedEntityFact[],
): string | undefined {
  const otherInfo = corporation.fact.otherInformation;
  const ownsFdeOrBranch = otherInfo?.ownsDisregardedEntitiesOrBranches === true;
  const ownsPartnership = otherInfo?.ownsForeignPartnershipInterest === true;
  const matchingFde = fdes.find((fde) => fdeOwnedByCorporation(fde, corporation));
  if (!ownsFdeOrBranch && !ownsPartnership && matchingFde === undefined) return undefined;
  const sources: string[] = [];
  if (ownsFdeOrBranch || matchingFde !== undefined) {
    const fdeDetail =
      matchingFde === undefined
        ? "a foreign disregarded entity or branch"
        : matchingFde.value.nameAndAddress;
    sources.push(`Form 8858 (${fdeDetail})`);
  }
  if (ownsPartnership) {
    sources.push("partnership Schedules K-1/K-3 (Form 1065 or Form 8865)");
  }
  return `Form 5471 Schedule M for ${corporation.fact.name} must include related-party transaction amounts from ${sources.join(" and ")} (irs-5471-inst-2025::sec::foreign-disregarded-entities-and-branches::b01; 26 CFR 301.7701-2(a); 26 U.S.C. 702(a)), which the engine cannot mechanically consolidate onto Schedule M.`;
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
 * explicit decision still wins. A required copy with no fact waits for it: its
 * key is in missingInputs and its lines stay blank.
 */
export function resolve5471ScheduleMInfo(inputs: ResolverInputs): Form5471ScheduleMFilingInfo {
  const totals = form5471Totals(inputs);
  const stated = getForeignCorporationTransactionsFacts(inputs.facts);
  const fdes = getForeignDisregardedEntityFacts(inputs.facts);
  const copies: Form5471ScheduleMCopy[] = (totals?.copies ?? [])
    .filter(requiresScheduleM)
    .map((corporation) => {
      const transactions = stated.find((fact) => fact.slug === corporation.slug)?.value;
      const passThroughGap = passThroughGapOf(corporation, fdes);
      const rate = scheduleMRate(corporation.fact);
      const lines =
        transactions === undefined
          ? undefined
          : scheduleMLines(
              transactions,
              passThroughGap === undefined && rate.ok ? rate.rate : undefined,
            );
      return {
        key: makeForeignCorporationTransactionsFactKey(corporation.slug),
        corporation,
        transactions,
        passThroughGap,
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
