/*
 * Each part's tax for one Form 5329, and Schedule 2 line 8: "Include the
 * combined tax on Schedule 2 (Form 1040), line 8" (irs-5329-inst-2025::sec::specific-instructions::b01),
 * the tax of every part of every person's form. Part IV needs the modified AGI
 * of Pub. 590-A Worksheet 2-1, which starts from Form 1040 line 11a, so these
 * read the return's fields.
 */

import {
  isUnsupported,
  type LineAmount,
  type PartAmount,
  sumWhenAllKnown,
} from "../../lineAmount.js";
import { numberOrBlank, sum } from "../../money.js";
import { unsupported, type Unsupported } from "../../types.js";
import type { Form2555FilingInfo } from "../2555/filingInfo.js";
import { excludedAmounts, form2555Hold } from "../2555/results.js";
import { excessPartLines, type ExcessPartLines } from "./excessParts.js";
import type { Form5329Filer, Form5329FilingInfo, PartRead, RothPartInputs } from "./filingInfo.js";
import { rothContributionLimit, rothModifiedAgi } from "./iraLimits.js";
import { earlyDistributionTax } from "./lines.js";

export type ReturnFields = { readonly [fieldId: string]: unknown };

/* Worksheet 2-1 lines 4–9: Schedule 1 lines 20 and 21, Form 8815 line 14, Form 8839 line 30 (Form 2555 lines 45 and 50 come from excludedAmounts across every copy). */
const ADD_BACK_FIELDS = [
  "schedule-1.1.line.20",
  "schedule-1.1.line.21",
  "form-8815.0.line.14_excludable_bond_interest",
  "form-8839.1.line.30_total_excluded_benefits",
];

/* Worksheet 2-1 line 10; unsupported with a Form 2555 gap, undefined while AGI or Form 2555 waits. */
export function rothMagiOf(
  form: ReturnFields,
  conversionIncome: number,
  info: Form2555FilingInfo = {},
): LineAmount {
  const agi = numberOrBlank(form["form-1040.line.11a"]);
  const hold = form2555Hold(form, info);
  if (typeof hold === "object") return hold;
  if (hold === "waiting" || agi === undefined) return undefined;
  const form2555 = excludedAmounts(form, info);
  if (typeof form2555 === "object") return form2555;
  return rothModifiedAgi({
    agi,
    conversionIncome,
    addBacks: [...ADD_BACK_FIELDS.map((id) => sum(form[id])), sum(form2555)],
  });
}

/* Part IV's lines 18–25 once the modified AGI is known. */
export function rothPartLines(inputs: RothPartInputs, magi: number): ExcessPartLines {
  const limit = rothContributionLimit({
    magi,
    phaseOut: inputs.phaseOut,
    baseLimit: inputs.baseLimit,
    otherIraContributions: inputs.traditionalContributions,
  });
  return excessPartLines({
    priorExcess: inputs.priorExcess,
    shortfall: limit - inputs.contributions,
    distributions: inputs.distributions,
    excess2025: inputs.contributions - limit,
    yearEndValue: inputs.yearEndValue,
  });
}

/* Part IV's lines; unsupported with a Form 2555 gap, undefined while the modified AGI waits. */
export function rothLinesOf(
  inputs: RothPartInputs,
  form: ReturnFields,
  info: Form2555FilingInfo = {},
): ExcessPartLines | Unsupported | undefined {
  const magi = rothMagiOf(form, inputs.conversionIncome, info);
  if (typeof magi !== "number") return magi;
  return rothPartLines(inputs, magi);
}

/* One part's tax: 0 when blank, the gap, blank while it waits. */
function partTax<T>(read: PartRead<T>, taxOf: (lines: T) => LineAmount): LineAmount {
  if (read.kind === "blank") return 0;
  if (read.kind === "gap") return unsupported(read.reason);
  if (read.kind === "waits") return undefined;
  return taxOf(read.lines);
}

const excessTaxOf = (lines: { tax: number | undefined }) => lines.tax;

const PARTS_III_TO_IX = [
  "partIII",
  "partIV",
  "partV",
  "partVI",
  "partVII",
  "partVIII",
  "partIX",
] as const;

/*
 * Lines 17, 25, 33, 41, 49, 51 and 55 of one form (Parts III–IX: excess
 * contributions and excess accumulation, excluding Parts I and II).
 */
export function partsIIIThroughIXTax(
  filer: Form5329Filer,
  form: ReturnFields,
  info: Form2555FilingInfo = {},
): LineAmount {
  const parts = filer.accounts;
  const line17 = partTax(parts.partIII, excessTaxOf);
  const line25 = partTax(parts.partIV, (inputs) => {
    const lines = rothLinesOf(inputs, form, info);
    return lines === undefined || isUnsupported(lines) ? lines : lines.tax;
  });
  const line33 = partTax(parts.partV, excessTaxOf);
  const line41 = partTax(parts.partVI, excessTaxOf);
  const line49 = partTax(parts.partVII, excessTaxOf);
  const line51 = partTax(parts.partVIII, excessTaxOf);
  const line55 = partTax(parts.partIX, (lines) => lines.line55);
  return sumWhenAllKnown(line17, line25, line33, line41, line49, line51, line55);
}

/*
 * Form 5329 Parts III–IX taxes across every person's Form 5329 (excluding
 * Parts I and II). Returns "none" when no filer has a Part III–IX entry,
 * undefined while any part waits, the first gap when a part is unsupported,
 * or the combined tax.
 */
export function form5329PartsIIIThroughIXTax(
  form: ReturnFields,
  info: Form5329FilingInfo,
): PartAmount {
  const filers = (info.form5329Filers ?? []).filter((filer) =>
    PARTS_III_TO_IX.some((part) => filer.accounts[part].kind !== "blank"),
  );
  if (filers.length === 0) return "none";
  return sumWhenAllKnown(...filers.map((filer) => partsIIIThroughIXTax(filer, form, info)));
}

/* Lines 8, 17, 25, 33, 41, 49, 51 and 55 of one form, added. */
export function otherPartsTax(
  filer: Form5329Filer,
  form: ReturnFields,
  info: Form2555FilingInfo = {},
): LineAmount {
  const line8 = partTax(filer.accounts.partII, () => undefined);
  return sumWhenAllKnown(line8, partsIIIThroughIXTax(filer, form, info));
}

/*
 * Schedule 2 line 8: Form 5329 line 4 of each person (or, with no Form 5329,
 * 10% of a code 1 distribution, irs-1040-inst-2025::sec::line-8::b01–b02),
 * plus the other parts of each person's form. Blank with nothing to add.
 */
export function schedule2Line8(form: ReturnFields, info: Form5329FilingInfo): LineAmount {
  const people = info.earlyDistributionPeople ?? [];
  const gap = people.find((person) => person.gap !== undefined)?.gap;
  if (gap !== undefined) return unsupported(gap);
  const filers = (info.form5329Filers ?? []).filter((filer) =>
    Object.values(filer.accounts).some((read) => read.kind !== "blank"),
  );
  if (people.length === 0 && filers.length === 0) return undefined;
  const partI = people.length === 0 ? 0 : earlyDistributionTax(people);
  return sumWhenAllKnown(partI, ...filers.map((filer) => otherPartsTax(filer, form, info)));
}

/*
 * Lines 17, 25, 33, 41, 49, 51 and 55: the taxes that are not on a
 * distribution. Form 2210 line 2 takes "Line 8 (additional tax on
 * distributions only)" (irs-2210-inst-2025::sec::line-2::b01), so it takes
 * these off Schedule 2 line 8.
 */
export const NOT_DISTRIBUTION_TAX_FIELDS = [
  "form-5329.0.line.17_additional_tax_traditional_ira",
  "form-5329.0.line.25_additional_tax_roth_ira",
  "form-5329.1.line.33_coverdell_additional_tax",
  "form-5329.1.line.41_archer_msa_additional_tax",
  "form-5329.1.line.49_hsa_additional_tax",
  "form-5329.1.line.51_able_additional_tax",
  "form-5329.2.line.55_excess_accumulation_additional_tax",
] as const;
