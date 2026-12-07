/*
 * Which answers one Schedule O needs, from what its rows hold. While any is
 * missing the schedule's content waits (blank) and the resolver lists the
 * fact as a missing input.
 */

import type {
  ForeignPartnershipFactValue,
  ForeignPartnershipTransferAnswers,
  PartnershipScheduleOTransfer,
  ScheduleODisposition,
} from "../../facts/index.js";
import { isGainDeferralContribution } from "../8865/categories.js";
import { anyIntangible, isAppreciated, isReportedSeparately } from "./lines.js";

/* Line 1a and line 1b, from the partnership's own fact (items H6 and the gain deferral answers). */
export interface PartnershipAnswers {
  section721cPartnership: boolean;
  gainDeferralApplied: boolean;
}

/*
 * Line 1b: "If 'Yes,' was the gain deferral method applied to avoid the
 * recognition of gain upon the contribution of property?"
 * (irs-8865-scho-face-2025::sec::face-header::b01). The partnership's fact
 * states whether "a gain deferral contribution occurred" this year
 * (irs-8865-inst-2025::sec::schedule-a-2-foreign-partners-of::b01); with no
 * answer, none did, as Form 8865 reads it for Schedule A-2.
 */
export function partnershipAnswersOf(partnership: ForeignPartnershipFactValue): PartnershipAnswers {
  const section721cPartnership = partnership.section721cPartnership;
  return {
    section721cPartnership,
    gainDeferralApplied:
      section721cPartnership && partnership.gainDeferral?.contributionThisYear === true,
  };
}

const TRANSFER_BASE = ["kind", "transferDate", "fairMarketValue"] as const;
const NON_CASH = ["description", "basis"] as const;
const DISPOSITION_BASE = [
  "propertyDescription",
  "dispositionDate",
  "manner",
  "partnershipGain",
  "partnershipRecapture",
  "gainAllocated",
] as const;

const absent = <T extends object>(row: Partial<T>, answers: readonly (keyof T)[]): (keyof T)[] =>
  answers.filter((answer) => row[answer] === undefined);

/* Part II answers needed for one disposition: substituted basis relaxes col (b), section 1254 relaxes col (h). */
function dispositionNeeds(row: Partial<ScheduleODisposition>): Array<keyof ScheduleODisposition> {
  const needs: Array<keyof ScheduleODisposition> = [...DISPOSITION_BASE];
  if (row.substitutedBasisProperty !== true) needs.push("originalTransferDate");
  if (row.section1254Recapture !== true) needs.push("recaptureAllocated");
  return absent<ScheduleODisposition>(row, needs);
}

/* The answers one property needs, from its kind and its amounts. */
function transferNeeds(
  transfer: Partial<PartnershipScheduleOTransfer>,
  partnership: PartnershipAnswers,
) {
  const base = absent(transfer, TRANSFER_BASE);
  if (base.length > 0 || transfer.kind === "cash") return base;
  const nonCash = absent(transfer, NON_CASH);
  if (nonCash.length > 0) return nonCash;
  const complete = transfer as PartnershipScheduleOTransfer;
  const needs: (keyof PartnershipScheduleOTransfer)[] = [];
  if (isReportedSeparately(complete)) needs.push("generalDescription");
  if (isAppreciated(complete)) {
    needs.push("section704cMethod", "usedPredominantlyAbroad");
    if (partnership.section721cPartnership) needs.push("section721cProperty");
  }
  return absent(transfer, needs);
}

/* The answers of the whole fact that the properties call for. */
function factNeeds(
  transfers: PartnershipScheduleOTransfer[],
  answers: ForeignPartnershipTransferAnswers,
): string[] {
  const appreciated = transfers.filter(isAppreciated);
  const needs: Array<[boolean, string, unknown]> = [
    [transfers.length > 0, "interestsBefore.capital", answers.interestsBefore?.capital],
    [transfers.length > 0, "interestsAfter.capital", answers.interestsAfter?.capital],
    [anyIntangible(transfers), "platformContribution", answers.platformContribution],
    [appreciated.length > 0, "investmentCompanyPartnership", answers.investmentCompanyPartnership],
    [
      appreciated.some((transfer) => transfer.section721cProperty === true),
      "deMinimisException",
      answers.deMinimisException,
    ],
    [
      appreciated.some((transfer) => transfer.usedPredominantlyAbroad === true),
      "foreignLossBalance",
      answers.foreignLossBalance ?? answers.foreignLossBalancesByCategory,
    ],
  ];
  return needs.flatMap(([asked, name, value]) => (asked && value === undefined ? [name] : []));
}

/*
 * Every answer the schedule lacks, as paths in the fact. A contribution in the
 * partnership's fact needs Part I rows; a disposition of contributed property
 * (Category 3, irs-8865-inst-2025::sec::schedule-k-partners-distributive-share-items::b02)
 * needs Part II rows (part-ii-3::b02).
 */
export function missingAnswers(
  answers: ForeignPartnershipTransferAnswers,
  partnership: ForeignPartnershipFactValue,
): string[] {
  const owner = partnershipAnswersOf(partnership);
  const rows = answers.transfers.flatMap((transfer, index) =>
    transferNeeds(transfer, owner).map((answer) => `transfers[${index}].${String(answer)}`),
  );
  const dispositions = answers.dispositions.flatMap((row, index) =>
    dispositionNeeds(row).map((answer) => `dispositions[${index}].${answer}`),
  );
  const noTransfers =
    (partnership.contribution !== undefined || isGainDeferralContribution(partnership)) &&
    answers.transfers.length === 0
      ? ["transfers"]
      : [];
  const noDispositions =
    partnership.disposedOfContributedProperty === true && answers.dispositions.length === 0
      ? ["dispositions"]
      : [];
  const complete = rows.length === 0 ? (answers.transfers as PartnershipScheduleOTransfer[]) : [];
  return [
    ...noTransfers,
    ...rows,
    ...factNeeds(complete, answers),
    ...noDispositions,
    ...dispositions,
  ];
}
