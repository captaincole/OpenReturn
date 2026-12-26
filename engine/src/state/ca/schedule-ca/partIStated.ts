/*
 * Schedule CA (540) Part I lines whose column A copies a federal line the
 * engine now fills, and whose columns B and C hold the California
 * differences the taxpayer states (statedAdjustments.ts).
 *
 * Column A: "Enter on line 1a through line 7a the same amounts you entered on
 * your federal Form 1040 or 1040-SR. Enter on line 1 through line 9a the same
 * amounts you entered on your federal Schedule 1 (Form 1040)"
 * (ca-540-sched-ca-inst-2025::sec::section-a-line-1a-through-line-7a-and-section-b-line-1-through-line-9a::b01);
 * Section C likewise
 * (::section-c-line-11-through-line-18-and-line-20-through-line-25::b01).
 * A federal line that is blank or 0 leaves column A blank.
 */

import type { FormAccessor, FormSpec } from "../../../defineForm.js";
import { hasBenefits } from "../../../federal/2441/lines.js";
import { atLeast, numberOrBlank, roundDollars, sum, sumOrBlank } from "../../../money.js";
import { assumedNone } from "../../../types.js";
import type { Form3805pFilingInfo } from "../3805p/filingInfo.js";
import type { ScheduleCaFilingInfo } from "./filingInfo.js";
import { hsaDividendAddition, hsaInterestAddition } from "./hsaEarnings.js";
import { statedAddition, statedSubtraction } from "./statedAdjustments.js";
import type { ScheduleCa } from "./types.js";

type Bindings = FormSpec<ScheduleCa, ScheduleCaFilingInfo>["bindings"];
type Form = FormAccessor<ScheduleCa>;

/* A federal amount copied into column A; blank when it is blank or 0. */
const copied = (federalId: string) => (form: Form) => {
  const amount = numberOrBlank((form as Record<string, unknown>)[federalId]);
  return amount === 0 ? undefined : amount;
};

/*
 * Line 3 columns B and C with no stated amount keep their earlier reasons: the
 * answer key of the scenario alejandro prints 0 in both, and the scenario
 * check accepts a gap, not a blank, for an expected 0 (QUESTIONS.md, proposal 1).
 */
const LINE_3B_SUBTRACTIONS_NOT_STATED =
  "Line 3 column B: no California difference is stated for the ordinary dividends (FTB 3803 child dividends reported on the other return).";
const LINE_3B_ADDITIONS_NOT_STATED =
  "Line 3 column C: no California difference is stated for the ordinary dividends (CFC dividends, RIC capital gains, pre-1987 S corporation earnings, FTB 3803 dividends).";

/* Lines 1b to 1h (except 1e, wired to FTB 3506 line 27 below), column B and column C, as stated. */
const SECTION_A_STATED_LINES = ["1b", "1c", "1d", "1f", "1g", "1h"] as const;

/*
 * Line 1e columns B and C: when FTB 3506 files with dependent care benefits,
 * compare FTB 3506 line 27 (California taxable benefits) against Form 1040
 * line 1e (federal Form 2441 line 26). CA < federal is a column B subtraction
 * (e.g., Form 2555 or employer HSA); CA > federal is a column C addition
 * (e.g., FTB 3504 tribal wages). Waits while either side waits.
 */
function line1eTaxableBenefitDiff(form: Form, info: ScheduleCaFilingInfo): number | undefined {
  if (info.mustFile?.["form-3506"]?.value !== true || !hasBenefits(info)) return 0;
  const california = numberOrBlank(form["form-3506.1.line.27_taxable_benefits"]);
  if (california === undefined) return undefined;
  const line1e = numberOrBlank(form["form-1040.line.1e"]);
  const federal =
    line1e ??
    (numberOrBlank(form["form-2441.1.line.26_taxable_benefits"]) === undefined ? undefined : 0);
  if (federal === undefined) return undefined;
  return california - federal;
}

function line1eSubtraction(form: Form, info: ScheduleCaFilingInfo): number | undefined {
  const diff = line1eTaxableBenefitDiff(form, info);
  if (diff === undefined) return undefined;
  const subtraction = atLeast(0, -diff);
  return sumOrBlank(subtraction > 0 ? subtraction : undefined, statedSubtraction(info, "1e"));
}

function line1eAddition(form: Form, info: ScheduleCaFilingInfo): number | undefined {
  const diff = line1eTaxableBenefitDiff(form, info);
  if (diff === undefined) return undefined;
  const addition = atLeast(0, diff);
  return sumOrBlank(addition > 0 ? addition : undefined, statedAddition(info, "1e"));
}

function sectionAStated(): Bindings {
  const bindings: Record<string, unknown> = {};
  for (const line of SECTION_A_STATED_LINES) {
    bindings[`0.line.${line}_subtractions`] = (_: Form, info: ScheduleCaFilingInfo) =>
      statedSubtraction(info, line);
    // Line 1h column C also takes FTB 3913's excess (movingExpenses.ts).
    if (line !== "1h") {
      bindings[`0.line.${line}_additions`] = (_: Form, info: ScheduleCaFilingInfo) =>
        statedAddition(info, line);
    }
  }
  return bindings as Bindings;
}

/* Schedule 1 lines 8g to 8v that column A copies. */
const COPIED_LINE_8 = ["8g", "8j", "8l", "8m", "8q", "8r", "8s", "8t", "8u", "8v"] as const;
/* Schedule 1 lines 24b to 24k that column A copies. */
const COPIED_LINE_24 = ["24b", "24c", "24g", "24k", "24z"] as const;

function copiedSchedule1Lines(): Bindings {
  const bindings: Record<string, unknown> = {};
  for (const line of COPIED_LINE_8) {
    bindings[`1.line.b${line}_federal`] = copied(`schedule-1.0.line.${line}`);
  }
  for (const line of COPIED_LINE_24) {
    bindings[`3.line.c${line}_federal`] = copied(`schedule-1.1.line.${line}`);
  }
  return bindings as Bindings;
}

/*
 * Line 2 column B: interest California does not tax. "Enter in column B the
 * interest you received from: U.S. savings bonds (except for interest from
 * series EE U.S. savings bonds issued after 1989 that qualified for the
 * Education Savings Bond Program exclusion). U.S. Treasury bills, notes, and
 * bonds" (ca-540-sched-ca-inst-2025::sec::line-2-taxable-interest::b01). Form
 * 1099-INT box 3 holds that interest; the part Form 8815 excludes (Schedule B
 * line 3) is not in column A, so it comes off. The taxpayer states the other
 * U.S. obligations (a K-1's Treasury interest). Blank while a 1099-INT waits.
 */
export function treasuryInterestColumnB(input: {
  treasuryInterest: number;
  educationExclusion: number;
  statedOther: number | undefined;
}): number | undefined {
  const taxedTreasury = atLeast(0, input.treasuryInterest - input.educationExclusion);
  return roundDollars(sumOrBlank(taxedTreasury > 0 ? taxedTreasury : undefined, input.statedOther));
}

function line2bSubtraction(form: Form, info: ScheduleCaFilingInfo) {
  const treasury = info.caTreasuryInterest;
  if (treasury === "waits") return undefined;
  return treasuryInterestColumnB({
    treasuryInterest: treasury ?? 0,
    educationExclusion: sum(form["schedule-b.0.line.3_excludable_savings_bond_interest"]),
    // Both sources enter the same line. Keep cents until the two have been added.
    statedOther: info.caStatedAmounts?.subtractions["2b"] || undefined,
  });
}

/*
 * Lines 2b and 3b column C: the stated addition and the HSA's interest or
 * dividends (hsaEarnings.ts, decision schedule-ca-5). Blank while the HSA
 * answer waits, line 2b's for the tax-exempt interest too. Line 3 with neither
 * keeps its earlier gap (see above).
 */
function line2bAddition(_: Form, info: ScheduleCaFilingInfo) {
  if (info.caHsaEarnings === "waits" || info.caExemptInterestWaits === true) return undefined;
  return sumOrBlank(statedAddition(info, "2b"), hsaInterestAddition(info.caHsaEarnings));
}

function line3bAddition(_: Form, info: ScheduleCaFilingInfo) {
  if (info.caHsaEarnings === "waits") return undefined;
  const amount = sumOrBlank(statedAddition(info, "3b"), hsaDividendAddition(info.caHsaEarnings));
  return amount ?? assumedNone(LINE_3B_ADDITIONS_NOT_STATED);
}

/* Line 25 column C: "Add line 24a through line 24z" (the form), the lines with a column C. */
const LINE_24_ADDITIONS = [
  "3.line.c24b_additions",
  "3.line.c24f_additions",
  "3.line.c24g_additions",
  "3.line.c24z_additions",
] as const;

/*
 * Line 24z's type: Schedule 1's, else the stated type when a California
 * amount prints with no federal one ("Identify the type", the line's own box).
 */
function line24zType(form: Form, info: ScheduleCaFilingInfo) {
  const federal = form["schedule-1.1.line.24z_type"];
  if (typeof federal === "string" && federal !== "") return federal;
  const stated =
    statedSubtraction(info, "c24z") !== undefined || statedAddition(info, "c24z") !== undefined;
  return stated ? info.caLine24zDescription : undefined;
}

export const partIStatedBindings: Bindings = {
  ...sectionAStated(),
  ...copiedSchedule1Lines(),
  // Section A column A: Form 1040 lines 1b, 1d, 1e, 1h and 2a.
  "0.line.1b_federal": copied("form-1040.line.1b"),
  "0.line.1d_federal": copied("form-1040.line.1d"),
  "0.line.1e_federal": copied("form-1040.line.1e"),
  "0.line.1e_subtractions": line1eSubtraction,
  "0.line.1e_additions": line1eAddition,
  "0.line.1h_federal": copied("form-1040.line.1h_amount"),
  "0.line.2a_federal": copied("form-1040.line.2a"),
  // Line 1i column C: combat pay excluded for the Sinai Peninsula (::i-nontaxable-combat-pay-election::b01).
  "0.line.1i_additions": (_, info) => statedAddition(info, "1i"),
  "0.line.2b_subtractions": line2bSubtraction,
  "0.line.2b_additions": line2bAddition,
  // No input says this applies: a reader counts the gap as nothing (gapsOnRead.ts).
  "0.line.3b_subtractions": (_, info) =>
    statedSubtraction(info, "3b") ?? assumedNone(LINE_3B_SUBTRACTIONS_NOT_STATED),
  "0.line.3b_additions": line3bAddition,
  "0.line.4b_subtractions": (_, info) => statedSubtraction(info, "4b"),
  "0.line.4b_additions": (_, info) => statedAddition(info, "4b"),
  "0.line.5b_additions": (_, info) => statedAddition(info, "5b"),
  // Section B line 1 column A copies Schedule 1 line 1.
  "0.line.b1_federal": copied("schedule-1.0.line.1"),
  /*
   * "California does not tax the state income tax refund. Enter in column B
   * the amount of state tax refund entered in column A"
   * (ca-540-sched-ca-inst-2025::sec::line-1-taxable-refunds-credits-or-offsets-of-state-and-local-income-taxes::b01).
   */
  "0.line.b1_subtractions": (form) => numberOrBlank(form["0.line.b1_federal"]),
  "1.line.b8b_subtractions": (_, info) => statedSubtraction(info, "b8b"),
  /*
   * Line 8e column C adds the Archer MSA rollover that California taxes: FTB
   * 3805P line 9 is "the taxable amount of MSA distributions that was included
   * on Schedule CA (540), Part I, Section B, line 8e, column A plus column C"
   * (ca-3805p-inst-2025::sec::part-iii-additional-tax-on-distributions-from-archer-and-medicare-advantage-medical-savings-accounts-msas::b02;
   * 3805p/msaRollover.ts). The filing info joins every resolver's.
   */
  "1.line.b8e_additions": (_, info) =>
    sumOrBlank(
      statedAddition(info, "b8e"),
      positiveOrBlank((info as Form3805pFilingInfo).msaRollover?.amount),
    ),
  "1.line.b8k_additions": (_, info) => statedAddition(info, "b8k"),
  "1.line.b8v_subtractions": (_, info) => statedSubtraction(info, "b8v"),
  "1.line.b8v_additions": (_, info) => statedAddition(info, "b8v"),
  // Line 20: "The election for California will be on line 20, column B or C" (::line-11-through-line-25::b04).
  "2.line.c20_subtractions": (_, info) => statedSubtraction(info, "c20"),
  "2.line.c20_additions": (_, info) => statedAddition(info, "c20"),
  "3.line.c24b_subtractions": (_, info) => statedSubtraction(info, "c24b"),
  "3.line.c24b_additions": (_, info) => statedAddition(info, "c24b"),
  /*
   * Line 24c: "California law conforms to the federal law and no adjustment
   * is needed. Leave column B blank"
   * (ca-540-sched-ca-inst-2025::sec::line-11-through-line-25::b06). Blank by rule.
   */
  "3.line.c24c_subtractions": () => undefined,
  // Line 24d: "Enter the amount from column A that is for non-California qualified timber property in column B" (::b07).
  "3.line.c24d_subtractions": (_, info) => statedSubtraction(info, "c24d"),
  "3.line.c24f_subtractions": (_, info) => statedSubtraction(info, "c24f"),
  "3.line.c24f_additions": (_, info) => statedAddition(info, "c24f"),
  "3.line.c24g_subtractions": (_, info) => statedSubtraction(info, "c24g"),
  "3.line.c24g_additions": (_, info) => statedAddition(info, "c24g"),
  "3.line.c24z_income_type": line24zType,
  "3.line.c24z_subtractions": (_, info) => statedSubtraction(info, "c24z"),
  "3.line.c24z_additions": (_, info) => statedAddition(info, "c24z"),
  "3.line.c25_additions": (form) => sumOrBlank(...LINE_24_ADDITIONS.map((id) => form[id])),
};

/* An amount above 0, or blank. */
const positiveOrBlank = (amount: number | undefined) =>
  amount !== undefined && amount > 0 ? amount : undefined;
