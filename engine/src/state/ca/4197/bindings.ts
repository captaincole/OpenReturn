/*
 * FTB 4197, Information on Tax Expenditure Items. The rows come from the
 * resolver (resolveInfo.ts); each field reads one column of one row.
 */

import { defineForm, type BindingFn, type FormAccessor } from "../../../defineForm.js";
import { CA_CANNABIS_CODE } from "../../../facts/index.js";
import { namesOnCaliforniaReturn } from "../../../federal/returnNames.js";
import { unsupported, type Unsupported } from "../../../types.js";
import { SSN } from "../../../values.js";
import { highRoadClaimedByForm } from "../3820/creditUsed.js";
import { cannabisEquityClaimedOnForm, cannabisEquityClaimedOwn } from "../3821/creditUsed.js";
import { withRdpPartnerGaps } from "../schedule-rdp/rdpFiling.js";
import type { Figure4197, Form4197FilingInfo, PartIIRow, PartIRow } from "./filingInfo.js";
import { claimedWithHighRoad } from "./highRoadCredit.js";
import { isGap4197, itemOnCopy, ROWS_PER_PART } from "./lines.js";
import type { Form4197 } from "./types.js";

type Info = Form4197FilingInfo;
type Bindings = Partial<{ [K in keyof Form4197]: BindingFn<Form4197, Info, K> }>;
type Value = string | number | Unsupported | undefined;

/* A figure as a field value: the gap's reason, or the amount. */
const valueOf = (figure: Figure4197): number | Unsupported | undefined =>
  isGap4197(figure) ? unsupported(figure.gap) : figure;

/*
 * Line 1 to 5 of a part. With more items than lines, another copy of the
 * form prints the next five (lines.ts, form4197CopyCount).
 */
function rowField<R>(
  rows: (info: Info) => R[] | undefined,
  line: number,
  read: (row: R, form: FormAccessor<Form4197>, info: Info) => Value,
): (form: FormAccessor<Form4197>, info: Info) => Value {
  return (form, info) => {
    const row = rows(info)?.[itemOnCopy(info.form4197CopyIndex ?? 0, line)];
    return row === undefined ? undefined : read(row, form, info);
  };
}

/*
 * Column (d) of a Part I row: the row's figure. The CBIS row adds FTB 3821's
 * own line 5a when the row says so (3821/creditUsed.ts), then FTB 3820's own
 * line 10a (highRoadCredit.ts).
 */
function claimedUsed(row: PartIRow, form: FormAccessor<Form4197>, info: Info): Value {
  if (row.creditsClaimedUsed === undefined) return undefined;
  if (row.code !== CA_CANNABIS_CODE) return valueOf(row.creditsClaimedUsed);
  const read = (fieldId: string) => form[fieldId];
  if (row.claimedIsCannabisEquity !== true || isGap4197(row.creditsClaimedUsed)) {
    return claimedWithHighRoad(row.creditsClaimedUsed, read, info);
  }
  const equity = cannabisEquityClaimedOwn(read, info);
  if (typeof equity !== "number") return equity;
  return claimedWithHighRoad(row.creditsClaimedUsed + equity, read, info);
}

const partI = (info: Info) => info.taxExpenditurePartI;
const partII = (info: Info) => info.taxExpenditurePartII;

/*
 * Part I columns (ca-4197-inst-2025::sec::column-a::b01 to ::b05). Column (g)
 * takes only the deployed military exemption's number of employees, which a
 * corporation or an LLC reports on its own return: an individual leaves it
 * blank (::taxpayers-operating-a-commercial-cannabis-activity-2::b01). Column
 * (f) is shaded on the form.
 */
function partIBindings(): Record<string, unknown> {
  const bindings: Record<string, unknown> = {};
  for (let line = 1; line <= ROWS_PER_PART; line++) {
    const prefix = `0.part1.${line}`;
    const field = (read: (row: PartIRow, form: FormAccessor<Form4197>, info: Info) => Value) =>
      rowField(partI, line, read);
    bindings[`${prefix}_expenditure_code_col_a`] = field((row) => row.code);
    bindings[`${prefix}_deductions_claimed_col_b`] = field((row) => valueOf(row.deductions));
    bindings[`${prefix}_credits_generated_col_c`] = field((row) => valueOf(row.creditsGenerated));
    // The CBIS row adds FTB 3821's line 5a and FTB 3820's line 10a (claimedUsed).
    bindings[`${prefix}_credits_claimed_used_col_d`] = field(claimedUsed);
    bindings[`${prefix}_exclusions_col_e`] = field((row) => valueOf(row.exclusion));
    bindings[`${prefix}_other_amount_col_g`] = field(() => undefined);
  }
  return bindings;
}

/*
 * Column (e) of a Part II row: the stated figure, or line 5a (FTB 3821) /
 * line 10a (FTB 3820) when the row comes from an unlinked K-1 credit form.
 */
function partIIClaimedUsed(row: PartIIRow, form: FormAccessor<Form4197>, info: Info): Value {
  if (row.claimedFrom === undefined) return valueOf(row.creditsClaimedUsed);
  const read = (fieldId: string) => form[fieldId];
  if (row.claimedFrom.kind === "3821") {
    return cannabisEquityClaimedOnForm(read, info, row.claimedFrom.formIndex);
  }
  const claimed = highRoadClaimedByForm(read, info);
  if (claimed === undefined || !Array.isArray(claimed)) return claimed;
  return claimed[row.claimedFrom.formIndex];
}

/*
 * Part II columns (a) to (e) (ca-4197-inst-2025::sec::column-a-2::b01,
 * ::worksheet-i::b02); columns (f) and (g) are shaded on the form.
 */
function partIIBindings(): Record<string, unknown> {
  const bindings: Record<string, unknown> = {};
  for (let line = 1; line <= ROWS_PER_PART; line++) {
    const prefix = `0.part2.${line}`;
    const field = (read: (row: PartIIRow, form: FormAccessor<Form4197>, info: Info) => Value) =>
      rowField(partII, line, read);
    bindings[`${prefix}_pte_code_col_a`] = field((row) => row.code);
    bindings[`${prefix}_deductions_from_pte_col_b`] = field((row) => row.deductionsFromPte);
    bindings[`${prefix}_deductions_claimed_col_c`] = field((row) => valueOf(row.deductionsClaimed));
    bindings[`${prefix}_credits_from_pte_col_d`] = field((row) => valueOf(row.creditsFromPte));
    bindings[`${prefix}_credits_claimed_used_col_e`] = field(partIIClaimedUsed);
  }
  return bindings;
}

/*
 * The header. An individual's number is the SSN or ITIN; the Secretary of
 * State file number is an entity's (a corporation or an LLC), so it stays blank.
 */
export function form4197Bindings(): Bindings {
  return {
    "0.header.id_number_type": (_, info) =>
      info.taxpayerSSN === undefined ? undefined : "ssn_or_itin",
    "0.header.id_number": (_, info) => info.taxpayerSSN,
    "0.header.name_on_return": (_, info) => namesOnCaliforniaReturn(info),
    "0.header.sos_file_number": () => undefined,
    ...(partIBindings() as Bindings),
    ...(partIIBindings() as Bindings),
  };
}

export function register(): void {
  defineForm<Form4197, Form4197FilingInfo>("form-4197", {
    bindings: withRdpPartnerGaps("form-4197", form4197Bindings()),
    formatters: {
      "0.header.id_number": (value) => SSN.format(value as Parameters<typeof SSN.format>[0]),
    },
  });
}
