/*
 * Form 8615 from the child's return and the answers. Every read is by full
 * field id, so Form 1040 line 16 can call childTaxOnLine16 with its own accessor.
 */

import { unsupported, type Unsupported } from "../../types.js";
import type { FilingStatus } from "../../values.js";
import { computeQdcg } from "../../worksheets/qdcg.js";
import { qdcgInputsFromReturn, scheduleDWorksheetTax } from "../1040/qdcgInputs.js";
import { childReturn, type Accessor, type Child } from "./childReturn.js";
import type { Form8615Answers, Form8615FilingInfo } from "./filingInfo.js";
import {
  addParts,
  line1,
  line14Parts,
  line2,
  line5Parts,
  line6,
  lines12And13,
  type PreferentialParts,
} from "./lines.js";
import {
  hasSpecialGain,
  scheduleDTaxOnAmount,
  specialGainsOnLine5,
  type SpecialGains,
} from "./scheduleDTax.js";
import { taxOnAmount, type TaxOnAmount } from "./tax.js";

export type { Accessor };

export type Line = number | Unsupported;
export type TaxLine = TaxOnAmount | Unsupported;

export interface PartII {
  line6: Line;
  line7?: number;
  line8: Line;
  line9: TaxLine;
  line10: TaxLine;
  line11: Line;
  line12a?: number;
  line12b?: number;
  line13: Line;
}

export interface PartIII {
  line14: number;
  line15: TaxLine;
  line16: Line;
  line17: TaxLine;
  line18: Line;
}

export interface Form8615Lines {
  line1: number;
  line2: number;
  line3: number;
  /* Absent when line 3 is zero or less: "stop" (irs-8615-inst-2025::sec::line-3::b01). */
  line4?: number;
  line5?: number;
  /* Absent when line 5 is zero: "stop" (::line-5::b01). */
  partII?: PartII;
  partIII?: PartIII;
}

const CHILD_FORM_2555 =
  "The child files Form 2555: line 1 uses the Alternate Worksheet with the foreign exclusions and line 4 the Foreign Earned Income Tax Worksheet (::line-1::b01, ::line-4::b01), which the engine does not model.";
const CHILD_ELECTION =
  "The child's Form 4952 line 4g election puts the tax on the Schedule D Tax Worksheet (::using-the-qualified-dividends-and-capital-gain-tax-worksheet::b03, irs-1040sd-inst-2025::sec::schedule-d-tax-worksheet::b01), which the engine models only for Form 1040 line 16.";

const CHILD_SCHEDULE_J =
  "The child figures the tax with Schedule J (farm or fishing income averaging): line 15 uses Schedule J as a worksheet on line 14, and line 17 the child's actual Schedule J (::using-the-qualified-dividends-and-capital-gain-tax-worksheet-2::b04, ::b05, ::line-17::b01). The engine does not model a worksheet Schedule J, and its Schedule J line 4 is a gap when Form 8615 files.";

const firstGap = (...lines: unknown[]) =>
  lines.find(
    (line): line is Unsupported =>
      typeof line === "object" && line !== null && "unsupported" in line,
  );

/* The child's 28% rate gain and unrecaptured section 1250 gain in line 5, and in line 14. */
function gainsSplit(child: Child, onLine5: PreferentialParts) {
  const gains = child.specialGains;
  const inLine5 = specialGainsOnLine5(gains, child.parts.netCapitalGain, onLine5);
  const inLine14: SpecialGains = {
    rate28: gains.rate28 - inLine5.rate28,
    section1250: gains.section1250 - inLine5.section1250,
  };
  return { gains, inLine5, inLine14 };
}

/*
 * Line 9: the QDCG worksheet, or the Schedule D Tax Worksheet with the
 * child's special gain in line 5 on its line 11 and the parent's filing
 * status (::using-the-qualified-dividends-and-capital-gain-tax-worksheet::b03 to ::b07).
 */
function line9Tax(
  line8: number,
  parts: PreferentialParts,
  child: Child,
  onLine5: PreferentialParts,
  status: FilingStatus,
): TaxOnAmount {
  if (!hasSpecialGain(child.specialGains)) return taxOnAmount(line8, parts, status);
  const { gains, inLine5 } = gainsSplit(child, onLine5);
  return scheduleDTaxOnAmount(line8, parts, gains, inLine5, status);
}

/*
 * Line 15: the same worksheets on line 14 with the child's filing status; the
 * Schedule D Tax Worksheet's line 11 is the special gain not in line 5
 * (::using-the-qualified-dividends-and-capital-gain-tax-worksheet-2::b02, ::b03).
 */
function line15Tax(
  line14: number,
  child: Child,
  onLine5: PreferentialParts,
  status: FilingStatus,
): TaxOnAmount {
  const parts = line14Parts(child.parts, onLine5);
  if (!hasSpecialGain(child.specialGains)) return taxOnAmount(line14, parts, status);
  const { gains, inLine14 } = gainsSplit(child, onLine5);
  return scheduleDTaxOnAmount(line14, parts, gains, inLine14, status);
}

/*
 * Line 17: the child's tax as Form 1040 line 16 figures it, the same worksheet
 * inputs: the Schedule D Tax Worksheet when Schedule D line 18 or 19 has an
 * amount, else the QDCG worksheet (::line-17::b01).
 */
function line17Tax(form: Accessor, child: Child, status: FilingStatus): TaxOnAmount {
  const { qualifiedDividends, netCapitalGain } = child.parts;
  const scheduleD = scheduleDWorksheetTax(form, child.taxableIncome, qualifiedDividends, status);
  const qdcg = computeQdcg(
    qdcgInputsFromReturn(form, child.taxableIncome, qualifiedDividends, status),
  );
  return {
    tax: scheduleD ?? qdcg.tax,
    worksheetUsed: scheduleD !== undefined || qualifiedDividends + netCapitalGain > 0,
  };
}

/* Lines 6 through 13 (::line-6::b01 through ::line-13::b01). */
function partII(
  line5: number,
  onLine5: PreferentialParts,
  answers: Form8615Answers,
  info: Form8615FilingInfo,
  child: Child,
): PartII {
  const { parent, otherChildren } = answers;
  const parentGap = info.form8615ParentIncomeGap
    ? unsupported(info.form8615ParentIncomeGap)
    : undefined;
  const line7 = otherChildren?.netUnearnedIncome;
  const line6Value: Line = parentGap ?? line6(parent.taxableIncome);
  const line8: Line =
    typeof line6Value === "number" ? line5 + line6Value + (line7 ?? 0) : line6Value;
  const parentParts = {
    qualifiedDividends: parent.qualifiedDividends ?? 0,
    netCapitalGain: parent.netCapitalGain ?? 0,
  };
  const line9Gap =
    info.form8615Line9Gap ?? (child.elected ? `Line 9: ${CHILD_ELECTION}` : undefined);
  const line9: TaxLine =
    firstGap(line8) ??
    (line9Gap
      ? unsupported(line9Gap)
      : line9Tax(
          line8 as number,
          addParts(onLine5, parentParts, otherChildren ?? addParts()),
          child,
          onLine5,
          parent.filingStatus,
        ));
  const line10: TaxLine = parentGap ?? {
    tax: parent.tax,
    worksheetUsed:
      parentParts.qualifiedDividends + parentParts.netCapitalGain > 0 ||
      parent.usedScheduleJ === true ||
      parent.hasRate28OrSection1250Gain === true,
  };
  const gap = firstGap(line9, line10);
  if (gap) {
    // Lines 12a and 12b read only lines 5 and 7.
    const { line12a, line12b } = lines12And13(line5, line7, 0);
    return {
      line6: line6Value,
      line7,
      line8,
      line9,
      line10,
      line11: gap,
      line12a,
      line12b,
      line13: gap,
    };
  }
  const line11 = (line9 as TaxOnAmount).tax - (line10 as TaxOnAmount).tax;
  return {
    line6: line6Value,
    line7,
    line8,
    line9,
    line10,
    line11,
    ...lines12And13(line5, line7, line11),
  };
}

/* Lines 14 through 18 (::line-14::b01 through ::line-18::b01). */
function partIII(
  form: Accessor,
  info: Form8615FilingInfo,
  child: Child,
  line5: number,
  onLine5: PreferentialParts,
  line13: Line,
): PartIII {
  const childGap =
    info.mustFile?.["schedule-j"]?.value === true ? unsupported(CHILD_SCHEDULE_J) : undefined;
  const status = info.filingStatus!;
  const line14 = child.taxableIncome - line5;
  const line15: TaxLine =
    line14 === 0
      ? { tax: 0, worksheetUsed: false }
      : (childGap ??
        (child.elected
          ? unsupported(`Line 15: ${CHILD_ELECTION}`)
          : line15Tax(line14, child, onLine5, status)));
  const line16: Line = firstGap(line13, line15) ?? (line13 as number) + (line15 as TaxOnAmount).tax;
  const line17: TaxLine = childGap ?? line17Tax(form, child, status);
  const line18: Line =
    firstGap(line16, line17) ?? Math.max(line16 as number, (line17 as TaxOnAmount).tax);
  return { line14, line15, line16, line17, line18 };
}

/*
 * The form's lines; undefined while the form does not file or an input is
 * blank; unsupported when the child files Form 2555, someone can claim the
 * child as a dependent, or line 1's earned income cannot be figured.
 */
export function form8615Lines(
  form: Accessor,
  info: Form8615FilingInfo,
): Form8615Lines | Unsupported | undefined {
  if (info.mustFile?.["form-8615"]?.value !== true) return undefined;
  if (info.mustFile?.["form-2555"]?.value === true) return unsupported(CHILD_FORM_2555);
  if (info.form8615DependentGap) return unsupported(info.form8615DependentGap);
  const answers = info.form8615Answers;
  const child = childReturn(form, info.form8615EarnedIncome);
  if (answers === undefined || child === undefined || info.filingStatus === undefined)
    return undefined;
  if ("unsupported" in child) return child;
  const itemizes = info.useItemizedDeductions === true;
  const first = line1(child);
  const second = line2(itemizes, answers.itemizedForUnearnedIncome);
  const line3 = first - second;
  const partI = { line1: first, line2: second, line3 };
  if (line3 <= 0) return partI;
  const line4 = child.taxableIncome;
  const line5 = Math.min(line3, line4);
  if (line5 <= 0) return { ...partI, line4, line5 };
  const onLine5 = line5Parts({
    ...child.parts,
    form8615Line1: first,
    form8615Line2: second,
    form8615Line3: line3,
    form8615Line5: line5,
    itemizes,
    itemizedForDividendsAndGains: answers.itemizedForDividendsAndGains,
    deductions: child.deductions,
    adjustedGrossIncome: child.adjustedGrossIncome,
  });
  const tentativeTax = partII(line5, onLine5, answers, info, child);
  return {
    ...partI,
    line4,
    line5,
    partII: tentativeTax,
    partIII: partIII(form, info, child, line5, onLine5, tentativeTax.line13),
  };
}

/*
 * Form 1040 line 16's tax on taxable income: Form 8615 line 18 when the form
 * figures the tax (::line-18::b01), else the regular tax ("regular": the form
 * does not file, or line 3 or 5 stops it: "Figure the tax on your child's
 * taxable income in the normal manner", ::line-3::b01, ::line-5::b01).
 * Undefined while the form waits; unsupported with the gap.
 */
export function childTaxOnLine16(
  form: Accessor,
  info: Form8615FilingInfo,
): "regular" | number | Unsupported | undefined {
  if (info.mustFile?.["form-8615"]?.value !== true) return "regular";
  const lines = form8615Lines(form, info);
  if (lines === undefined || "unsupported" in lines) return lines;
  return lines.partIII === undefined ? "regular" : lines.partIII.line18;
}
