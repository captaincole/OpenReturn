/*
 * FTB 3503's figures from its stated inputs: Part I and lines 1 to 6. Each is
 * an amount, the reason the engine cannot figure it, or undefined while an
 * answer waits. The credit path (creditUsed.ts) and the bindings read these
 * functions, never the form's own fields: a field that is unsupported reads as
 * blank, and its gap would be lost.
 */

import type { BaseFilingInfo } from "../../../filingInfo.js";
import { unsupported, type Unsupported } from "../../../types.js";
import { openCarryover } from "../expiredCarryoverPart.js";
import type {
  Form3503FilingInfo,
  NaturalHeritageContribution,
  NaturalHeritageInputs,
} from "./filingInfo.js";
import { line1, line2, line3, line4, line5, line6, TAX_YEAR } from "./lines.js";

export type Info = Form3503FilingInfo;

const files = (info: BaseFilingInfo, formId: string) => info.mustFile?.[formId]?.value === true;
export const files3503 = (info: BaseFilingInfo) => files(info, "form-3503");

const isGap = (value: unknown): value is Unsupported =>
  typeof value === "object" && value !== null && "unsupported" in value;

const NONRESIDENT_RETURN = unsupported(
  "FTB 3503 on a Form 540NR return takes its credit on Form 540NR lines 58 to 60 with Schedule P (540NR) (ca-540nr-booklet-2025::sec::natural-heritage-preservation::b01), which the engine does not fill for this credit.",
);
const NOT_FORM_540 = unsupported(
  "FTB 3503's credit is figured only against Form 540; a fiduciary or entity return (Form 541, 100, 100S, 565, 568) is not in the engine.",
);
const MORE_THAN_ONE_CONTRIBUTION = unsupported(
  '"If you have more than one qualified contribution, figure each contribution on a separate form FTB 3503" (ca-3503-form-2025::sec::specific-line-instructions::b01); the engine fills one copy of the form.',
);
const OTHER_YEAR = unsupported(
  "The contribution was not accepted in 2025: the credit is allowed for a contribution made \"during the taxable year\" (ca-3503-form-2025::sec::general-information::b01), so an earlier one's unused credit is last year's carryover (line 5); the engine does not move it.",
);

const inputsOf = (info: Info): NaturalHeritageInputs =>
  info.naturalHeritage ?? {
    contributions: [],
    passThroughRows: [],
    carryoverThroughDisregardedEntity: false,
    carryoverPre2015: false,
  };

/* A case of the whole return the credit does not handle, else undefined. */
export function naturalHeritageReturnGap(info: Info): Unsupported | undefined {
  if (files(info, "form-540nr")) return NONRESIDENT_RETURN;
  if (!files(info, "form-540")) return NOT_FORM_540;
  return undefined;
}

/*
 * The part of line 6 that came through a disregarded entity, in whole
 * dollars: line 2 when the contribution was made through one, the K-1 credits
 * through one, and line 5 when the carryover came from one. "If a taxpayer
 * owns an interest in a disregarded business entity ... the credit amount
 * received from the disregarded entity that can be utilized is limited"
 * (ca-3503-form-2025::sec::d-limitations::b02), "including any credit
 * carryover from prior years" (ca-rtc-2025::sec::s17039::g-2).
 */
export function llcPartOf(info: Info): number {
  const inputs = inputsOf(info);
  const contribution = inputs.contributions.find((row) => row.throughDisregardedEntity);
  const own = line2(contribution?.fairMarketValue ?? 0);
  const rows = inputs.passThroughRows.filter((row) => row.throughDisregardedEntity);
  const passThrough = rows.length > 0 ? line3(rows.map((row) => row.credit ?? 0)) : 0;
  const open = carryoverOf(info);
  const carryover =
    inputs.carryoverThroughDisregardedEntity && typeof open === "number" ? line5(open) : 0;
  return own + passThrough + carryover;
}

/* The year of an MM/DD/YYYY date, or undefined when it is not one. */
function yearOf(date: string): number | undefined {
  const parts = date.split("/");
  if (parts.length !== 3) return undefined;
  const year = Number(parts[2]);
  return Number.isInteger(year) ? year : undefined;
}

/*
 * Part I's contribution: null with none; a gap with more than one, or one
 * accepted in another year; undefined while its date waits.
 */
export function contributionOf(
  info: Info,
): NaturalHeritageContribution | null | Unsupported | undefined {
  const { contributions } = inputsOf(info);
  if (contributions.length === 0) return null;
  if (contributions.length > 1) return MORE_THAN_ONE_CONTRIBUTION;
  const [contribution] = contributions;
  if (contribution.acceptedDate === undefined) return undefined;
  return yearOf(contribution.acceptedDate) === TAX_YEAR ? contribution : OTHER_YEAR;
}

/* Line 1: blank with no contribution; a gap; undefined while it waits. */
export function line1Of(info: Info): number | Unsupported | undefined {
  const contribution = contributionOf(info);
  if (contribution === null || contribution === undefined || isGap(contribution)) {
    return contribution ?? undefined;
  }
  const value = contribution.fairMarketValue;
  return value === undefined ? undefined : line1(value);
}

/* Line 2 from line 1's contribution; blank with none. */
export function line2Of(info: Info): number | Unsupported | undefined {
  const contribution = contributionOf(info);
  if (contribution === null || contribution === undefined || isGap(contribution)) {
    return contribution ?? undefined;
  }
  const value = contribution.fairMarketValue;
  return value === undefined ? undefined : line2(value);
}

/* Line 3: every stated pass-through credit; undefined while one waits. */
export function line3Of(info: Info): number | undefined {
  const credits = inputsOf(info).passThroughRows.map((row) => row.credit);
  return credits.every((credit) => credit !== undefined) ? line3(credits as number[]) : undefined;
}

/* Line 4: lines 2 and 3; a gap; undefined while one waits. */
export function line4Of(info: Info): number | Unsupported | undefined {
  const contribution = contributionOf(info);
  if (isGap(contribution)) return contribution;
  const current = contribution === null ? undefined : line2Of(info);
  if (isGap(current)) return current;
  if (contribution !== null && current === undefined) return undefined;
  const passThrough = line3Of(info);
  return passThrough === undefined ? undefined : line4(current, passThrough);
}

/*
 * Line 5; undefined while it waits. "For credits generated before January 1,
 * 2015, the credit may be carried over for eight years"
 * (ca-3503-form-2025::sec::f-carryover::b01; ca-rtc-2025::sec::s17053.30::d),
 * so their years ended by 2022: line 5 leaves out the stated part from
 * before 2015, except what a business credit limitation extended into 2025
 * (../expiredCarryoverPart.ts).
 */
export function carryoverOf(info: Info): number | undefined {
  const inputs = inputsOf(info);
  const carryover = inputs.carryover;
  if (carryover === undefined || !inputs.carryoverPre2015 || carryover <= 0) return carryover;
  return openCarryover(carryover, inputs.carryoverPre2015Answers ?? {});
}

/* Line 6: lines 4 and 5; a gap; undefined while one waits. */
export function line6Of(info: Info): number | Unsupported | undefined {
  const total = line4Of(info);
  if (typeof total !== "number") return total;
  const carryover = carryoverOf(info);
  return carryover === undefined ? undefined : line6(total, carryover);
}
