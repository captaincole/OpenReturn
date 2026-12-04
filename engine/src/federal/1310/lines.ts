/*
 * Form 1310's rules as pure functions. The form has no amounts: it names the
 * decedent and the person who claims the refund, checks one Part I line, and
 * for line C answers Part II.
 */

import type {
  DateOfDeath,
  DeceasedRefundClaimFactValue,
  RefundClaimantAddress,
} from "../../facts/index.js";

/* The Part I lines: A, B or C. "Check only one box" (irs-1310-form-2025::sec::face-part-i::b01). */
export type PartOneLine = "A" | "B" | "C";

type ClaimRole = Pick<
  DeceasedRefundClaimFactValue,
  "claimantRole" | "jointNameCheckReceived" | "claimOn"
>;

/*
 * DECISION (2026-11-28, by the author): line B and a court certificate sent to
 * the IRS before. Form 1310: "You must attach, to the Form 1310, a copy of the
 * court certificate showing your appointment, even if you have already sent
 * the court certificate to the IRS" (irs-1310-form-2025::sec::line-b::b01, and
 * what-s-new::b01). Pub. 559: "If you are filing an amended return, attach Form
 * 1310 and a copy of the certificate of appointment (or, if you have already
 * sent the certificate of appointment to the IRS, write 'Certificate Previously
 * Filed' at the bottom of Form 1310)" (irs-pub-559-2025::sec::filing-reminders::b02).
 * The engine follows the form's own instructions: the certificate always goes
 * with line B, and nothing is written at the bottom of the form, because a
 * form's own instructions decide how it is filled.
 *
 * DECISION (2026-11-28, by the author): line C when a court appointed a
 * personal representative who is not the claimant. The instructions: "Check
 * the box on line C if you are not a surviving spouse requesting reissuance
 * ... and if there is not a court-appointed or certified personal
 * representative" (irs-1310-form-2025::sec::line-c::b01). The form face: "C
 * Person, other than A or B, claiming refund for the decedent's estate"
 * (face-part-i::b01), and Part II line 2a asks "Has a court appointed a
 * personal representative ...?", with "If you answered 'Yes' to 2a or 2b, the
 * personal representative must file for the refund" (face-part-ii::b01). The
 * engine follows the face: an other person claims on line C and answers 2a
 * Yes, because the form's own Part II is built to take that answer and tell
 * the IRS who must file. Both texts agree that this claimant cannot get the
 * refund: "If you answered 'Yes' to 2a or 2b, the personal representative must
 * file for the refund" (face-part-ii::b01), so the line C box is a gap with
 * that reason (bindings.ts, law audit 1310-F5).
 *
 * Who files, and on which line; undefined when the claimant files no Form 1310
 * (irs-1310-form-2025::sec::who-must-file::b01).
 * - A surviving spouse who received a refund check in both names asks for its
 *   reissue on line A, on any return: "Check the box on line A only if you
 *   received a refund check in your name and your deceased spouse's name"
 *   (line-a::b01).
 * - Otherwise a surviving spouse on a joint return with the decedent files none
 *   ("filing an original or amended joint return").
 * - A surviving spouse on any other return, with no personal representative,
 *   files on line C (irs-pub-559-2025::sec::filing-reminders::b03, item 5c;
 *   line-c::b01: "not a surviving spouse requesting reissuance").
 * - A court-appointed or certified personal representative on the original
 *   return attaches the court certificate and files none; on Form 1040-X or
 *   Form 843, line B (line-b::b01). The 1040 instructions say the same for the
 *   original return (irs-1040-inst-2025::sec::deposit-refund-into-multiple::b03).
 * - Every other person files on line C (line-c::b01; the example: a child who
 *   is the sole survivor).
 */
export function partOneLineOf(claim: ClaimRole, jointReturn: boolean): PartOneLine | undefined {
  if (claim.claimantRole === "surviving_spouse") {
    if (claim.jointNameCheckReceived === true) return "A";
    return jointReturn ? undefined : "C";
  }
  if (claim.claimantRole === "personal_representative") {
    return (claim.claimOn ?? "original_return") === "original_return" ? undefined : "B";
  }
  return "C";
}

/* Part II's answers, line C only (irs-1310-form-2025::sec::lines-1-3::b01). */
export interface PartTwo {
  line1: boolean;
  line2a: boolean;
  /* Asked only when line 2a is No: "If you answered 'No' to 2a, will one be appointed?" */
  line2b: boolean | "not_asked";
  line3: boolean;
}

type PartTwoAnswers = Pick<
  DeceasedRefundClaimFactValue,
  | "leftWill"
  | "courtAppointedRepresentative"
  | "representativeWillBeAppointed"
  | "payOutUnderStateLaw"
>;

/* Part II from the claimant's answers; undefined while an answer the form asks is missing. */
export function partTwoOf(answers: PartTwoAnswers): PartTwo | undefined {
  const { leftWill, courtAppointedRepresentative, representativeWillBeAppointed } = answers;
  const { payOutUnderStateLaw } = answers;
  if (leftWill === undefined || courtAppointedRepresentative === undefined) return undefined;
  if (payOutUnderStateLaw === undefined) return undefined;
  const line2b = courtAppointedRepresentative ? "not_asked" : representativeWillBeAppointed;
  if (line2b === undefined) return undefined;
  return {
    line1: leftWill,
    line2a: courtAppointedRepresentative,
    line2b,
    line3: payOutUnderStateLaw,
  };
}

/* Line 2a or 2b Yes: "the personal representative must file for the refund" (face-part-ii::b01). */
export function representativeMustFile(partTwo: PartTwo | undefined): boolean {
  return partTwo?.line2a === true || partTwo?.line2b === true;
}

/* One line's Yes box and No box: the answer checks one, the other prints unchecked. */
export function yesBoxOf(answer: boolean | "not_asked" | undefined): boolean | undefined {
  return typeof answer === "boolean" ? answer : undefined;
}

export function noBoxOf(answer: boolean | "not_asked" | undefined): boolean | undefined {
  return typeof answer === "boolean" ? !answer : undefined;
}

/* A person's name as the header prints it: first name, middle initial, last name. */
export function fullNameOf(
  first: string | undefined,
  middleInitial: string | undefined,
  last: string | undefined,
): string | undefined {
  if (!first || !last) return undefined;
  return [first, middleInitial, last].filter((part) => part !== undefined && part !== "").join(" ");
}

/*
 * The city line. A U.S. address: "City, ST ZIP". A foreign address: "city,
 * province or state, and country", the country not abbreviated, the postal
 * code where the country writes it (irs-1310-form-2025::sec::foreign-address::b01).
 * Undefined while a part it needs is missing.
 */
export function cityLineOf(address: RefundClaimantAddress | undefined): string | undefined {
  if (address === undefined || !address.city) return undefined;
  if (address.foreignCountry) {
    return [address.city, address.foreignProvinceOrState, address.foreignCountry]
      .filter((part) => part !== undefined && part !== "")
      .join(", ");
  }
  return address.state && address.zip
    ? `${address.city}, ${address.state} ${address.zip}`
    : undefined;
}

const MONTH_DAY_WIDTH = 2;

const twoDigits = (part: number): string => String(part).padStart(MONTH_DAY_WIDTH, "0");

/* The date parts of the "MM / DD / YYYY" spaces on Form 1040 (irs-1040-inst-2025::sec::death-of-a-taxpayer::b01). */
export const monthOf = (date: DateOfDeath | undefined): string | undefined =>
  date === undefined ? undefined : twoDigits(date.month);

export const dayOf = (date: DateOfDeath | undefined): string | undefined =>
  date === undefined ? undefined : twoDigits(date.day);

export const yearOf = (date: DateOfDeath | undefined): string | undefined =>
  date === undefined ? undefined : String(date.year);

/* Form 1310's "Date of death" box: MM/DD/YYYY. */
export const dateOfDeathText = (date: DateOfDeath | undefined): string | undefined =>
  date === undefined ? undefined : `${monthOf(date)}/${dayOf(date)}/${yearOf(date)}`;
