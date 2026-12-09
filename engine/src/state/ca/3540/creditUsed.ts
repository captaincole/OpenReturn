/*
 * The FTB 3540 Part I credits the return takes. Each code offsets tax in the
 * Schedule P (540) section the Credit Table gives (repealedCredits.ts):
 * Section A2, where a credit "cannot reduce ... the alternative minimum tax"
 * (ca-3540-inst-2025::sec::d-limitations::b01) nor regular tax below TMT, or
 * Section B2. Schedule P (540) lines 6 to 9 and 16 to 19, Form 540 lines 43
 * to 45, Schedule S line 2, FTB 3801-CR and FTB 3804-CR read them here.
 * `read` takes a full field id.
 */

import type { BaseFilingInfo } from "../../../filingInfo.js";
import { numberOrBlank, sum } from "../../../money.js";
import { unsupported, type Unsupported } from "../../../types.js";
import { naturalHeritageCreditUsed } from "../3503/creditUsed.js";
import { competesCreditOnReturn } from "../3531/creditUsed.js";
import { filmCreditsUsedTotal } from "../3541/creditUsed.js";
import { collegeAccessCreditOnReturn } from "../3592/creditUsed.js";
import { enterpriseZoneCreditUsed } from "../3805z/creditUsed.js";
import { ttaCreditUsed } from "../3809/creditUsed.js";
import { historicRehabCreditOnReturn } from "../3835/creditUsed.js";
import { taxBeforeSectionB2 } from "../540/creditBalance.js";
import type { Form3540FilingInfo, RepealedCreditRow } from "./filingInfo.js";
import { BUSINESS_CREDIT_LIMIT, columnC, PART_I_LINES, TAX_YEAR, usedUpToTax } from "./lines.js";
import {
  CORPORATION_ONLY_CODES,
  repealedCreditOf,
  type RepealedCreditSection,
} from "./repealedCredits.js";
import { repealedCreditScheduleLine } from "./scheduleLine.js";

type ReadField = (fieldId: string) => unknown;

const LINE_35 = "form-540.line.35_total_tax_after_credits";

const files = (info: BaseFilingInfo, formId: string) => info.mustFile?.[formId]?.value === true;
export const files3540 = (info: BaseFilingInfo) => files(info, "form-3540");

/* Part I credits apply when FTB 3540 files or when Schedule P (540) files under the Schedule P exception (ca-3540-inst-2025::sec::part-i-credit-carryover::b03). */
export const claimsRepealedCredits = (info: BaseFilingInfo): boolean =>
  files3540(info) ||
  (files(info, "schedule-p") && ((info as Form3540FilingInfo).repealedCredits?.length ?? 0) > 0);

const isGap = (value: unknown): value is Unsupported =>
  typeof value === "object" && value !== null && "unsupported" in value;

const NONRESIDENT_RETURN = unsupported(
  "FTB 3540 credits on a Form 540NR return need the credit limits of Form 540NR and Schedule P (540NR), which the engine does not figure for these credits.",
);
const NOT_FORM_540 = unsupported(
  "FTB 3540 credits are figured only against Form 540; a fiduciary or entity return (Form 541, 100, 100S, 565, 568) is not in the engine.",
);
const TOO_MANY_CREDITS = unsupported(
  "The return carries more than five repealed credits, the five lines of FTB 3540 Part I; the engine does not fill a continuation statement.",
);
const OVER_BUSINESS_CREDIT_LIMIT = unsupported(
  "Form 540 line 35 is over $5,000,000, so the business credit limitation and the FTB 3870 election (ca-3540-inst-2025::sec::credit-limitation::b01, ::column-a::b02) can apply; the engine does not figure the limit across every business credit.",
);
const SAME_CODE_TWICE = unsupported(
  "The orphan drug credit (code 185) is both a repealed carryover on FTB 3540 and a passive credit on FTB 3801-CR; Schedule P (540) takes one code on one line of a section (ca-540-sched-p-inst-2025::sec::to-complete-part-iii::b01), and the engine does not join the two.",
);
const NO_SCHEDULE_P = unsupported(
  "A Section A2 or Section C credit cannot reduce tax below tentative minimum tax, which Schedule P (540) figures; the decision says Schedule P (540) does not file, though such a credit attaches it (ca-540-sched-p-inst-2025::sec::b-who-must-file::b01).",
);
const DISREGARDED_ENTITY = unsupported(
  "A repealed credit carryover from a disregarded single member LLC is limited under R&TC § 17039(g)(2) to the difference between regular tax with the disregarded entity's income and regular tax without it (and $0 if the entity has a loss; ca-3540-inst-2025::sec::single-member-llc-smllc::b01), which needs the tax figured twice; the engine does not figure it.",
);

/* Final taxable year in which a finite-carryover repealed credit can be used, or undefined when unlimited / unstated. */
export function carryoverFinalYear(row: RepealedCreditRow): number | undefined {
  const credit = repealedCreditOf(row.code);
  if (credit?.carryoverYears === undefined) return undefined;
  if (row.extendedThroughYear !== undefined) return row.extendedThroughYear;
  const origin =
    row.originationYear !== undefined && credit.lastOriginationYear !== undefined
      ? Math.min(row.originationYear, credit.lastOriginationYear)
      : (row.originationYear ?? credit.lastOriginationYear);
  return origin === undefined ? undefined : origin + credit.carryoverYears;
}

function expiredCarryoverGap(row: RepealedCreditRow): Unsupported | undefined {
  const finalYear = carryoverFinalYear(row);
  if (finalYear === undefined || finalYear >= TAX_YEAR) return undefined;
  const credit = repealedCreditOf(row.code);
  const name = credit?.name ?? row.code;
  const codeRef = row.code === "224" ? ", ::code-224::b01" : "";
  return unsupported(
    `The ${credit?.carryoverYears}-year carryover period for code ${row.code} (${name}) expired after tax year ${finalYear} (ca-3540-inst-2025::sec::d-limitations::b02${codeRef}), so it cannot be claimed in ${TAX_YEAR} unless extended by prior $5,000,000 or 50% limitation years (R&TC §§ 17039.2(e), 17039.3(f), 17039.4(i)); the engine does not track limitation extensions.`,
  );
}

/* Gap for a single Part I row whose carryover period expired before TY 2025. */
export function expiredCarryoverGapForCode(
  info: Form3540FilingInfo,
  code: string,
): Unsupported | undefined {
  const row = (info.repealedCredits ?? []).find((each) => each.code === code);
  return row === undefined ? undefined : expiredCarryoverGap(row);
}

/* Gap for column (g) / Schedule P column (d) when an unused balance expires after TY 2025. */
export function repealedCreditCarryoverGap(
  info: Form3540FilingInfo,
  code: string,
  carryover: number,
): Unsupported | undefined {
  if (carryover <= 0) return undefined;
  const row = (info.repealedCredits ?? []).find((each) => each.code === code);
  if (row === undefined) return undefined;
  const finalYear = carryoverFinalYear(row);
  if (finalYear === undefined || finalYear > TAX_YEAR) return undefined;
  const credit = repealedCreditOf(row.code);
  const name = credit?.name ?? row.code;
  const codeRef = row.code === "240" ? ", ::code-240::b01" : "";
  return unsupported(
    `The ${credit?.carryoverYears}-year carryover period for code ${row.code} (${name}) expires after tax year ${finalYear} (ca-3540-inst-2025::sec::d-limitations::b02, ::column-a::b03${codeRef}), so any unused balance cannot carry over to future years unless extended by prior $5,000,000 or 50% limitation years (R&TC §§ 17039.2(e), 17039.3(f), 17039.4(i)); the engine does not track limitation extensions.`,
  );
}

const unknownCode = (code: string) =>
  unsupported(
    CORPORATION_ONLY_CODES.includes(code)
      ? `Code ${code} is a repealed credit for corporations only (ca-3540-inst-2025::sec::code-${code}::b01); Form 540 cannot take it.`
      : `Code ${code} is not a repealed credit of FTB 3540 that Form 540 takes (ca-540-sched-p-inst-2025::sec::credit-table::b05 to ::b08).`,
  );

/* A case of the whole return the engine does not handle, else undefined. */
export function repealedCreditsReturnGap(info: Form3540FilingInfo): Unsupported | undefined {
  if (files(info, "form-540nr")) return NONRESIDENT_RETURN;
  if (!files(info, "form-540")) return NOT_FORM_540;
  const rows = info.repealedCredits ?? [];
  if (rows.length > PART_I_LINES.length) return TOO_MANY_CREDITS;
  const unknown = rows.find((row) => repealedCreditOf(row.code) === undefined);
  if (unknown !== undefined) return unknownCode(unknown.code);
  if (info.passiveOrphanDrugCredit === true && rows.some((row) => row.code === "185")) {
    return SAME_CODE_TWICE;
  }
  if (rows.some((row) => row.throughDisregardedEntity === true)) return DISREGARDED_ENTITY;
  const expired = rows.map(expiredCarryoverGap).find((gap) => gap !== undefined);
  if (expired !== undefined) return expired;
  return undefined;
}

/* One Part I credit offered to Schedule P (540): column (c). */
export interface RepealedCreditOffer {
  code: string;
  name: string;
  section: RepealedCreditSection;
  available: number;
}

/* Every Part I row in the order of use with column (c); undefined while a carryover waits. */
export function repealedCreditColumnC(info: Form3540FilingInfo): RepealedCreditOffer[] | undefined {
  const rows = info.repealedCredits ?? [];
  if (rows.some((row) => row.carryover === undefined)) return undefined;
  return rows.map((row) => {
    const credit = repealedCreditOf(row.code);
    return {
      code: row.code,
      name: credit?.name ?? row.code,
      section: credit?.section ?? "A2",
      available: columnC(row.carryover as number),
    };
  });
}

/*
 * The credits of one section, as Schedule P (540) column (a) takes them. None
 * with no FTB 3540; a gap for the whole return; undefined while a carryover
 * or line 35 waits. Above $5,000,000 of tax the business credit limit can bind.
 */
export function repealedCreditsOffered(
  read: ReadField,
  info: Form3540FilingInfo,
  section?: RepealedCreditSection,
): RepealedCreditOffer[] | Unsupported | undefined {
  if (!claimsRepealedCredits(info)) return [];
  // A code not in the table belongs to no section: its gap reaches both.
  const inSection = (info.repealedCredits ?? []).filter((row) => {
    const credit = repealedCreditOf(row.code);
    return section === undefined || credit === undefined || credit.section === section;
  });
  if (inSection.length === 0) return [];
  const gap = repealedCreditsReturnGap(info);
  if (gap !== undefined) return gap;
  const offers = repealedCreditColumnC(info);
  if (offers === undefined) return undefined;
  const tax = numberOrBlank(read(LINE_35));
  if (tax === undefined) return undefined;
  if (tax > BUSINESS_CREDIT_LIMIT) return OVER_BUSINESS_CREDIT_LIMIT;
  return offers.filter((offer) => section === undefined || offer.section === section);
}

export interface RepealedCreditUsed extends RepealedCreditOffer {
  used: number;
}

/*
 * With Schedule P (540): column (b) of the credit's line. A solar energy
 * credit (180, 181) left over after Section B2 reduces AMT in Section C
 * (sectionCUsed); Form 540 lines 43 to 45 take only this Section B2 part, and
 * Form 540 line 61 takes the AMT that Section C leaves.
 */
function usedOnScheduleP(
  read: ReadField,
  info: BaseFilingInfo,
  offer: RepealedCreditOffer,
  index: number,
): number | Unsupported | undefined {
  const place = repealedCreditScheduleLine(read, info, offer.section, index);
  if (place === undefined || isGap(place)) return place;
  return numberOrBlank(read(`schedule-p.${place.page}.part3.${place.line}_credit_used_col_b`));
}

/* Schedule P (540) Section C, column (b): line 23 for code 180, line 24 for code 181. */
const SECTION_C_USED: Readonly<Record<string, string>> = {
  "180": "schedule-p.3.part3.23_solar_energy_carryover_credit_used_col_b",
  "181": "schedule-p.3.part3.24_commercial_solar_carryover_credit_used_col_b",
};

/*
 * The part of a solar energy credit used against AMT in Schedule P (540)
 * Section C: 0 for any other code, with no Schedule P (540), or with the line
 * blank (no carryover left, or no AMT line reached).
 */
export function sectionCUsed(read: ReadField, info: BaseFilingInfo, code: string): number {
  const field = SECTION_C_USED[code];
  if (field === undefined || !files(info, "schedule-p")) return 0;
  return numberOrBlank(read(field)) ?? 0;
}

/*
 * Without Schedule P (540), Section B2 only: Form 540 line 35 less the credits
 * before Section B2 and the Section B2 credits the engine places before these
 * (the film, enterprise zone, TTA, California Competes, College Access, State Historic
 * Rehabilitation and natural heritage credits), then each credit in turn: the column (b) rule
 * (ca-540-sched-p-inst-2025::sec::column-a-through-column-d-instructions::b01).
 */
function taxLeftForSectionB2(read: ReadField, info: BaseFilingInfo) {
  const before = taxBeforeSectionB2(read, info);
  if (before === undefined) return undefined;
  const credits = [
    filmCreditsUsedTotal(read, info),
    enterpriseZoneCreditUsed(read, info),
    ttaCreditUsed(read, info),
    competesCreditOnReturn(read, info),
    collegeAccessCreditOnReturn(read, info),
    historicRehabCreditOnReturn(read, info),
    naturalHeritageCreditUsed(read, info),
  ];
  if (credits.some((credit) => credit === undefined)) return undefined;
  const gap = credits.find(isGap);
  return gap ?? before - sum(...credits);
}

/*
 * Column (d) of each Part I credit: Schedule P (540) column (b) when it is
 * completed (ca-540-sched-p-inst-2025::sec::how-to-claim-your-credits::b01);
 * without it, a Section B2 credit up to the tax left, and a Section A2 credit
 * a gap. None with no FTB 3540; undefined while one waits.
 */
export function repealedCreditsUsed(
  read: ReadField,
  info: Form3540FilingInfo,
): RepealedCreditUsed[] | Unsupported | undefined {
  const offers = repealedCreditsOffered(read, info);
  if (offers === undefined || isGap(offers)) return offers;
  if (offers.length === 0) return [];
  if (files(info, "schedule-p")) {
    // Each credit's place among the FTB 3540 credits of its section.
    const indexInSection = (offer: RepealedCreditOffer) =>
      offers.filter((each) => each.section === offer.section).indexOf(offer);
    const used = offers.map((offer) => usedOnScheduleP(read, info, offer, indexInSection(offer)));
    const gap = used.find(isGap);
    if (gap !== undefined) return gap;
    if (used.some((amount) => amount === undefined)) return undefined;
    return offers.map((offer, index) => ({ ...offer, used: used[index] as number }));
  }
  if (offers.some((offer) => offer.section === "A2" || repealedCreditOf(offer.code)?.alsoSectionC))
    return NO_SCHEDULE_P;
  let balance = taxLeftForSectionB2(read, info);
  if (balance === undefined || isGap(balance)) return balance;
  return offers.map((offer) => {
    const used = usedUpToTax(offer.available, balance as number);
    balance = (balance as number) - used;
    return { ...offer, used };
  });
}

/* The credits taken, with their section, for a reader typed with only the base filing info (Form 540). */
export const repealedCreditsOnReturn = (read: ReadField, info: BaseFilingInfo) =>
  repealedCreditsUsed(read, info as Form3540FilingInfo);

/* The total taken: 0 with no FTB 3540; a gap; undefined while it waits. */
export function repealedCreditsUsedTotal(
  read: ReadField,
  info: BaseFilingInfo,
): number | Unsupported | undefined {
  const used = repealedCreditsOnReturn(read, info);
  if (used === undefined || isGap(used)) return used;
  return sum(...used.map((credit) => credit.used));
}

/* The Section B2 rows these credits take ahead of the passive credits (FTB 3801-CR). */
export function repealedSectionB2RowCount(
  read: ReadField,
  info: BaseFilingInfo,
): number | Unsupported | undefined {
  const offers = repealedCreditsOffered(read, info as Form3540FilingInfo, "B2");
  if (offers === undefined || isGap(offers)) return offers;
  return offers.length;
}
