/*
 * Schedule L (Form 1118), Foreign Tax Redeterminations: one copy (plan.ts,
 * DECISIONS.md 1118-schedule-l-1). The rows are data and each part has one
 * function that names its fields, so the 317 fields come from the tables
 * below.
 *
 * MANUAL EDIT: every binding here is written by hand.
 */

import { defineForm, type FormSpec } from "../../defineForm.js";
import { roundDollars } from "../../money.js";
import { unsupported, type Unsupported } from "../../types.js";
import type { Form1118ScheduleLFilingInfo } from "./filingInfo.js";
import {
  isGap,
  type ChangeRow,
  type ContestRow,
  type Gap,
  type PartIVRow,
  type PayorRow,
  type ScheduleLPlan,
  type Slot,
  type YearBlock,
} from "./plan.js";
import type { Form1118ScheduleL } from "./types.js";

type Info = Form1118ScheduleLFilingInfo;
type Value = string | number | boolean | undefined;
type Binding = (form: unknown, info: Info) => Value | Unsupported;
type Amounts = NonNullable<PayorRow["amounts"]>;

const FORM_ID = "form-1118-schedule-l";
const CALENDAR_YEAR_LAST_TWO_DIGITS = "25";
const YEAR_LETTERS = ["a", "b"] as const;
const PAYOR_NUMBERS = [1, 2, 3] as const;
const CHANGE_NUMBERS = [1, 2] as const;
const CONTEST_NUMBERS = [1, 2, 3, 4, 5] as const;
const PAGES = [0, 1, 2, 3] as const;

/*
 * The earlier year's return figured again: "the taxpayer must file an amended
 * return for the tax year with respect to which the U.S. tax liability is
 * adjusted" (irs-1118-schl-inst-2025::sec::who-must-file::b01). Schedule C
 * (Form 1116) leaves the same columns unsupported.
 */
const CREDIT_AFTER_GAP =
  "Part III column 17 is the earlier year's foreign tax credit figured again after the redetermination (irs-1118-schl-inst-2025::sec::part-iii::b03): the engine figures only the 2025 return and prepares no amended return.";
const US_TAX_GAP =
  "Part IV is the earlier year's U.S. tax figured again with the redetermined credit, and its difference (irs-1118-schl-inst-2025::sec::part-iv::b01): the engine figures only the 2025 return and prepares no amended return.";
const FOREIGN_CORPORATION_GAP =
  "A foreign corporation's tax changed in this relation back year, so its inclusions and the taxes deemed paid are figured again on the earlier year's amended Forms 5471 and 1118 (irs-1118-inst-2025::sec::foreign-tax-redeterminations::b02): the engine prepares no amended return.";

const planOf = (info: Info): ScheduleLPlan | undefined => info.form1118ScheduleL;
const yes = (value: boolean) => (value ? true : undefined);
const dollars = (amount: number | undefined) => roundDollars(amount);

/* A field of one slot: unsupported when the whole schedule, part, or slot is a gap; blank with no plan or no row. */
function slotField<T>(
  slotOf: (plan: ScheduleLPlan) => Slot<T> | Gap | undefined,
  pick: (row: T) => Value | Unsupported,
): Binding {
  return (_, info) => {
    const plan = planOf(info);
    if (plan === undefined) return undefined;
    if (plan.gap !== undefined) return unsupported(plan.gap);
    const slot = slotOf(plan);
    if (slot === undefined) return undefined;
    return isGap(slot) ? unsupported(slot.gap) : pick(slot);
  };
}

/* "MM/DD" and "YY" of a "YYYY-MM-DD" date, as Form 1118's header prints them. */
const monthDay = (date: string) => `${date.slice(5, 7)}/${date.slice(8, 10)}`;
const twoDigitYear = (date: string) => date.slice(2, 4);

/* The header of page 1 (specific-instructions::b01, b02) and the name and EIN of every page. */
function headerBindings(): Record<string, Binding> {
  const filerHeader =
    (pick: (plan: ScheduleLPlan) => Value): Binding =>
    (_, info) => {
      const plan = planOf(info);
      return plan === undefined ? undefined : pick(plan);
    };
  const categoryHeader =
    (pick: (plan: ScheduleLPlan) => Value): Binding =>
    (_, info) => {
      const plan = planOf(info);
      if (plan === undefined) return undefined;
      return plan.gap !== undefined ? unsupported(plan.gap) : pick(plan);
    };
  const fiscal = (pick: (year: { beginning: string; ending: string }) => string): Binding =>
    filerHeader((plan) => (plan.header.fiscalYear ? pick(plan.header.fiscalYear) : undefined));
  const pages = PAGES.flatMap((page) => [
    [`${page}.header.name_of_corporation`, filerHeader((plan) => plan.header.name || undefined)],
    [`${page}.header.ein`, filerHeader((plan) => plan.header.identifyingNumber || undefined)],
  ]);
  return {
    ...Object.fromEntries(pages),
    "0.header.calendar_year": filerHeader((plan) =>
      plan.header.fiscalYear ? undefined : CALENDAR_YEAR_LAST_TWO_DIGITS,
    ),
    "0.header.tax_year_beginning": fiscal((year) => monthDay(year.beginning)),
    "0.header.tax_year_beginning_year": fiscal((year) => twoDigitYear(year.beginning)),
    "0.header.tax_year_ending": fiscal((year) => monthDay(year.ending)),
    "0.header.tax_year_ending_year": fiscal((year) => twoDigitYear(year.ending)),
    "0.header.a_separate_category": categoryHeader((plan) => plan.header.code),
    "0.header.b_sanctioned_country_code": categoryHeader((plan) =>
      plan.header.code === "901j" ? plan.header.country : undefined,
    ),
    "0.header.c_treaty_country_code": categoryHeader((plan) =>
      plan.header.code.startsWith("RBT") ? plan.header.country : undefined,
    ),
    "0.header.d_pre_2018_election": categoryHeader((plan) => yes(plan.header.poolingYearElection)),
  };
}

const amount = (pick: (each: Amounts) => number) => (row: PayorRow) =>
  row.amounts === undefined ? undefined : pick(row.amounts);

/* Columns 2a to 14 of a payor row; column 13 differs by part. */
const PAYOR_COLUMNS: Record<string, (row: PayorRow) => Value> = {
  col_2a: (row) => row.payorName,
  col_2b: (row) => row.payorId,
  col_2c: (row) => row.owner?.name,
  col_2d: (row) => row.owner?.id,
  col_3: (row) => row.country,
  col_4: (row) => row.date,
  col_5: (row) => row.foreignTaxYearEnd,
  col_6: amount((each) => each.col6),
  col_7: amount((each) => each.col7),
  col_8: amount((each) => each.col8),
  col_9: (row) => row.rate,
  col_10: amount((each) => each.col10),
  col_11: amount((each) => each.col11),
  col_12: amount((each) => each.col12),
  // "Check the box if the foreign tax redetermination changes the determination as to whether ... the high-tax exception" applies (part-i::b04).
  col_14: (row) => yes(row.highTaxExceptionChanged),
};

interface PayorPart {
  id: string;
  partOf: (plan: ScheduleLPlan) => Slot<YearBlock>[] | Gap;
  col13: (row: PayorRow) => Value;
}

const PART_I: PayorPart = {
  id: "0.part1",
  partOf: (plan) => plan.partI,
  // "Enter the reference ID number for contested foreign income tax, if applicable" (part-i::b03).
  col13: (row) => row.contestedTaxReferenceId,
};

const PART_II: PayorPart = {
  id: "1.part2",
  partOf: (plan) => plan.partII,
  // "Check the box if the foreign tax redetermination is a result of the ... 2-year rule" (part-ii::b02).
  col13: (row) => yes(row.twoYearRule),
};

/* "Subtotal by relation back year of taxpayer (add amounts in columns 10, 11, and 12)" (face-part-i::b02). */
const SUBTOTAL_COLUMNS = [
  ["col_10", "col10"],
  ["col_11", "col11"],
  ["col_12", "col12"],
] as const;

/* Part I or Part II: each relation back year A and B, its payors (1) to (3) and its subtotal. */
function payorBindings(part: PayorPart): Record<string, Binding> {
  const out: Record<string, Binding> = {};
  const columns = { ...PAYOR_COLUMNS, col_13: part.col13 };
  YEAR_LETTERS.forEach((letter, yearIndex) => {
    const block = (plan: ScheduleLPlan) => {
      const blocks = part.partOf(plan);
      return isGap(blocks) ? blocks : blocks[yearIndex];
    };
    const base = `${part.id}.${letter}`;
    out[`${base}_col_1`] = slotField(block, (each) => each.yearEnd);
    for (const [column, key] of SUBTOTAL_COLUMNS) {
      out[`${base}_subtotal_${column}`] = slotField(
        (plan) => {
          const found = block(plan);
          return found === undefined || isGap(found) ? found : found.subtotal;
        },
        (total) => total[key],
      );
    }
    PAYOR_NUMBERS.forEach((number, rowIndex) => {
      const row = (plan: ScheduleLPlan) => {
        const found = block(plan);
        return found === undefined || isGap(found) ? found : found.rows[rowIndex];
      };
      for (const [suffix, pick] of Object.entries(columns)) {
        out[`${base}${number}_${suffix}`] = slotField(row, pick);
      }
    });
  });
  return out;
}

/*
 * A redetermined amount: the earlier return's when no foreign corporation's
 * tax changed (QUESTIONS.md); blank while a row of the year does not say
 * whose tax changed (the fact is listed as missing).
 */
const redetermined =
  (pick: (entry: NonNullable<ChangeRow["original"]>) => number | undefined) =>
  (row: ChangeRow): Value | Unsupported => {
    if (row.foreignCorporationChanged === undefined) return undefined;
    return row.foreignCorporationChanged
      ? unsupported(FOREIGN_CORPORATION_GAP)
      : row.original && dollars(pick(row.original));
  };
const reported =
  (pick: (entry: NonNullable<ChangeRow["original"]>) => number | undefined) => (row: ChangeRow) =>
    row.original && dollars(pick(row.original));

/* Part III columns 1 to 17 (part-iii::b01–b03). */
const PART_III_COLUMNS: Record<string, (row: ChangeRow) => Value | Unsupported> = {
  col_1: (row) => row.yearEnd,
  col_2: (row) => (isGap(row.directTaxes) ? unsupported(row.directTaxes.gap) : row.directTaxes),
  col_3: reported((entry) => entry.directTaxes),
  col_4: redetermined((entry) => entry.inclusion951a1),
  col_5: reported((entry) => entry.inclusion951a1),
  col_6: redetermined((entry) => entry.deemedPaid960a),
  col_7: reported((entry) => entry.deemedPaid960a),
  col_8: redetermined((entry) => entry.inclusion951A),
  col_9: reported((entry) => entry.inclusion951A),
  col_10: redetermined((entry) => entry.deemedPaid960d),
  col_11: reported((entry) => entry.deemedPaid960d),
  col_12: redetermined((entry) => entry.deemedPaid960b1),
  col_13: reported((entry) => entry.deemedPaid960b1),
  col_14: redetermined((entry) => entry.deemedPaid902),
  col_15: reported((entry) => entry.deemedPaid902),
  col_16: reported((entry) => entry.creditClaimed),
  col_17: () => unsupported(CREDIT_AFTER_GAP),
};

/* Part IV columns 1 to 4 (part-iv::b01). */
const PART_IV_COLUMNS: Record<string, (row: PartIVRow) => Value | Unsupported> = {
  col_1: (row) => row.yearEnd,
  col_2: () => unsupported(US_TAX_GAP),
  col_3: (row) => dollars(row.usTaxLiability),
  col_4: () => unsupported(US_TAX_GAP),
};

/* Part III (relation back years) and Part IV (relation back years + other affected years). */
function changeBindings(): Record<string, Binding> {
  const out: Record<string, Binding> = {};
  CHANGE_NUMBERS.forEach((number, index) => {
    const part3Row = (plan: ScheduleLPlan) => plan.changes[index];
    const part4Row = (plan: ScheduleLPlan) => plan.partIV[index];
    for (const [suffix, pick] of Object.entries(PART_III_COLUMNS)) {
      out[`2.part3.row_${number}_${suffix}`] = slotField(part3Row, pick);
    }
    for (const [suffix, pick] of Object.entries(PART_IV_COLUMNS)) {
      out[`2.part4.row_${number}_${suffix}`] = slotField(part4Row, pick);
    }
  });
  return out;
}

/* Part V columns 1 to 10 (part-v::b01, b02). */
const PART_V_COLUMNS: Record<string, (row: ContestRow) => Value> = {
  col_1: (row) => row.relationBackYearEnd,
  col_2: (row) => row.payorName,
  col_3: (row) => row.referenceId,
  col_4: (row) => row.country,
  col_5: (row) => row.provisionalCredit,
  // "Check the box in column 6 if the contest is still ongoing, and ... in column 7 if the contest was resolved" (part-v::b01).
  col_6: (row) => yes(!row.resolved),
  col_7: (row) => yes(row.resolved),
  col_8: (row) => row.dateResolved,
  col_9: (row) => row.taxRefunded,
  col_10: (row) => row.additionalTaxPaid,
};

function contestBindings(): Record<string, Binding> {
  const out: Record<string, Binding> = {};
  CONTEST_NUMBERS.forEach((number, index) => {
    for (const [suffix, pick] of Object.entries(PART_V_COLUMNS)) {
      out[`3.part5.row_${number}_${suffix}`] = slotField((plan) => plan.partV[index], pick);
    }
  });
  return out;
}

export function register(): void {
  const bindings = {
    ...headerBindings(),
    ...payorBindings(PART_I),
    ...payorBindings(PART_II),
    ...changeBindings(),
    ...contestBindings(),
  };
  defineForm<Form1118ScheduleL, Info>(FORM_ID, {
    bindings: bindings as FormSpec<Form1118ScheduleL, Info>["bindings"],
  });
}
