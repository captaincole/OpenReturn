/*
 * The lines that list a type with each amount (17a, 17z) and the lines that
 * take a Form 8621 amount (17p, 17q, and 17z's "1294DT"). Each is blank when no
 * sending form files and no stated answer applies.
 */

import { sum } from "../../money.js";
import { unsupported, type Unsupported } from "../../types.js";
import { entryAmount, entryTypes, form4255ForSchedule2 } from "../4255/schedule2.js";
import { form8621Amount } from "../8621/totals.js";
import { FORM_8978_ADJUSTMENT_TYPE, line17zAdjustment } from "../8978/receivers.js";
import type { Schedule2FilingInfo } from "./filingInfo.js";

type Entries = Array<[type: string, amount: number]>;
type Accessor = { readonly [fieldId: string]: unknown };
type FundAmounts = NonNullable<Schedule2FilingInfo["form8621Totals"]>["amounts"];

const SECTION_1294_DEFERRED_TAX = "1294DT";
/* Line 17a item 4: "Credit for employer-provided childcare facilities (see Form 8882)"; no code is given, so the form number. */
const CHILDCARE_FACILITY_TYPE = "8882";
const NEW_MARKETS_RECAPTURE =
  'A Form 8874 investment had a recapture event in 2025: line 17a lists the new markets credit recapture as "NMCR" (irs-1040-inst-2025::sec::line-17a::b01), figured from the credits of earlier years with interest under section 45D(g), which the engine does not figure (federal/8874/lines.ts).';

const isGap = (value: unknown): value is Unsupported =>
  typeof value === "object" && value !== null && "unsupported" in value;

/*
 * A line that takes a Form 8621 amount: blank with no fund fact or no amount; a
 * fund's gap is its gap (irs-1040-inst-2025::sec::line-17p::b01, ::line-17q::b01).
 */
export function form8621Line(
  info: Schedule2FilingInfo,
  amountOf: (amounts: FundAmounts) => number,
): number | Unsupported | undefined {
  const totals = info.form8621Totals;
  if (totals === undefined) return undefined;
  if (totals.gap !== undefined) return unsupported(totals.gap);
  return form8621Amount(totals, amountOf);
}

/*
 * Line 17a: Form 4255's column (r) recaptures ("3468", "NEPE3468", "6418(g)(3)",
 * federal/4255/schedule2.ts) and the stated childcare facilities recapture
 * ("8882"). A new markets credit recapture (NMCR) is a gap.
 */
export function line17aEntries(info: Schedule2FilingInfo): Entries | Unsupported | undefined {
  const stated = info.schedule2StatedLines;
  if (stated?.newMarketsRecapture === true) return unsupported(NEW_MARKETS_RECAPTURE);
  const amount = entryAmount(
    info,
    (amounts) => amounts.line17a,
    () => undefined,
  );
  const types = entryTypes(
    info,
    (amounts) => amounts.line17a,
    () => undefined,
  );
  if (isGap(amount)) return amount;
  if (isGap(types)) return types;
  const fromForm4255: Entries =
    typeof amount === "number" && typeof types === "string" ? [[types, amount]] : [];
  const childcare = stated?.childcareRecapture;
  const entries: Entries = [
    ...fromForm4255,
    ...(childcare === undefined ? [] : [[CHILDCARE_FACILITY_TYPE, childcare] as [string, number]]),
  ];
  return entries.length === 0 ? undefined : entries;
}

/*
 * MANUAL EDIT: line 17z lists each tax with its type: Form 8621 line 23 as
 * "1294DT" (irs-8621-inst-2025::sec::line-23::b01), Form 4255's penalties as
 * "PWA7210", "PWA8933" and "NPWA" (federal/4255/schedule2.ts), the stated
 * other taxes ("any taxes not reported elsewhere", irs-1040-inst-2025::sec::line-17z::b01),
 * and the part of a negative Form 8978 line 14 that Schedule 3 line 6l could
 * not take, as "Form 8978 ADJ" (::line-19-2::b01; federal/8978/receivers.ts).
 * Blank with none.
 */
export function line17zEntries(
  form: Accessor,
  info: Schedule2FilingInfo,
): Entries | Unsupported | undefined {
  const recapture = form4255ForSchedule2(info);
  if (recapture === undefined || isGap(recapture)) return recapture;
  const penalties = recapture === "none" ? [] : recapture.line17z;
  const fund = form8621Line(info, (amounts) => amounts.deferredTaxDue);
  if (isGap(fund)) return fund;
  const fundEntries: Entries = fund === undefined ? [] : [[SECTION_1294_DEFERRED_TAX, fund]];
  const adjustment = line17zAdjustment(form, info, fund ?? 0);
  if (isGap(adjustment)) return adjustment;
  const adjustmentEntries: Entries =
    adjustment === undefined ? [] : [[FORM_8978_ADJUSTMENT_TYPE, adjustment]];
  const stated = info.schedule2StatedLines?.otherTaxes ?? [];
  const entries = [...fundEntries, ...penalties, ...stated, ...adjustmentEntries];
  return entries.length === 0 ? undefined : entries;
}

/* A list line's amount: the entries' total; a gap or blank as the list is. */
export function listAmount(entries: Entries | Unsupported | undefined) {
  return Array.isArray(entries) ? sum(...entries.map(([, amount]) => amount)) : entries;
}

/* A list line's description: the types, "; " between two. */
export function listTypes(entries: Entries | Unsupported | undefined) {
  return Array.isArray(entries) ? entries.map(([type]) => type).join("; ") : entries;
}
