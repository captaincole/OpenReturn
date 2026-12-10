/*
 * The California passive credits the return takes. FTB 3801-CR line 17 is the
 * credit allowed under the passive rules; with more than one credit,
 * Worksheets 5 to 9 share it among them (ca-3801cr-inst-2025::sec::line-17::b01).
 * Each credit "becomes allowable under the passive loss rule" and is then
 * "subject to the other limitations applicable to the use of credits"
 * (ca-3801cr-inst-2025::sec::e-passive-activity-credit-carryovers::b01):
 * Schedule P (540) Section B2 for codes 172, 183 and 185
 * (ca-540-sched-p-inst-2025::sec::credit-table::b02, ::b03, ::b06). Form 540
 * lines 43 to 45, Schedule P (540) lines 16 to 19, Schedule S line 2 and FTB
 * 3804-CR read them here. When FTB 3523 files, the research credit's row is
 * its line 38; while FTB 3521 files, the low-income housing credit's amount is
 * its line 11 (passiveCreditsAllowed). `read` takes a full field id.
 */

import {
  CA_LOW_INCOME_HOUSING_CODE,
  CA_PASSIVE_CREDIT_NAMES,
  type CaPassiveCreditCode,
} from "../../../facts/index.js";
import { isGap, type Cell } from "../../../federal/3800/cells.js";
import { allocate } from "../../../federal/8582-cr/allocation.js";
import type { BaseFilingInfo } from "../../../filingInfo.js";
import { atLeast, numberOrBlank, sum } from "../../../money.js";
import { unsupported, type Unsupported } from "../../../types.js";
import { naturalHeritageCreditUsed, naturalHeritageSectionB2RowCount } from "../3503/creditUsed.js";
import { files3521, lowIncomeHousingAvailable, lowIncomeHousingCap } from "../3521/available.js";
import type { Form3521FilingInfo } from "../3521/filingInfo.js";
import { LOW_INCOME_HOUSING_CREDIT_NAME } from "../3521/lines.js";
import { researchCreditTotal } from "../3523/creditUsed.js";
import { competesCreditOnReturn, competesSectionB2RowCount } from "../3531/creditUsed.js";
import { repealedCreditsUsedTotal, repealedSectionB2RowCount } from "../3540/creditUsed.js";
import { filmCreditsUsedTotal, filmSectionB2Credits } from "../3541/creditUsed.js";
import { collegeAccessCreditUsed, collegeAccessSectionB2RowCount } from "../3592/creditUsed.js";
import { enterpriseZoneCreditUsed, enterpriseZoneSectionB2Count } from "../3805z/creditUsed.js";
import { ttaCreditUsed, ttaSectionB2RowCount } from "../3809/creditUsed.js";
import { historicRehabCreditUsed, historicRehabSectionB2RowCount } from "../3835/creditUsed.js";
import { taxBeforeSectionB2 } from "../540/creditBalance.js";
import { usedWithinCap } from "../disregardedEntityCredit.js";
import { BUSINESS_CREDIT_LIMIT } from "../schedule-p/businessCreditLimit.js";
import type { Form3801CRInfo } from "./filingInfo.js";
import { caPassiveEntriesOf } from "./form.js";
import { lowIncomeHousingOffsetOf } from "./lines.js";
import type { CaPassiveSource } from "./sources.js";

type ReadField = (fieldId: string) => unknown;

export interface PassiveCreditTaken {
  code: CaPassiveCreditCode;
  name: string;
  /* The credit FTB 3801-CR allows (Schedule P (540) column (a)). */
  allowed: number;
  /* The most column (b) may take: FTB 3521's credit through a disregarded LLC (../disregardedEntityCredit.ts). */
  cap?: number;
}

/* One passive credit source's allowance under FTB 3801-CR (Worksheet 9 column (c)). */
export interface PassiveSourceAllowed {
  key: string;
  code: CaPassiveCreditCode;
  activityName: string;
  allowed: number;
}

export const files3801Cr = (info: BaseFilingInfo) =>
  info.mustFile?.["form-3801-cr"]?.value === true;

const filesScheduleP = (info: BaseFilingInfo) => info.mustFile?.["schedule-p"]?.value === true;

const LINE_2C = "form-3801-cr.0.line.2c_housing_pre_1990_total";
const LINE_3C = "form-3801-cr.0.line.3c_housing_post_1989_total";
export const LINE_5 = "form-3801-cr.0.line.5_total_passive_credits";
const LINE_7 = "form-3801-cr.0.line.7_credits_over_passive_tax";
export const LINE_16 = "form-3801-cr.0.line.16_smaller_of_8_or_15";
export const LINE_17 = "form-3801-cr.1.line.17_passive_activity_credits_allowed";

/* Schedule P (540) Section B2 rows the passive credits fill, one code each. */
export const SECTION_B2_LINES = [16, 17, 18, 19] as const;

/* Schedule P (540) has four coded lines (16 to 19) for these credits; no continuation statement is modeled. */
export const TOO_MANY_B2_CREDITS = unsupported(
  "The Section B2 credits need more than the four coded lines 16 to 19 on Schedule P (540); the engine writes no continuation statement for the rest.",
);

const PUBLICLY_TRADED_GAP = unsupported(
  "A California credit from a publicly traded partnership is allowed by the PTP steps outside FTB 3801-CR (ca-3801cr-inst-2025::sec::computation-of-passive-activity-credits-allowed-for-ptps::b01, ::step-1::b01, ::step-2::b01), which the engine does not figure.",
);

/*
 * DECISION (2026-11-26, by the author): the order of use of the passive
 * credits in Section B2 is the research credit (183), the orphan drug credit
 * carryover (185), then the low-income housing credit (172).
 * - Schedule P (540) Section B2: "Generally, it is to your advantage to apply
 *   credits with limited carryovers before credits with no limitation on
 *   carryover. However, you may apply credits with no limitation on carryover
 *   first, if that is to your advantage"
 *   (ca-540-sched-p-inst-2025::sec::section-b2-instructions::b01).
 * - The business credit limitation: the credit for low-income housing is one
 *   of the credits "required to be applied after any business credits are
 *   applied" (ca-540-sched-p-inst-2025::sec::how-to-compute-the-limitation::b01).
 * The engine applies the required rule, and orders the two business credits
 * by the Credit Table, with one order for every return: the taxpayer does not
 * pick the better order.
 */
const RESEARCH_CODE: CaPassiveCreditCode = "183";
const ORDER_OF_USE: ReadonlyArray<CaPassiveCreditCode> = [
  RESEARCH_CODE,
  "185",
  CA_LOW_INCOME_HOUSING_CODE,
];

/*
 * Each source's credit allowed by FTB 3801-CR under the passive rules alone
 * (Worksheet 9 column (c)), in the order of the facts; [] with no FTB 3801-CR;
 * a gap; undefined while a line waits. FTB 3523 line 36 reads the code 183
 * sources here so each activity takes its own IRC section 41(g) limit.
 */
export function passiveSourcesOn3801Cr(
  read: ReadField,
  info: Form3801CRInfo,
): PassiveSourceAllowed[] | Unsupported | undefined {
  if (!files3801Cr(info)) return [];
  const entries = caPassiveEntriesOf(info);
  if (entries === undefined) return undefined;
  if (entries.publiclyTraded.length > 0) return PUBLICLY_TRADED_GAP;
  if (entries.gap) return entries.gap;
  const read3801 = [LINE_2C, LINE_3C, LINE_5, LINE_7, LINE_16, LINE_17].map(read);
  const gap = read3801.find(isGap);
  if (gap) return gap;
  const [line2c, line3c, line5, line7, line16, line17] = read3801.map(numberOrBlank);
  if (line5 === undefined || line17 === undefined) return undefined;
  // Worksheets 6 and 7 share the low-income housing offset of line 17 (lines.ts).
  const housing = lowIncomeHousingOffsetOf({ line2c, line3c, line7, line16 });
  const allocation = allocate(entries.entries, { line5, line16, ...housing, line37: line17 });
  return entries.entries.map((entry) => {
    const source = entry.source as CaPassiveSource;
    return {
      key: source.key,
      code: source.code,
      activityName: source.activity?.name ?? "",
      allowed: allocation.allowed.get(source) ?? 0,
    };
  });
}

/*
 * The credit FTB 3801-CR allows for each code under the passive rules alone,
 * in the order of use, above 0; [] with no FTB 3801-CR; a gap; undefined while
 * a line waits.
 */
export function passiveCreditsOn3801Cr(
  read: ReadField,
  info: Form3801CRInfo,
): PassiveCreditTaken[] | Unsupported | undefined {
  const sources = passiveSourcesOn3801Cr(read, info);
  if (sources === undefined || isGap(sources)) return sources;
  const allowedOf = (code: CaPassiveCreditCode) =>
    sum(...sources.filter((source) => source.code === code).map((source) => source.allowed));
  return ORDER_OF_USE.map((code) => ({
    code,
    name: CA_PASSIVE_CREDIT_NAMES[code],
    allowed: allowedOf(code),
  })).filter((credit) => credit.allowed > 0);
}

/*
 * FTB 3521 line 7: "Enter the allowable low-income housing credit from
 * passive activities" (ca-3521-face-2025::sec::face-part-i::b02), the code 172
 * credit FTB 3801-CR allows (ca-3521-inst-2025::sec::part-i-available-credit::b02).
 * 0 with no FTB 3801-CR.
 */
export function lowIncomeHousingAllowedByPassiveRules(read: ReadField, info: Form3801CRInfo): Cell {
  const credits = passiveCreditsOn3801Cr(read, info);
  if (credits === undefined || isGap(credits)) return credits;
  return credits.find((credit) => credit.code === CA_LOW_INCOME_HOUSING_CODE)?.allowed ?? 0;
}

/*
 * The research credit (code 183) from FTB 3523 line 38 when FTB 3523 files.
 * Line 38 already holds the passive research credit FTB 3801-CR allows (its
 * line 36) with the non-passive credit and carryover, so code 183 keeps one
 * row, first in the order of use (the DECISION above). With no FTB 3523, the
 * list unchanged.
 */
function withResearchCredit(
  read: ReadField,
  info: Form3801CRInfo,
  credits: PassiveCreditTaken[],
): PassiveCreditTaken[] | Unsupported | undefined {
  const research = researchCreditTotal(read, info);
  if (research === null) return credits;
  if (research === undefined || isGap(research)) return research;
  const others = credits.filter((credit) => credit.code !== RESEARCH_CODE);
  if (research <= 0) return others;
  const row = {
    code: RESEARCH_CODE,
    name: CA_PASSIVE_CREDIT_NAMES[RESEARCH_CODE],
    allowed: research,
  };
  return [row, ...others];
}

/*
 * The low-income housing credit (code 172) from FTB 3521 line 11, the total
 * available credit, when FTB 3521 files: line 7 (what FTB 3801-CR allows,
 * from `passive`) plus the credit from nonpassive activities (line 6) and
 * last year's carryover (line 8), "the amount of credit available to offset
 * tax" of Schedule P (540) column (a)
 * (ca-540-sched-p-inst-2025::sec::column-a-through-column-d-instructions::b01).
 * It keeps its place last (the DECISION above). With no FTB 3521, the list
 * unchanged.
 */
function withLowIncomeHousingCredit(
  info: Form3801CRInfo,
  passive: PassiveCreditTaken[],
  credits: PassiveCreditTaken[],
): PassiveCreditTaken[] | Unsupported | undefined {
  if (!files3521(info)) return credits;
  const line7 = passive.find((credit) => credit.code === CA_LOW_INCOME_HOUSING_CODE)?.allowed ?? 0;
  const available = lowIncomeHousingAvailable(info as Form3521FilingInfo, line7);
  if (available === undefined || isGap(available)) return available;
  const others = credits.filter((credit) => credit.code !== CA_LOW_INCOME_HOUSING_CODE);
  if (available <= 0) return others;
  // Column (b) up to the cap of a credit through a disregarded LLC (3521/available.ts).
  const cap = lowIncomeHousingCap(info as Form3521FilingInfo, line7, available);
  if (cap === undefined || isGap(cap)) return cap;
  const housing = { code: CA_LOW_INCOME_HOUSING_CODE, name: LOW_INCOME_HOUSING_CREDIT_NAME };
  return [...others, { ...housing, allowed: available, cap }];
}

/*
 * The Section B2 credits of this list, in the order of use, above 0:
 * FTB 3801-CR's, with FTB 3523's research credit and FTB 3521's low-income
 * housing credit in place of their passive parts. One source for each
 * credit. [] with no credit; a gap; undefined while a line waits.
 */
export function passiveCreditsAllowed(
  read: ReadField,
  info: Form3801CRInfo,
): PassiveCreditTaken[] | Unsupported | undefined {
  const passive = passiveCreditsOn3801Cr(read, info);
  if (passive === undefined || isGap(passive)) return passive;
  const withResearch = withResearchCredit(read, info, passive);
  if (withResearch === undefined || isGap(withResearch)) return withResearch;
  return withLowIncomeHousingCredit(info, passive, withResearch);
}

export interface PassiveCreditUsed extends PassiveCreditTaken {
  /* Schedule P (540) column (b), or the credit up to the tax left. */
  used: number;
}

/* Schedule P (540) column (b) of the credit's Section B2 row. */
export const sectionB2UsedField = (line: number) => `schedule-p.3.part3.${line}_credit_used_col_b`;

/*
 * The credits taken. With Schedule P (540), column (b) of lines 16 to 19
 * (ca-540-sched-p-inst-2025::sec::how-to-claim-your-credits::b01). Without it,
 * each credit in turn up to the tax left after the credits before Section B2:
 * the same column (b) rule (ca-540-sched-p-inst-2025::sec::column-a-through-column-d-instructions::b01).
 * Section B2 credits "can reduce regular tax below TMT", so no TMT floor applies.
 */
export function passiveCreditsUsed(
  read: ReadField,
  info: Form3801CRInfo,
): PassiveCreditUsed[] | Unsupported | undefined {
  const credits = passiveCreditsAllowed(read, info);
  if (credits === undefined || isGap(credits)) return credits;
  if (credits.length === 0) return [];
  // FTB 3541's Section B2 credits first, then FTB 3805Z's, FTB 3809's, FTB 3531's, FTB 3592's, FTB 3835's and FTB 3503's (each creditUsed.ts).
  const film = filmSectionB2Credits(info);
  if (film === undefined || isGap(film)) return film;
  const enterpriseZone = enterpriseZoneSectionB2Count(read, info);
  if (enterpriseZone === undefined || isGap(enterpriseZone)) return enterpriseZone;
  const tta = ttaSectionB2RowCount(read, info);
  if (tta === undefined || isGap(tta)) return tta;
  // FTB 3531's credit before FTB 3592's (the DECISION 3531-2 in 3531/creditUsed.ts).
  const competes = competesSectionB2RowCount(read, info);
  if (competes === undefined || isGap(competes)) return competes;
  const collegeAccess = collegeAccessSectionB2RowCount(read, info);
  if (collegeAccess === undefined || isGap(collegeAccess)) return collegeAccess;
  const historicRehab = historicRehabSectionB2RowCount(read, info);
  if (historicRehab === undefined || isGap(historicRehab)) return historicRehab;
  const heritage = naturalHeritageSectionB2RowCount(read, info);
  if (heritage === undefined || isGap(heritage)) return heritage;
  // FTB 3540's Section B2 credits after FTB 3503's (3540/repealedCredits.ts).
  const repealed = repealedSectionB2RowCount(read, info);
  if (repealed === undefined || isGap(repealed)) return repealed;
  const before = sum(
    film.length,
    enterpriseZone,
    tta,
    competes,
    collegeAccess,
    historicRehab,
    heritage,
    repealed,
  );
  if (before + credits.length > SECTION_B2_LINES.length) return TOO_MANY_B2_CREDITS;
  if (filesScheduleP(info)) {
    const used = credits.map((_, index) =>
      numberOrBlank(read(sectionB2UsedField(SECTION_B2_LINES[before + index]))),
    );
    if (used.some((amount) => amount === undefined)) return undefined;
    return credits.map((credit, index) => ({ ...credit, used: used[index] as number }));
  }
  return usedUpToTaxLeft(read, info, credits);
}

/*
 * Without Schedule P (540): each credit in turn up to the tax left after the
 * credits before it, and a business credit also up to what the $5,000,000
 * limitation leaves: "the total of all business credits ... including the
 * carryover of any business credit under a former provision of that chapter
 * ... shall not reduce the 'net tax' ... by more than five million dollars"
 * (ca-rtc-2025::sec::s17039.4::a). The low-income housing credit is not a
 * business credit (::c-11). The Section B2 credits before these are business
 * credits; the credits before Section B2 here are not (540/creditBalance.ts).
 * The part the limitation disallows stays a carryover (::h), as Schedule P
 * column (d) shows it (schedule-p/businessCreditLimit.ts).
 */
function usedUpToTaxLeft(
  read: ReadField,
  info: Form3801CRInfo,
  credits: PassiveCreditTaken[],
): PassiveCreditUsed[] | Unsupported | undefined {
  const businessBefore = sectionB2UsedBefore(read, info);
  if (typeof businessBefore !== "number") return businessBefore;
  const before = taxBeforeSectionB2(read, info);
  if (before === undefined) return undefined;
  let balance = before - businessBefore;
  let room = atLeast(0, BUSINESS_CREDIT_LIMIT - businessBefore);
  return credits.map((credit) => {
    const business = credit.code !== CA_LOW_INCOME_HOUSING_CODE;
    const capped = usedWithinCap(credit.allowed, credit.cap);
    const used = Math.min(capped, balance, business ? room : capped);
    balance -= used;
    room -= business ? used : 0;
    return { ...credit, used };
  });
}

/* The Section B2 credits used before FTB 3801-CR's, with no Schedule P; a gap; undefined while one waits. */
function sectionB2UsedBefore(
  read: ReadField,
  info: Form3801CRInfo,
): number | Unsupported | undefined {
  const used = [
    filmCreditsUsedTotal(read, info),
    enterpriseZoneCreditUsed(read, info),
    ttaCreditUsed(read, info),
    competesCreditOnReturn(read, info),
    collegeAccessCreditUsed(read, info),
    historicRehabCreditUsed(read, info),
    naturalHeritageCreditUsed(read, info),
    repealedCreditsUsedTotal(read, info),
  ];
  // The first that is not a number, in order: a gap, or undefined while it waits.
  const first = used.findIndex((amount) => typeof amount !== "number");
  return first < 0 ? sum(...used) : (used[first] as Unsupported | undefined);
}

/* The total taken: 0 with no FTB 3801-CR or FTB 3523; a gap; undefined while it waits. */
export function passiveCreditsUsedTotal(
  read: ReadField,
  info: Form3801CRInfo,
): number | Unsupported | undefined {
  const credits = passiveCreditsUsed(read, info);
  if (credits === undefined || isGap(credits)) return credits;
  return sum(...credits.map((credit) => credit.used));
}
