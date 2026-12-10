/*
 * FTB 3540, Credit Carryover and Recapture Summary. Part I lists each repealed
 * credit the return carries over, in the order Schedule P (540) uses them
 * (repealedCredits.ts): its code, name and the carryover from last year
 * (column (c)), the part used this year (column (d), creditUsed.ts) and the
 * rest carried to later years (column (g)). Part II recaptures the farmworker
 * housing and environmental tax credits (recapture.ts); Form 540 line 63 adds
 * column (c).
 */

import { defineForm, type BindingFn, type FormAccessor } from "../../../defineForm.js";
import { namesOnCaliforniaReturn } from "../../../federal/returnNames.js";
import type { Unsupported } from "../../../types.js";
import { withRdpPartnerGaps } from "../schedule-rdp/rdpFiling.js";
import {
  repealedCreditColumnC,
  repealedCreditsOffered,
  repealedCreditsUsed,
  sectionCUsed,
  type RepealedCreditOffer,
} from "./creditUsed.js";
import type { Form3540FilingInfo } from "./filingInfo.js";
import { ASSIGNED_CREDIT_OF_AN_INDIVIDUAL, columnG, PART_I_LINES, prorationText } from "./lines.js";
import {
  environmentalCreditRecaptureLine,
  farmworkerHousingRecaptureLine,
  type RecaptureLine,
} from "./recapture.js";
import type { Form3540 } from "./types.js";

type Form = FormAccessor<Form3540>;
type Bindings = Partial<{ [K in keyof Form3540]: BindingFn<Form3540, Form3540FilingInfo, K> }>;
type PartILine = (typeof PART_I_LINES)[number];
type Cell = number | Unsupported | undefined;

const isGap = (value: unknown): value is Unsupported =>
  typeof value === "object" && value !== null && "unsupported" in value;

const read = (form: Form) => (fieldId: string) => form[fieldId];

/* The credit of Part I line `line`, or undefined with fewer credits (or while one waits). */
const creditOn = (line: PartILine, info: Form3540FilingInfo): RepealedCreditOffer | undefined =>
  repealedCreditColumnC(info)?.[PART_I_LINES.indexOf(line)];

/*
 * Column (d): Schedule P (540) column (b), or the tax-limited amount
 * (creditUsed.ts), plus the part of a solar energy credit that Schedule P
 * (540) Section C uses against AMT (sectionCUsed).
 */
function columnD(line: PartILine, form: Form, info: Form3540FilingInfo): Cell {
  const credit = creditOn(line, info);
  if (credit === undefined) return undefined;
  const used = repealedCreditsUsed(read(form), info);
  if (used === undefined || isGap(used)) return used;
  const regularTax = used.find((each) => each.code === credit.code)?.used;
  if (regularTax === undefined) return undefined;
  return regularTax + sectionCUsed(read(form), info, credit.code);
}

/*
 * Column (f): "enter the amount of credit that would have otherwise been
 * available to reduce tax in this tax year but for the $5,000,000 credit
 * limitation. Do not include credit limited by your tax"
 * (ca-3540-inst-2025::sec::column-a::b02). With Form 540 line 35 at
 * $5,000,000 or less the limit disallows nothing, so it is 0, as FTB 3547 line
 * 7c; above it the credit is a gap (creditUsed.ts).
 */
function columnF(line: PartILine, form: Form, info: Form3540FilingInfo): Cell {
  if (creditOn(line, info) === undefined) return undefined;
  const offered = repealedCreditsOffered(read(form), info);
  return offered === undefined || isGap(offered) ? offered : 0;
}

/*
 * DECISION (2026-12-10, by the author, 3540-1): column (g) is column (c) less
 * columns (d), (e) and (f), also in the last year of a credit's carryover
 * period (code 240 from 2020, code 218 from 2014, code 203 from 2010).
 * - Column (g): "Subtract the amount in column (d), column (e), and column (f)
 *   from the amount in column (c). Enter the result in column (g). This is the
 *   amount of credit that can be carried over to future years. To see if the
 *   credit is limited, see General Information D, Limitations"
 *   (ca-3540-inst-2025::sec::column-a::b03).
 * - D, Limitations: "any unused amount may be carried over to succeeding years
 *   unless the credit carryover period has expired"
 *   (ca-3540-inst-2025::sec::d-limitations::b02).
 * The form's arithmetic wins, as FTB 3531 line 9 keeps a row in its last year
 * (3531/QUESTIONS.md item 7): column (g) prints the arithmetic, and next
 * year's carryover fact leaves out what expired. No 2025 tax changes.
 */
function columnGOf(line: PartILine, form: Form, info: Form3540FilingInfo): Cell {
  const credit = creditOn(line, info);
  if (credit === undefined) return undefined;
  const used = columnD(line, form, info);
  const elected = columnF(line, form, info);
  if (isGap(used)) return used;
  if (isGap(elected)) return elected;
  if (used === undefined || elected === undefined) return undefined;
  return columnG(credit.available, used, ASSIGNED_CREDIT_OF_AN_INDIVIDUAL, elected);
}

function partILine(line: PartILine): Bindings {
  const key = (suffix: string) => `0.line.${line}_${suffix}`;
  return {
    // Column (a): "Enter the code number" (ca-3540-inst-2025::sec::column-a::b01).
    [key("credit_code_col_a")]: (_: Form, info: Form3540FilingInfo) => creditOn(line, info)?.code,
    // Column (b): "Enter the name of repealed credit" (::column-a::b01).
    [key("repealed_credit_name_col_b")]: (_: Form, info: Form3540FilingInfo) =>
      creditOn(line, info)?.name,
    // Column (c): the carryover from last year's return (::column-a::b01).
    [key("carryover_from_prior_years_col_c")]: (_: Form, info: Form3540FilingInfo) =>
      creditOn(line, info)?.available,
    [key("carryover_used_this_year_col_d")]: (form: Form, info: Form3540FilingInfo) =>
      columnD(line, form, info),
    // Column (e): "If you are not a corporation, enter 0" (::column-a::b02).
    [key("credit_assigned_this_year_col_e")]: (_: Form, info: Form3540FilingInfo) =>
      creditOn(line, info) === undefined ? undefined : ASSIGNED_CREDIT_OF_AN_INDIVIDUAL,
    [key("elected_refundable_future_years_col_f")]: (form: Form, info: Form3540FilingInfo) =>
      columnF(line, form, info),
    // Column (g): column (c) less columns (d), (e) and (f) (::column-a::b03).
    [key("carryover_to_future_years_col_g")]: (form: Form, info: Form3540FilingInfo) =>
      columnGOf(line, form, info),
  } as Bindings;
}

const partI: Bindings = Object.assign({}, ...PART_I_LINES.map(partILine));

function partIILine(
  prefix: string,
  lineOf: (info: Form3540FilingInfo) => RecaptureLine | undefined,
): Bindings {
  return {
    [`${prefix}_total_claimed_col_a`]: (_: Form, info: Form3540FilingInfo) =>
      lineOf(info)?.totalClaimed,
    [`${prefix}_proration_percentage_col_b`]: (_: Form, info: Form3540FilingInfo) => {
      const recapture = lineOf(info);
      return recapture === undefined ? undefined : prorationText(recapture.proration);
    },
    [`${prefix}_recapture_amount_col_c`]: (_: Form, info: Form3540FilingInfo) =>
      lineOf(info)?.recapture,
  } as Bindings;
}

const partII: Bindings = {
  ...partIILine("0.line.2a_fwhc", farmworkerHousingRecaptureLine),
  ...partIILine("0.line.2b_environmental", environmentalCreditRecaptureLine),
};

/*
 * The header: the names on the return and the taxpayer's number. An
 * individual files with an SSN or ITIN; the Secretary of State file number is
 * for an LLC or a corporation, so it is blank.
 */
const header: Bindings = {
  "0.header.id_number_type": () => "ssn_or_itin",
  "0.header.id_number": (_, info) => info.taxpayerSSN,
  "0.header.name_on_return": (_, info) => namesOnCaliforniaReturn(info),
  "0.header.sos_file_number": () => undefined,
};

export function register(): void {
  defineForm<Form3540, Form3540FilingInfo>("form-3540", {
    bindings: withRdpPartnerGaps("form-3540", { ...header, ...partI, ...partII }),
  });
}
