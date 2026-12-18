/*
 * Schedule CA (540) Part II column A on a joint return of registered domestic
 * partners: the two partners' federal Schedules A combined, line by line, with
 * the limits figured again for the couple (rdpCouple.ts).
 *
 * DECISION (2026-12-02, by the author, schedule-rdp-6): Part II column A
 * combines both partners' Schedule A lines and figures the medical floor and
 * the SALT cap on the couple's federal AGI. Text A, the Schedule CA (540)
 * instructions: "Enter on line 1 through line 16 the same amounts you entered
 * on your federal Schedule A (Form 1040), line 1 through line 16"
 * (ca-540-sched-ca-inst-2025::sec::line-1-through-line-16::b01), and each
 * partner's federal Schedule A is a single return's. Text B, FTB Pub. 737:
 * "Complete a federal Schedule A (Form 1040) for each taxpayer. Combine the
 * line items for both taxpayers to arrive at the amounts for Column A"
 * (ftb-pub-737-2025::sec::part-ii-adjustments-to-federal::b01) and "apply the
 * 7.5% limitation rule to your recalculated joint AGI"
 * (::medical-and-dental-expenses::b01). The engine follows Text B: it is the
 * rule written for this return, and Text A assumes a joint federal return.
 *
 * The limits the engine does not figure for the couple are named gaps: the
 * investment interest of Form 4952 and the casualty loss of Form 4684 (each
 * on the couple's income), and home mortgage interest when the combined debt
 * is over $750,000 (::part-ii-adjustments-to-federal::b01).
 */

import type { RdpPartnerCaliforniaValue, RdpPartnerScheduleALine } from "../../../facts/index.js";
import { saltCap } from "../../../federal/schedule-a/saltCap.js";
import type { BaseFilingInfo } from "../../../filingInfo.js";
import { isUnsupported, type LineAmount } from "../../../lineAmount.js";
import { atLeast, numberOrBlank, roundDollars, sum, sumOrBlank } from "../../../money.js";
import { unsupported } from "../../../types.js";
import type { ScheduleRdpFilingInfo } from "../schedule-rdp/filingInfo.js";
import { rdpFederalAgi } from "../schedule-rdp/results.js";
import { hasExclusion } from "../schedule-rdp/sources.js";
import { MEDICAL_FLOOR_RATE } from "./partIIStated.js";

type Read = Record<string, unknown>;

const INVESTMENT_INTEREST_GAP =
  "An RDP filing with investment interest: the couple's deduction is figured on a joint Form 4952 (and FTB 3526) from both partners' investment income, which the engine does not figure.";
const CASUALTY_GAP =
  "An RDP filing with a casualty or theft loss: the couple's loss is figured on a joint Form 4684, whose floor is 10% of the couple's AGI, which the engine does not figure.";
const MORTGAGE_OVER_LIMIT_GAP =
  "An RDP filing whose combined home acquisition debt is over $750,000: the couple deducts the interest on $750,000 of it (FTB Pub. 737, Part II), which Pub. 936 figures and the engine does not.";
const SALT_WITH_EXCLUSION_GAP =
  "An RDP filing with a foreign earned income, housing or American Samoa exclusion: the SALT cap's modified AGI adds the exclusions back, which the engine does not figure for the couple.";
export const RDP_PARTNER_GAMBLING_GAP =
  "An RDP filing above the Itemized Deductions Worksheet threshold with an amount on the partner's Schedule A line 16: the worksheet's line 2 needs the gambling losses in it, which the partner's amounts do not separate.";

/* This filing's federal Schedule A field for each line the partner states. */
const OWN_SCHEDULE_A: Readonly<Record<RdpPartnerScheduleALine, string>> = {
  "1": "schedule-a.0.line.1_medical_dental_expenses",
  "5a": "schedule-a.0.line.5a_state_local_income_or_sales_tax",
  "5b": "schedule-a.0.line.5b_real_estate_taxes",
  "5c": "schedule-a.0.line.5c_personal_property_taxes",
  "6": "schedule-a.0.line.6_other_taxes_amount",
  "8a": "schedule-a.0.line.8a_mortgage_interest_form1098",
  "8b": "schedule-a.0.line.8b_mortgage_interest_not_form1098",
  "8c": "schedule-a.0.line.8c_points_not_form1098",
  "9": "schedule-a.0.line.9_investment_interest",
  "11": "schedule-a.0.line.11_gifts_cash_check",
  "12": "schedule-a.0.line.12_gifts_other_than_cash",
  "13": "schedule-a.0.line.13_gifts_carryover",
  "15": "schedule-a.0.line.15_casualty_theft_loss",
  "16": "schedule-a.0.line.16_other_itemized_deductions_amount",
};

/* Part II is in use with a completed federal Schedule A of this filing (partIIStated.ts). */
export const partIIInUse = (form: Read) =>
  numberOrBlank(form["schedule-a.0.line.17_total_itemized_deductions"]) !== undefined;

/* The sum of parts that may be gaps: the first gap, else the amounts; blank when none. */
function addParts(...parts: LineAmount[]): LineAmount {
  const gap = parts.find(isUnsupported);
  return gap ?? sumOrBlank(...parts);
}

/* The couple's AGI as the floor and the cap read it: a gap or a wait passes through. */
function onAgi(agi: LineAmount, figure: (amount: number) => number): LineAmount {
  return typeof agi === "number" ? figure(agi) : agi;
}

function medicalLines(line1: number | undefined, agi: LineAmount) {
  if (line1 === undefined) return {};
  const line3 = onAgi(agi, (amount) => atLeast(0, roundDollars(amount * MEDICAL_FLOOR_RATE)));
  const line4 = typeof line3 === "number" ? atLeast(0, line1 - line3) : line3;
  return { line2: agi, line3, line4 };
}

/* Each Part II column A field, by its name ("page2.taxes_5a_federal"); empty while Part II is not in use. */
export function coupleColumnA(
  form: Read,
  info: BaseFilingInfo,
  partner: RdpPartnerCaliforniaValue,
): Readonly<Record<string, LineAmount>> {
  if (!partIIInUse(form)) return {};
  const itemized = partner.itemizedDeductions === "none" ? undefined : partner.itemizedDeductions;
  const own = (line: RdpPartnerScheduleALine) => numberOrBlank(form[OWN_SCHEDULE_A[line]]);
  const stated = (line: RdpPartnerScheduleALine) => {
    const amount = itemized?.scheduleA[line];
    return amount === undefined || amount === 0 ? undefined : roundDollars(amount);
  };
  const couple = (line: RdpPartnerScheduleALine) => sumOrBlank(own(line), stated(line));
  const anyAmount = (line: RdpPartnerScheduleALine) => sum(own(line), stated(line)) !== 0;
  const agi: LineAmount = rdpFederalAgi(form as never, info as ScheduleRdpFilingInfo);

  const medical = medicalLines(couple("1"), agi);
  const line5d = sumOrBlank(couple("5a"), couple("5b"), couple("5c"));
  const exclusion = hasExclusion(info as ScheduleRdpFilingInfo);
  const line5e: LineAmount =
    line5d === undefined
      ? undefined
      : exclusion
        ? unsupported(SALT_WITH_EXCLUSION_GAP)
        : onAgi(agi, (amount) => Math.min(line5d, saltCap(amount, "married_filing_jointly")));

  const mortgageLines = ["8a", "8b", "8c"] as const;
  const bothHaveInterest =
    sum(...mortgageLines.map(own)) > 0 && sum(...mortgageLines.map(stated)) > 0;
  const overLimit = bothHaveInterest && itemized?.combinedHomeDebtWithinLimit === false;
  const mortgage = (line: "8a" | "8b" | "8c"): LineAmount =>
    overLimit ? unsupported(MORTGAGE_OVER_LIMIT_GAP) : couple(line);
  const line8e = addParts(...mortgageLines.map(mortgage));
  const line9 = anyAmount("9") ? unsupported(INVESTMENT_INTEREST_GAP) : undefined;
  const line14 = sumOrBlank(couple("11"), couple("12"), couple("13"));
  const line15 = anyAmount("15") ? unsupported(CASUALTY_GAP) : undefined;

  const line7 = addParts(line5e, couple("6"));
  const line10 = addParts(line8e, line9);
  return {
    "page2.medical_dental_expenses": couple("1"),
    "page2.medical_agi_line11b": medical.line2,
    "page2.medical_agi_threshold": medical.line3,
    "page2.medical_line4_federal": medical.line4,
    "page2.taxes_5a_federal": couple("5a"),
    "page2.taxes_5b_federal": couple("5b"),
    "page2.taxes_5c_federal": couple("5c"),
    "page2.taxes_5d_federal": line5d,
    "page2.taxes_5e_federal": line5e,
    "page2.taxes_6_federal": couple("6"),
    "page2.taxes_7_federal": line7,
    "page2.interest_8a_federal": mortgage("8a"),
    "page2.interest_8b_federal": mortgage("8b"),
    "page2.interest_8c_federal": mortgage("8c"),
    "page2.interest_8e_federal": line8e,
    "page2.interest_9_federal": line9,
    "page2.interest_10_federal": line10,
    "page2.charity_11_federal": couple("11"),
    "page2.charity_12_federal": couple("12"),
    "page2.charity_13_federal": couple("13"),
    "page2.charity_14_federal": line14,
    "page2.casualty_15_federal": line15,
    "page2.other_deductions_16_federal": couple("16"),
    "page2.total_itemized_17_federal": addParts(
      medical.line4,
      line7,
      line10,
      line14,
      line15,
      couple("16"),
    ),
  };
}

/* The Part II column A fields the couple's rule figures. */
export const COUPLE_COLUMN_A_FIELDS: ReadonlySet<string> = new Set([
  "page2.medical_dental_expenses",
  "page2.medical_agi_line11b",
  "page2.medical_agi_threshold",
  "page2.medical_line4_federal",
  "page2.taxes_5a_federal",
  "page2.taxes_5b_federal",
  "page2.taxes_5c_federal",
  "page2.taxes_5d_federal",
  "page2.taxes_5e_federal",
  "page2.taxes_6_federal",
  "page2.taxes_7_federal",
  "page2.interest_8a_federal",
  "page2.interest_8b_federal",
  "page2.interest_8c_federal",
  "page2.interest_8e_federal",
  "page2.interest_9_federal",
  "page2.interest_10_federal",
  "page2.charity_11_federal",
  "page2.charity_12_federal",
  "page2.charity_13_federal",
  "page2.charity_14_federal",
  "page2.casualty_15_federal",
  "page2.other_deductions_16_federal",
  "page2.total_itemized_17_federal",
]);
