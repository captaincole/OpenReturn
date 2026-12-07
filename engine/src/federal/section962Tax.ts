/*
 * The tax of a section 962 election, Form 1040 line 16 box 3 "962": "Tax
 * with respect to a section 962 election (election made by a domestic
 * shareholder of a controlled foreign corporation to be taxed at corporate
 * rates) reduced by the amount of any foreign tax credits claimed on Form 1118
 * ... Check box 3 and enter the amount and “962” in the space next to that
 * box" (irs-1040-inst-2025::sec::line-16::b01).
 *
 * The tax on the inclusions is "the tax which would be imposed under section
 * 11 if such amounts were received by a domestic corporation"
 * (usc-26-2025::sec::s962::a), 21 percent of taxable income
 * (usc-26-2025::sec::s11::b). With one rate, the bracket proration of section
 * 962(c) changes nothing. The taxable income is the inclusions and their
 * section 78 amounts, less the GILTI part of the section 250 deduction "but no
 * other deductions" (cfr-26-2025::sec::s1.962-1::b-1-i-A, ::b-1-i-B); the
 * section 965(c) deduction of (B)(1) belongs to a 2017 or 2018 inclusion, so a
 * 2025 return has none. The credit is the one "deemed paid ... with respect to
 * such amounts", against "the United States tax on the amounts"
 * (::b-2-i). The regulation's example: $5,000,000 of inclusions, $1,000,000
 * of section 78 amounts, a $1,800,000 deduction, $882,000 of tax, $778,000 of
 * credit and $104,000 left (::c-2-vii, ::c-2-xi).
 *
 * The inclusions leave Schedule 1 lines 8n and 8o ("do not report that income
 * on line 8n or 8o", irs-1040-inst-2025::sec::line-8o::b01), and the section
 * 250 deduction is not on line 12e (::itemized-deductions::b01), so the tax on
 * line 15 is the tax on the other income, figured as before.
 */

import type { BaseFilingInfo } from "../baseFilingInfo.js";
import { isUnsupported, type LineAmount } from "../lineAmount.js";
import { atLeast, numberOrBlank, roundDollars, sum } from "../money.js";
import { unsupported, type Unsupported } from "../types.js";
import type { Form1118FilingInfo } from "./1118/filingInfo.js";
import type { Form5471FilingInfo } from "./5471/filingInfo.js";
import { form5471Section951aInclusion } from "./5471/receivers.js";
import type { Form8992FilingInfo } from "./8992/filingInfo.js";
import { form8992Gilti } from "./8992/receivers.js";
import type { Form8993FilingInfo } from "./8993/filingInfo.js";
import { hasSection962Election } from "./section962.js";

export type Section962Info = BaseFilingInfo &
  Pick<Form5471FilingInfo, "form5471" | "form5471BoycottSubpartFGap"> &
  Pick<Form8992FilingInfo, "form8992Figures" | "form8992Gap"> &
  Pick<Form1118FilingInfo, "form1118"> &
  Pick<Form8993FilingInfo, "form8993">;

/* "21 percent of taxable income" (usc-26-2025::sec::s11::b). */
export const CORPORATE_TAX_RATE = 0.21;

/* The section 78 gross-up of each copy: "Form 1118, Schedule A, column 3(b)" (irs-1118-inst-2025::sec::part-ii-foreign-income-tax-deemed-paid::b02). */
const GROSS_UP_TOTAL = "0.sched_a.total_col_3b";
/* Part III line 10, "Total foreign tax credit" (irs-1118-face-2025, Schedule B Part III). */
const TOTAL_CREDIT = "2.sched_b_part3.10_total_foreign_tax_credit";

/* The figures the line 16 statement shows ("Attach a statement showing how you figured the tax", ::line-16::b01). */
export interface Section962Figures {
  /* Form 5471 Schedule I lines 1 through 4: the section 951(a) inclusion. */
  section951a: number;
  /* Form 8992 Part II line 5: the GILTI inclusion. */
  gilti: number;
  /* Form 1118 Schedule A column 3(b), every copy: the section 78 amounts. */
  section78: number;
  /* The inclusions and section 78 amounts (decision 1040-2). */
  grossIncome: number;
  /* Form 8993 line 29; 0 when the form does not file. */
  section250Deduction: number;
  taxableIncome: number;
  taxBeforeCredit: number;
  /* Form 1118 Part III line 10, not more than the tax (decision 1040-3). */
  credit: number;
  /* The amount on line 16. */
  tax: number;
}

/* An amount, a gap, or "waits" while its form waits for an answer. */
type Part = number | Unsupported | "waits";

const files = (info: Section962Info, formId: string) => info.mustFile?.[formId]?.value === true;

/* What Form 1118 gives: the gross-up and the credit; 0 without the form. */
function form1118Parts(info: Section962Info): { section78: Part; credit: Part } {
  if (!files(info, "form-1118")) return { section78: 0, credit: 0 };
  const figures = info.form1118;
  if (figures === undefined) return { section78: "waits", credit: "waits" };
  if (figures.summaryGap !== undefined) {
    const gap = unsupported(figures.summaryGap);
    return { section78: gap, credit: gap };
  }
  const grossUps = figures.copies.map((copy) => numberOrBlank(copy.cells[GROSS_UP_TOTAL]));
  return {
    section78: sum(...grossUps),
    credit: sum(numberOrBlank(figures.summaryCells[TOTAL_CREDIT])),
  };
}

/* What Form 8993 gives: line 29, the deduction, and line 24, the stated income before it; 0 without the form. */
function form8993Parts(info: Section962Info): { deduction: Part; line24: Part } {
  if (!files(info, "form-8993")) return { deduction: 0, line24: 0 };
  const form = info.form8993;
  if (form === undefined) return { deduction: "waits", line24: "waits" };
  const upstreams = [form.giltiUpstream, form.section78Upstream];
  const gap = upstreams.find(isUnsupported);
  const deduction: Part =
    gap !== undefined ? gap : upstreams.includes("waits") ? "waits" : form.partIII.line29;
  return { deduction, line24: form.partIII.line24 };
}

/* The parts as amounts; else the first gap among them, or "waits" when one waits. */
function settled<K extends string>(
  parts: Record<K, Part>,
): Record<K, number> | Unsupported | "waits" {
  const values: Part[] = Object.values(parts);
  const gap = values.find(isUnsupported);
  if (gap !== undefined) return gap;
  return values.includes("waits") ? "waits" : (parts as Record<K, number>);
}

/*
 * DECISION (2026-12-03, by the author, 1040-2): the income taxed at the
 * corporate rate before the section 250 deduction is the Form 5471 section
 * 951(a) inclusion, the Form 8992 GILTI and the Form 1118 section 78 amounts
 * whenever Form 5471 or Form 8992 reports an inclusion; Form 8993 line 24 only
 * when neither does. The Form 1040 instructions take the inclusions from those
 * forms ("Enter on line 8n the sum of any amounts reported on lines 1a through
 * 1h and line 2 of your Forms 5471, Schedule(s) I", irs-1040-inst-2025::sec::line-8n::b01;
 * "from your Forms 8992 the sum of any amounts reported on Part II, line 5",
 * ::line-8o::b01). The Form 8993 line 24 instruction asks for the same amount,
 * stated: "Enter the taxable income of the domestic corporation (determined
 * without regard to section 250)" (irs-8993-inst-2025::sec::line-24::b01),
 * which for an elector is the inclusions and their section 78 amounts
 * (cfr-26-2025::sec::s1.962-1::b-1-i-A). The engine keeps one source for an
 * amount the forms compute, and reads the stated answer only when no form
 * holds the inclusions, as Form 1118 reads its stated lines only when their
 * schedule does not file.
 */
type Amounts = Record<"section951a" | "gilti" | "section78" | "line24", number>;

function grossIncomeOf(info: Section962Info, parts: Amounts): number {
  const fromInclusionForms = parts.section951a !== 0 || parts.gilti !== 0;
  return fromInclusionForms || !files(info, "form-8993")
    ? sum(parts.section951a, parts.gilti, parts.section78)
    : parts.line24;
}

/*
 * DECISION (2026-12-03, by the author, 1040-3): the credit is Form 1118 Part
 * III line 10, not more than the tax figured here. Form 1040: the tax is
 * "reduced by the amount of any foreign tax credits claimed on Form 1118"
 * (irs-1040-inst-2025::sec::line-16::b01). The regulation allows the credit only
 * "against the United States tax on the amounts" (cfr-26-2025::sec::s1.962-1::b-2-i),
 * and Form 1118 limits it by its line 10, "your U.S. tax liability computed with
 * respect to amounts subject to section 962" (irs-pub-514-2025::sec::limit-on-the-credit::b02),
 * which the engine takes as a stated answer. When the stated line 10 is more
 * than the tax figured here, the engine takes the tax: the credit never makes
 * the part below 0.
 */
const creditAllowed = (claimed: number, tax: number) => Math.min(atLeast(0, claimed), tax);

/* Every figure of the election; undefined without it. */
export function section962Figures(
  info: Section962Info,
): Section962Figures | Unsupported | "waits" | undefined {
  if (!hasSection962Election(info)) return undefined;
  const parts = settled({
    section951a: form5471Section951aInclusion(info),
    gilti: form8992Gilti(info),
    ...form1118Parts(info),
    ...form8993Parts(info),
  });
  if (parts === "waits" || isUnsupported(parts)) return parts;
  const { section951a, gilti, section78, credit, deduction } = parts;
  const grossIncome = grossIncomeOf(info, parts);
  const taxableIncome = atLeast(0, grossIncome - deduction);
  const taxBeforeCredit = roundDollars(taxableIncome * CORPORATE_TAX_RATE);
  const allowed = creditAllowed(credit, taxBeforeCredit);
  return {
    ...{ section951a, gilti, section78, grossIncome, section250Deduction: deduction },
    ...{ taxableIncome, taxBeforeCredit, credit: allowed, tax: taxBeforeCredit - allowed },
  };
}

/* Form 1040 line 16's part: 0 without the election, blank while a form waits, a gap with a form's gap. */
export function section962Tax(info: Section962Info): LineAmount {
  const figures = section962Figures(info);
  if (figures === undefined) return 0;
  if (figures === "waits") return undefined;
  return isUnsupported(figures) ? figures : figures.tax;
}
