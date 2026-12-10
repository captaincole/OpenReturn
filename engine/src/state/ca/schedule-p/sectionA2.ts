/*
 * Schedule P (540) Part III, Section A2 lines 6 to 9: FTB 3541's original
 * (223) and new (237) motion picture credits, then FTB 3807's LAMBRA credit
 * (198; the DECISION in 3807/creditUsed.ts), then FTB 3831's Homeless Hiring
 * Tax Credit (244; the DECISION in 3831/creditUsed.ts), then FTB 3554's New Employment
 * Credit (234; the DECISION in 3554/creditUsed.ts), then FTB 3814's new
 * donated fresh fruits or vegetables credit (238; the DECISION in
 * 3814/creditUsed.ts), then FTB 3821's cannabis equity tax credit (247; the
 * DECISION in 3821/creditUsed.ts), then FTB 3820's high-road cannabis credit (246; the
 * DECISION in 3820/creditUsed.ts), then FTB 3808's MEA hiring credit carryover (211; the
 * DECISION in 3808/creditUsed.ts), then FTB 3548's disabled access credit (205) and FTB
 * 3547's donated agricultural products transportation credit (204; the
 * DECISIONs in 3548/creditUsed.ts and 3547/creditUsed.ts), then FTB 3540's
 * Section A2 credits (the DECISION in 3540/repealedCredits.ts).
 * Each "cannot reduce regular tax
 * below TMT" (ca-3541-inst-2025::sec::c-limitations::b01) and offsets tax in
 * Section A2 (ca-540-sched-p-inst-2025::sec::credit-table::b01, ::b02, ::b06).
 * Column (b) is the smaller of column (a) and the previous line's column (c):
 * line 5, else line 4, else line 3, the tax over TMT. A line 3 of 0 leaves
 * column (b) at 0 and the whole credit in column (d) (::section-a-instructions::b01).
 * Columns follow ::column-a-through-column-d-instructions::b01 (3804-cr/lines.ts,
 * scheduleCreditRow). A line with no credit is blank.
 */

import type { BindingFn, FormAccessor } from "../../../defineForm.js";
import { unsupported, type Unsupported } from "../../../types.js";
import { repealedCreditsOffered } from "../3540/creditUsed.js";
import type { Form3540FilingInfo } from "../3540/filingInfo.js";
import { filmCreditsAvailable } from "../3541/creditUsed.js";
import type { Form3541FilingInfo } from "../3541/filingInfo.js";
import { agTransportCreditCap, agTransportCreditOffered } from "../3547/creditUsed.js";
import type { Form3547FilingInfo } from "../3547/filingInfo.js";
import { AG_TRANSPORT_CREDIT_CODE, AG_TRANSPORT_CREDIT_NAME } from "../3547/lines.js";
import {
  disabledAccessCreditCap,
  disabledAccessCreditOffered,
  disabledAccessScheduleLine,
} from "../3548/creditUsed.js";
import type { Form3548FilingInfo } from "../3548/filingInfo.js";
import { DISABLED_ACCESS_CREDIT_CODE, DISABLED_ACCESS_CREDIT_NAME } from "../3548/lines.js";
import { newEmploymentCreditCap, newEmploymentCreditOffered } from "../3554/creditUsed.js";
import type { Form3554FilingInfo } from "../3554/filingInfo.js";
import { NEW_EMPLOYMENT_CREDIT_CODE, NEW_EMPLOYMENT_CREDIT_NAME } from "../3554/lines.js";
import { type CreditRow } from "../3804-cr/lines.js";
import {
  lambraCreditCap,
  lambraCreditOffered,
  type Info as Form3807Info,
} from "../3807/figures.js";
import { LAMBRA_CREDIT_CODE, LAMBRA_CREDIT_NAME } from "../3807/lines.js";
import { meaCreditOffered } from "../3808/figures.js";
import { MEA_CREDIT_CODE, MEA_CREDIT_NAME } from "../3808/lines.js";
import { freshFruitCreditOffered } from "../3814/creditUsed.js";
import type { Form3814FilingInfo } from "../3814/filingInfo.js";
import { FRESH_FRUIT_CREDIT_CODE, FRESH_FRUIT_CREDIT_NAME } from "../3814/lines.js";
import {
  HIGH_ROAD_CREDIT_CODE,
  HIGH_ROAD_CREDIT_NAME,
  highRoadCreditOffered,
} from "../3820/creditUsed.js";
import { cannabisEquityCreditOffered } from "../3821/creditUsed.js";
import type { Form3821FilingInfo } from "../3821/filingInfo.js";
import { CANNABIS_EQUITY_CREDIT_CODE, CANNABIS_EQUITY_CREDIT_NAME } from "../3821/lines.js";
import { homelessHiringCreditOffered } from "../3831/creditUsed.js";
import { HOMELESS_HIRING_CREDIT_CODE, HOMELESS_HIRING_CREDIT_NAME } from "../3831/lines.js";
import {
  BUSINESS_USED_BEFORE_A2,
  businessCreditRoom,
  businessCreditRows,
} from "./businessCreditLimit.js";
import type { SchedulePFilingInfo } from "./filingInfo.js";
import { isGap, lastBalance } from "./gaps.js";
import type { ScheduleP } from "./types.js";

export type SectionA2Info = SchedulePFilingInfo &
  Form3541FilingInfo &
  Form3807Info &
  Form3548FilingInfo &
  Form3547FilingInfo &
  Form3554FilingInfo &
  Form3814FilingInfo &
  Form3821FilingInfo &
  Form3540FilingInfo;
type Info = SectionA2Info;
type Bindings = Partial<{ [K in keyof ScheduleP]: BindingFn<ScheduleP, Info, K> }>;
type Form = FormAccessor<ScheduleP>;

/*
 * The four coded lines of Section A2 (the form; line 10 is the prior year AMT
 * credit, partIII.ts). Line 9 takes the fourth credit, and every Section A2
 * credit form reads lines 6 to 9.
 */
const SECTION_A2_LINES = [6, 7, 8, 9] as const;
type A2Line = (typeof SECTION_A2_LINES)[number];

/*
 * One Section A2 credit: its code, name and column (a), and the most column
 * (b) may take when it came through a disregarded single member LLC
 * (../disregardedEntityCredit.ts).
 */
interface A2Credit {
  code: string;
  name: string;
  available: number;
  cap?: number;
}

/* The LLC caps of the Section A2 credits that have one (each form's creditUsed.ts or figures.ts). */
interface A2Caps {
  lambra: number;
  newEmployment: number;
  agTransport: number;
}

/* The caps, read once the credits are offered; a gap; undefined while one waits. */
function sectionA2Caps(form: Form, info: Info): A2Caps | Unsupported | undefined {
  const read = (fieldId: string) => form[fieldId];
  const lambra = lambraCreditCap(read, info);
  if (lambra === undefined || isGap(lambra)) return lambra;
  const newEmployment = newEmploymentCreditCap(read, info);
  if (newEmployment === undefined || isGap(newEmployment)) return newEmployment;
  const agTransport = agTransportCreditCap(read, info);
  if (agTransport === undefined || isGap(agTransport)) return agTransport;
  return { lambra, newEmployment, agTransport };
}

/*
 * Five or more Section A2 credits: the form prints four coded lines and the
 * instructions name no continuation statement, which the engine does not write.
 */
const MORE_CREDITS_THAN_LINES =
  "The return has more Section A2 credits than lines 6 to 9 hold (FTB 3541's original and new credits, FTB 3807's, FTB 3831's, FTB 3554's, FTB 3814's, FTB 3821's, FTB 3820's, FTB 3808's, FTB 3548's, FTB 3547's and FTB 3540's); the engine writes no statement for the rest.";

const BALANCES_BEFORE_A2: Array<keyof ScheduleP> = [
  "1.part3.5_child_dependent_care_credit_col_c",
  "1.part3.4_prison_inmate_labor_credit_col_c",
  "1.part3.3_excess_tax_offset_by_credits_col_c",
];

/* A gap on line 5, 4 or 3 is this balance's gap (law audit schedule-p-F6). */
const balanceBeforeA2 = (form: Form): number | Unsupported | undefined =>
  lastBalance(form, BALANCES_BEFORE_A2);

/* The film credits of Section A2, then the LAMBRA credit, FTB 3831's, FTB 3554's, FTB 3814's, FTB 3821's, FTB 3820's, FTB 3808's, FTB 3548's and FTB 3547's credits when above 0. */
function sectionA2Credits(form: Form, info: Info): A2Credit[] | Unsupported | undefined {
  const film = filmCreditsAvailable(info);
  if (film === undefined || isGap(film)) return film;
  const lambra = lambraCreditOffered((fieldId) => form[fieldId], info);
  if (lambra === undefined || isGap(lambra)) return lambra;
  const homelessHiring = homelessHiringCreditOffered((fieldId) => form[fieldId], info);
  if (homelessHiring === undefined || isGap(homelessHiring)) return homelessHiring;
  const newEmployment = newEmploymentCreditOffered((fieldId) => form[fieldId], info);
  if (newEmployment === undefined || isGap(newEmployment)) return newEmployment;
  const freshFruit = freshFruitCreditOffered((fieldId) => form[fieldId], info);
  if (freshFruit === undefined || isGap(freshFruit)) return freshFruit;
  const cannabisEquity = cannabisEquityCreditOffered((fieldId) => form[fieldId], info);
  if (cannabisEquity === undefined || isGap(cannabisEquity)) return cannabisEquity;
  // FTB 3820's credit (246) after FTB 3814's (the DECISION in 3820/creditUsed.ts).
  const highRoad = highRoadCreditOffered((fieldId) => form[fieldId], info);
  if (highRoad === undefined || isGap(highRoad)) return highRoad;
  const mea = meaCreditOffered((fieldId) => form[fieldId], info);
  if (mea === undefined || isGap(mea)) return mea;
  const disabledAccess = disabledAccessA2Credit(form, info);
  if (disabledAccess === undefined || isGap(disabledAccess)) return disabledAccess;
  const agTransport = agTransportCreditOffered((fieldId) => form[fieldId], info);
  if (agTransport === undefined || isGap(agTransport)) return agTransport;
  // FTB 3540's Section A2 credits after them (3540/repealedCredits.ts, the DECISION).
  const repealed = repealedCreditsOffered((fieldId) => form[fieldId], info, "A2");
  if (repealed === undefined || isGap(repealed)) return repealed;
  const caps = sectionA2Caps(form, info);
  if (caps === undefined || isGap(caps)) return caps;
  return [
    ...film
      .filter((credit) => credit.program.section === "A2")
      .map((credit) => ({
        code: credit.program.code,
        name: credit.program.name,
        available: credit.available,
      })),
    ...(lambra > 0
      ? [
          {
            code: LAMBRA_CREDIT_CODE,
            name: LAMBRA_CREDIT_NAME,
            available: lambra,
            cap: caps.lambra,
          },
        ]
      : []),
    ...(homelessHiring > 0
      ? [
          {
            code: HOMELESS_HIRING_CREDIT_CODE,
            name: HOMELESS_HIRING_CREDIT_NAME,
            available: homelessHiring,
          },
        ]
      : []),
    ...(newEmployment > 0
      ? [
          {
            code: NEW_EMPLOYMENT_CREDIT_CODE,
            name: NEW_EMPLOYMENT_CREDIT_NAME,
            available: newEmployment,
            cap: caps.newEmployment,
          },
        ]
      : []),
    ...(freshFruit > 0
      ? [{ code: FRESH_FRUIT_CREDIT_CODE, name: FRESH_FRUIT_CREDIT_NAME, available: freshFruit }]
      : []),
    ...(cannabisEquity > 0
      ? [
          {
            code: CANNABIS_EQUITY_CREDIT_CODE,
            name: CANNABIS_EQUITY_CREDIT_NAME,
            available: cannabisEquity,
          },
        ]
      : []),
    ...(highRoad > 0
      ? [{ code: HIGH_ROAD_CREDIT_CODE, name: HIGH_ROAD_CREDIT_NAME, available: highRoad }]
      : []),
    ...(mea > 0 ? [{ code: MEA_CREDIT_CODE, name: MEA_CREDIT_NAME, available: mea }] : []),
    ...disabledAccess,
    ...(agTransport > 0
      ? [
          {
            code: AG_TRANSPORT_CREDIT_CODE,
            name: AG_TRANSPORT_CREDIT_NAME,
            available: agTransport,
            cap: caps.agTransport,
          },
        ]
      : []),
    ...repealed.map(({ code, name, available, cap }) => ({ code, name, available, cap })),
  ];
}

/*
 * FTB 3548's disabled access credit (205), after the LAMBRA credit and before
 * FTB 3547's credit (the DECISION in 3548/creditUsed.ts); none with no credit.
 * When four or more preceding credits fill lines 6 to 9, disabledAccessScheduleLine
 * returns a gap because Section A2 has no fifth coded line.
 */
function disabledAccessA2Credit(form: Form, info: Info): A2Credit[] | Unsupported | undefined {
  const read = (fieldId: string) => form[fieldId];
  const offered = disabledAccessCreditOffered(read, info);
  if (offered === undefined || isGap(offered)) return offered;
  if (offered <= 0) return [];
  const line = disabledAccessScheduleLine(read, info);
  if (line === undefined || isGap(line)) return line;
  const cap = disabledAccessCreditCap(read, info);
  if (cap === undefined || isGap(cap)) return cap;
  const name = DISABLED_ACCESS_CREDIT_NAME;
  return [{ code: DISABLED_ACCESS_CREDIT_CODE, name, available: offered, cap }];
}

/*
 * Whether a Section A2 credit's amount waits for an answer: lines 6 to 9 are
 * blank then, as they are with no credit. FTB 3510 line 34 reads it.
 */
export const sectionA2CreditsWait = (form: FormAccessor<object>, info: Info): boolean =>
  sectionA2Credits(form as Form, info) === undefined;

/* Each credit's row, within the business credit limitation that line 4 leaves (businessCreditLimit.ts). */
function sectionA2Rows(form: Form, credits: A2Credit[]) {
  const balance = balanceBeforeA2(form);
  if (balance === undefined || isGap(balance)) return balance;
  const room = businessCreditRoom(form, BUSINESS_USED_BEFORE_A2);
  if (isGap(room)) return room;
  return businessCreditRows(credits, balance, room);
}

const column =
  (line: A2Line, pick: (credit: A2Credit, row: CreditRow, info: Info) => unknown) =>
  (form: Form, info: Info) => {
    const index = SECTION_A2_LINES.indexOf(line);
    const credits = sectionA2Credits(form, info);
    if (credits === undefined || isGap(credits)) return credits;
    if (credits.length > SECTION_A2_LINES.length) return unsupported(MORE_CREDITS_THAN_LINES);
    /*
     * A line with no credit is blank by rule: "Complete column (a) through
     * column (d) for each line on which you are taking a credit"
     * (ca-540-sched-p-inst-2025::sec::to-complete-part-iii::b01).
     */
    if (credits.length <= index) return undefined;
    const rows = sectionA2Rows(form, credits);
    if (rows === undefined || isGap(rows)) return rows;
    return pick(rows[index].credit, rows[index].row, info);
  };

function lineBindings(line: A2Line): Bindings {
  const key = (suffix: string) => `2.part3.${line}_${suffix}`;
  return {
    [key("credit_code")]: column(line, (credit) => credit.code),
    [key("credit_name")]: column(line, (credit) => credit.name),
    [key("credit_amount_col_a")]: column(line, (_, row) => row.available),
    [key("credit_used_col_b")]: column(line, (_, row) => row.used),
    [key("tax_balance_col_c")]: column(line, (_, row) => row.balance),
    // Column (d): column (a) less column (b), also in a credit's last year (DECISION 3540-1, 3540/bindings.ts).
    [key("credit_carryover_col_d")]: column(line, (_, row) => row.carryover),
  } as Bindings;
}

export const sectionA2FilmCreditRows: Bindings = Object.assign(
  {},
  ...SECTION_A2_LINES.map(lineBindings),
);
