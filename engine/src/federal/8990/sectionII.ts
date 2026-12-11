/*
 * Part I, Section II (lines 6 to 21), for a taxpayer subject to the limit.
 * Line 22 comes from the facts (ati.ts). The lines that do not depend on the
 * limit print from the facts too: line 8 (the business interest in tentative
 * taxable income), 11, 13, 14, 15, 18 and 20.
 *
 * Tentative taxable income (line 6) is "computed as though all of the business
 * interest expense is otherwise allowable" (irs-8990-inst-2025::sec::line-6::b01).
 * The engine figures the return once. When the limit leaves the return's
 * deductions as tentative taxable income has them (no interest disallowed, no
 * carryforward or partnership amount allowed), the return's own lines are
 * tentative taxable income, and lines 6, 7, 9, 10, 12, 16, 17, 19 and 21 print
 * from them. Otherwise they need the return figured a second time, which is a
 * gap (QUESTIONS.md, "Proposals for a discussion").
 */

import type { FormAccessor } from "../../defineForm.js";
import { roundDollars, sum } from "../../money.js";
import { unsupported, type Unsupported } from "../../types.js";
import type { BusinessPart } from "./ati.js";
import type { BusinessInterestFigures, PartI } from "./figures.js";
import type { Form8990FilingInfo } from "./filingInfo.js";
import { nonbusinessIncomeLines } from "./lines.js";
import { passThroughInTti } from "./passThroughInTti.js";
import type { Form8990 } from "./types.js";

type Form = FormAccessor<Form8990>;
type Figured = Extract<PartI, { kind: "figured" }>;

const SECOND_PASS =
  "The limit changes this return's interest deduction, so the return as filed is not tentative taxable income, which is figured as if all of the interest were allowed (irs-8990-inst-2025::sec::line-6::b01); the engine figures the return once (QUESTIONS.md, Proposals for a discussion).";
const CAPITAL_LOSS_CARRYOVER =
  "Line 13 takes the part of the capital loss carryover that tentative taxable income deducted, which the engine does not separate from the year's own capital loss.";

/* The figures of a taxpayer subject to the limit, or undefined. */
export function subjectFigures(info: Form8990FilingInfo): BusinessInterestFigures | undefined {
  return info.form8990?.small === false ? info.form8990 : undefined;
}

/* Part I figured, its gap, or undefined (not subject, or waiting). */
export function figuredPartI(info: Form8990FilingInfo): Figured | Unsupported | undefined {
  const partI = subjectFigures(info)?.partI;
  if (partI?.kind === "gap") return unsupported(partI.reason);
  return partI?.kind === "figured" ? partI : undefined;
}

const positive = (amount: number) => (amount > 0 ? amount : undefined);

/* Lines that print from the facts once Part I is figured. */
export function factLine(
  info: Form8990FilingInfo,
  line: (figures: BusinessInterestFigures, partI: Figured) => number,
) {
  const partI = figuredPartI(info);
  const figures = subjectFigures(info);
  if (partI === undefined || "unsupported" in partI) return partI;
  return figures === undefined ? undefined : positive(line(figures, partI));
}

/* The owner's own K-1 items on line 13 or line 20 (ownerItems.ts); 0 until they are known. */
export const ownerLine = (figures: BusinessInterestFigures, line: "line13" | "line20") =>
  figures.ownerItems.kind === "known" ? figures.ownerItems[line] : 0;

/* Line 13: the capital loss carryover is a gap; else the owner's own K-1 additions (8990-F21). */
export const line13 = (info: Form8990FilingInfo) =>
  subjectFigures(info) && info.form8990CapitalLossCarryover
    ? unsupported(CAPITAL_LOSS_CARRYOVER)
    : factLine(info, (figures) => ownerLine(figures, "line13"));

export interface SectionIILines {
  line6: number;
  line7: number;
  line9: number;
  line10: number;
  line12: number;
  line16: number;
  line17: number;
  line19: number;
  line21: number;
}

/* The return as filed is tentative taxable income: the limit allowed exactly this year's interest. */
const asFiled = (figures: BusinessInterestFigures, partI: Figured) =>
  partI.lines.line30 === sum(figures.line1, figures.line4) && figures.treatedAsPaid === 0;

const number = (value: unknown) => (typeof value === "number" ? value : undefined);

const lossOf = (amount: number | undefined) => -Math.min(0, amount ?? 0);

/*
 * Line 7's losses and deductions of the activities outside the limit, which
 * line 17 would otherwise net against nonbusiness income (law audit 8990-F24;
 * line-7::b01: "including the taxpayer's loss or deduction from any excepted
 * trades or businesses"): the excepted Schedule C businesses' net loss
 * (Schedule 1 line 3 less the businesses under the limit), the farms' net loss
 * outside the limit (Schedule 1 line 6 less the farms under it), the rental and
 * royalty losses (Schedule E line 25; a rental under the limit with a loss is
 * a gap before this), the foreign earned income and Medicaid waiver exclusions
 * (Schedule 1 lines 8d and 8s), and the part of the self-employment tax
 * deduction line 22 does not take. The first three are the activities' losses,
 * which Form 461's limit may share with a K-1 loss (passThroughInTti.ts).
 */
function outsideBusinessLosses(form: Form, partI: Figured): number {
  // Each kind's profits under the limit: the return prints them as figured, the limit allowing all of the interest.
  const limitedProfit = (kind: BusinessPart["kind"]) =>
    sum(...partI.parts.filter((part) => part.kind === kind).map((part) => part.tentativeProfit));
  const outsideLoss = (line: unknown, kind: BusinessPart["kind"]) => {
    const amount = number(line);
    return amount === undefined ? 0 : lossOf(amount - limitedProfit(kind));
  };
  return sum(
    outsideLoss(form["schedule-1.0.line.3"], "business"),
    outsideLoss(form["schedule-1.0.line.6"], "farm"),
    number(form["schedule-e.0.line.25_losses"]),
  );
}

/* Line 7's losses and deductions outside the limit, the activities' and the return's. */
function outsideLosses(form: Form, partI: Figured): number {
  const deduction = number(form["schedule-1.1.line.15"]) ?? 0;
  return sum(
    outsideBusinessLosses(form, partI),
    number(form["schedule-1.0.line.8d"]),
    number(form["schedule-1.0.line.8s"]),
    Math.max(0, deduction - partI.selfEmploymentDeduction),
  );
}

/* Lines 6 to 21 from the return; a gap, or undefined while a line they read waits. */
export function sectionII(
  form: Form,
  info: Form8990FilingInfo,
): SectionIILines | Unsupported | undefined {
  const partI = figuredPartI(info);
  const figures = subjectFigures(info);
  if (partI === undefined || "unsupported" in partI) return partI;
  if (figures === undefined) return undefined;
  if (!asFiled(figures, partI)) return unsupported(SECOND_PASS);
  const passThrough = info.form8990PassThrough;
  if (passThrough?.gap) return unsupported(passThrough.gap);
  if (info.form8990CapitalLossCarryover) return unsupported(CAPITAL_LOSS_CARRYOVER);
  const k1 = passThroughInTti(form, passThrough, outsideBusinessLosses(form, partI));
  if (typeof k1 === "string") return unsupported(k1);
  const agi = number(form["form-1040.line.11b"]);
  const deductions = number(form["form-1040.line.14"]);
  if (agi === undefined || deductions === undefined || k1 === undefined) return undefined;
  // Line 7: the deductions, the Schedule 1-A deductions, the adjustments other than half of SE tax, the own capital loss.
  const line7 = sum(
    number(form["form-1040.line.12e"]),
    number(form["form-1040.line.13b"]),
    number(form["schedule-1.1.line.26"]),
    -sum(number(form["schedule-1.1.line.15"])),
    k1.ownCapitalLoss,
    outsideLosses(form, partI),
  );
  const line9 = sum(number(form["schedule-1.0.line.8a"]));
  const line10 = sum(number(form["form-1040.line.13a"]));
  const line12 = k1.line12;
  const line19 = roundDollars(passThrough?.incomeItems ?? 0);
  const line6 = agi - deductions;
  const line16 = sum(
    line7,
    figures.line1,
    figures.line4,
    line9,
    line10,
    sum(...partI.parts.map((part) => part.depreciationAmortizationDepletion)),
    line12,
    ownerLine(figures, "line13"),
    figures.excessTaxableIncome,
  );
  const reductions = nonbusinessIncomeLines(
    line6,
    { line7, line16 },
    sum(figures.line23, line19, figures.line4, ownerLine(figures, "line20")),
    partI.atiBeforeFloor,
  );
  return { line6, line9, line10, line12, line19, ...reductions };
}

/* One line of Section II: its amount, blank when 0, or the section's gap. */
export function sectionIILine(form: Form, info: Form8990FilingInfo, line: keyof SectionIILines) {
  const lines = sectionII(form, info);
  if (lines === undefined || "unsupported" in lines) return lines;
  return line === "line6" ? lines.line6 : positive(lines[line]);
}
