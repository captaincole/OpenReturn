import {
  makeForeignPartnershipFactKey,
  readForeignPartnershipFacts,
  readForeignPartnershipScheduleHFacts,
  statesGainDeferralEvent,
} from "../../facts/index.js";
import {
  missingInputs,
  resolveMustFile,
  type MustFileFallback,
  type ResolverInputs,
} from "../../resolverInputs.js";
import { scheduleHCopyOf, type ScheduleHCopy, type ScheduleHGapCopy } from "./copy.js";
import type { Form8865ScheduleHFilingInfo } from "./filingInfo.js";

const FORM = "form-8865-schedule-h";
const DECISION_KEY = "decisions.scope.must_file_8865_schedule_h";

const NO_EVENT =
  "Schedule H (Form 8865) files by decision, but no foreign_partnership.<slug>.schedule_h fact states an event of Parts I to V.";

const malformedGap = (key: string): string =>
  `The fact ${key} has an event that lacks an answer its part asks (the Schedule G line, the ` +
  "description, the date, the paragraph, the amounts or the other party): Schedule H cannot be filled.";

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
 * What it reads: the Schedule H fact and the partnership's own fact
 * (foreign_partnership.<slug>) for the header and the filing-year boxes. A
 * copy whose partnership fact is missing, or states no gain deferral answers,
 * waits on that key.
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
  const copies: Array<ScheduleHCopy | ScheduleHGapCopy> = [
    ...withEvents.map((fact) => scheduleHCopyOf(fact, partnershipOf(fact.slug))),
    ...malformedKeys.map((key) => ({ key, gap: malformedGap(key) })),
  ];
  const waiting = withEvents.filter((fact) => partnershipOf(fact.slug)?.gainDeferral === undefined);
  const required = Object.fromEntries(
    waiting.map((fact) => [makeForeignPartnershipFactKey(fact.slug), undefined]),
  );
  return {
    ...filed,
    form8865ScheduleHCopies: copies,
    missingInputs: { [FORM]: missingInputs(required) },
  };
}
