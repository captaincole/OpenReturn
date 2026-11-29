import {
  FORM_1118_CATEGORY_CODES,
  FORM_1118_FILER_KEY,
  getForm1118CategoryFacts,
  getForm1118FilerFact,
  getForm1118ScheduleHFact,
  type Form1118CategoryValue,
  type Form1118FilerValue,
} from "../../facts/index.js";
import { resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import { form1118Figures } from "./figures.js";
import type { Form1118FilingInfo } from "./filingInfo.js";

const MUST_FILE_KEY = "decisions.scope.must_file_1118";
/* With no category stated, the pending answer names the kind of fact (corporate_ftc.category.<slug>) Cade records. */
const ANY_CATEGORY_KEY = "corporate_ftc.category";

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

/*
 * Who files: "Any corporation that elects the benefits of the foreign tax
 * credit under section 901 must complete and attach Form 1118", and
 * "individuals must complete and attach a Form 1118 to their income tax
 * return if they make the election under section 962" (irs-1118-inst-2025::sec::who-must-file::b01,
 * ::b02). The engine prepares neither a corporation's return nor the tax of a
 * section 962 election, so the form files ONLY by the decision
 * decisions.scope.must_file_1118, never from facts: an individual's own
 * foreign taxes are Form 1116's. The answers are the filer's own facts
 * (facts/kinds/corporateForeignTaxCredit.ts): the filer, one fact for each
 * separate category (one copy, spec.ts) and Schedule H. The form sends
 * nothing to Form 1040 or Schedule 3 (QUESTIONS.md).
 */
export function resolve1118Info(inputs: ResolverInputs): Form1118FilingInfo {
  const mustFile = resolveMustFile(inputs.decisionByKey, {
    explicitKey: MUST_FILE_KEY,
    fallbacks: [
      {
        rule: "fallback: filed only by the decision (section 962 or a corporation's return)",
        value: false,
      },
    ],
  });
  const filed = { mustFile: { "form-1118": mustFile } };
  if (mustFile.value !== true) return { ...filed, missingInputs: { "form-1118": [] } };
  const filer = getForm1118FilerFact(inputs.facts);
  const categories = getForm1118CategoryFacts(inputs.facts);
  const waiting = [
    ...(isFilerComplete(filer) ? [] : [FORM_1118_FILER_KEY]),
    ...(categories.length === 0 ? [ANY_CATEGORY_KEY] : []),
    ...categories.filter((fact) => !isCategoryComplete(fact.value)).map((fact) => fact.key),
  ];
  const missingInputs = { "form-1118": waiting };
  if (waiting.length > 0 || !isFilerComplete(filer)) return { ...filed, missingInputs };
  const scheduleH = getForm1118ScheduleHFact(inputs.facts);
  return { ...filed, missingInputs, form1118: form1118Figures(filer, categories, scheduleH) };
}
