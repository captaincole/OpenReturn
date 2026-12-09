/*
 * FTB 3870 line 1: the rows, from the credit forms' lines "Credit amount to
 * be elected as refundable in future years" and the stated credits
 * (ca-3870-inst-2025::sec::line-1::b01). `read` takes a full field id.
 *
 * At or under $5,000,000 of tax the limit disallows nothing, so there is no
 * row. Above it, the limit applies to the total of all business credits, and
 * the taxpayer picks the order of the Section B2 credits
 * (ca-540-sched-p-inst-2025::sec::section-b2-instructions::b01): only FTB 3507
 * figures its own disallowed part (its credit is the first of Part III). Every
 * other credit form that files then needs its stated amount, or the rows are
 * a gap (QUESTIONS.md, "Proposals for a discussion").
 */

import type { BaseFilingInfo } from "../../../filingInfo.js";
import { numberOrBlank, sum } from "../../../money.js";
import { unsupported, type Unsupported } from "../../../types.js";
import { prisonLaborCreditGap } from "../3507/creditUsed.js";
import type { Form3507FilingInfo } from "../3507/filingInfo.js";
import {
  CREDIT_FORM_SOURCES,
  isQualifiedCreditCode,
  QUALIFIED_CREDIT_NAMES,
  type CreditFormSource,
} from "./creditCodes.js";
import type { Form3870FilingInfo, StatedElectedCredit } from "./filingInfo.js";
import { BUSINESS_CREDIT_LIMIT, column1c, limitCanBind, line2, LINE_1_ROWS } from "./lines.js";

type ReadField = (fieldId: string) => unknown;
type Info = Form3870FilingInfo & Form3507FilingInfo;

export interface ElectedCreditRow {
  code: string;
  name: string;
  amount: number;
  assigned: boolean;
}

/* A row before it is merged by code: whole dollars. */
type Entry = Omit<ElectedCreditRow, "name">;

export const FORM_540_TAX = "form-540.line.35_total_tax_after_credits";
const PRISON_LABOR_FORM = "form-3507";

const files = (info: BaseFilingInfo, formId: string) => info.mustFile?.[formId]?.value === true;

const NOT_FORM_540 = unsupported(
  "FTB 3870 is figured only with Form 540; on Form 540NR, 541, 100 or a combined report the $5,000,000 limit is figured on lines the engine does not have.",
);
const AMENDED_RETURN = unsupported(
  "An amended Form 540 (Schedule X filing): the irrevocable FTB 3870 refundable credit election must be made on an original, timely filed return (R&TC § 17039.5(d)(2); ca-3870-inst-2025::sec::general-information::b02), and the engine lacks original-return election state (§ 17039.5(e)(1)(C)) and filing-date inputs.",
);
const STATED_UNDER_LIMIT = unsupported(
  "A credit is stated as disallowed by the $5,000,000 limit, but Form 540 line 35 is $5,000,000 or less, so the limit disallows nothing; the stated amount and the return disagree.",
);
const EXCEEDS_ELIGIBLE_TAX = unsupported(
  "Total elected refundable credits exceed Form 540 line 35 minus $5,000,000; any credit above net tax minus $5,000,000 is limited by tax liability rather than the $5,000,000 limit and cannot be elected refundable (R&TC §§ 17039(a), 17039.4(a), 17039.5(b)(2)(A); ca-3870-inst-2025::sec::c-limitations::b01).",
);
const TOO_MANY_ROWS = unsupported(
  "More than ten credits are elected refundable; line 1 has ten rows and the instructions do not say where the others go.",
);
const notQualified = (code: string) =>
  unsupported(
    `Credit code ${code} is not a business credit subject to the $5,000,000 limit (ca-540-sched-p-inst-2025::sec::how-to-compute-the-limitation::b01), so it cannot be elected refundable on FTB 3870.`,
  );
const notFigured = (source: CreditFormSource) =>
  unsupported(
    `${source.displayName} files and Form 540 line 35 is above $5,000,000; the engine does not split the business credit limitation among the credits, so its credit amount to be elected as refundable needs a stated ca_refundable_credit_election fact with code ${source.codes.join(" or ")}.`,
  );
const figuredAndStated = (source: CreditFormSource) =>
  unsupported(
    `${source.displayName} figures its credit amount to be elected as refundable, and a stated ca_refundable_credit_election fact gives another amount for the same code.`,
  );

const ownStated = (source: CreditFormSource, stated: readonly StatedElectedCredit[]) =>
  stated.filter((credit) => !credit.assigned && source.codes.includes(credit.creditCode as string));

const entryOf = (credit: StatedElectedCredit): Entry => ({
  code: credit.creditCode as string,
  amount: column1c(credit.amount as number),
  assigned: credit.assigned,
});

/*
 * The rows one filed credit form gives: its own figure when it has one,
 * else its stated credits, else a gap. FTB 3507's line waits while it waits.
 */
function sourceEntries(
  source: CreditFormSource,
  read: ReadField,
  info: Info,
  stated: readonly StatedElectedCredit[],
): Entry[] | Unsupported | undefined {
  const own = ownStated(source, stated).map(entryOf);
  const figured = source.fields.map((field) => numberOrBlank(read(field)));
  if (source.codes.length === 1 && figured[0] !== undefined) {
    const amount = column1c(figured[0]);
    if (own.length > 0 && sum(...own.map((entry) => entry.amount)) !== amount) {
      return figuredAndStated(source);
    }
    return amount > 0 ? [{ code: source.codes[0], amount, assigned: false }] : [];
  }
  if (own.length > 0) return own;
  if (figured.every((amount) => amount === 0)) return [];
  if (source.formId === PRISON_LABOR_FORM) return prisonLaborCreditGap(info) ?? undefined;
  return notFigured(source);
}

/* Merge the entries of one code and one kind (generated or assigned) into one row. */
function mergedRows(entries: readonly Entry[]): ElectedCreditRow[] {
  const byKey = new Map<string, Entry>();
  for (const entry of entries) {
    const key = `${entry.assigned ? "assigned" : "own"}:${entry.code}`;
    const earlier = byKey.get(key);
    byKey.set(key, earlier ? { ...earlier, amount: earlier.amount + entry.amount } : entry);
  }
  return [...byKey.values()]
    .filter((entry) => entry.amount > 0)
    .map((entry) => ({ ...entry, name: QUALIFIED_CREDIT_NAMES[entry.code] }));
}

/*
 * The order: the credits the taxpayer generated, carried over or received
 * from a pass-through entity, then the assigned ones "separately"
 * (ca-3870-inst-2025::sec::line-1::b01); by credit code within each.
 */
const byListing = (first: ElectedCreditRow, second: ElectedCreditRow) =>
  Number(first.assigned) - Number(second.assigned) || first.code.localeCompare(second.code);

/* The entries above the limit: each filed credit form's, then the stated credits no form took. */
function entriesAboveLimit(
  read: ReadField,
  info: Info,
  stated: readonly StatedElectedCredit[],
): Entry[] | Unsupported | undefined {
  const entries: Entry[] = [];
  const taken = new Set<string>();
  let waits = false;
  for (const source of CREDIT_FORM_SOURCES.filter((each) => files(info, each.formId))) {
    const result = sourceEntries(source, read, info, stated);
    if (result === undefined) waits = true;
    else if (!Array.isArray(result)) return result;
    else entries.push(...result);
    for (const credit of ownStated(source, stated)) taken.add(credit.factKey);
  }
  if (waits) return undefined;
  const others = stated.filter((credit) => !taken.has(credit.factKey));
  return [...entries, ...others.map(entryOf)];
}

/*
 * Line 1's rows in order; a gap; or undefined while an answer or Form 540
 * line 35 waits.
 */
export function electedCreditRows(
  read: ReadField,
  info: Info,
): ElectedCreditRow[] | Unsupported | undefined {
  if (!files(info, "form-540")) return NOT_FORM_540;
  if (files(info, "schedule-x")) return AMENDED_RETURN;
  const stated = info.statedElectedCredits ?? [];
  if (stated.some((credit) => credit.creditCode === undefined || credit.amount === undefined)) {
    return undefined;
  }
  const unknown = stated.find((credit) => !isQualifiedCreditCode(credit.creditCode as string));
  if (unknown) return notQualified(unknown.creditCode as string);
  const tax = numberOrBlank(read(FORM_540_TAX));
  if (tax === undefined) return undefined;
  if (!limitCanBind(tax)) {
    return stated.some((credit) => (credit.amount as number) > 0) ? STATED_UNDER_LIMIT : [];
  }
  const entries = entriesAboveLimit(read, info, stated);
  if (!Array.isArray(entries)) return entries;
  const rows = mergedRows(entries).sort(byListing);
  if (rows.length > LINE_1_ROWS) return TOO_MANY_ROWS;
  return line2(rows.map((row) => row.amount)) > tax - BUSINESS_CREDIT_LIMIT
    ? EXCEEDS_ELIGIBLE_TAX
    : rows;
}
