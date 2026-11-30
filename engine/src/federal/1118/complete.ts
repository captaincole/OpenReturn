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
} from "../../facts/index.js";

const isText = (value: unknown) => typeof value === "string" && value.trim() !== "";
const isAmount = (value: unknown) => typeof value === "number" && Number.isFinite(value);

export function isFilerComplete(
  filer: Form1118FilerValue | undefined,
): filer is Form1118FilerValue {
  return (
    filer !== undefined &&
    isText(filer.name) &&
    isText(filer.identifyingNumber) &&
    (filer.method === "paid" || filer.method === "accrued") &&
    isAmount(filer.taxableIncome) &&
    isAmount(filer.usIncomeTax)
  );
}

/* A 901j or RBT category names its country on line b or c (irs-1118-inst-2025::sec::code-category-of-income::b01). */
export function isCategoryComplete(category: Form1118CategoryValue): boolean {
  const codes: readonly string[] = FORM_1118_CATEGORY_CODES;
  if (!codes.includes(category.code) || !Array.isArray(category.rows)) return false;
  const needsCountry = category.code === "901j" || category.code.startsWith("RBT");
  return !needsCountry || isText(category.country);
}
