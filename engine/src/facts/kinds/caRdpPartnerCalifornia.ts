/*
 * Registered domestic partners (caRdp.ts): the other partner's California
 * amounts on a joint California return.
 */

type FactRow = { key: string; value: unknown; category: string };

const PARTNER_CATEGORY = "other";

const isNumber = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value);

const optionalNumber = (value: unknown): boolean => value === undefined || isNumber(value);

/*
 * The other partner's California amounts on a joint California return: the
 * amounts Form 540 and Schedule CA (540) need from the partner that the
 * partner's stated federal lines do not give. The owner decided (2026-12-02)
 * that the partner states them, as the partner's federal return is stated:
 * the engine reads no filed return, and a partner may prepare the return
 * elsewhere. One fact, asked on every joint RDP filing:
 *
 * - stateWages: Form 540 line 12, "the total amount of your state wages from
 *   all states from each of your federal Form(s) W-2 ... box 16"
 *   (ca-540-inst-2025::sec::line-12-state-wages::b01); 0 with no W-2.
 * - californiaWithholding: line 71, "the total California income tax
 *   withheld" from W-2 box 17, W-2G box 15 and the 1099s
 *   (::line-71-california-income-tax-withheld::b01); 0 when none.
 * - estimatedAndOtherPayments: line 72, the 2025 estimated tax payments, the
 *   2024 overpayment applied and the FTB 3519 payment
 *   (::line-72-2025-california-estimated-tax-and-other-payments::b01): "If you
 *   or your spouse/RDP made separate estimated tax payments, but are now
 *   filing a joint income tax return, add the amounts you each paid" (::b02);
 *   0 when none.
 * - withholding592B593: line 73, "the total of California withholding from
 *   Forms 592-B and 593" (::line-73-withholding-form-592-b-and-or-form-593::b01);
 *   absent means none.
 * - scheduleCa: the partner's part of Schedule CA (540) columns B and C, by
 *   line: the subtractions and additions "necessary because of differences
 *   between California and federal law"
 *   (ca-540-sched-ca-inst-2025::sec::column-b-and-column-c-subtractions-and-additions::b01)
 *   for the partner's own items. An absent line has no difference. The lines
 *   the engine figures for the couple from column A take no partner part
 *   (RDP_COUPLE_FIGURED_LINES).
 * - itemizedDeductions: "Complete a federal Schedule A (Form 1040) for each
 *   taxpayer. Combine the line items for both taxpayers to arrive at the
 *   amounts for Column A of Schedule CA (540), Part II"
 *   (ftb-pub-737-2025::sec::part-ii-adjustments-to-federal::b01). The
 *   partner's Schedule A completed as if itemizing, whether or not the
 *   partner itemized on the federal return, or "none" when the partner paid
 *   nothing that Schedule A lists. The engine applies the limits to the
 *   couple: the 7.5% medical floor on the joint AGI
 *   (::medical-and-dental-expenses::b01) and the 2% floor on lines 19 to 21
 *   (::job-expenses-and-certain-miscellaneous-deductions::b01).
 */
export const RDP_PARTNER_CALIFORNIA_KEY = "ca_rdp.partner_california_amounts";

/*
 * Schedule CA (540) lines whose column B or C the engine figures for the
 * couple from column A, which already holds both partners' amounts (the
 * worksheet's column D): the whole line is subtracted or added. Line 6b
 * ("Enter on line 6b, column B the amount of social security benefits shown
 * in column A"), lines 1 and 7 of Section B, lines 8d, 8n, 8o, 11, 13, 24i and
 * 24j; in Part II, line 4 column C and lines 5a and 5e. The partner states no
 * part of them.
 */
export const RDP_COUPLE_FIGURED_LINES = {
  subtractions: ["6b", "b1", "b7", "b8n", "b8o", "c11", "c13", "c24i", "c24j", "p2_5a", "p2_5e"],
  additions: ["b8d", "p2_4", "p2_5e"],
} as const;

/* The lines whose column B holds a partner part (Part II lines start "p2_"). */
export const RDP_PARTNER_SUBTRACTION_LINES = [
  "1a",
  "1b",
  "1c",
  "1d",
  "1e",
  "1f",
  "1g",
  "1h",
  "2b",
  "3b",
  "4b",
  "5b",
  "7a",
  "b3",
  "b4",
  "b5",
  "b6",
  "b8b",
  "b8c",
  "b8f",
  "b8p",
  "b8v",
  "b8z",
  "c12",
  "c15",
  "c17",
  "c20",
  "c24b",
  "c24c",
  "c24d",
  "c24f",
  "c24g",
  "c24z",
  "c25",
  "p2_6",
  "p2_11",
  "p2_12",
  "p2_13",
  "p2_16",
] as const;

/* The lines whose column C holds a partner part. */
export const RDP_PARTNER_ADDITION_LINES = [
  "1a",
  "1b",
  "1c",
  "1d",
  "1e",
  "1f",
  "1g",
  "1h",
  "1i",
  "2b",
  "3b",
  "4b",
  "5b",
  "7a",
  "b2a",
  "b3",
  "b4",
  "b5",
  "b6",
  "b8a",
  "b8c",
  "b8e",
  "b8k",
  "b8p",
  "b8v",
  "b8z",
  "c12",
  "c14",
  "c19a",
  "c20",
  "c24b",
  "c24f",
  "c24g",
  "c24z",
  "c25",
  "p2_6",
  "p2_8a",
  "p2_8b",
  "p2_8c",
  "p2_13",
  "p2_16",
] as const;

export type RdpPartnerSubtractionLine = (typeof RDP_PARTNER_SUBTRACTION_LINES)[number];
export type RdpPartnerAdditionLine = (typeof RDP_PARTNER_ADDITION_LINES)[number];

/* The partner's federal Schedule A lines that Part II column A combines. */
export const RDP_PARTNER_SCHEDULE_A_LINES = [
  "1",
  "5a",
  "5b",
  "5c",
  "6",
  "8a",
  "8b",
  "8c",
  "9",
  "11",
  "12",
  "13",
  "15",
  "16",
] as const;

export type RdpPartnerScheduleALine = (typeof RDP_PARTNER_SCHEDULE_A_LINES)[number];

/* Schedule CA (540) Part II lines 19 to 21: the partner's job expenses and other miscellaneous deductions, before the 2% floor. */
export const RDP_PARTNER_MISCELLANEOUS_LINES = ["19", "20", "21"] as const;

export type RdpPartnerMiscellaneousLine = (typeof RDP_PARTNER_MISCELLANEOUS_LINES)[number];

export interface RdpPartnerItemizedDeductions {
  /* The partner's own Schedule A, by line, as the partner completes it; an absent line is empty. */
  scheduleA: Partial<Record<RdpPartnerScheduleALine, number>>;
  /* Part II lines 19 to 21 (line 21: investment fees); absent means none. */
  miscellaneous?: Partial<Record<RdpPartnerMiscellaneousLine, number>>;
  /*
   * Asked only when both partners have home mortgage interest: the couple's
   * combined acquisition debt is $750,000 or less. "If your combined
   * acquisition indebtedness is over $750,000, enter the amount of interest
   * on your indebtedness (up to $750,000)"
   * (ftb-pub-737-2025::sec::part-ii-adjustments-to-federal::b01).
   */
  combinedHomeDebtWithinLimit?: boolean;
}

export interface RdpPartnerCaliforniaValue {
  stateWages: number;
  californiaWithholding: number;
  estimatedAndOtherPayments: number;
  withholding592B593?: number;
  scheduleCa: {
    subtractions: Partial<Record<RdpPartnerSubtractionLine, number>>;
    additions: Partial<Record<RdpPartnerAdditionLine, number>>;
  };
  itemizedDeductions: "none" | RdpPartnerItemizedDeductions;
}

const amountsOn = (value: unknown, lines: readonly string[]): boolean =>
  typeof value === "object" &&
  value !== null &&
  Object.entries(value as Record<string, unknown>).every(
    ([line, amount]) => lines.includes(line) && isNumber(amount),
  );

function itemizedIsValid(value: unknown): boolean {
  if (value === "none") return true;
  if (typeof value !== "object" || value === null) return false;
  const itemized = value as Record<string, unknown>;
  const within = itemized.combinedHomeDebtWithinLimit;
  return (
    amountsOn(itemized.scheduleA, RDP_PARTNER_SCHEDULE_A_LINES) &&
    (itemized.miscellaneous === undefined ||
      amountsOn(itemized.miscellaneous, RDP_PARTNER_MISCELLANEOUS_LINES)) &&
    (within === undefined || typeof within === "boolean")
  );
}

function scheduleCaIsValid(value: unknown): boolean {
  if (typeof value !== "object" || value === null) return false;
  const columns = value as Record<string, unknown>;
  return (
    amountsOn(columns.subtractions, RDP_PARTNER_SUBTRACTION_LINES) &&
    amountsOn(columns.additions, RDP_PARTNER_ADDITION_LINES)
  );
}

/*
 * The fact, checked as the federal one is: a part that is not an amount, or a
 * line the part does not have, makes the whole fact missing, and Cade asks again.
 */
export function readRdpPartnerCalifornia(
  facts: ReadonlyArray<FactRow>,
): RdpPartnerCaliforniaValue | undefined {
  const row = facts.find(
    (fact) => fact.category === PARTNER_CATEGORY && fact.key === RDP_PARTNER_CALIFORNIA_KEY,
  );
  const value = row?.value as Record<string, unknown> | undefined;
  if (typeof value !== "object" || value === null) return undefined;
  const valid =
    isNumber(value.stateWages) &&
    isNumber(value.californiaWithholding) &&
    isNumber(value.estimatedAndOtherPayments) &&
    optionalNumber(value.withholding592B593) &&
    scheduleCaIsValid(value.scheduleCa) &&
    itemizedIsValid(value.itemizedDeductions);
  return valid ? (value as unknown as RdpPartnerCaliforniaValue) : undefined;
}
