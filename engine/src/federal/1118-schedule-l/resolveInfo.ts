import {
  FORM_1118_CATEGORY_CODES,
  FORM_1118_FILER_KEY,
  FORM_1118_SCHEDULE_L_KEY,
  getForm1118FilerFact,
  getForm1118ScheduleLFact,
  type Form1118ContestedTax,
  type Form1118EarlierReturn,
  type Form1118FilerValue,
  type Form1118RedeterminationRow,
  type Form1118ScheduleLValue,
} from "../../facts/index.js";
import { resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import type { Form1118ScheduleLFilingInfo } from "./filingInfo.js";
import { rateOf, yearOf } from "./lines.js";
import {
  figuresTwoYearDate,
  isClassified,
  reportsContest,
  scheduleLPlan,
  yearsOf,
  type Header,
} from "./plan.js";

const FORM_ID = "form-1118-schedule-l";
const MUST_FILE_KEY = "decisions.scope.must_file_1118_schedule_l";
/* Form 1118 files only by this decision (federal/1118/resolveInfo.ts). */
const FORM_1118_MUST_FILE_KEY = "decisions.scope.must_file_1118";
export const TAX_YEAR = 2025;

const isText = (value: unknown) => typeof value === "string" && value.trim() !== "";
const isAmount = (value: unknown) => typeof value === "number" && Number.isFinite(value);
const isDate = (value: unknown) => typeof value === "string" && yearOf(value) !== undefined;

/* A row that cannot fill its columns: Cade records the fact again. */
function rowIncomplete(row: Form1118RedeterminationRow): boolean {
  const texts = [row.payorName, row.payorId, row.country, row.foreignTaxYearEnd];
  const amounts = [
    row.payorIncomeSubjectToTax,
    row.amountInLocalCurrency,
    row.taxReportedOnOriginalReturn,
  ];
  const functional =
    isAmount(row.amountInFunctionalCurrency) || row.payorFunctionalCurrency !== undefined;
  return (
    !isClassified(row) ||
    !texts.every(isText) ||
    !amounts.every(isAmount) ||
    rateOf(row.originalExchangeRate ?? "") === undefined ||
    !isDate(row.relationBackYearEnd) ||
    (!isDate(row.date) && !figuresTwoYearDate(row)) ||
    !functional
  );
}

const earlierReturnIncomplete = (entry: Form1118EarlierReturn) =>
  !isDate(entry.relationBackYearEnd) ||
  ![entry.directTaxes, entry.creditClaimed, entry.usTaxLiability].every(isAmount);

const contestIncomplete = (contest: Form1118ContestedTax) =>
  ![contest.payorName, contest.referenceId, contest.country].every(isText) ||
  !isAmount(contest.provisionalCredit) ||
  typeof contest.resolved !== "boolean" ||
  (contest.resolved && !isDate(contest.dateResolved));

/* Line b (901j) or line c (an RBT code) names a country (irs-1118-schl-inst-2025::sec::specific-instructions::b01). */
const namesCountry = (code: string) => code === "901j" || code.startsWith("RBT");

const isShaped = (value: Form1118ScheduleLValue) =>
  Array.isArray(value.redeterminations) && Array.isArray(value.earlierReturns);

function factIncomplete(value: Form1118ScheduleLValue): boolean {
  const codes: readonly string[] = FORM_1118_CATEGORY_CODES;
  const years = yearsOf(value.redeterminations).map(yearOf);
  const onFile = new Set(value.earlierReturns.map((entry) => yearOf(entry.relationBackYearEnd)));
  const contests = (value.contests ?? []).filter((contest) => reportsContest(contest, TAX_YEAR));
  return (
    !codes.includes(value.code) ||
    (namesCountry(value.code) && !isText(value.country)) ||
    value.redeterminations.some(rowIncomplete) ||
    value.earlierReturns.some(earlierReturnIncomplete) ||
    years.some((year) => !onFile.has(year)) ||
    contests.some(contestIncomplete)
  );
}

const filerIncomplete = (filer: Form1118FilerValue | undefined) =>
  filer === undefined ||
  !isText(filer.name) ||
  !isText(filer.identifyingNumber) ||
  (filer.method !== "paid" && filer.method !== "accrued");

function headerOf(value: Form1118ScheduleLValue, filer: Form1118FilerValue | undefined): Header {
  return {
    name: filer?.name?.trim() ?? "",
    identifyingNumber: filer?.identifyingNumber?.trim() ?? "",
    fiscalYear: filer?.fiscalYear,
    code: value.code,
    country: namesCountry(value.code) ? value.country : undefined,
    poolingYearElection: value.poolingYearElection === true,
  };
}

/* Something to report: a redetermination, or a contest Part V reports this year. */
const hasReport = (value: Form1118ScheduleLValue | undefined) =>
  value !== undefined &&
  isShaped(value) &&
  (value.redeterminations.length > 0 ||
    (value.contests ?? []).some((contest) => reportsContest(contest, TAX_YEAR)));

/*
 * Who files: "Any taxpayer that has a foreign tax redetermination under
 * section 905(c) must complete this schedule and attach it to the income tax
 * return for the tax year in which the foreign tax redetermination occurs ...
 * irrespective of whether the foreign tax redetermination changed the
 * taxpayer's U.S. tax liability" (irs-1118-schl-inst-2025::sec::who-must-file::b01);
 * and each year after a provisional credit election through the year the
 * contest is resolved (irs-1118-inst-2025::sec::election-to-claim-a-provisional-credit-for::b01).
 * "Attach to Form 1118" (the face): the schedule files when Form 1118 files
 * (its decision) and the schedule's fact has something to report, or by its
 * own explicit decision, which still wins.
 */
export function resolve1118ScheduleLInfo(inputs: ResolverInputs): Form1118ScheduleLFilingInfo {
  const value = getForm1118ScheduleLFact(inputs.facts);
  const form1118Files = inputs.decisionByKey.get(FORM_1118_MUST_FILE_KEY) === true;
  const mustFile = resolveMustFile(inputs.decisionByKey, {
    explicitKey: MUST_FILE_KEY,
    fallbacks: [
      {
        rule: "fallback: Form 1118 files and the Schedule L fact reports a redetermination or a contested tax",
        value: form1118Files && hasReport(value),
        triggeredByFactKeys: [FORM_1118_SCHEDULE_L_KEY],
        triggeredByDecisionKeys: [FORM_1118_MUST_FILE_KEY],
      },
    ],
  });
  const filed = { mustFile: { [FORM_ID]: mustFile } };
  if (mustFile.value !== true) return { ...filed, missingInputs: { [FORM_ID]: [] } };
  const filer = getForm1118FilerFact(inputs.facts);
  const shaped = value !== undefined && isShaped(value);
  const missing = [
    ...(!shaped || factIncomplete(value) ? [FORM_1118_SCHEDULE_L_KEY] : []),
    ...(filerIncomplete(filer) ? [FORM_1118_FILER_KEY] : []),
  ];
  const missingInputs = { [FORM_ID]: missing };
  if (!shaped) return { ...filed, missingInputs };
  const form1118ScheduleL = scheduleLPlan(value, {
    header: headerOf(value, filer),
    accrued: filer?.method === "accrued",
    taxYear: TAX_YEAR,
  });
  return { ...filed, missingInputs, form1118ScheduleL };
}
