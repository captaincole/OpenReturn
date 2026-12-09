import {
  foreignPartnershipScheduleGOf,
  foreignPartnershipSlugOf,
  makeForeignPartnershipFactKey,
  makeForeignPartnershipScheduleGKey,
  makeForeignPartnershipScheduleHKey,
  missingScheduleGAnswers,
  readForeignPartnershipFacts,
  readForeignPartnershipScheduleHFacts,
  statesGainDeferralEvent,
  type ForeignPartnershipScheduleGFactValue,
  type ForeignPartnershipScheduleHFact,
  type ForeignPartnershipScheduleHFactValue,
} from "../../facts/index.js";
import { formatDollars, sum } from "../../money.js";
import {
  missingInputs,
  resolveMustFile,
  type MustFileFallback,
  type ResolverInputs,
} from "../../resolverInputs.js";
import { EVENT_NAMES, TAX_YEAR, lineOfProperty, type EventName } from "../8865-schedule-g/lines.js";
import { needsScheduleG } from "../8865-schedule-g/resolveInfo.js";
import { hasRecordedSaleFact, isOwnedOnReturn } from "../8865/ownership.js";
import {
  scheduleHCopyOf,
  type LineOfProperty,
  type ScheduleHCopy,
  type ScheduleHGapCopy,
} from "./copy.js";
import type { Form8865ScheduleHFilingInfo } from "./filingInfo.js";
import { accelerationGain, section367Gain } from "./lines.js";

const FORM = "form-8865-schedule-h";
const DECISION_KEY = "decisions.scope.must_file_8865_schedule_h";

const NO_EVENT =
  "Schedule H (Form 8865) files by decision, but no foreign_partnership.<slug>.schedule_h fact states an event of Parts I to V.";

const malformedGap = (key: string): string =>
  `The fact ${key} has an event that lacks an answer its part asks (the Schedule G property, the ` +
  "description, the date, the paragraph, the amounts or the other party): Schedule H cannot be filled.";

const unknownPropertyGap = (id: string, scheduleGKey: string): string =>
  `No property of ${scheduleGKey} has the id "${id}", or more than one has it: column (a) needs ` +
  "the property's line on Schedule G, Part I, so this row cannot be filled.";

const unlinkedGainGap = (amount: number): string =>
  `Schedule H (Form 8865) recognizes $${formatDollars(amount)} of section 721(c) gain in Part I/Part V ` +
  "with no linked Form 4797 or Form 8949 sale fact (reportedOnSaleKey): Form 1040 total income " +
  "cannot be figured without silently omitting that taxable gain.";

/* Which Parts I to V a Schedule G fact checks via Part I columns 7(a)-(e). */
function scheduleGCheckedParts(scheduleG: ForeignPartnershipScheduleGFactValue): EventName[] {
  return EVENT_NAMES.filter((event) =>
    scheduleG.properties.some((property) => property.events?.[event] === true),
  );
}

/* Whether a Schedule H fact has at least one row for a Schedule G Part I col 7 event. */
function hasScheduleHPart(value: ForeignPartnershipScheduleHFactValue, event: EventName): boolean {
  switch (event) {
    case "acceleration":
      return (value.accelerationEvents ?? []).length > 0;
    case "termination":
      return (value.terminationEvents ?? []).length > 0;
    case "successor":
      return (value.successorEvents ?? []).length > 0;
    case "taxDisposition":
      return (value.partialInterestDispositions ?? []).length > 0;
    case "section367Transfer":
      return (value.section367Transfers ?? []).length > 0;
  }
}

/* Unlinked positive recognized gain across Part I and Part V of all filed Schedule H copies. */
function unlinkedRecognizedGain(
  schedules: readonly ForeignPartnershipScheduleHFact[],
  facts: ResolverInputs["facts"],
): number {
  const partI = schedules.flatMap((fact) =>
    (fact.value.accelerationEvents ?? []).map((event) => {
      const gain = accelerationGain(event);
      return gain > 0 && !hasRecordedSaleFact(facts, event.reportedOnSaleKey) ? gain : 0;
    }),
  );
  const partV = schedules.flatMap((fact) =>
    (fact.value.section367Transfers ?? []).map((transfer) => {
      const gain = section367Gain(transfer);
      return gain > 0 && !hasRecordedSaleFact(facts, transfer.reportedOnSaleKey) ? gain : 0;
    }),
  );
  return sum(...partI, ...partV);
}

/*
 * Column (a): "enter in column (a) the line number for the section 721(c)
 * property from Schedule G, Part I. If the impacted section 721(c) property is
 * listed on an attached statement to Schedule G, Part I, enter the line number
 * from the attached statement" (irs-8865-inst-2025::sec::schedule-h-form-8865-acceleration::b01).
 * Schedule H has no column (a) without Schedule G, which the same U.S.
 * transferor files for each year the method applies (schedule-g-form-8865-statement::b01),
 * so there is no stated line to fall back on. Schedule G's own order gives the
 * line (lineOfProperty, a pure function: no resolver runs here). While the
 * Schedule G fact is absent or lacks an answer, the order is unknown: the
 * column waits on that fact.
 */
function scheduleGLines(
  facts: ResolverInputs["facts"],
  slug: string,
): { lineOf: LineOfProperty; waitsOn?: string } {
  const key = makeForeignPartnershipScheduleGKey(slug);
  const recorded = foreignPartnershipScheduleGOf(facts, slug);
  if (recorded === undefined || missingScheduleGAnswers(recorded.value, TAX_YEAR).length > 0) {
    return { lineOf: () => ({}), waitsOn: key };
  }
  const { properties } = recorded.value as ForeignPartnershipScheduleGFactValue;
  return {
    lineOf: (id) => {
      const line = lineOfProperty(properties, id);
      return line === undefined ? { gap: unknownPropertyGap(id, key) } : { line: String(line) };
    },
  };
}

/*
 * Who files: "If the gain deferral method is being applied to reportable
 * section 721(c) property, complete and file Schedule H to report certain
 * events related to the section 721(c) property ... Complete a separate
 * Schedule H for each partnership" (irs-8865-inst-2025::sec::schedule-h-form-8865-acceleration::b01),
 * and Schedule G sends a filer to it when any box in Part I column 7(a)-(e)
 * (Part V lines 1-5) is checked. Each foreign_partnership.<slug>.schedule_h
 * fact that states an event, and each qualifying Schedule G fact with checked
 * column 7(a)-(e) events, triggers Schedule H; the explicit decision wins.
 */
export function resolve8865ScheduleHInfo(inputs: ResolverInputs): Form8865ScheduleHFilingInfo {
  const { partnerships: allPartnerships } = readForeignPartnershipFacts(inputs.facts);
  const excludedSlugs = new Set(
    allPartnerships
      .filter((fact) => !isOwnedOnReturn(fact.value.owner, inputs))
      .map((fact) => fact.slug),
  );
  const partnerships = allPartnerships.filter((fact) => !excludedSlugs.has(fact.slug));
  const { schedules: allSchedules, malformedKeys: allMalformed } =
    readForeignPartnershipScheduleHFacts(inputs.facts);
  const schedules = allSchedules.filter((fact) => !excludedSlugs.has(fact.slug));
  const malformedKeys = allMalformed.filter((key) => {
    const slug = foreignPartnershipSlugOf(key);
    return slug === undefined || !excludedSlugs.has(slug);
  });
  const malformedSlugs = new Set(
    malformedKeys
      .map((key) => foreignPartnershipSlugOf(key))
      .filter((slug): slug is string => slug !== undefined),
  );
  const withEvents = schedules.filter((fact) => statesGainDeferralEvent(fact.value));
  const scheduleBySlug = new Map(schedules.map((fact) => [fact.slug, fact]));
  const withEventsSlugs = new Set(withEvents.map((fact) => fact.slug));

  /* Scan qualifying Schedule G facts for checked column 7(a)-(e) events. */
  const requiredPartsBySlug = new Map<string, EventName[]>();
  const scheduleGTriggerKeys: string[] = [];
  for (const partnership of partnerships) {
    if (!needsScheduleG(partnership.value)) continue;
    const recorded = foreignPartnershipScheduleGOf(inputs.facts, partnership.slug);
    if (recorded === undefined || missingScheduleGAnswers(recorded.value, TAX_YEAR).length > 0) {
      continue;
    }
    const checked = scheduleGCheckedParts(recorded.value as ForeignPartnershipScheduleGFactValue);
    if (checked.length > 0) {
      requiredPartsBySlug.set(partnership.slug, checked);
      scheduleGTriggerKeys.push(recorded.key);
    }
  }

  const waitingScheduleHSlugs = [...requiredPartsBySlug.entries()]
    .filter(([slug, parts]) => {
      if (malformedSlugs.has(slug)) return false;
      const recorded = scheduleBySlug.get(slug);
      if (recorded === undefined) return true;
      return parts.some((part) => !hasScheduleHPart(recorded.value, part));
    })
    .map(([slug]) => slug);

  const signalKeys = [
    ...withEvents.map((fact) => fact.key),
    ...scheduleGTriggerKeys,
    ...malformedKeys,
  ];
  const fallbacks: MustFileFallback[] = [
    {
      rule: "fact: a Schedule H fact states an event of the gain deferral method, or Schedule G checks a column 7(a)-(e) event",
      value: signalKeys.length > 0,
      triggeredByFactKeys: signalKeys,
    },
  ];
  const mustFile = resolveMustFile(inputs.decisionByKey, { explicitKey: DECISION_KEY, fallbacks });
  const filed = { mustFile: { [FORM]: mustFile } };
  if (mustFile.value !== true) return filed;
  if (signalKeys.length === 0) return { ...filed, form8865ScheduleHGap: NO_EVENT };
  const partnershipOf = (slug: string) => partnerships.find((each) => each.slug === slug)?.value;
  const linesOf = withEvents.map((fact) => scheduleGLines(inputs.facts, fact.slug));
  const waitingOnlySlugs = [...requiredPartsBySlug.keys()].filter(
    (slug) => !withEventsSlugs.has(slug) && !malformedSlugs.has(slug),
  );
  const copies: Array<ScheduleHCopy | ScheduleHGapCopy> = [
    ...withEvents.map((fact, index) =>
      scheduleHCopyOf(fact, partnershipOf(fact.slug), linesOf[index]!.lineOf),
    ),
    ...waitingOnlySlugs.map((slug) =>
      scheduleHCopyOf(
        { key: makeForeignPartnershipScheduleHKey(slug), slug, value: {} },
        partnershipOf(slug),
        () => ({}),
      ),
    ),
    ...malformedKeys.map((key) => ({ key, gap: malformedGap(key) })),
  ];
  const waiting = withEvents.filter((fact) => partnershipOf(fact.slug)?.gainDeferral === undefined);
  const required = Object.fromEntries([
    ...waiting.map((fact) => [makeForeignPartnershipFactKey(fact.slug), undefined]),
    ...linesOf.flatMap((lines) =>
      lines.waitsOn === undefined ? [] : [[lines.waitsOn, undefined]],
    ),
    ...waitingScheduleHSlugs.map((slug) => [makeForeignPartnershipScheduleHKey(slug), undefined]),
  ]);
  const unlinkedGain = unlinkedRecognizedGain(withEvents, inputs.facts);
  return {
    ...filed,
    form8865ScheduleHCopies: copies,
    missingInputs: { [FORM]: missingInputs(required) },
    ...(unlinkedGain > 0 ? { form8865ScheduleHIncomeGap: unlinkedGainGap(unlinkedGain) } : {}),
  };
}
