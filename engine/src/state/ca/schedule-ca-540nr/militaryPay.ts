/*
 * The military pay of a servicemember domiciled outside California (Part I
 * lines 2a and 2b; the stated pay, ca_540nr.military_pay, that Schedule P
 * (540NR) reads too).
 *
 * - Line 1a column B: "enter only the amount of your active duty military pay
 *   on line 1a, column B. Exclude this amount from column E"
 *   (ca-540nr-sched-ca-inst-2025::sec::a-total-amount-from-federal-form-s-w-2-box-1::b01).
 *   "It is excluded from AGI from all sources" (same block).
 * - The deductions limited by federal AGI use federal AGI less the military
 *   pay: "Modify your federal AGI used to compute this limitation by
 *   subtracting your military pay from federal AGI"
 *   (::line-29-california-itemized-deductions::b03, line 29); FTB Pub. 1032
 *   lists the medical 7.5% floor, the gift limits and the 2% floor too
 *   (ftb-pub-1032-2025::sec::modified-federal-adjusted-gross-income::b01,
 *   ::itemized-deduction::b01; ca-rtc-2025::sec::s17140.5::d). So Part III
 *   lines 11, 12 (column B), 23 and 29 read federal AGI less the pay, and
 *   line 4 column C takes the medical floor of it.
 * - Line 21 column C: the Student Loan Interest Deduction Worksheet of
 *   "Military taxpayers" (::line-11-through-line-25::b05, b06).
 *
 * While the pay of such a servicemember is not stated, these lines and the
 * totals that add them are blank: the schedule asks for it (resolveInfo.ts).
 */

import type { FormAccessor } from "../../../defineForm.js";
import { studentLoanInterestDeduction } from "../../../federal/schedule-1/studentLoanInterest.js";
import { atLeast, numberOrBlank, roundDollars, sum } from "../../../money.js";
import { unsupported, type DerivationResult } from "../../../types.js";
import { line4ColumnCWithFloor, MEDICAL_FLOOR_RATE } from "../schedule-ca/partIIStated.js";
import type { ScheduleCa540NRFilingInfo } from "./filingInfo.js";
import { asScheduleCa, type Bind } from "./fromScheduleCa.js";
import type { ScheduleCa540NR } from "./types.js";

type Form = FormAccessor<ScheduleCa540NR>;
type Info = ScheduleCa540NRFilingInfo;

const FEDERAL_AGI = "form-1040.line.11b";

const MORE_THAN_WAGES_GAP =
  "The stated military pay of a servicemember domiciled outside California (ca_540nr.military_pay) is more than the wages on line 1a, column A, so not all of it is in federal income.";

/* The stated pay of a servicemember domiciled outside California: 0 with none, "waits" while not stated. */
export function militaryPayOf(info: Info): number | "waits" {
  if (info.caServicememberOutsideCa !== true) return 0;
  return info.caMilitaryPay === undefined ? "waits" : roundDollars(info.caMilitaryPay);
}

/* The accessor with federal AGI less the pay; every other read is the form's own. */
function lessMilitaryPay(form: Form, pay: number): Form {
  return new Proxy(form, {
    get(target, key) {
      const read = (target as Record<string | symbol, unknown>)[key];
      if (key !== FEDERAL_AGI || typeof read !== "number") return read;
      return read - pay;
    },
  });
}

/* A rule that reads federal AGI as federal AGI less the pay. */
const onModifiedAgi =
  (base: Bind): Bind =>
  (form, info) => {
    const pay = militaryPayOf(info);
    if (pay === "waits") return undefined;
    return base(pay === 0 ? form : lessMilitaryPay(form, pay), info);
  };

const isGap = (result: unknown) =>
  typeof result === "object" &&
  result !== null &&
  (result as DerivationResult<unknown>).ok === false;
const isAssumedNone = (result: unknown) =>
  isGap(result) && (result as { assumedNone?: boolean }).assumedNone === true;

/* Line 1a column B: the earlier rule's amount plus the pay ("MPA"). */
const line1aColumnB =
  (base: Bind): Bind =>
  (form, info) => {
    const pay = militaryPayOf(info);
    const earlier = base(form, info);
    if (pay === 0) return earlier;
    if (pay === "waits") return undefined;
    if (isGap(earlier) && !isAssumedNone(earlier)) return earlier;
    const other = typeof earlier === "number" ? earlier : 0;
    const total = other + pay;
    if (total > sum(numberOrBlank(form["0.line.1a_federal"]))) {
      return unsupported(MORE_THAN_WAGES_GAP);
    }
    return total;
  };

/* Line 4 column C: the medical floor of federal AGI less the pay. */
const line4ColumnC =
  (base: Bind): Bind =>
  (form, info) => {
    const pay = militaryPayOf(info);
    if (pay === 0) return base(form, info);
    if (pay === "waits") return undefined;
    const federalAgi = numberOrBlank(form[FEDERAL_AGI]);
    if (federalAgi === undefined) return undefined;
    const floor = atLeast(0, roundDollars((federalAgi - pay) * MEDICAL_FLOOR_RATE));
    return line4ColumnCWithFloor(asScheduleCa(form), info, floor);
  };

/*
 * Line 21 column C, the worksheet: line 1 is column A; line 2 the interest
 * paid, not more than $2,500; line 3 Schedule 1 line 21 plus federal AGI;
 * line 4 the military income in federal AGI; lines 6 to 10 the federal
 * phaseout of line 5 (line 3 less line 4); line 11 is line 10 less line 1
 * when line 1 is less.
 */
const line21ColumnC =
  (base: Bind): Bind =>
  (form, info) => {
    const pay = militaryPayOf(info);
    if (pay === 0) return base(form, info);
    if (pay === "waits") return undefined;
    const line1 = numberOrBlank(form["2.line.c21_federal"]);
    if (line1 === undefined || line1 <= 0) return undefined;
    const federalAgi = numberOrBlank(form[FEDERAL_AGI]);
    if (federalAgi === undefined) return undefined;
    const line10 = roundDollars(
      studentLoanInterestDeduction({
        interestPaid: info.studentLoanInterestPaid ?? 0,
        totalIncome: sum(numberOrBlank(form["schedule-1.1.line.21"]), federalAgi) - pay,
        otherAdjustments: 0,
        jointReturn: info.filingStatus === "married_filing_jointly",
      }),
    );
    return line1 < line10 ? line10 - line1 : undefined;
  };

/*
 * DECISION (2026-12-02, by the author, schedule-ca-540nr-2): Part III line 23
 * prints federal AGI less the military pay. The form: "23 Enter amount from
 * federal Form 1040 or 1040-SR, line 11b" (ca-540nr-sched-ca-face-2025::sec::face-part-iii-2::b01).
 * FTB Pub. 1032: the job expenses "limited to amounts in excess of 2% of
 * federal AGI" are among the limits for which "You must modify your federal
 * AGI used to compute these limitations by subtracting your military pay"
 * (ftb-pub-1032-2025::sec::modified-federal-adjusted-gross-income::b01,
 * ::itemized-deduction::b01), as R&TC 17140.5(d)(2) does
 * (ca-rtc-2025::sec::s17140.5::d). The engine follows Pub. 1032 and the
 * statute on line 23, so line 24 stays "line 23 by 2%" as the form figures it.
 */
/* The lines with a rule of their own, and the lines that read federal AGI less the pay. */
const OWN_RULES: Readonly<Record<string, (base: Bind) => Bind>> = {
  "0.line.1a_subtractions": line1aColumnB,
  "3.part3.4_medical_additions": line4ColumnC,
  "2.line.c21_additions": line21ColumnC,
  "3.part3.11_charity_subtractions": onModifiedAgi,
  "3.part3.12_charity_subtractions": onModifiedAgi,
  "4.part3.23_federal_agi": onModifiedAgi,
  "4.part3.29_itemized_after_agi_limit": onModifiedAgi,
};

/* The totals that add those lines: blank while the pay is not stated. */
const WAIT_WITH_PAY: ReadonlySet<string> = new Set([
  "0.line.1z_subtractions",
  "0.line.1a_total_ca_law",
  "0.line.1z_total_ca_law",
  "2.line.b10_subtractions",
  "2.line.b10_total_ca_law",
  "2.line.c21_total_ca_law",
  "3.line.c26_additions",
  "3.line.c26_total_ca_law",
  "3.line.c27_subtractions",
  "3.line.c27_additions",
  "3.line.c27_total_ca_law",
  "4.part3.17_itemized_subtotal_subtractions",
  "4.part3.17_itemized_subtotal_additions",
  "4.part3.18_itemized_total_combined",
  "4.part3.24_two_percent_of_agi",
  "4.part3.25_job_expenses_net",
  "4.part3.26_total_itemized_deductions",
  "4.part3.28_itemized_after_adjustments",
  "4.part3.30_itemized_or_standard_deduction",
]);

/* A field's rule with the military pay applied. */
export function withMilitaryPay(field: string, bind: Bind): Bind {
  const own = OWN_RULES[field];
  if (own !== undefined) return own(bind);
  if (!WAIT_WITH_PAY.has(field)) return bind;
  return (form, info) => (militaryPayOf(info) === "waits" ? undefined : bind(form, info));
}
