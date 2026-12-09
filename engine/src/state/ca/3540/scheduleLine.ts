/*
 * The Schedule P (540) line of each FTB 3540 credit. The credits take their
 * lines after the credits the engine already places in the same section
 * (the DECISION in repealedCredits.ts): in Section A2 FTB 3541's original
 * and new credits, FTB 3807's, FTB 3831's, FTB 3554's, FTB 3814's, FTB 3821's, FTB 3820's, FTB 3808's, FTB 3548's and FTB
 * 3547's (schedule-p/sectionA2.ts); in Section B2 FTB 3541's program 3.0,
 * soundstage and program 4.0 credits, FTB 3805Z's, FTB 3809's, FTB 3531's, FTB 3592's,
 * FTB 3835's and FTB 3503's (schedule-p/sectionB2.ts).
 * The engine fills lines 6 to 9 and 16 to 19.
 */

import type { BaseFilingInfo } from "../../../filingInfo.js";
import { sum } from "../../../money.js";
import { unsupported, type Unsupported } from "../../../types.js";
import { naturalHeritageSectionB2RowCount } from "../3503/creditUsed.js";
import { competesSectionB2RowCount } from "../3531/creditUsed.js";
import { filmCreditsAvailable, filmSectionB2Credits } from "../3541/creditUsed.js";
import { agTransportCreditOffered } from "../3547/creditUsed.js";
import { disabledAccessCreditOffered } from "../3548/creditUsed.js";
import { newEmploymentCreditOffered } from "../3554/creditUsed.js";
import { collegeAccessSectionB2RowCount } from "../3592/creditUsed.js";
import { enterpriseZoneSectionB2Count } from "../3805z/creditUsed.js";
import { lambraCreditOffered } from "../3807/figures.js";
import { meaCreditOffered } from "../3808/figures.js";
import { ttaSectionB2RowCount } from "../3809/creditUsed.js";
import { freshFruitCreditOffered } from "../3814/creditUsed.js";
import { highRoadCreditOffered } from "../3820/creditUsed.js";
import { cannabisEquityCreditOffered } from "../3821/creditUsed.js";
import { homelessHiringA2Count } from "../3831/creditUsed.js";
import { historicRehabSectionB2RowCount } from "../3835/creditUsed.js";
import type { RepealedCreditSection } from "./repealedCredits.js";

type ReadField = (fieldId: string) => unknown;
type Count = number | Unsupported | undefined;

/* The page of Schedule P (540) and the lines the engine fills for each section. */
export const SECTION_LINES: Record<
  RepealedCreditSection,
  { page: number; lines: readonly number[] }
> = {
  A2: { page: 2, lines: [6, 7, 8, 9] },
  B2: { page: 3, lines: [16, 17, 18, 19] },
};

const NO_LINE: Record<RepealedCreditSection, Unsupported> = {
  A2: unsupported(
    "The Section A2 credits fill Schedule P (540) lines 6 to 9 before this FTB 3540 credit; it needs a continuation statement, which the engine does not write.",
  ),
  B2: unsupported(
    "The Section B2 credits fill Schedule P (540) lines 16 to 19 before this FTB 3540 credit; it needs a continuation statement, which the engine does not write.",
  ),
};

const isGap = (value: unknown): value is Unsupported =>
  typeof value === "object" && value !== null && "unsupported" in value;

/* The counts added up; undefined while one waits, the first gap. */
function total(counts: Count[]): Count {
  if (counts.some((count) => count === undefined)) return undefined;
  return counts.find(isGap) ?? sum(...counts);
}

/* A credit amount offered: one line when above 0. */
const rowOf = (offered: Count): Count =>
  typeof offered === "number" ? (offered > 0 ? 1 : 0) : offered;

/* The lines the credits before FTB 3540's take in the section. */
function rowsBefore(read: ReadField, info: BaseFilingInfo, section: RepealedCreditSection): Count {
  if (section === "A2") {
    const film = filmCreditsAvailable(info);
    if (film === undefined || isGap(film)) return film;
    return total([
      film.filter((credit) => credit.program.section === "A2").length,
      rowOf(lambraCreditOffered(read, info)),
      homelessHiringA2Count(read, info),
      rowOf(newEmploymentCreditOffered(read, info)),
      rowOf(freshFruitCreditOffered(read, info)),
      rowOf(cannabisEquityCreditOffered(read, info)),
      rowOf(highRoadCreditOffered(read, info)),
      rowOf(meaCreditOffered(read, info)),
      rowOf(disabledAccessCreditOffered(read, info)),
      rowOf(agTransportCreditOffered(read, info)),
    ]);
  }
  const film = filmSectionB2Credits(info);
  if (film === undefined || isGap(film)) return film;
  return total([
    film.length,
    enterpriseZoneSectionB2Count(read, info),
    ttaSectionB2RowCount(read, info),
    competesSectionB2RowCount(read, info),
    collegeAccessSectionB2RowCount(read, info),
    historicRehabSectionB2RowCount(read, info),
    naturalHeritageSectionB2RowCount(read, info),
  ]);
}

/*
 * The line of the FTB 3540 credit that is `index`-th of its section in the
 * order of use; a gap past the last line the engine fills.
 */
export function repealedCreditScheduleLine(
  read: ReadField,
  info: BaseFilingInfo,
  section: RepealedCreditSection,
  index: number,
): { page: number; line: number } | Unsupported | undefined {
  const before = rowsBefore(read, info, section);
  if (before === undefined || isGap(before)) return before;
  const { page, lines } = SECTION_LINES[section];
  const line = lines[before + index];
  return line === undefined ? NO_LINE[section] : { page, line };
}
