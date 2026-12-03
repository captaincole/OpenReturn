/*
 * The time limits of an exchange: when a deferred exchange's replacement
 * property must be identified and received, and the years a related party
 * exchange is reported in.
 */

import type { LikeKindExchangeFactValue } from "../../facts/index.js";
import {
  IDENTIFICATION_DAYS,
  RECEIPT_DAYS,
  RELATED_PARTY_FOLLOWING_YEARS,
  TAX_YEAR,
  daysBetween,
  yearOf,
} from "./lines.js";

/*
 * The due date, without extensions, of the return for the year of the
 * transfer: April 15 of the next year for a calendar-year individual
 * (2026-04-15 for 2025, a Wednesday).
 */
const unextendedDueDateOf = (transferred: string): string => `${yearOf(transferred) + 1}-04-15`;

/*
 * Received after that date: whether the return was extended decides the
 * deadline. With an extension (to October 15) the 180 days always end first.
 */
const receivedAfterDueDate = (value: LikeKindExchangeFactValue): boolean =>
  value.received.dateReceived > unextendedDueDateOf(value.givenUp.dateTransferred);

/* The exchange waits for the extension answer (returnExtended), which the form then asks. */
export const waitsForExtension = (value: LikeKindExchangeFactValue): boolean =>
  receivedAfterDueDate(value) && value.returnExtended === undefined;

const LATE_GAP =
  "The replacement property was identified after 45 days or received after 180 days (irs-8824-inst-2025::sec::deferred-exchanges::b01): the exchange does not qualify, the gain is reported as a sale, and the engine does not carry a sale from an exchange fact.";
const AFTER_DUE_DATE_GAP =
  'The replacement property was received after the due date of the return for the year of the transfer, which was not extended: it "must be received by the earlier of" the 180th day or "the due date (including extensions) of your tax return" (irs-8824-inst-2025::sec::line-6::b01; 26 U.S.C. 1031(a)(3)(B)), so the exchange does not qualify, the gain is reported as a sale, and the engine does not carry a sale from an exchange fact.';
const NO_IDENTIFICATION_GAP =
  "A deferred exchange received more than 45 days after the transfer states no written identification date (line 5; irs-8824-inst-2025::sec::line-5::b01).";

/*
 * A deferred exchange: "The replacement property for the exchange must be
 * identified within 45 days after the property being given up is transferred.
 * The replacement property must be received within 180 days"
 * (irs-8824-inst-2025::sec::deferred-exchanges::b01), and by "the earlier of"
 * that day or "the due date (including extensions) of your tax return for the
 * year in which you transferred the property given up" (line-6::b01). A
 * property received before the transfer (a QEAA) has no deadline to test here.
 */
export function deadlineGap(value: LikeKindExchangeFactValue): string | undefined {
  const transferred = value.givenUp.dateTransferred;
  const { dateIdentified, dateReceived } = value.received;
  const receivedDays = daysBetween(transferred, dateReceived);
  // "If you received the replacement property before the end of the 45-day period, you are automatically treated as having met" it (line-5::b03).
  if (receivedDays <= IDENTIFICATION_DAYS) return undefined;
  if (dateIdentified === undefined) return NO_IDENTIFICATION_GAP;
  const late =
    receivedDays > RECEIPT_DAYS || daysBetween(transferred, dateIdentified) > IDENTIFICATION_DAYS;
  if (late) return LATE_GAP;
  return receivedAfterDueDate(value) && value.returnExtended === false
    ? AFTER_DUE_DATE_GAP
    : undefined;
}

/*
 * A related party exchange is reported in the 2 years after the year of the
 * exchange (irs-8824-inst-2025::sec::when-to-file::b01). The 2 years run from
 * "the date of the last transfer which was part of such exchange" (26 U.S.C.
 * 1031(f)(1)): the receipt of a deferred exchange that ends in the next year.
 * The period stops while the risk of loss is substantially diminished (1031(g);
 * line-7::b03), so a disposition the taxpayer states for lines 9 or 10, which
 * hold only one in the window, files the form from an older exchange too.
 */
export function inRelatedPartyYears(value: LikeKindExchangeFactValue): boolean {
  const related = value.relatedParty;
  if (related === undefined) return false;
  const lastTransferYear = Math.max(
    yearOf(value.givenUp.dateTransferred),
    yearOf(value.received.dateReceived),
  );
  if (lastTransferYear > TAX_YEAR) return false;
  const stated = related.relatedPartyDisposed === true || related.taxpayerDisposed === true;
  return lastTransferYear >= TAX_YEAR - RELATED_PARTY_FOLLOWING_YEARS || stated;
}
