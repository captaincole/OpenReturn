/*
 * The MEA hiring credit carryover the return takes: code 211, one line in
 * Schedule P (540) Section A2 ("Offset Tax in Section: A2",
 * ca-540-sched-p-inst-2025::sec::credit-table::b07). Schedule P (540), FTB
 * 3808 line 1a, Form 540 lines 43 to 45 and Schedule S line 2 read it here.
 * `read` takes a full field id.
 */

import type { BaseFilingInfo } from "../../../filingInfo.js";
import { numberOrBlank, sum } from "../../../money.js";
import { unsupported, type Unsupported } from "../../../types.js";
import { filmCreditsAvailable, SECTION_A2_FILM_LINES } from "../3541/creditUsed.js";
import type { Form3541FilingInfo } from "../3541/filingInfo.js";
import { newEmploymentCreditOffered } from "../3554/creditUsed.js";
import type { Form3554FilingInfo } from "../3554/filingInfo.js";
import { lambraCreditOffered, type Info as Form3807Info } from "../3807/figures.js";
import { freshFruitA2Count } from "../3814/creditUsed.js";
import { highRoadA2Count } from "../3820/creditUsed.js";
import { cannabisEquityA2Count } from "../3821/creditUsed.js";
import { homelessHiringA2Count } from "../3831/creditUsed.js";
import { files3808, meaA2Count, meaCreditOffered, type ReadField } from "./figures.js";
import type { Form3808FilingInfo } from "./filingInfo.js";

export { files3808, meaA2Count, meaCreditOffered };

type Info = Form3808FilingInfo & Form3541FilingInfo & Form3807Info & Form3554FilingInfo;

/* Section A2 has four coded lines: lines 6 to 9 (schedule-p/sectionA2.ts). */
const LAST_SECTION_A2_LINE = 9;

const NO_SCHEDULE_P = unsupported(
  "The MEA hiring credit carryover cannot reduce alternative minimum tax (ca-3808-booklet-2025::sec::other-limitations::b01), which Schedule P (540) Section A2 figures; the decision says Schedule P (540) does not file, though a Section A2 credit attaches it (ca-540-sched-p-inst-2025::sec::b-who-must-file::b01).",
);
const NO_SECTION_A2_LINE = unsupported(
  "Schedule P (540) Section A2 lines 6 to 9 already hold the credits that come before it (FTB 3541's original and new credits, FTB 3807's, FTB 3831's, FTB 3554's, FTB 3814's, FTB 3821's and FTB 3820's), so code 211 needs a continuation statement, which the engine does not write.",
);

const isGap = (value: unknown): value is Unsupported =>
  typeof value === "object" && value !== null && "unsupported" in value;

/*
 * DECISION (2026-11-28, by the author, 3808-1): in Schedule P (540) Section A2
 * the MEA hiring credit (211) takes the line after FTB 3541's original and new
 * motion picture credits, FTB 3807's LAMBRA credit (198), FTB 3831's
 * Homeless Hiring Tax Credit (244, three years), FTB 3554's New
 * Employment Credit (234), FTB 3814's new donated fresh fruits or
 * vegetables credit (238), FTB 3821's cannabis equity tax credit (247, eight
 * years) and FTB 3820's high-road cannabis credit (246, eight years), and
 * before FTB 3548's disabled access credit (205),
 * FTB 3547's donated agricultural products transportation credit (204) and
 * FTB 3540's credits.
 * - Schedule P (540) Section A2: "complete column (a) through column (d) for
 *   each credit in each section before going to the next section"
 *   (ca-540-sched-p-inst-2025::sec::section-a2-instructions::b01): no order
 *   inside the section.
 * - Section B2's rule for an order: "Generally, it is to your advantage to
 *   apply credits with limited carryovers before credits with no limitation on
 *   carryover" (::section-b2-instructions::b01). The MEA carryover "shall be
 *   carried over only to the succeeding 10 taxable years"
 *   (ca-3808-booklet-2025::sec::expired-mea-credits-carryover-period::b01), a
 *   limited carryover; codes 205 and 204 carry over "until exhausted".
 * The engine applies that rule in Section A2, as decisions A148, A150, A171
 * and A172 do: the limited carryover goes before the unlimited ones. Among the
 * limited carryovers placed after the film and LAMBRA credits, the shorter one
 * goes first (code 244 three years, code 234 five, code 238 seven, codes 247 and 246 eight,
 * this credit ten); the tie
 * with LAMBRA's ten years keeps the Credit Table's printed order, code 198
 * before code 211 (::credit-table::b06, ::b07). One order for every return.
 * It changes dollars only when the tax over TMT cannot cover every Section A2
 * credit.
 */
export function meaScheduleLine(read: ReadField, info: Info): number | Unsupported | undefined {
  const film = filmCreditsAvailable(info);
  if (film === undefined || isGap(film)) return film;
  const lambra = lambraCreditOffered(read, info);
  if (lambra === undefined || isGap(lambra)) return lambra;
  const newEmployment = newEmploymentCreditOffered(read, info);
  if (newEmployment === undefined || isGap(newEmployment)) return newEmployment;
  const freshFruit = freshFruitA2Count(read, info);
  if (typeof freshFruit !== "number") return freshFruit;
  // FTB 3831's credit (244, three years) before it: the shorter carryover first.
  const homelessHiring = homelessHiringA2Count(read, info);
  if (typeof homelessHiring !== "number") return homelessHiring;
  // FTB 3821's (247) and FTB 3820's (246) credits, eight years, before it: the shorter carryover first.
  const cannabisEquity = cannabisEquityA2Count(read, info);
  if (typeof cannabisEquity !== "number") return cannabisEquity;
  const highRoad = highRoadA2Count(read, info);
  if (typeof highRoad !== "number") return highRoad;
  const filmA2 = film.filter((credit) => credit.program.section === "A2").length;
  const before = sum(
    filmA2,
    lambra > 0 ? 1 : 0,
    homelessHiring,
    newEmployment > 0 ? 1 : 0,
    freshFruit,
    cannabisEquity,
    highRoad,
  );
  const line = SECTION_A2_FILM_LINES[0] + before;
  return line > LAST_SECTION_A2_LINE ? NO_SECTION_A2_LINE : line;
}

/*
 * Line 1a: line 6A column (f), "the amount of credit carryover that is used on
 * Schedule P ... column (b)"
 * (ca-3808-booklet-2025::sec::part-ii-limitation-of-credits-for-corporations-individuals-estates-and-trusts::b01).
 * 0 with no FTB 3808 or no credit offered. A gap passes through, so Form 540
 * never drops the credit in silence. Undefined while it waits.
 */
export function meaCreditUsed(read: ReadField, info: Info): number | Unsupported | undefined {
  const offered = meaCreditOffered(read, info);
  if (typeof offered !== "number") return offered;
  if (offered <= 0) return 0;
  if (info.mustFile?.["schedule-p"]?.value !== true) return NO_SCHEDULE_P;
  const line = meaScheduleLine(read, info);
  if (typeof line !== "number") return line;
  return numberOrBlank(read(`schedule-p.2.part3.${line}_credit_used_col_b`));
}

/* The same for a reader typed with only the base filing info (Form 540, Schedule S). */
export const meaCreditOnReturn = (
  read: ReadField,
  info: BaseFilingInfo,
): number | Unsupported | undefined => meaCreditUsed(read, info as Info);
