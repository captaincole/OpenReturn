/*
 * Whether the Form 1118 answers are complete. Pure functions on the facts,
 * in their own module: Form 1118's resolver reads its schedules, and the
 * schedules' resolvers read these checks, so neither resolver imports the
 * other's module.
 */

import {
  FORM_1118_CATEGORY_CODES,
  type Form1118CategoryValue,
  type Form1118FilerValue,
  type Form1118ScheduleJValue,
} from "../../facts/index.js";

const isText = (value: unknown) => typeof value === "string" && value.trim() !== "";
const isAmount = (value: unknown) => typeof value === "number" && Number.isFinite(value);

/*
 * Whether a corporate_ftc.schedule_j fact reports OFL/ODL/SLL balances,
 * additions, reductions, or a section 904(f)(3) disposition requiring Form
 * 1118 Schedule A + Schedule J even when no foreign tax credit is elected
 * (irs-1118-inst-2025::sec::who-must-file::b01).
 */
export function hasScheduleJActivity(answers: Form1118ScheduleJValue | undefined): boolean {
  if (answers === undefined || typeof answers !== "object") return false;
  if (answers.section904f3Disposition === true) return true;
  const hasRecharacterization = Object.values(answers.priorRecharacterizationBalances ?? {}).some(
    (row) => Object.values(row ?? {}).some((balance) => typeof balance === "number" && balance > 0),
  );
  if (hasRecharacterization) return true;
  const accounts = [
    ...Object.values(answers.overallForeignLossAccounts ?? {}),
    ...Object.values(answers.overallDomesticLossAccounts ?? {}),
  ];
  return accounts.some(
    (account) =>
      account !== undefined &&
      ((account.beginning ?? 0) > 0 ||
        (account.preRecaptureAdditions ?? 0) > 0 ||
        (account.otherAdditions ?? 0) > 0 ||
        (account.reductions ?? 0) > 0),
  );
}

/*
 * Whether Form 1118 is filed to elect a foreign tax credit (including a
 * section 962 election) vs. Schedule A + Schedule J only for OFL/ODL/SLL
 * tracking. Explicit filer.electsCredit wins; otherwise credit mode applies
 * only when Form 1118 was explicitly decided true.
 */
export function isCreditElection(
  filer: Form1118FilerValue | undefined,
  decidedForm1118 = true,
): boolean {
  return filer?.electsCredit ?? decidedForm1118;
}

export function isFilerComplete(
  filer: Form1118FilerValue | undefined,
  electsCredit = filer?.electsCredit !== false,
): filer is Form1118FilerValue {
  if (filer === undefined) return false;
  const base =
    isText(filer.name) && isText(filer.identifyingNumber) && isAmount(filer.taxableIncome);
  if (!electsCredit) return base;
  return (
    base && (filer.method === "paid" || filer.method === "accrued") && isAmount(filer.usIncomeTax)
  );
}

/* A 901j or RBT category names its country on line b or c (irs-1118-inst-2025::sec::code-category-of-income::b01). */
export function isCategoryComplete(category: Form1118CategoryValue): boolean {
  const codes: readonly string[] = FORM_1118_CATEGORY_CODES;
  if (!codes.includes(category.code) || !Array.isArray(category.rows)) return false;
  const needsCountry = category.code === "901j" || category.code.startsWith("RBT");
  return !needsCountry || isText(category.country);
}
