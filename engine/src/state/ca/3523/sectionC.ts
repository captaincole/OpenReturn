/*
 * FTB 3523 Section C (lines 32 to 38) and Part II (lines 39 to 42) for a
 * Form 540 individual. Line 32 adds the non-passive K-1 credits, each under
 * its IRC section 41(g) limit, and the stated passive research credits; line
 * 36 is the research credit FTB 3801-CR allows; line 39 is the credit Schedule
 * P (540) Section B2, or the tax left, lets the return use. `read` takes a
 * full field id.
 */

import { isGap } from "../../../federal/3800/cells.js";
import { numberOrBlank, sum } from "../../../money.js";
import { unsupported, type Unsupported } from "../../../types.js";
import { passiveCreditsUsed, passiveSourcesOn3801Cr } from "../3801-cr/creditUsed.js";
import type { Form3801CRInfo } from "../3801-cr/filingInfo.js";
import { files540NR, OVER_BUSINESS_CREDIT_LIMIT } from "./creditUsed.js";
import { ownCreditOnLine33 } from "./figures.js";
import type { CaResearchPassThroughRow, Form3523FilingInfo } from "./filingInfo.js";
import {
  ASSIGNED_CREDIT_OF_AN_INDIVIDUAL,
  ELECTED_REFUNDABLE_UNDER_THE_LIMIT,
  limitCanBind,
  line35,
  line38,
  line42,
  passiveResearchLimited,
  passThroughShare,
  RESEARCH_CREDIT_CODE,
  section41gLimit,
  type PassThroughShare,
  type ReturnTax,
} from "./lines.js";
import { shareOf } from "./separateReturn.js";

type ReadField = (fieldId: string) => unknown;
export type Info = Form3523FilingInfo & Form3801CRInfo;
export type Cell = number | Unsupported | undefined;

const NONRESIDENT_RETURN = unsupported(
  "FTB 3523 lines 32 to 42 on a Form 540NR return need the Form 540NR tax lines and Schedule P (540NR), which the engine does not fill for this credit.",
);
const NOT_FORM_540 = unsupported(
  "FTB 3523 lines 32 to 42 are figured only for a Form 540 return; a fiduciary or entity return (Form 541, 100, 100S, 565, 568) is not in the engine.",
);
const DISREGARDED_ENTITY = unsupported(
  "A research credit from a disregarded business entity is limited to the regular tax with the entity's income less the regular tax without it (ca-3523-inst-2025::sec::c-limitations::b03), which needs the tax figured twice; the engine does not figure it.",
);
const PASSIVE_SHARE = unsupported(
  "A separate return that takes half of the research credit, or none, has a current passive research credit: FTB 3801-CR limits the passive credit as stated (ca-3523-inst-2025::sec::line-36::b01), and no answer states this return's part of it there, so lines 32 to 36 are not known (ca-3523-inst-2025::sec::c-limitations::b01).",
);

const files = (info: Info, formId: string) => info.mustFile?.[formId]?.value === true;

/* A case of the whole return Section C does not handle, or undefined. */
function returnGap(info: Info): Unsupported | undefined {
  if (files540NR(info)) return NONRESIDENT_RETURN;
  if (!files(info, "form-540")) return NOT_FORM_540;
  const share = info.caResearch?.separateShare;
  const divided = share === "half" || share === "none";
  const passiveCurrent = info.caResearch?.passiveRows.some((row) => row.current) ?? false;
  return divided && passiveCurrent ? PASSIVE_SHARE : undefined;
}

/* Form 540 lines 19, 35 and 61; undefined while one waits. A blank line 61 is no AMT. */
function returnTaxOf(read: ReadField): ReturnTax | undefined {
  const taxableIncome = numberOrBlank(read("form-540.line.19_taxable_income"));
  const regularTax = numberOrBlank(read("form-540.line.35_total_tax_after_credits"));
  if (taxableIncome === undefined || regularTax === undefined) return undefined;
  const amt = numberOrBlank(read("form-540.line.61_alternative_minimum_tax")) ?? 0;
  return { taxableIncome, regularTax, alternativeMinimumTax: amt };
}

const complete = (row: CaResearchPassThroughRow) =>
  row.entityName !== undefined &&
  row.entityId !== undefined &&
  row.credit !== undefined &&
  row.attributableTaxableIncome !== undefined &&
  row.carryover !== undefined;

/* Each entity's share under its 41(g) limit (lines.ts); a gap; undefined while an answer or a line waits. */
export function passThroughShares(read: ReadField, info: Info): PassThroughShare[] | Cell {
  const research = info.caResearch;
  if (research === undefined) return undefined;
  const gap = returnGap(info);
  if (gap) return gap;
  const rows = research.passThroughRows;
  if (rows.some((row) => !complete(row))) return undefined;
  if (rows.some((row) => row.throughDisregardedSmllc)) return DISREGARDED_ENTITY;
  if (rows.length === 0) return [];
  const tax = returnTaxOf(read);
  if (tax === undefined) return undefined;
  return rows.map((row) =>
    passThroughShare(
      {
        credit: row.credit as number,
        k1NotesReduction: row.k1NotesReduction,
        carryover: row.carryover,
      },
      section41gLimit(row.attributableTaxableIncome as number, tax),
    ),
  );
}

/* Current-year passive research credits (code 183) after each activity's 41(g) limit; 0 with none; undefined while waiting. */
function passiveCurrentLimited(read: ReadField, info: Info): Cell {
  const research = info.caResearch;
  if (research === undefined) return undefined;
  const gap = returnGap(info);
  if (gap) return gap;
  const currentRows = research.passiveRows.filter((row) => row.current);
  if (currentRows.length === 0) return 0;
  if (currentRows.some((row) => row.attributableTaxableIncome === undefined)) return undefined;
  const tax = returnTaxOf(read);
  if (tax === undefined) return undefined;
  return passiveResearchLimited(
    currentRows.map((row) => ({
      activityName: row.activityName,
      amount: row.amount,
      attributableTaxableIncome: row.attributableTaxableIncome as number,
    })),
    tax,
  );
}

/* Line 32: the K-1 credits (non-passive and current-year passive), each under its 41(g) limit; blank with neither. */
export function line32(read: ReadField, info: Info): Cell {
  const shares = passThroughShares(read, info);
  if (!Array.isArray(shares)) return shares;
  const passive = passiveCurrentLimited(read, info);
  if (typeof passive !== "number") return passive;
  const hasCurrentPassive = info.caResearch?.passiveRows.some((row) => row.current) ?? false;
  if (shares.length === 0 && !hasCurrentPassive) return undefined;
  return sum(...shares.map((share) => share.line32), passive);
}

/*
 * Line 33: line 17a or 31a (17b or 31b with the election) plus line 32.
 *
 * DECISION (2026-11-28, by the author): the taxpayer's own credit (line 17a
 * or 31a) enters line 33 whole, with no IRC section 41(g) limit.
 * - Line 32's formula names the sole proprietorship: "Credit Limit = Taxable
 *   income attributable to your interest in the sole proprietorship or
 *   pass-through entity (Schedule K-1) ÷ Total taxable income ... ×
 *   (Net income tax)" (ca-3523-inst-2025::sec::line-32::b03).
 * - The form: line 17a "Add line 4 and line 16", and line 33 "add line 17a
 *   or line 31a to line 32" (ca-3523-face-2025::sec::face-part-i::b02, ::b04);
 *   the limit sits in the instructions of line 32, the K-1 line.
 * The form's arithmetic wins: no line takes a limit off the own credit, and
 * the tax still limits what line 39 claims.
 */
export function line33(read: ReadField, info: Info): Cell {
  const research = info.caResearch;
  if (research === undefined) return undefined;
  const gap = returnGap(info);
  if (gap) return gap;
  if (research.own === "waits") return undefined;
  const own = research.own;
  if (own?.passiveGap !== undefined) return unsupported(own.passiveGap);
  const ownCredit = own === undefined ? 0 : ownCreditOnLine33(own);
  if (typeof ownCredit !== "number") return unsupported(ownCredit.gap);
  const shares = passThroughShares(read, info);
  if (!Array.isArray(shares)) return shares;
  const passive = passiveCurrentLimited(read, info);
  if (typeof passive !== "number") return passive;
  // A separate return takes its stated part of the year's credit (separateReturn.ts).
  const part = research.separateShare;
  if (part === undefined) return undefined;
  return shareOf(sum(ownCredit, ...shares.map((share) => share.line32), passive), part);
}

/* Line 34: "If none of the amount on line 33 is from passive activities, enter -0-". */
export function line34(read: ReadField, info: Info): Cell {
  return passiveCurrentLimited(read, info);
}

export function line35Cell(read: ReadField, info: Info): Cell {
  const thirtyThree = line33(read, info);
  const thirtyFour = line34(read, info);
  if (typeof thirtyThree !== "number") return thirtyThree;
  if (typeof thirtyFour !== "number") return thirtyFour;
  return line35(thirtyThree, thirtyFour);
}

/*
 * Line 36: the research credit FTB 3801-CR allows (current and prior-year
 * passive credits, ::line-36::b01, ::line-37::b01), with each activity/entity's
 * combined allowance capped by its IRC section 41(g) limit
 * (R&TC section 17052.12(j); ca-3801cr-inst-2025::sec::e-passive-activity-credit-carryovers::b01).
 */
export function line36(read: ReadField, info: Info): Cell {
  const research = info.caResearch;
  if (research === undefined) return undefined;
  const gap = returnGap(info);
  if (gap) return gap;
  const sources = passiveSourcesOn3801Cr(read, info);
  if (sources === undefined || isGap(sources)) return sources;
  if (research.passiveRows.some((row) => row.attributableTaxableIncome === undefined)) {
    return undefined;
  }
  const researchSources = sources.filter(
    (source) => source.code === RESEARCH_CREDIT_CODE && source.allowed > 0,
  );
  if (researchSources.length === 0) return 0;
  const tax = returnTaxOf(read);
  if (tax === undefined) return undefined;
  const rowByKey = new Map(research.passiveRows.map((row) => [row.factKey, row]));
  const items: Array<{
    activityName: string;
    amount: number;
    attributableTaxableIncome: number;
  }> = [];
  for (const source of researchSources) {
    const row = rowByKey.get(source.key);
    if (row?.attributableTaxableIncome === undefined) return undefined;
    items.push({
      activityName: row.activityName,
      amount: source.allowed,
      attributableTaxableIncome: row.attributableTaxableIncome,
    });
  }
  return passiveResearchLimited(items, tax);
}

/* Line 37: last year's non-passive carryover, the K-1 parts under the 41(g) limit that is left. */
export function line37(read: ReadField, info: Info): Cell {
  const research = info.caResearch;
  if (research === undefined) return undefined;
  const gap = returnGap(info);
  if (gap) return gap;
  if (research.carryover === undefined) return undefined;
  const shares = passThroughShares(read, info);
  if (!Array.isArray(shares)) return shares;
  return sum(research.carryover, ...shares.map((share) => share.line37));
}

export function line38Cell(read: ReadField, info: Info): Cell {
  const cells = [line35Cell(read, info), line36(read, info), line37(read, info)];
  const gap = cells.find(isGap);
  if (gap) return gap;
  if (cells.some((cell) => cell === undefined)) return undefined;
  const [thirtyFive, thirtySix, thirtySeven] = cells as number[];
  return line38(thirtyFive, thirtySix, thirtySeven);
}

/* The $5,000,000 limit, or undefined when it cannot bind; undefined while line 35 of Form 540 waits counts as not binding. */
function overLimit(read: ReadField): Unsupported | undefined {
  const tax = numberOrBlank(read("form-540.line.35_total_tax_after_credits"));
  return tax !== undefined && limitCanBind(tax) ? OVER_BUSINESS_CREDIT_LIMIT : undefined;
}

/*
 * Line 39: "Enter the amount of the credit claimed on the current year tax
 * return ... This amount may be less than the amount on line 38 if your
 * credit is limited by your tax liability" (::line-39-credit-claimed::b01):
 * column (b) of the research row, or the credit up to the tax left.
 */
export function line39(read: ReadField, info: Info): Cell {
  const total = line38Cell(read, info);
  if (typeof total !== "number") return total;
  const gap = overLimit(read);
  if (gap) return gap;
  if (total <= 0) return 0;
  const used = passiveCreditsUsed(read, info);
  if (used === undefined || isGap(used)) return used;
  return used.find((credit) => credit.code === RESEARCH_CREDIT_CODE)?.used ?? 0;
}

/* Line 40: "If you are not a corporation, enter 0" (face-part-ii::b01). */
export function line40(_read: ReadField, info: Info): Cell {
  if (info.caResearch === undefined) return undefined;
  return returnGap(info) ?? ASSIGNED_CREDIT_OF_AN_INDIVIDUAL;
}

/* Line 41: nothing is disallowed below the limit, so nothing is elected; above it, a gap. */
export function line41(read: ReadField, info: Info): Cell {
  if (info.caResearch === undefined) return undefined;
  return returnGap(info) ?? overLimit(read) ?? ELECTED_REFUNDABLE_UNDER_THE_LIMIT;
}

/*
 * Line 42: what line 38 has left after lines 39 to 41: the credit the tax
 * could not use carries over (::line-42-credit-carryover::b01).
 *
 * DECISION (2026-11-28, by the author): line 42 does not add the part of a
 * K-1 credit or K-1 carryover that the IRC section 41(g) limit kept off lines
 * 32 and 37.
 * - Line 32: "any current year pass- through research credit that exceeds the
 *   IRC Section 41(g) limitation may be carried over to succeeding years
 *   until exhausted" (ca-3523-inst-2025::sec::line-32::b04); line 42 is "the
 *   amount of credit that should be reported on line 37 of the subsequent
 *   year" (::line-42-credit-carryover::b01).
 * - The form: line 42 "Subtract lines 39, 40, and 41 from line 38"
 *   (ca-3523-face-2025::sec::face-part-ii::b01), and line 38 holds only the
 *   limited amounts.
 * The form's arithmetic wins; the part over the limit is not on the form
 * (QUESTIONS.md, item 3).
 */
export function line42Cell(read: ReadField, info: Info): Cell {
  const cells = [
    line38Cell(read, info),
    line39(read, info),
    line40(read, info),
    line41(read, info),
  ];
  const gap = cells.find(isGap);
  if (gap) return gap;
  if (cells.some((cell) => cell === undefined)) return undefined;
  const [total, claimed, assigned, elected] = cells as number[];
  return line42(total, claimed, assigned, elected);
}
