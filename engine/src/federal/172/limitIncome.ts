/*
 * IRC 172(a)(2)(B)(ii)(I): "taxable income computed without regard to the
 * deductions under this section and sections 199A and 250". On the return
 * without carryovers, take off the elected deduction and Schedule 1-A.
 * Skip line 13a (QBI), which is included in line 15. Section 250 is not modeled.
 */
import { unsupported, type EvaluatedForm } from "../../types.js";
import type { Amount } from "./lines.js";

/*
 * Carry the reason across the two passes, where ordinary read tracking
 * cannot see it. A blank 13b counts as zero only without Schedule 1-A.
 */
function amount(form: EvaluatedForm | undefined, line: string): Amount {
  const field = form?.fields.find((each) => each.fieldId === `form-1040.line.${line}`);
  const result = field?.result;
  if (result?.ok && typeof result.value === "number") return result.value;
  const reason =
    result && !result.ok
      ? (result.behindGap?.reason ?? (result.unsupported ? result.reason : undefined))
      : undefined;
  return unsupported(
    `The 80% limit needs Form 1040 line ${line} without the NOL. ${reason ?? "The amount is missing."}`,
  );
}

export function taxableIncomeBeforeNol(forms: ReadonlyMap<string, EvaluatedForm>): Amount {
  const form = forms.get("form-1040");
  const agi = amount(form, "11b");
  if (typeof agi !== "number") return agi;
  const deduction = amount(form, "12e");
  if (typeof deduction !== "number") return deduction;
  const schedule = forms.get("schedule-1-a")?.mustFile;
  const additional = schedule?.ok && !schedule.value ? 0 : amount(form, "13b");
  return typeof additional === "number" ? agi - deduction - additional : additional;
}
