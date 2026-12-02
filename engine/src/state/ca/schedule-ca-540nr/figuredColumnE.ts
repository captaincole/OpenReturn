/*
 * Schedule CA (540NR) column E: the lines the instructions figure from other
 * lines or from the Part I answers, so the taxpayer states no amount for them
 * in that case (decision of 2026-11-26: column E is stated per line, "with the
 * lines the instructions compute"). Each rule returns undefined outside its
 * case, and the line is a stated amount there (columns.ts).
 */

import type { CaResidencyFactValue, CaStatedAmountLine } from "../../../facts/index.js";
import { roundDollars, sum } from "../../../money.js";
import { unsupported, type Unsupported } from "../../../types.js";
import type { ScheduleCa540NRFilingInfo } from "./filingInfo.js";
import {
  californiaCompensation,
  columnEByRatio,
  iraDeductionColumnE,
  sectionCRatio,
  withoutAlimony,
} from "./lines.js";
import { TOTALS, type PartIILine } from "./partIILines.js";

/* A column E amount: a number, blank, waiting for its answer, or a gap. */
export type ColumnE =
  | { kind: "amount"; value: number }
  | { kind: "blank" }
  | { kind: "waits" }
  | { kind: "gap"; gap: Unsupported };

type NotReady = Extract<ColumnE, { kind: "waits" } | { kind: "gap" }>;

/* What a figured line reads: the other lines' columns D and E, and the Part I answers. */
export interface ColumnEContext {
  info: ScheduleCa540NRFilingInfo;
  columnE: (line: PartIILine) => ColumnE;
  columnD: (line: PartIILine) => number | undefined;
  /* The line has an amount in column B or column C. */
  hasAdjustment: (line: PartIILine) => boolean;
}

/* The amounts of some lines' column E (a blank is 0), or the first gap, else the first wait. */
function amountsOf(parts: ColumnE[]): number[] | NotReady {
  const gap = parts.find((part) => part.kind === "gap");
  if (gap) return gap as NotReady;
  if (parts.some((part) => part.kind === "waits")) return { kind: "waits" };
  return parts.map((part) => (part.kind === "amount" ? part.value : 0));
}

const columnEOfLines = (context: ColumnEContext, lines: readonly PartIILine[]) =>
  amountsOf(lines.map((line) => context.columnE(line)));

/*
 * Every person on the return a nonresident all of 2025: Part I line 1 says
 * nonresident for the taxpayer, and for the spouse on a joint return. Without
 * the Part I answers the case is not known, and the line stays stated.
 */
export function nonresidentAllYear(
  taxpayer: CaResidencyFactValue | undefined,
  spouse: CaResidencyFactValue | undefined,
  joint: boolean,
): boolean {
  if (taxpayer?.residency !== "nonresident") return false;
  return !joint || spouse?.residency === "nonresident";
}

const everyoneNonresident = (info: ScheduleCa540NRFilingInfo) =>
  nonresidentAllYear(
    info.caResidencyTaxpayer,
    info.caResidencySpouse,
    info.filingStatus === "married_filing_jointly",
  );

/*
 * Lines 4b, 5b and Section B line 2a of a nonresident: "IRA distributions
 * received by a nonresident are not taxable"
 * (ca-540nr-sched-ca-inst-2025::sec::line-4a-and-line-4b-ira-distributions-2::b01);
 * "Qualified retirement distributions received by a nonresident are not
 * taxable" (::line-5a-and-line-5b-pensions-and-annuities-taxable-amount::b01);
 * "Alimony received by a nonresident is not taxable"
 * (::line-2a-alimony-received-2::b01). Section C line 18: "Enter the interest
 * penalties charged while a California resident"
 * (::line-18-penalty-on-early-withdrawal-of-savings::b01), none for a
 * nonresident. Column E is 0 when column D has an amount.
 */
function zeroForNonresident(context: ColumnEContext, line: PartIILine): ColumnE | undefined {
  if (!everyoneNonresident(context.info)) return undefined;
  return context.columnD(line) ? { kind: "amount", value: 0 } : { kind: "blank" };
}

/*
 * Section C line 14, moving expenses: "Into California in connection with
 * your new job, enter the amount from line 14, column D, on line 14, column
 * E. Out of California in connection with your new job, enter -0- on line 14,
 * column E" (ca-540nr-sched-ca-inst-2025::sec::line-14-moving-expenses::b01).
 * The move is Part I line 3 (became a resident) or line 4 (became a
 * nonresident). A move out with California-source pay from the new job is
 * "limited by the ratio": the taxpayer states that amount, else 0. With no
 * move, or a move each way, the line is stated.
 */
function movingExpenses(context: ColumnEContext): ColumnE | undefined {
  const { info } = context;
  const total = context.columnD("c14");
  if (!total) return undefined;
  const people = [info.caResidencyTaxpayer];
  if (info.filingStatus === "married_filing_jointly") people.push(info.caResidencySpouse);
  const movedIn = people.some((answers) => answers?.becameResident !== undefined);
  const movedOut = people.some((answers) => answers?.becameNonresident !== undefined);
  if (movedIn && !movedOut) return { kind: "amount", value: total };
  if (!movedOut || movedIn) return undefined;
  return { kind: "amount", value: roundDollars(info.californiaAmounts?.c14 ?? 0) };
}

/* Self-employment income: Section B lines 3 (business) and 6 (farm), the lines Schedule SE takes. */
const SELF_EMPLOYMENT_LINES = ["b3", "b6"] as const;

/*
 * The self-employment ratio of lines 15, 16 and 17: "Self-employment income
 * reported in column E ÷ Total self-employment income reported in column D"
 * (ca-540nr-sched-ca-inst-2025::sec::line-16-and-line-20-ira-keogh-sep-and-simple-deduction::b02,
 * ::line-17-self-employed-health-insurance-deduction::b02).
 */
function selfEmploymentRatio(context: ColumnEContext): number | NotReady {
  const california = columnEOfLines(context, SELF_EMPLOYMENT_LINES);
  if (!Array.isArray(california)) return california;
  const total = sum(...SELF_EMPLOYMENT_LINES.map((line) => context.columnD(line)));
  return sectionCRatio(sum(...california), total);
}

/* Column D of the line times a ratio; blank when column D is. */
function byRatio(
  context: ColumnEContext,
  line: PartIILine,
  ratioOf: (context: ColumnEContext) => number | NotReady,
): ColumnE {
  const total = context.columnD(line);
  if (!total) return { kind: "blank" };
  const ratio = ratioOf(context);
  return typeof ratio === "number"
    ? { kind: "amount", value: columnEByRatio(total, ratio) }
    : ratio;
}

/*
 * Section C line 15: "(Self-employment income reported in column A from all
 * sources while a CA resident + Self-employment income reported in column A
 * from CA sources while a nonresident) ÷ Total self-employment income
 * reported in column A"
 * (ca-540nr-sched-ca-inst-2025::sec::line-15-deductible-part-of-self-employment-tax::b02).
 * With no column B or C amount on lines 3 and 6, column A is column D, and the
 * ratio is column E over column D, as for lines 16 and 17. With a California
 * difference there, column E does not give the column A part: the line takes
 * the stated amount. The resolver cannot see the column B and C amounts, so it
 * does not ask for it: without a stated amount the line is a named gap
 * (QUESTIONS.md, proposal 4).
 */
function selfEmploymentTax(context: ColumnEContext): ColumnE | undefined {
  if (!SELF_EMPLOYMENT_LINES.some((line) => context.hasAdjustment(line))) {
    return byRatio(context, "c15", selfEmploymentRatio);
  }
  if (context.info.californiaAmounts?.c15 !== undefined || !context.columnD("c15")) {
    return undefined;
  }
  return {
    kind: "gap",
    gap: unsupported(
      "Section C line 15 column E takes the California part of the column A self-employment income (ca-540nr-sched-ca-inst-2025::sec::line-15-deductible-part-of-self-employment-tax::b02), and Section B line 3 or line 6 has a column B or C amount, so column E does not give it: state it as fact ca_540nr.california_amount.c15.",
    ),
  };
}

/*
 * Section C line 19a of a nonresident all year: column D times "California AGI
 * (line 27, column E) (without the alimony deduction) ÷ Total AGI (line 27,
 * column D) (without the alimony deduction)"
 * (ca-540nr-sched-ca-inst-2025::sec::line-19a-alimony-paid::b02, ::b03). A
 * part-year resident adds "the alimony paid while a resident", which no line
 * gives: stated.
 */
function alimonyRatio(context: ColumnEContext): number | NotReady {
  const otherAdjustments = TOTALS.c26.filter((line) => line !== "c19a");
  const parts = columnEOfLines(context, ["b10", ...otherAdjustments]);
  if (!Array.isArray(parts)) return parts;
  const [income, ...adjustments] = parts;
  const californiaAgi = income - sum(...adjustments);
  const totalAgi = withoutAlimony(sum(context.columnD("c27")), sum(context.columnD("c19a")));
  return sectionCRatio(californiaAgi, totalAgi);
}

/*
 * Section C line 20, the IRA deduction: the lesser of column D and the
 * California compensation (Susan's example,
 * ca-540nr-sched-ca-inst-2025::sec::line-16-and-line-20-ira-keogh-sep-and-simple-deduction::b01;
 * Pub. 1005: $7,000 allowed federally and $1,000 of California compensation
 * give $1,000, ftb-pub-1005-2025::sec::form-540nr-filers::b01).
 *
 * DECISION (2026-12-02, by the author, schedule-ca-540nr-1): the cap is
 * column D. Text A: the lesser of "The federal deduction of $2,000" and "The
 * California compensation of $500" (::line-16-and-line-20-...::b01), and "The
 * IRA deduction allowed on your federal tax return" (Pub. 1005). Text B:
 * column E shows "how much of the amount ... reported on Schedule CA (540NR),
 * column D is taxable by California" (::column-e-california-amounts::b01), and
 * line 16 calls the same amount "federal deductions" and "the amount from line
 * 16, column D" (::line-16-and-line-20-...::b03). The texts agree without a
 * column B or C amount on line 20, and column E stays within California law.
 */
function iraDeduction(context: ColumnEContext): ColumnE {
  const deduction = context.columnD("c20");
  if (!deduction) return { kind: "blank" };
  const parts = columnEOfLines(context, ["1z", "b2a", ...SELF_EMPLOYMENT_LINES, "c15", "c16"]);
  if (!Array.isArray(parts)) return parts;
  const [wages, alimonyReceived, business, farm, selfEmploymentTax, plans] = parts;
  const compensation = californiaCompensation({
    wages,
    alimonyReceived,
    selfEmploymentIncome: business + farm,
    selfEmploymentTaxDeduction: selfEmploymentTax,
    selfEmployedPlanDeduction: plans,
  });
  return { kind: "amount", value: iraDeductionColumnE(deduction, compensation) };
}

/* The figured column E of a line in this case, or undefined: the line is stated. */
export function figuredColumnE(
  line: CaStatedAmountLine,
  context: ColumnEContext,
): ColumnE | undefined {
  switch (line) {
    case "4b":
    case "5b":
    case "b2a":
    case "c18":
      return zeroForNonresident(context, line);
    case "c14":
      return movingExpenses(context);
    case "c15":
      return selfEmploymentTax(context);
    case "c16":
    case "c17":
      return byRatio(context, line, selfEmploymentRatio);
    case "c19a":
      return everyoneNonresident(context.info) ? byRatio(context, line, alimonyRatio) : undefined;
    case "c20":
      return iraDeduction(context);
    default:
      return undefined;
  }
}
