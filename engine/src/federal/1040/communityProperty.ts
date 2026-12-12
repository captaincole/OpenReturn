/*
 * Form 1040 on a separate return with Form 8958 (law audit 1040-F20). Married
 * people domiciled in a community property state who file separately "generally
 * must report half of the total community income earned by the spouses"
 * (cfr-26-2025::sec::s1.66-1::a), and "A registered domestic partner in Nevada,
 * Washington, or California must generally report half the combined community
 * income" (irs-1040-inst-2025::sec::nevada-washington-and-california::b01):
 * "On the appropriate lines of your separate return, list only your share of
 * the income and deductions" (irs-pub-555-2025::sec::separate-return-preparation::b01).
 *
 * The lines read the filer's own documents, which hold the filer's own items in
 * full. Form 8958 gives each group of items its column B total and the column A
 * of the filer's own items (8958/shares.ts).
 *
 * - Lines 1a and 25a come straight from the Forms W-2, with no schedule
 *   between: each takes the documents, less the filer's own items, plus column
 *   B. $100,000 of the filer's community wages and $40,000 of the spouse's make
 *   line 1a $70,000.
 * - Every other line that takes Form 8958 items comes through a schedule
 *   (Schedule B, C, D, E, SE, Schedule 1 or 2) that lists the filer's documents.
 *   Where column B differs from the filer's own items, the line is a named gap:
 *   the schedules do not take column B yet (8958/QUESTIONS.md, "The return
 *   should take column B"). Where they agree (the couple's items balance), the
 *   line is the documents' amount, which is column B.
 *
 * On a return without Form 8958 every line is unchanged.
 */

import type { FormAccessor } from "../../defineForm.js";
import { formatDollars } from "../../money.js";
import { unsupported, type Unsupported } from "../../types.js";
import type { Form8958FilingInfo } from "../8958/filingInfo.js";
import type { GroupShare, ShareGroup } from "../8958/shares.js";
import type { Form1040FilingInfo } from "./filingInfo.js";

type Info = Form1040FilingInfo & Pick<Form8958FilingInfo, "form8958Shares">;
type AnyBinding = (form: FormAccessor<never>, info: never) => unknown;

/* The lines that take column B from the documents' amount. */
const ADJUSTED: Readonly<Record<string, ShareGroup>> = {
  "line.1a": "wages",
  "line.25a": "wageWithholding",
};

/* The lines that are a gap when column B differs from the filer's own items, with Form 8958's lines. */
const CHECKED: ReadonlyArray<[ShareGroup, string, readonly string[]]> = [
  ["interest", "line 2 (interest)", ["line.2b"]],
  ["dividends", "line 3 (dividends)", ["line.3a", "line.3b"]],
  ["scheduleOneIncome", "lines 4, 5 and 8 (Schedule 1 income)", ["line.8"]],
  ["capitalGain", "line 6 (capital gains)", ["line.7a"]],
  ["pension", "line 7 (pensions)", ["line.4b", "line.5b"]],
  ["socialSecurity", "a social security item", ["line.6a", "line.6b"]],
  ["selfEmploymentTax", "lines 9 and 10 (self-employment tax)", ["line.10", "line.23"]],
  ["otherWithholding", "line 11 (withholding on items other than wages)", ["line.25b"]],
  ["estimatedPayments", "line 12 (joint estimated tax)", ["line.26"]],
  ["otherItems", "line 12 (other items)", ["line.9"]],
];

const NO_OWNER = (formLines: string) =>
  `Form 8958 ${formLines} has an item that does not say whose it is, so the filer's own documents cannot be matched with column B.`;

const notCarried = (formLines: string, share: number, own: number) =>
  `Form 8958 ${formLines} gives this return $${formatDollars(share)} (column B) and the filer's own items are $${formatDollars(own)}; the engine does not carry column B to the schedules and this line yet (federal/8958/QUESTIONS.md).`;

type SharesInfo = Pick<Info, "mustFile" | "form8958Shares">;

const sharesOf = (info: SharesInfo) =>
  info.mustFile?.["form-8958"]?.value === true ? info.form8958Shares : undefined;

/*
 * What line 1a holds beyond the filer's own wages: Form 8958 column B less the
 * filer's own wage items (0 without a wage split). Earned income leaves it out.
 * The EIC: "Your earned income for the EIC doesn't include any amount earned by
 * your partner. Your earned income includes the entire amount you earned"
 * (irs-pub-596-2025::sec::income-that-is-not-earned-income::b02; the same for a
 * spouse who qualifies to file apart), while AGI keeps it
 * (irs-pub-555-2025::sec::credits-taxes-and-payments::b05). Schedule 8812:
 * "Disregard community property laws" (irs-1040s8-inst-2025::sec::earned-income-worksheet::b01).
 * Form 2441: "Disregard community property laws when you figure earned income"
 * (irs-pub-503-2025::sec::earned-income-limit::b02). Line 1z less this amount is
 * the filer's own pay in full.
 */
export function communityWagesInLine1a(info: SharesInfo): number {
  const share = sharesOf(info)?.wages;
  if (share?.kind !== "amounts" || share.ownItems === undefined) return 0;
  return share.taxpayerShare - share.ownItems;
}

/* Undefined: the line is as before. Otherwise what the line holds instead. */
type Override = { value: unknown } | undefined;

function waitOrGap(share: GroupShare): Override {
  if (share.kind === "waits") return { value: undefined };
  if (share.kind === "gap") return { value: unsupported(share.reason) };
  return undefined;
}

function checked(fieldId: string, info: Info): Override {
  const shares = sharesOf(info);
  for (const [group, formLines, fields] of CHECKED) {
    const share = shares?.[group];
    if (share === undefined || !fields.includes(fieldId)) continue;
    const held = waitOrGap(share);
    if (held !== undefined) return held;
    if (share.kind !== "amounts") continue;
    if (share.ownItems === undefined) return { value: unsupported(NO_OWNER(formLines)) };
    if (share.ownItems !== share.taxpayerShare) {
      return { value: unsupported(notCarried(formLines, share.taxpayerShare, share.ownItems)) };
    }
  }
  return undefined;
}

/* The documents' amount, less the filer's own items, plus column B. */
function adjusted(
  fieldId: string,
  info: Info,
  documents: () => unknown,
): Override | { value: number | Unsupported | undefined } {
  const group = ADJUSTED[fieldId];
  const share = group === undefined ? undefined : sharesOf(info)?.[group];
  if (share === undefined) return undefined;
  const held = waitOrGap(share);
  if (held !== undefined || share.kind !== "amounts") return held;
  if (share.ownItems === undefined) {
    return { value: unsupported(NO_OWNER(group === "wages" ? "line 1" : "line 11")) };
  }
  const amount = documents();
  if (typeof amount === "number") return { value: amount - share.ownItems + share.taxpayerShare };
  // No document of the filer's own: column B alone.
  return { value: share.ownItems === 0 && amount === undefined ? share.taxpayerShare : amount };
}

export function withCommunityProperty<TBindings extends object>(bindings: TBindings): TBindings {
  return Object.fromEntries(
    Object.entries(bindings).map(([fieldId, bind]) => [
      fieldId,
      (form: FormAccessor<never>, info: Info) => {
        const documents = () => (bind as AnyBinding)(form, info as never);
        const override = adjusted(fieldId, info, documents) ?? checked(fieldId, info);
        return override === undefined ? documents() : override.value;
      },
    ]),
  ) as TBindings;
}
