/*
 * Parts II and III from the filing info and the other forms' lines. The form's
 * bindings and the lines that receive its results (Form 1040 lines 1f and 30,
 * Schedule 3 line 6c) read the same results, so an engine gap shows on both.
 */

import { numberOrBlank, sum } from "../../money.js";
import { unsupported, type Unsupported } from "../../types.js";
import type { Form1040FilingInfo } from "../1040/filingInfo.js";
import { withForm4563Line15 } from "../4563/results.js";
import type { Schedule1FilingInfo } from "../schedule-1/filingInfo.js";
import {
  puertoRicoExcludedIncome,
  puertoRicoWaits,
  type PuertoRicoInfo,
} from "../schedule-8812/puertoRico.js";
import type { Form8839FilingInfo } from "./filingInfo.js";
import { creditLimit, nonrefundableCredit, partII, type PartIIResult } from "./lines.js";
import { line25ModifiedAgi, partIII, type PartIIIResult } from "./partIII.js";

/* Any form's accessor: a full field id ("form-1040.line.11b") reads that line. */
export type LineReader = { readonly [fieldId: string]: unknown };

/* The full filing info carries the 1040's and Schedule 1's slots too. */
export type Info8839 = Form8839FilingInfo &
  PuertoRicoInfo &
  Pick<Form1040FilingInfo, "iraDistributions" | "pensionDistributions"> &
  Pick<Schedule1FilingInfo, "section67eWaits"> & { socialSecurityBenefits?: number };

const files = (info: Info8839, formId: string) => info.mustFile?.[formId]?.value === true;

export const form8839Files = (info: Info8839) => files(info, "form-8839");

/*
 * Lines 7 and 25 add the exclusion of income from Puerto Rico, Form 2555 lines
 * 45 and 50 and Form 4563 line 15 (irs-8839-inst-2025::sec::line-7::b01;
 * section 23(b)(2)(B): "without regard to sections 911, 931, and 933");
 * the Form 2555 part is a gap. Social security
 * benefits with an exclusion take the Pub. 915 worksheet for Form 1040 line 6b
 * (irs-1040-inst-2025::sec::use-the-social-security-benefits::b01), which is not modeled.
 */
export const SOCIAL_SECURITY_GAP =
  "Social security benefits with excluded employer adoption benefits: Form 1040 line 6b needs the Pub. 915 worksheet (irs-1040-inst-2025::sec::use-the-social-security-benefits::b01), which is not modeled.";

export function socialSecurityWithExclusion(info: Info8839): boolean {
  return (
    form8839Files(info) &&
    info.adoptionPartIII === "applies" &&
    info.socialSecurityBenefits !== undefined
  );
}

/*
 * "Exclusion of income from Puerto Rico" (line-7::b01; the MAGI Worksheet,
 * modified-adjusted-gross-income-magi-worksheet-line-25::b02): the stated
 * amount of a bona fide resident (the puerto_rico.residence fact Schedule 8812
 * line 2a reads), nothing without residence; undefined while it waits.
 */
function withPuertoRicoExclusion(amount: number | undefined, info: Info8839): number | undefined {
  if (amount === undefined || puertoRicoWaits(info)) return undefined;
  return sum(amount, puertoRicoExcludedIncome(info));
}

function magiGap(info: Info8839): string | undefined {
  if (files(info, "form-2555")) {
    return "Modified AGI adds Form 2555 lines 45 and 50 (irs-8839-inst-2025::sec::line-7::b01), which this line does not add yet.";
  }
  return socialSecurityWithExclusion(info) ? SOCIAL_SECURITY_GAP : undefined;
}

/* Part II, lines 2–16; blank when it is skipped or waits, or while Form 1040 line 11b is blank. */
export function partIIOf(form: LineReader, info: Info8839): PartIIResult | Unsupported | undefined {
  if (!form8839Files(info)) return undefined;
  if (info.adoptionGap) return unsupported(info.adoptionGap);
  if (info.adoptionPartII !== "applies") return undefined;
  const gap = magiGap(info);
  if (gap) return unsupported(gap);
  // Line 7: Form 1040 line 11b plus the Puerto Rico exclusion and Form 4563 line 15 (line-7::b01).
  const agi = withPuertoRicoExclusion(
    withForm4563Line15(numberOrBlank(form["form-1040.line.11b"]), info),
    info,
  );
  if (agi === undefined) return undefined;
  const inputs = (info.adoptionChildren ?? []).map(({ line2, line3, line5 }) => ({
    line2,
    line3,
    line5,
  }));
  return partII(inputs, agi, sum(info.adoptionCarryforward));
}

const WORKSHEET_B_GAP =
  "Schedule 8812 sends this filer to its Credit Limit Worksheet B (irs-1040s8-inst-2025::sec::line-13::b01), whose line 14 replaces Form 1040 line 19 here (irs-8839-inst-2025::sec::credit-limit-worksheet-line-17::b01); Worksheet B is not modeled.";

/*
 * Credit Limit Worksheet line 3 (irs-8839-inst-2025::sec::credit-limit-worksheet-line-17::b01),
 * each line with the form that sends it its amount.
 */
const CREDITS_BEFORE: ReadonlyArray<readonly [string, string]> = [
  ["form-1040.line.19", "schedule-8812"],
  ["schedule-3.0.line.1", "form-1116"],
  ["schedule-3.0.line.2", "form-2441"],
  ["schedule-3.0.line.3", "form-8863"],
  ["schedule-3.0.line.4", "form-8880"],
  ["schedule-3.0.line.5b", "form-5695"],
  ["schedule-3.0.line.6d", "schedule-r"],
  ["schedule-3.0.line.6f", "form-8936"],
  ["schedule-3.0.line.6g", "form-8396"],
  ["schedule-3.0.line.6l", "form-8978"],
  ["schedule-3.0.line.6m", "form-8936"],
];

/*
 * A line that reads a gap is blank behind it (gapsOnRead.ts), but a line that
 * waits reads as blank, and sum() would count it as 0. A credit line waits
 * when its form files, asks an answer, and the line is still blank.
 */
export const waitsOnForm = (form: LineReader, info: Info8839, lineId: string, formId: string) =>
  files(info, formId) &&
  (info.missingInputs?.[formId] ?? []).length > 0 &&
  numberOrBlank(form[lineId]) === undefined;

/* Lines 17 and 18 (the Credit Limit Worksheet); blank while the carryforward or 1040 line 18 is blank. */
export function creditLimitOf(
  form: LineReader,
  info: Info8839,
): { line17: number; line18: number } | Unsupported | undefined {
  const part = partIIOf(form, info);
  if (part === undefined || "unsupported" in part) return part;
  if (info.adoptionCarryforward === undefined) return undefined;
  const worksheetB =
    part.line16 > 0 &&
    !files(info, "form-2555") &&
    sum(form["schedule-8812.0.line.4_qualifying_children_under_17"]) > 0;
  if (worksheetB) return unsupported(WORKSHEET_B_GAP);
  const line18 = numberOrBlank(form["form-1040.line.18"]);
  if (line18 === undefined) return undefined;
  if (CREDITS_BEFORE.some(([id, formId]) => waitsOnForm(form, info, id, formId))) return undefined;
  const line17 = creditLimit(part.line16, line18, sum(...CREDITS_BEFORE.map(([id]) => form[id])));
  return { line17, line18: nonrefundableCredit(part.line16, line17) };
}

const WAGES_WITHOUT_1F = ["1a", "1b", "1c", "1d", "1e", "1g", "1h_amount"];
const OTHER_INCOME = ["2b", "3b", "4b", "5b", "6b", "7a"];
const ADJUSTMENTS = ["11", "12", "13", "14", "15", "16", "17", "18", "19a", "20", "23", "25"];

/*
 * The MAGI Worksheet lines that wait read as blank, and sum() would count
 * them as 0 (a gap is blank behind it, gapsOnRead.ts). As Form 1040 line 9
 * does: Schedule 1 line 10 while Schedule 1 files, and lines 4b and 5b while
 * their distributions are recorded; and Schedule 1 line 25 while line 24k
 * waits.
 */
function magiWaits(form: LineReader, info: Info8839): boolean {
  const blank = (id: string) => numberOrBlank(form[id]) === undefined;
  const scheduleOne =
    files(info, "schedule-1") && (blank("schedule-1.0.line.10") || info.section67eWaits === true);
  return (
    scheduleOne ||
    (info.iraDistributions !== undefined && blank("form-1040.line.4b")) ||
    (info.pensionDistributions !== undefined && blank("form-1040.line.5b"))
  );
}

/* Part III, lines 19–31; blank when it is skipped or waits. */
export function partIIIOf(
  form: LineReader,
  info: Info8839,
): PartIIIResult | Unsupported | undefined {
  if (!form8839Files(info)) return undefined;
  const gap = info.adoptionGap ?? info.adoptionPartIIIGap;
  if (gap) return unsupported(gap);
  if (info.adoptionPartIII !== "applies") return undefined;
  const magi = magiGap(info);
  if (magi) return unsupported(magi);
  if (magiWaits(form, info)) return undefined;
  const rows = info.adoptionChildren ?? [];
  const inputs = rows.map((row) => ({
    line19: row.line19,
    line20: row.line20,
    line22: row.line22,
    notExcludable: row.line22NotExcludable,
    takesLine21: row.takesLine21 === true,
  }));
  const line23 = sum(...rows.map((row) => row.line22));
  const modifiedAgi = line25ModifiedAgi({
    wagesWithoutLine1f: sum(...WAGES_WITHOUT_1F.map((line) => form[`form-1040.line.${line}`])),
    line23,
    otherIncome:
      sum(...OTHER_INCOME.map((line) => form[`form-1040.line.${line}`])) +
      sum(form["schedule-1.0.line.10"]),
    adjustments: sum(...ADJUSTMENTS.map((line) => form[`schedule-1.1.line.${line}`])),
  });
  // Line 25: the worksheet's line 6 "increase[d] ... by ... Form 4563, line 15" and "Any exclusion of income from Puerto Rico" (modified-adjusted-gross-income-magi-worksheet-line-25::b02).
  const line25 = withPuertoRicoExclusion(withForm4563Line15(modifiedAgi, info), info);
  return line25 === undefined ? undefined : partIII(inputs, line25);
}
