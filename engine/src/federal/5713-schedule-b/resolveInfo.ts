import {
  INTERNATIONAL_BOYCOTT_ATTRIBUTED_KEY,
  INTERNATIONAL_BOYCOTT_METHOD_KEY,
  INTERNATIONAL_BOYCOTT_REPORT_KEY,
  participatesInBoycott,
  readBoycottLossMethod,
  readInternationalBoycottAttributed,
  readInternationalBoycottReport,
  type InternationalBoycottReportFact,
} from "../../facts/index.js";
import { resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import type { Form5713ScheduleBFilingInfo } from "./filingInfo.js";
import {
  allCopiesTotals,
  scheduleBCopies,
  unknownOperationIds,
  unsettledOperations,
} from "./lines.js";

const FORM = "form-5713-schedule-b";
const MUST_FILE_KEY = "decisions.scope.must_file_5713_schedule_b";

const NO_REPORT = `Schedule B (Form 5713) files by decision, but no ${INTERNATIONAL_BOYCOTT_REPORT_KEY} fact lists the operations it attributes taxes and income to.`;
const MALFORMED_REPORT = `The ${INTERNATIONAL_BOYCOTT_REPORT_KEY} fact is malformed: record it again with its entities, operations and requests.`;
const MALFORMED_METHOD = `The ${INTERNATIONAL_BOYCOTT_METHOD_KEY} fact is malformed: record "boycott_factor" (Schedule A) or "specific_attribution" (Schedule B).`;
const FACTOR_METHOD = `Schedule B (Form 5713) files by decision, but the ${INTERNATIONAL_BOYCOTT_METHOD_KEY} fact chooses the international boycott factor: "If you do not specifically attribute taxes and income for this purpose, you must compute the international boycott factor on Schedule A" (irs-5713-schb-form-2025::sec::who-must-file::b01).`;
const MALFORMED_AMOUNTS = `The ${INTERNATIONAL_BOYCOTT_ATTRIBUTED_KEY} fact is malformed: record it again with one entry for each operation id of the boycott report, and no amount on an entry that is not a boycott operation.`;
const UNKNOWN_IDS = (ids: string[]) =>
  `The ${INTERNATIONAL_BOYCOTT_ATTRIBUTED_KEY} fact names operation ids that the boycott report does not list (${ids.join(", ")}): record it again with the report's ids.`;

type Info = Form5713ScheduleBFilingInfo;

function fallbackOf(report: InternationalBoycottReportFact | undefined, methodStated: boolean) {
  const agreed = report !== undefined && participatesInBoycott(report.value);
  const keys = [
    INTERNATIONAL_BOYCOTT_REPORT_KEY,
    ...(methodStated ? [INTERNATIONAL_BOYCOTT_METHOD_KEY] : []),
  ];
  return { agreed, keys };
}

/* The lines, once the schedule files: a gap, a missing answer, or the schedules. */
function linesOf(inputs: ResolverInputs, report: InternationalBoycottReportFact): Info {
  const asks = (key: string) => ({ missingInputs: { [FORM]: [key] } });
  const { method, malformedKey: methodMalformed } = readBoycottLossMethod(inputs.facts);
  if (methodMalformed !== undefined) {
    return { ...asks(INTERNATIONAL_BOYCOTT_METHOD_KEY), form5713ScheduleBGap: MALFORMED_METHOD };
  }
  if (method === undefined) return asks(INTERNATIONAL_BOYCOTT_METHOD_KEY);
  if (method === "boycott_factor") return { form5713ScheduleBGap: FACTOR_METHOD };
  const { attributed, malformedKey } = readInternationalBoycottAttributed(inputs.facts);
  if (malformedKey !== undefined) {
    return {
      ...asks(INTERNATIONAL_BOYCOTT_ATTRIBUTED_KEY),
      form5713ScheduleBGap: MALFORMED_AMOUNTS,
    };
  }
  if (attributed === undefined) return asks(INTERNATIONAL_BOYCOTT_ATTRIBUTED_KEY);
  const unknown = unknownOperationIds(report.value, attributed.value);
  if (unknown.length > 0) {
    return { ...asks(attributed.key), form5713ScheduleBGap: UNKNOWN_IDS(unknown) };
  }
  if (unsettledOperations(report.value, attributed.value).length > 0) return asks(attributed.key);
  const copies = scheduleBCopies(report.value, attributed.value);
  return {
    form5713ScheduleB: { copies, totals: allCopiesTotals(copies) },
    missingInputs: { [FORM]: [] },
  };
}

/*
 * Who files: "Complete Schedule B (Form 5713) if: You participated in or
 * cooperated with an international boycott, and You figure the loss of tax
 * benefits by specifically attributing taxes and income"
 * (irs-5713-schb-form-2025::sec::who-must-file::b01). Participation is an
 * agreement on the report (Form 5713 line 12), or a controlled corporation's,
 * presumed the filer's own (participatesInBoycott). The method is
 * the filer's stated choice: while it is not stated, the schedule files and
 * asks for it, because a return with an agreement needs Schedule A or this
 * one before the credit can be reduced. The boycott factor turns it off. The
 * explicit decision still wins.
 */
export function resolve5713ScheduleBInfo(inputs: ResolverInputs): Form5713ScheduleBFilingInfo {
  const { report, malformedKey: reportMalformed } = readInternationalBoycottReport(inputs.facts);
  const { method } = readBoycottLossMethod(inputs.facts);
  const { agreed, keys } = fallbackOf(report, method !== undefined);
  const files = agreed && method !== "boycott_factor";
  const resolution = resolveMustFile(inputs.decisionByKey, {
    explicitKey: MUST_FILE_KEY,
    fallbacks: [
      {
        rule: `fallback: ${files ? "a" : "no"} boycott agreement with the specifically attributable method chosen or not yet stated`,
        value: files,
        triggeredByFactKeys: files ? keys : [],
      },
    ],
  });
  const filed: Info = { mustFile: { [FORM]: resolution } };
  if (resolution.value !== true) return filed;
  if (report === undefined) {
    const gap = reportMalformed === undefined ? NO_REPORT : MALFORMED_REPORT;
    const missing = { [FORM]: [INTERNATIONAL_BOYCOTT_REPORT_KEY] };
    return { ...filed, missingInputs: missing, form5713ScheduleBGap: gap };
  }
  return { ...filed, ...linesOf(inputs, report) };
}
