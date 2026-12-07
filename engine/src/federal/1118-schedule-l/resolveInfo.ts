import { isoDayOf } from "../../currency/rates.js";
import {
  FORM_1118_CATEGORY_CODES,
  FORM_1118_FILER_KEY,
  FORM_1118_SCHEDULE_L_KEY,
  getForm1118FilerFact,
  getForm1118ScheduleLFacts,
  type Form1118AffectedTaxYear,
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

const affectedYearIncomplete = (entry: Form1118AffectedTaxYear) =>
  !isDate(entry.yearEnd) || !isAmount(entry.usTaxLiability);

const contestIncomplete = (contest: Form1118ContestedTax) =>
  ![contest.payorName, contest.referenceId, contest.country].every(isText) ||
  !isAmount(contest.provisionalCredit) ||
  typeof contest.resolved !== "boolean" ||
  (contest.resolved && !isDate(contest.dateResolved));

/* Line b (901j) or line c (an RBT code) names a country (irs-1118-schl-inst-2025::sec::specific-instructions::b01). */
const namesCountry = (code: string) => code === "901j" || code.startsWith("RBT");

const categoryIdentity = (value: Form1118ScheduleLValue) =>
  namesCountry(value.code) ? `${value.code} (${(value.country ?? "").trim()})` : value.code;

const isShaped = (value: Form1118ScheduleLValue) =>
  value !== null &&
  typeof value === "object" &&
  Array.isArray(value.redeterminations) &&
  Array.isArray(value.earlierReturns);

function factIncomplete(
  value: Form1118ScheduleLValue,
  fiscalYear: Form1118FilerValue["fiscalYear"],
): boolean {
  const codes: readonly string[] = FORM_1118_CATEGORY_CODES;
  const days = yearsOf(value.redeterminations).map(isoDayOf);
  const onFile = new Set(value.earlierReturns.map((entry) => isoDayOf(entry.relationBackYearEnd)));
  const contests = (value.contests ?? []).filter((contest) =>
    reportsContest(contest, TAX_YEAR, fiscalYear),
  );
  return (
    !codes.includes(value.code) ||
    (namesCountry(value.code) && !isText(value.country)) ||
    value.redeterminations.some(rowIncomplete) ||
    value.earlierReturns.some(earlierReturnIncomplete) ||
    (value.otherAffectedYears ?? []).some(affectedYearIncomplete) ||
    days.some((day) => day === undefined || !onFile.has(day)) ||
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
const hasReport = (
  value: Form1118ScheduleLValue | undefined,
  fiscalYear: Form1118FilerValue["fiscalYear"],
) =>
  value !== undefined &&
  isShaped(value) &&
  (value.redeterminations.length > 0 ||
    (value.contests ?? []).some((contest) => reportsContest(contest, TAX_YEAR, fiscalYear)));

const multiCategoryGap = (categories: readonly string[]) =>
  `Schedule L (Form 1118) has reportable items in multiple separate categories (${categories.join(", ")}). A separate Schedule L is required for each category plus a TOTAL Schedule L carrying Part IV (irs-1118-schl-inst-2025::sec::computer-generated-schedule-l::b01), which the engine does not print (single-copy limit per DECISION 1118-schedule-l-1).`;

/*
 * Who files: "Any taxpayer that has a foreign tax redetermination under
 * section 905(c) must complete this schedule and attach it to the income tax
 * return for the tax year in which the foreign tax redetermination occurs ...
 * irrespective of whether the foreign tax redetermination changed the
 * taxpayer's U.S. tax liability" (irs-1118-schl-inst-2025::sec::who-must-file::b01);
 * and each year after a provisional credit election through the year the
 * contest is resolved (irs-1118-inst-2025::sec::election-to-claim-a-provisional-credit-for::b01;
 * 26 CFR sections 1.905-4(b)(1)(v), 1.905-1(d)(4)(iv)). Schedule L files
 * whenever any Schedule L fact reports a redetermination or reportable contest
 * — even when Form 1118 is not filed in 2025 — or by its own explicit decision,
 * which still wins.
 */
export function resolve1118ScheduleLInfo(inputs: ResolverInputs): Form1118ScheduleLFilingInfo {
  const filer = getForm1118FilerFact(inputs.facts);
  const allFacts = getForm1118ScheduleLFacts(inputs.facts);
  const reportable = allFacts.filter((fact) => hasReport(fact.value, filer?.fiscalYear));
  const mustFile = resolveMustFile(inputs.decisionByKey, {
    explicitKey: MUST_FILE_KEY,
    fallbacks: [
      {
        rule: "fallback: a Schedule L fact reports a foreign tax redetermination or a contested tax",
        value: reportable.length > 0,
        triggeredByFactKeys: reportable.map((fact) => fact.key),
      },
    ],
  });
  const filed = { mustFile: { [FORM_ID]: mustFile } };
  if (mustFile.value !== true) return { ...filed, missingInputs: { [FORM_ID]: [] } };
  const active = reportable.length > 0 ? reportable : allFacts;
  const distinctCategories = [
    ...new Set(
      active.filter((fact) => isShaped(fact.value)).map((fact) => categoryIdentity(fact.value)),
    ),
  ];
  if (distinctCategories.length > 1 || reportable.length > 1) {
    const missingInputs = { [FORM_ID]: filerIncomplete(filer) ? [FORM_1118_FILER_KEY] : [] };
    const labels =
      distinctCategories.length > 1
        ? distinctCategories
        : reportable.map((fact) => `${categoryIdentity(fact.value)} (${fact.key})`);
    return {
      ...filed,
      missingInputs,
      form1118ScheduleL: {
        header: {
          name: filer?.name?.trim() ?? "",
          identifyingNumber: filer?.identifyingNumber?.trim() ?? "",
          fiscalYear: filer?.fiscalYear,
          code: "",
          country: undefined,
          poolingYearElection: false,
        },
        gap: multiCategoryGap(labels),
        partI: [],
        partII: [],
        changes: [],
        partIV: [],
        partV: [],
      },
    };
  }
  const selected = active[0];
  const value = selected?.value;
  const key = selected?.key ?? FORM_1118_SCHEDULE_L_KEY;
  const shaped = value !== undefined && isShaped(value);
  const missing = [
    ...(!shaped || factIncomplete(value, filer?.fiscalYear) ? [key] : []),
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
