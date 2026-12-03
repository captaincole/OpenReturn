/*
 * The worksheet's inputs from this filing: column A from its own computed
 * Form 1040 and Schedule 1 lines (never stated twice), and the stated answers
 * from the filing info (resolveInfo.ts).
 */

import type { FormAccessor } from "../../../defineForm.js";
import type { RdpPartnerExclusions } from "../../../facts/index.js";
import { files2555 } from "../../../federal/2555/results.js";
import type { Form4563FilingInfo } from "../../../federal/4563/filingInfo.js";
import type { Form982FilingInfo } from "../../../federal/982/filingInfo.js";
import { files4563, form4563Line15Total } from "../../../federal/4563/results.js";
import { BOX_2_CHECKED } from "../../../federal/schedule-1/studentLoanInterest.js";
import { numberOrBlank, sum } from "../../../money.js";
import type { ScheduleRdpFilingInfo } from "./filingInfo.js";
import type { WorksheetInput } from "./lines.js";
import { AMOUNT_ROWS, SECTION_A_BOXES } from "./rows.js";

/*
 * Pub. 915 Worksheet 1 adds back the foreign earned income and housing
 * exclusions; the engine figures its other add-backs (lines.ts,
 * socialSecurityLine) but not these, as Form 1040 line 6b does not.
 */
const SOCIAL_SECURITY_WITH_EXCLUSIONS =
  "Social security benefits with a foreign earned income or housing exclusion on the couple's return: the taxable benefits are figured with Pub. 915 Worksheet 1, which adds the Form 2555 exclusions back; the engine does not figure it with them.";

/* The line 21 instructions send a filer of Form 2555 to Pub. 970 (federal/schedule-1/studentLoanInterest.ts). */
const STUDENT_LOAN_WITH_EXCLUSIONS =
  "Student loan interest with a foreign earned income or housing exclusion on the couple's return: the deduction's modified AGI adds the Form 2555 exclusions back (Pub. 970), which the engine does not figure for the couple.";

const STUDENT_LOAN_DEPENDENT =
  "This filing is claimed as a dependent, so its own line 21 is blank; the couple's student loan interest deduction for a dependent is not figured.";

/* A Form 2555 exclusion on either partner's return: this filing's Form 2555, or the partner's line 8d or 24j. */
export function hasExclusion(info: ScheduleRdpFilingInfo): boolean {
  const partner = info.scheduleRdp?.partner?.lines;
  return files2555(info) || sum(partner?.b8d) !== 0 || sum(partner?.c24j) !== 0;
}

const files = (info: ScheduleRdpFilingInfo, formId: string): boolean =>
  info.mustFile?.[formId]?.value === true;

/*
 * This filing's exclusions that the couple's line 6b and line 21 add back
 * (lines.ts): Form 8815 line 14, Form 8839 line 30 and Form 4563 line 15, 0
 * without the form. Undefined while a form that files waits.
 */
function ownExclusions(
  form: FormAccessor<unknown>,
  info: ScheduleRdpFilingInfo,
): RdpPartnerExclusions | undefined {
  const savingsBondInterest = files(info, "form-8815")
    ? numberOrBlank(form["form-8815.0.line.14_excludable_bond_interest"])
    : 0;
  const adoptionBenefits =
    files(info, "form-8839") && info.adoptionPartIII === "applies"
      ? numberOrBlank(form["form-8839.1.line.30_total_excluded_benefits"])
      : 0;
  // The merged filing info holds Form 4563's slots too.
  const americanSamoa = files4563(info) ? form4563Line15Total(info as Form4563FilingInfo) : 0;
  if (
    savingsBondInterest === undefined ||
    adoptionBenefits === undefined ||
    americanSamoa === undefined
  ) {
    return undefined;
  }
  return { savingsBondInterest, adoptionBenefits, americanSamoa };
}

function studentLoanGap(info: ScheduleRdpFilingInfo): string | undefined {
  if (info.studentLoanBox2Checked) return BOX_2_CHECKED;
  if (info.studentLoanClaimedAsDependent === true) return STUDENT_LOAN_DEPENDENT;
  return hasExclusion(info) ? STUDENT_LOAN_WITH_EXCLUSIONS : undefined;
}

/*
 * This filing's gain or loss before the limit: Schedule D line 16 when
 * Schedule D files (blank while it waits, so the worksheet waits too, law
 * audit schedule-rdp-F3); without Schedule D, line 7a, which has no limit.
 */
function ownNetCapital(
  form: FormAccessor<unknown>,
  info: ScheduleRdpFilingInfo,
  line7a: number | undefined,
): number | undefined {
  if (info.mustFile?.["schedule-d"]?.value === true) {
    return numberOrBlank(form["schedule-d.1.line.16_combined_gain_loss"]);
  }
  return sum(line7a);
}

/* The inputs, or undefined while the worksheet does not file or the California status is not known. */
export function worksheetInput(
  form: FormAccessor<unknown>,
  info: ScheduleRdpFilingInfo,
): WorksheetInput | undefined {
  const scope = info.scheduleRdp;
  if (!scope || !info.californiaFilingStatus) return undefined;
  const own: Record<string, number | undefined> = {};
  for (const row of [...AMOUNT_ROWS, ...SECTION_A_BOXES]) {
    own[row.line] = numberOrBlank(form[row.source]);
  }
  return {
    mode: scope.mode,
    californiaStatus: info.californiaFilingStatus,
    own,
    ownTotalIncome: numberOrBlank(form["form-1040.line.9"]),
    ownAgi: numberOrBlank(form["form-1040.line.11b"]),
    ownNetCapital: ownNetCapital(form, info, own["7a"]),
    ownStudentLoanInterest: info.studentLoanInterestPaid,
    ownExclusions: ownExclusions(form, info),
    ownPrincipalResidenceExcluded: (info as Form982FilingInfo).principalResidenceExclusion,
    partner: scope.partner,
    stated: scope.stated,
    required: scope.required,
    partnerAsks: scope.partnerAsks,
    socialSecurityGap: hasExclusion(info) ? SOCIAL_SECURITY_WITH_EXCLUSIONS : undefined,
    studentLoanGap: studentLoanGap(info),
    communityIncome: scope.communityIncome,
  };
}
