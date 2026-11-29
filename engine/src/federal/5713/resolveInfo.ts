import {
  INTERNATIONAL_BOYCOTT_REPORT_KEY,
  readInternationalBoycottReport,
  type InternationalBoycottReportValue,
} from "../../facts/kinds/internationalBoycott.js";
import { filingStatusOf, resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import type { Form5713FilingInfo, Form5713Report } from "./filingInfo.js";
import { anyControlledForeignCorporation, operationRows, requestRows } from "./lines.js";

const MUST_FILE_KEY = "decisions.scope.must_file_5713";

const NO_FACT = `Form 5713 files by decision, but no ${INTERNATIONAL_BOYCOTT_REPORT_KEY} fact lists the operations and the requests it reports.`;
const MALFORMED = `The ${INTERNATIONAL_BOYCOTT_REPORT_KEY} fact is malformed: record it again with its entities, operations and requests.`;
const SPOUSE_NOT_JOINT = `The ${INTERNATIONAL_BOYCOTT_REPORT_KEY} fact names the spouse, but the return is not joint: only the filer's own operations and requests are on it.`;

/*
 * The answers the report still needs, so Cade asks for its fact again: the
 * service center line, lines 7c and 7e, the second line 7e question after a
 * Yes, line 7b for each foreign corporation, and the line 6b and 6c amounts
 * when line 7b or 7c is Yes.
 */
function unanswered(value: InternationalBoycottReportValue): boolean {
  const cfc = anyControlledForeignCorporation(value);
  return (
    value.serviceCenter === undefined ||
    value.ownsIcDiscStock === undefined ||
    value.controlsCorporation === undefined ||
    (value.controlsCorporation && value.controlledCorporationCooperated === undefined) ||
    cfc === undefined ||
    (cfc && value.cfcEarningsShare === undefined) ||
    (value.ownsIcDiscStock && value.icDiscDeferralShare === undefined)
  );
}

const namesSpouse = (value: InternationalBoycottReportValue) =>
  [...value.operations, ...value.requests].some((activity) => activity.person === "spouse");

function reportOf(key: string, value: InternationalBoycottReportValue): Form5713Report {
  return {
    key,
    value,
    line8Rows: operationRows(value, "listed_israel"),
    line9Rows: operationRows(value, "nonlisted_israel"),
    line10Rows: operationRows(value, "other_boycott"),
    line13bRows: requestRows(value),
  };
}

/*
 * Who files: "You must file Form 5713 if you are a U.S. person ... that has
 * operations ... in or related to a boycotting country, or with the
 * government, a company, or a national of a boycotting country", and a U.S.
 * shareholder, a partner or a trust owner whose foreign corporation,
 * partnership or trust has operations (irs-5713-inst-2025::sec::who-must-file::b01).
 * The fact lists those operations and the boycott requests, so a fact with
 * one files the form. The exceptions (a U.S. approved boycott, an unsolicited
 * invitation to bid not accepted, a partner whose partnership files for it;
 * exceptions-from-filing::b02, b03) are Cade's questions before he records
 * an item. The explicit decision still wins.
 */
export function resolve5713Info(inputs: ResolverInputs): Form5713FilingInfo {
  const { report, malformedKey } = readInternationalBoycottReport(inputs.facts);
  const items =
    report === undefined ? 0 : report.value.operations.length + report.value.requests.length;
  const present = malformedKey ?? (items > 0 ? report?.key : undefined);
  const resolution = resolveMustFile(inputs.decisionByKey, {
    explicitKey: MUST_FILE_KEY,
    fallbacks: [
      {
        rule: `fallback: ${present === undefined ? "no" : "a"} boycott report fact with an operation or a request`,
        value: present !== undefined,
        triggeredByFactKeys: present === undefined ? [] : [present],
      },
    ],
  });
  const filed: Form5713FilingInfo = { mustFile: { "form-5713": resolution } };
  if (resolution.value !== true) return filed;
  const asks = { missingInputs: { "form-5713": [INTERNATIONAL_BOYCOTT_REPORT_KEY] } };
  if (report === undefined) {
    return { ...filed, ...asks, form5713Gap: malformedKey === undefined ? NO_FACT : MALFORMED };
  }
  const joint = filingStatusOf(inputs) === "married_filing_jointly";
  if (!joint && namesSpouse(report.value)) {
    return { ...filed, ...asks, form5713Gap: SPOUSE_NOT_JOINT };
  }
  return {
    ...filed,
    form5713: reportOf(report.key, report.value),
    missingInputs: { "form-5713": unanswered(report.value) ? [report.key] : [] },
  };
}
