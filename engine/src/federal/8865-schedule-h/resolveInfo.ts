import {
  foreignPartnershipScheduleGOf,
  makeForeignPartnershipFactKey,
  makeForeignPartnershipScheduleGKey,
  missingScheduleGAnswers,
  readForeignPartnershipFacts,
  readForeignPartnershipScheduleHFacts,
  statesGainDeferralEvent,
  type ForeignPartnershipScheduleGFactValue,
} from "../../facts/index.js";
import {
  missingInputs,
  resolveMustFile,
  type MustFileFallback,
  type ResolverInputs,
} from "../../resolverInputs.js";
import { TAX_YEAR, lineOfProperty } from "../8865-schedule-g/lines.js";
import {
  scheduleHCopyOf,
  type LineOfProperty,
  type ScheduleHCopy,
  type ScheduleHGapCopy,
} from "./copy.js";
import type { Form8865ScheduleHFilingInfo } from "./filingInfo.js";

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
 * and Schedule G sends a filer to it when "the answer is 'Yes' to any of the
 * questions on lines 1 through 6b of Part V" (lines-1-through-6b::b01). Each
 * foreign_partnership.<slug>.schedule_h fact that states an event files one
 * copy; the decision decisions.scope.must_file_8865_schedule_h wins over the
 * facts. A fact that lacks an answer files a copy whose fields are all
 * unsupported, so it is never dropped.
 *
 * What it reads: the Schedule H fact, the partnership's own fact
 * (foreign_partnership.<slug>) for the header and the filing-year boxes, and
 * its Schedule G fact (foreign_partnership.<slug>.schedule_g) for column (a).
 * A copy whose partnership fact is missing, or states no gain deferral
 * answers, waits on that key; one whose Schedule G fact is missing or
 * incomplete waits on that one.
 *
 * What it sends: nothing. The gain an acceleration event or a section 367
 * transfer makes the filer recognize is reported where a sale of the property
 * is reported, from that sale's own facts (QUESTIONS.md).
 */
export function resolve8865ScheduleHInfo(inputs: ResolverInputs): Form8865ScheduleHFilingInfo {
  const { schedules, malformedKeys } = readForeignPartnershipScheduleHFacts(inputs.facts);
  const withEvents = schedules.filter((fact) => statesGainDeferralEvent(fact.value));
  const signalKeys = [...withEvents.map((fact) => fact.key), ...malformedKeys];
  const fallbacks: MustFileFallback[] = [
    {
      rule: "fact: a Schedule H fact states an event of the gain deferral method",
      value: signalKeys.length > 0,
      triggeredByFactKeys: signalKeys,
    },
  ];
  const mustFile = resolveMustFile(inputs.decisionByKey, { explicitKey: DECISION_KEY, fallbacks });
  const filed = { mustFile: { [FORM]: mustFile } };
  if (mustFile.value !== true) return filed;
  if (signalKeys.length === 0) return { ...filed, form8865ScheduleHGap: NO_EVENT };
  const { partnerships } = readForeignPartnershipFacts(inputs.facts);
  const partnershipOf = (slug: string) => partnerships.find((each) => each.slug === slug)?.value;
  const linesOf = withEvents.map((fact) => scheduleGLines(inputs.facts, fact.slug));
  const copies: Array<ScheduleHCopy | ScheduleHGapCopy> = [
    ...withEvents.map((fact, index) =>
      scheduleHCopyOf(fact, partnershipOf(fact.slug), linesOf[index]!.lineOf),
    ),
    ...malformedKeys.map((key) => ({ key, gap: malformedGap(key) })),
  ];
  const waiting = withEvents.filter((fact) => partnershipOf(fact.slug)?.gainDeferral === undefined);
  const required = Object.fromEntries([
    ...waiting.map((fact) => [makeForeignPartnershipFactKey(fact.slug), undefined]),
    ...linesOf.flatMap((lines) =>
      lines.waitsOn === undefined ? [] : [[lines.waitsOn, undefined]],
    ),
  ]);
  return {
    ...filed,
    form8865ScheduleHCopies: copies,
    missingInputs: { [FORM]: missingInputs(required) },
  };
}
