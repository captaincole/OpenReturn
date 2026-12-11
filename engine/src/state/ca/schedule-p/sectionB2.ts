/*
 * Schedule P (540) Part III, Section B2 lines 16 to 19: FTB 3541's program
 * 3.0, soundstage filming and program 4.0 credits (codes 239, 245, 248), FTB
 * 3805Z's enterprise zone credit carryovers (code 176), FTB 3809's TTA credit
 * carryovers (code 210), FTB 3531's California Competes Tax Credit (code
 * 233), FTB 3592's College Access Tax Credit (code 235), FTB
 * 3835's State Historic Rehabilitation Tax Credit (code 243), FTB
 * 3503's natural heritage preservation credit (code 213), FTB 3540's Section
 * B2 credits (the DECISION in 3540/repealedCredits.ts), then
 * the California passive credits that FTB 3801-CR allows, one code a line ("Do not enter the same
 * credit code or name on more than one line within a section",
 * ca-540-sched-p-inst-2025::sec::to-complete-part-iii::b01). The low-income
 * housing (172), research (183) and orphan drug (185) credits offset tax in
 * Section B2 (ca-540-sched-p-inst-2025::sec::credit-table::b02, ::b03, ::b06).
 * Columns (a) to (d) follow the column rules (3804-cr/lines.ts,
 * scheduleCreditRow). A line with no credit is blank.
 */

import type { BindingFn, FormAccessor } from "../../../defineForm.js";
import { isGap } from "../../../federal/3800/cells.js";
import { unsupported, type Unsupported } from "../../../types.js";
import { naturalHeritageSectionB2Credit } from "../3503/creditUsed.js";
import type { Form3503FilingInfo } from "../3503/filingInfo.js";
import { competesSectionB2Credit } from "../3531/creditUsed.js";
import { repealedCreditsOffered } from "../3540/creditUsed.js";
import type { Form3540FilingInfo } from "../3540/filingInfo.js";
import { filmSectionB2Credits } from "../3541/creditUsed.js";
import type { Form3541FilingInfo } from "../3541/filingInfo.js";
import { PROGRAM_4_0_CODE } from "../3541/lines.js";
import { program40ElectedRefundable } from "../3541/partIV.js";
import { collegeAccessSectionB2Credit } from "../3592/creditUsed.js";
import type { Form3592FilingInfo } from "../3592/filingInfo.js";
import { passiveCreditsAllowed, type PassiveCreditTaken } from "../3801-cr/creditUsed.js";
import type { Form3801CRInfo } from "../3801-cr/filingInfo.js";
import { type CreditRow } from "../3804-cr/lines.js";
import { enterpriseZoneRefundable, enterpriseZoneSectionB2Credits } from "../3805z/creditUsed.js";
import type { Info as Form3805ZInfo } from "../3805z/figures.js";
import { ENTERPRISE_ZONE_CREDIT_CODE } from "../3805z/lines.js";
import { ttaSectionB2Credit } from "../3809/creditUsed.js";
import type { Form3809FilingInfo } from "../3809/filingInfo.js";
import { historicRehabSectionB2Credit } from "../3835/creditUsed.js";
import type { Form3835FilingInfo } from "../3835/filingInfo.js";
import {
  BUSINESS_USED_BEFORE_B2,
  businessCreditRoom,
  businessCreditRows,
} from "./businessCreditLimit.js";
import type { SchedulePFilingInfo } from "./filingInfo.js";
import { lastBalance } from "./gaps.js";
import type { ScheduleP } from "./types.js";

type Info = SchedulePFilingInfo &
  Form3801CRInfo &
  Form3541FilingInfo &
  Form3805ZInfo &
  Form3809FilingInfo &
  Form3592FilingInfo &
  Form3835FilingInfo &
  Form3503FilingInfo &
  Form3540FilingInfo;
type Bindings = Partial<{ [K in keyof ScheduleP]: BindingFn<ScheduleP, Info, K> }>;
type Form = FormAccessor<ScheduleP>;
/*
 * The four coded lines of Section B2 (the form). Line 19 takes the fourth
 * credit, and every Section B2 credit form reads lines 16 to 19.
 */
const SECTION_B2_LINES = [16, 17, 18, 19] as const;
type SectionB2Line = (typeof SECTION_B2_LINES)[number];

/* Five or more Section B2 credits: four coded lines, and no continuation statement the engine writes. */
const TOO_MANY_B2_CREDITS = unsupported(
  "The return has more Section B2 credits than lines 16 to 19 hold (FTB 3541's, FTB 3805Z's, FTB 3809's, FTB 3531's, FTB 3592's, FTB 3835's, FTB 3503's, FTB 3540's and FTB 3801-CR's); the engine writes no statement for the rest.",
);

/* Section B1 lines 12 to 15, bottom up, then line 11: the balance before line 16. */
const BALANCES_BEFORE_B2: Array<keyof ScheduleP> = [
  "2.part3.15_renters_tax_balance_col_c",
  "2.part3.14_senior_hoh_tax_balance_col_c",
  "2.part3.13_dependent_parent_tax_balance_col_c",
  "2.part3.12_joint_custody_hoh_tax_balance_col_c",
  "2.part3.11_tax_balance_col_c",
];

/* A gap on an earlier row is this balance's gap (law audit schedule-p-F6). */
const balanceBeforeB2 = (form: Form): number | Unsupported | undefined =>
  lastBalance(form, BALANCES_BEFORE_B2);

/* `cap`: the most column (b) may take, for a credit through a disregarded LLC (../disregardedEntityCredit.ts). */
type SectionB2Credit = Pick<PassiveCreditTaken, "name" | "allowed" | "cap"> & { code: string };

/*
 * The credits of lines 16 to 19 in order: FTB 3541's motion picture credits
 * first, then FTB 3805Z's enterprise zone credit, then FTB 3809's TTA credit,
 * then FTB 3592's College Access Tax Credit, then FTB 3835's State Historic
 * Rehabilitation Tax Credit, then FTB 3503's natural heritage
 * preservation credit, then FTB 3801-CR's passive credits (3541/creditUsed.ts,
 * decision A75; 3805z/creditUsed.ts; 3809/creditUsed.ts; 3592/creditUsed.ts;
 * 3835/creditUsed.ts; 3503/creditUsed.ts).
 */
function sectionB2Credits(form: Form, info: Info): SectionB2Credit[] | Unsupported | undefined {
  const read = (fieldId: string) => form[fieldId];
  const passive = passiveCreditsAllowed(read, info);
  if (passive === undefined || isGap(passive)) return passive;
  const film = filmSectionB2Credits(info);
  if (film === undefined || isGap(film)) return film;
  const enterpriseZone = enterpriseZoneSectionB2Credits(read, info);
  if (enterpriseZone === undefined || isGap(enterpriseZone)) return enterpriseZone;
  const tta = ttaSectionB2Credit(read, info);
  if (tta === undefined || isGap(tta)) return tta;
  const ttaRows = tta === null ? [] : [tta];
  // FTB 3531's California Competes Tax Credit after it (the DECISION 3531-2 in 3531/creditUsed.ts).
  const competes = competesSectionB2Credit(read, info);
  if (competes === undefined || isGap(competes)) return competes;
  const competesRows = competes === null ? [] : [competes];
  const collegeAccess = collegeAccessSectionB2Credit(read, info);
  if (collegeAccess === undefined || isGap(collegeAccess)) return collegeAccess;
  const collegeAccessRows = collegeAccess === null ? [] : [collegeAccess];
  // FTB 3835's State Historic Rehabilitation Tax Credit after it (3835/creditUsed.ts).
  const historicRehab = historicRehabSectionB2Credit(read, info);
  if (historicRehab === undefined || isGap(historicRehab)) return historicRehab;
  const historicRehabRows = historicRehab === null ? [] : [historicRehab];
  // FTB 3503's natural heritage preservation credit after the College Access credit (3503/creditUsed.ts).
  const heritage = naturalHeritageSectionB2Credit(read, info);
  if (heritage === undefined || isGap(heritage)) return heritage;
  const heritageRows = heritage === null ? [] : [heritage];
  // FTB 3540's Section B2 credits after it, before the passive credits (3540/repealedCredits.ts).
  const repealed = repealedCreditsOffered(read, info, "B2");
  if (repealed === undefined || isGap(repealed)) return repealed;
  const repealedRows = repealed.map(({ code, name, available, cap }) => ({
    code,
    name,
    allowed: available,
    cap,
  }));
  const count =
    film.length +
    enterpriseZone.length +
    ttaRows.length +
    competesRows.length +
    collegeAccessRows.length +
    historicRehabRows.length +
    heritageRows.length +
    repealedRows.length +
    passive.length;
  if (count > SECTION_B2_LINES.length) return TOO_MANY_B2_CREDITS;
  return [
    ...film.map(({ program, available }) => ({
      code: program.code,
      name: program.name,
      allowed: available,
    })),
    ...enterpriseZone.map(({ code, name, allowed }) => ({ code, name, allowed })),
    ...ttaRows,
    ...competesRows,
    ...collegeAccessRows,
    ...historicRehabRows,
    ...heritageRows,
    ...repealedRows,
    ...passive,
  ];
}

/* The filing info the Section B2 rows read (Section C reads them too). */
export type SectionB2Info = Info;

/* Each credit's row in order: column (b) of a row is the smaller of (a) and the previous (c). */
export function sectionB2Rows(
  form: Form,
  info: Info,
): Array<{ credit: SectionB2Credit; row: CreditRow }> | Unsupported | undefined {
  const credits = sectionB2Credits(form, info);
  if (credits === undefined || isGap(credits)) return credits;
  if (credits.length === 0) return [];
  const balance = balanceBeforeB2(form);
  if (balance === undefined || isGap(balance)) return balance;
  // The business credit limitation that line 4 and Section A2 leave (businessCreditLimit.ts).
  const room = businessCreditRoom(form, BUSINESS_USED_BEFORE_B2);
  if (isGap(room)) return room;
  const offered = credits.map((credit) => ({ ...credit, available: credit.allowed }));
  return businessCreditRows(offered, balance, room).map(({ credit, row }) => ({
    credit: { code: credit.code, name: credit.name, allowed: credit.allowed },
    row,
  }));
}

/* One field of line `line`: the credit's value, else blank. */
const column =
  (line: SectionB2Line, pick: (credit: SectionB2Credit, row: CreditRow) => unknown) =>
  (form: Form, info: Info) => {
    const index = SECTION_B2_LINES.indexOf(line);
    const allowed = sectionB2Credits(form, info);
    if (allowed === undefined || isGap(allowed)) return allowed;
    // Blank with no credit: ca-540-sched-p-inst-2025::sec::to-complete-part-iii::b01 (sectionA2.ts).
    if (allowed.length <= index) return undefined;
    const rows = sectionB2Rows(form, info);
    if (rows === undefined || isGap(rows)) return rows;
    return pick(rows[index].credit, rows[index].row);
  };

/*
 * Column (d): column (a) less column (b). For the program 4.0 credit, also
 * less the part elected refundable on FTB 3541 Part IV, which is not carried
 * over (3541/partIV.ts).
 *
 * DECISION (2026-11-26, by the author): column (d) of the program 4.0 credit
 * leaves out the credit elected refundable on FTB 3541 Part IV.
 * - Schedule P (540) column (d): subtract "the amount in column (b) and any
 *   business credit amount elected to be refundable, in future years, on form
 *   FTB 3870, if applicable" (ca-540-sched-p-inst-2025::sec::column-a-through-column-d-instructions::b01).
 * - FTB 3541 line 13: "Do not include any amount you will be electing as a
 *   refundable credit on form FTB 3870 or amounts included in Part IV"
 *   (ca-3541-inst-2025::sec::part-ii-carryover-computation::b03).
 * The engine follows FTB 3541: the credit's own form says what carries over,
 * and column (d) then equals its line 13. The enterprise zone credit (code
 * 176) likewise leaves out FTB 3805Z line 1d, the part the limitation
 * disallowed and the taxpayer elects refundable.
 */
const carryoverColumn = (line: SectionB2Line) => (form: Form, info: Info) => {
  const picked = column(line, (credit, row) => ({ credit, row }))(form, info);
  if (picked === undefined || isGap(picked)) return picked;
  const { credit, row } = picked as { credit: SectionB2Credit; row: CreditRow };
  const read = (fieldId: string) => form[fieldId];
  if (credit.code === ENTERPRISE_ZONE_CREDIT_CODE) {
    const refundable = enterpriseZoneRefundable(read, info);
    return typeof refundable === "number" ? row.carryover - refundable : refundable;
  }
  if (credit.code !== PROGRAM_4_0_CODE) return row.carryover;
  const elected = program40ElectedRefundable(read, info);
  return typeof elected === "number" ? row.carryover - elected : elected;
};

function lineBindings(line: SectionB2Line): Bindings {
  const key = (suffix: string) => `3.part3.${line}_${suffix}`;
  return {
    [key("credit_code")]: column(line, (credit) => credit.code),
    [key("credit_name")]: column(line, (credit) => credit.name),
    [key("credit_amount_col_a")]: column(line, (_, row) => row.available),
    [key("credit_used_col_b")]: column(line, (_, row) => row.used),
    [key("tax_balance_col_c")]: column(line, (_, row) => row.balance),
    [key("credit_carryover_col_d")]: carryoverColumn(line),
  } as Bindings;
}

export const sectionB2PassiveCreditRows: Bindings = Object.assign(
  {},
  ...SECTION_B2_LINES.map(lineBindings),
);
