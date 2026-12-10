/*
 * FTB 3521 lines 7 to 11 and the credit the return can offset against tax.
 * Line 11, the total available credit, is the low-income housing credit's
 * Schedule P (540) column (a), "the amount of credit available to offset tax"
 * (ca-540-sched-p-inst-2025::sec::column-a-through-column-d-instructions::b01),
 * in Section B2 (code 172, ::credit-table::b02). FTB 3801-CR's creditUsed.ts
 * puts it there, so this file imports nothing from FTB 3801-CR: line 7 comes
 * in as an argument.
 */

import { figure, isGap, type Cell } from "../../../federal/3800/cells.js";
import type { BaseFilingInfo } from "../../../filingInfo.js";
import { sum } from "../../../money.js";
import { unsupported, type Unsupported } from "../../../types.js";
import { creditCapThroughLlc } from "../disregardedEntityCredit.js";
import type { Form3521FilingInfo } from "./filingInfo.js";
import { ALLOCATED_OR_ASSIGNED_BY_AN_INDIVIDUAL, line11Of, line9Of } from "./lines.js";

const files = (info: BaseFilingInfo, formId: string) => info.mustFile?.[formId]?.value === true;
export const files3521 = (info: BaseFilingInfo) => files(info, "form-3521");

const NONRESIDENT_RETURN = unsupported(
  "Line 12a on a Form 540NR return needs the credit limits of Form 540NR and Schedule P (540NR), which the engine does not fill for this credit.",
);
const NOT_FORM_540 = unsupported(
  "FTB 3521 line 12a is figured only for a Form 540 return; a fiduciary or entity return (Form 541, 100, 100S, 565, 568) is not in the engine.",
);
const PASSIVE_CREDIT_SPLIT = unsupported(
  "Some of the passive low-income housing credits came through a disregarded single member LLC and some did not; the LLC's part is limited to the tax on its income (ca-3521-inst-2025::sec::d-limitations::b02), and FTB 3801-CR allows the passive credits together on line 7, so the engine cannot tell how much of line 7 is the LLC's.",
);

/* Line 5's gap, when the form has one. */
export function passiveLineGap(info: Form3521FilingInfo): Unsupported | undefined {
  const reason = info.form3521?.passiveGap;
  return reason === undefined ? undefined : unsupported(reason);
}

/* Line 9: "Add line 6 through line 8"; line 7 from FTB 3801-CR. */
export function line9Cell(info: Form3521FilingInfo, line7: Cell): Cell {
  const gap = passiveLineGap(info);
  if (gap) return gap;
  const figures = info.form3521?.figures;
  if (figures === undefined || isGap(line7) || line7 === undefined) return line7;
  if (figures.line6 === undefined || figures.line8 === undefined) return undefined;
  return line9Of(figures.line6, line7, figures.line8);
}

/* Line 11: "Subtract line 10 from line 9"; line 10 is 0 for an individual. */
export const line11Cell = (info: Form3521FilingInfo, line7: Cell): Cell =>
  figure(
    (line9) => line11Of(line9, ALLOCATED_OR_ASSIGNED_BY_AN_INDIVIDUAL),
    line9Cell(info, line7),
  );

/* The cases of the whole return in which line 12a is not figured. */
function returnGap(info: Form3521FilingInfo): Unsupported | undefined {
  if (files(info, "form-540nr")) return NONRESIDENT_RETURN;
  if (!files(info, "form-540")) return NOT_FORM_540;
  return undefined;
}

/*
 * The part of line 11 that came through a disregarded single member LLC, in
 * whole dollars. A building of the taxpayer's own and a passive K-1 credit
 * reach line 11 through line 7, what FTB 3801-CR allows of them together:
 * all of line 7 when every passive credit came through the LLC, none when
 * none did, and a gap when some did. A nonpassive K-1 credit through the LLC
 * is in line 6 as stated, and line 8 is the LLC's when the carryover came
 * from it.
 */
function llcPartOf(info: Form3521FilingInfo, line7: number): number | Unsupported {
  const form = info.form3521;
  if (form === undefined) return 0;
  const passive = [
    ...form.buildings.filter((row) => (row.credit ?? 0) > 0),
    ...form.passThroughRows.filter((row) => row.passive === true && (row.credit ?? 0) > 0),
  ];
  const passiveLlc = passive.filter((row) => row.throughDisregardedSmllc).length;
  if (passiveLlc > 0 && passiveLlc < passive.length) return PASSIVE_CREDIT_SPLIT;
  const nonpassive = form.passThroughRows.filter(
    (row) => row.passive === false && row.throughDisregardedSmllc,
  );
  return sum(
    passiveLlc > 0 ? line7 : 0,
    ...nonpassive.map((row) => row.credit ?? 0),
    form.carryoverThroughDisregardedSmllc ? (form.figures.line8 ?? 0) : 0,
  );
}

/*
 * The most of line 11 the return may apply: "the credit amount received from
 * the disregarded entity that can be utilized is limited to the difference
 * between the taxpayer's regular tax figured with the income of the
 * disregarded entity, and the taxpayer's regular tax figured without", and
 * "If the disregarded entity reports a loss, the taxpayer may not claim the
 * credit this year but can carry over the credit amount"
 * (ca-3521-inst-2025::sec::d-limitations::b02; ca-rtc-2025::sec::s17039::g-2;
 * ../disregardedEntityCredit.ts). Line 11 with no credit through an LLC;
 * undefined while the tax on the LLC's income waits; a gap.
 */
export function lowIncomeHousingCap(
  info: Form3521FilingInfo,
  line7: Cell,
  line11: number,
): number | Unsupported | undefined {
  if (typeof line7 !== "number") return line7;
  const llcPart = llcPartOf(info, line7);
  if (isGap(llcPart)) return llcPart;
  return creditCapThroughLlc(line11, llcPart, info.form3521?.llcTaxes);
}

/*
 * The credit the return can offset against tax: line 11, or the gap of a
 * return the form does not handle. The $5,000,000 limit on credits "is not
 * applicable to the LIHC" for 2024 to 2026 (ca-3521-inst-2025::sec::general-information::b01),
 * and "This credit can reduce regular tax below tentative minimum tax"
 * (::d-limitations::b03), so nothing else limits it here. Undefined with no
 * FTB 3521, or while a line waits.
 */
export function lowIncomeHousingAvailable(info: Form3521FilingInfo, line7: Cell): Cell {
  if (!files3521(info)) return undefined;
  const line11 = line11Cell(info, line7);
  if (line11 === undefined || isGap(line11) || line11 <= 0) return line11;
  const gap = returnGap(info);
  if (gap !== undefined) return gap;
  const cap = lowIncomeHousingCap(info, line7, line11);
  return typeof cap === "number" ? line11 : cap;
}
