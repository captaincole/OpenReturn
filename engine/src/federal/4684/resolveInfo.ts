import {
  getBusinessCasualtyEventFacts,
  getCasualtyEventFacts,
  getPonziTheftFacts,
  type BusinessCasualtyEventFact,
  type CasualtyEventFact,
  type PonziTheftFact,
} from "../../facts/index.js";
import { resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import { casualtyCapitalGains, needsHoldingPeriod } from "./capitalGains.js";
import type { Form4684FilingInfo } from "./filingInfo.js";
import { hasGain } from "./lines.js";
import { sectionBTotals, type SectionBTotals } from "./partII.js";
import { businessEventWaits, businessPartI, ponziPartI } from "./sectionB.js";
import { electionMissingDates, sectionDLines, type ElectingEvent } from "./sectionD.js";

/* An event with a gain on line 4 needs the reimbursement received in 2025 (line-4::b01). */
function missingReceived(events: readonly CasualtyEventFact[]): string[] {
  return events
    .filter(({ event }) =>
      event.properties.some(
        (property) => hasGain(property) && property.reimbursementReceived === undefined,
      ),
    )
    .map((event) => event.factKey);
}

/* Section D reads the events, Section A's and Section B's, that make the election. */
function electingEvents(
  personal: readonly CasualtyEventFact[],
  business: readonly BusinessCasualtyEventFact[],
): ElectingEvent[] {
  const all = [
    ...personal.map((fact) => ({ factKey: fact.factKey, event: fact.event })),
    ...business.map((fact) => ({ factKey: fact.factKey, event: fact.event })),
  ];
  return all.flatMap(({ factKey, event }) =>
    event.precedingYearElection
      ? [
          {
            factKey,
            description: event.description,
            date: event.date,
            federallyDeclaredDisaster: event.federallyDeclaredDisaster === true,
            femaDeclarationNumber: event.femaDeclarationNumber,
            election: event.precedingYearElection,
          },
        ]
      : [],
  );
}

/* Every answer the form waits on, by fact: a gain's receipts, a recapture answer, a holding period, a date. */
function missingKeys(
  personal: readonly CasualtyEventFact[],
  business: readonly BusinessCasualtyEventFact[],
  electing: readonly ElectingEvent[],
): string[] {
  const holding = needsHoldingPeriod(personal.map((fact) => fact.event));
  const keys = [
    ...missingReceived(personal),
    ...personal.filter((_, index) => holding[index]).map((fact) => fact.factKey),
    ...business.filter((fact) => businessEventWaits(fact.event)).map((fact) => fact.factKey),
    ...electionMissingDates(electing),
  ];
  return [...new Set(keys)];
}

function mustFile4684(
  inputs: ResolverInputs,
  personal: readonly CasualtyEventFact[],
  business: readonly BusinessCasualtyEventFact[],
  schemes: readonly PonziTheftFact[],
) {
  return resolveMustFile(inputs.decisionByKey, {
    explicitKey: "decisions.scope.must_file_4684",
    fallbacks: [
      {
        rule: `fallback: ${personal.length} casualty or theft event(s)`,
        value: personal.length > 0,
        triggeredByFactKeys: personal.map((event) => event.factKey),
      },
      {
        rule: `fallback: ${business.length} casualty or theft event(s) of business or income-producing property (Section B)`,
        value: business.length > 0,
        triggeredByFactKeys: business.map((event) => event.factKey),
      },
      {
        rule: `fallback: ${schemes.length} Ponzi-type scheme theft loss(es) under Rev. Proc. 2009-20 (Section C)`,
        value: schemes.length > 0,
        triggeredByFactKeys: schemes.map((scheme) => scheme.factKey),
      },
    ],
  });
}

const ITEMIZE_KEY = "decisions.itemize_vs_standard";

/*
 * Lines 32 and 38b go on Schedule A: "Individuals, enter the amount from
 * income-producing property on Schedule A (Form 1040), line 16"
 * (irs-4684-face-2025::sec::face-part-ii::b02). That loss counts only for a
 * return that itemizes, so while Section B sends Schedule A an amount the
 * form asks the itemize-or-standard choice (Schedule A, which asks it, files
 * only once the choice is itemized).
 */
function itemizeQuestion(inputs: ResolverInputs, totals: SectionBTotals | undefined): string[] {
  const lines = totals?.partII;
  const toScheduleA = [lines?.line32, lines?.line38b].some(
    (amount) => amount !== undefined && amount !== 0,
  );
  return toScheduleA && inputs.decisionByKey.get(ITEMIZE_KEY) === undefined ? [ITEMIZE_KEY] : [];
}

/*
 * irs-4684-inst-2025::sec::general-instructions::b01: "Use Form 4684 to report
 * gains and losses from casualties and thefts." The form files with a casualty
 * fact of personal-use property (Section A, one copy per event through line 12:
 * section-a-personal-use-property::b01), of business or income-producing
 * property (Section B, one Part I each: section-b-business-and-income-producing::b01)
 * or a Ponzi-type scheme loss under Revenue Procedure 2009-20 (Section C, whose
 * line 51 is a Part I's line 28: line-51::b01).
 */
export function resolve4684Info(inputs: ResolverInputs): Form4684FilingInfo {
  const casualtyEvents = getCasualtyEventFacts(inputs.facts);
  const businessCasualtyEvents = getBusinessCasualtyEventFacts(inputs.facts);
  const ponziThefts = getPonziTheftFacts(inputs.facts);
  const resolution = mustFile4684(inputs, casualtyEvents, businessCasualtyEvents, ponziThefts);
  const electing = electingEvents(casualtyEvents, businessCasualtyEvents);
  const base = {
    mustFile: { "form-4684": resolution },
    missingInputs: { "form-4684": missingKeys(casualtyEvents, businessCasualtyEvents, electing) },
    casualtyEvents,
    businessCasualtyEvents,
    ponziThefts,
  };
  if (resolution.value !== true) return base;
  const partsI = [
    ...ponziThefts.map((scheme) => ponziPartI(scheme.value)),
    ...businessCasualtyEvents.map((fact) => businessPartI(fact.event)),
  ];
  const sectionD = sectionDLines(electing);
  const sectionB = sectionBTotals(partsI);
  return {
    ...base,
    missingInputs: {
      "form-4684": [...base.missingInputs["form-4684"], ...itemizeQuestion(inputs, sectionB)],
    },
    form4684SectionB: sectionB,
    form4684SectionD: typeof sectionD === "object" ? sectionD : undefined,
    form4684SectionDGap: typeof sectionD === "string" ? sectionD : undefined,
    form4684CapitalGains: casualtyCapitalGains(casualtyEvents.map((fact) => fact.event)),
  };
}
