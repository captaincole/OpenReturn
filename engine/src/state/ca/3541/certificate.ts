/*
 * One certificate's Part I, from its facts. A case the engine does not
 * handle is a gap with its reason; undefined while an answer waits.
 */

import { unsupported, type Unsupported } from "../../../types.js";
import type { FilmCertificate } from "./filingInfo.js";
import { FORM_YEAR, partILines, programOf, type FilmProgram, type PartILines } from "./lines.js";

export interface CertificateFigures {
  program: FilmProgram;
  partI: PartILines;
}

export const NO_PROGRAM = unsupported(
  "The certificate number is below 1000, so no credit box of the form fits it (Original starts at 1000).",
);
export const CREDIT_SOLD = unsupported(
  "Line 6 takes FTB 3551 Part III box 7, and the seller reports the sale price as gain (ca-3541-inst-2025::sec::important-information::b06); the engine has neither FTB 3551 nor that income.",
);
export const BOUGHT_BELOW_CREDIT = unsupported(
  "A credit bought for less than its amount makes the buyer report the difference as income (ca-3541-inst-2025::sec::important-information::b06); the engine does not add that income, so the credit is not claimed.",
);
export const PURCHASED_CARRYOVER = unsupported(
  "A prior-year carryover of a purchased film credit requires knowing the original certificate amount and prior-year basis recovery to check whether the buyer must report discount income as credit is claimed (ca-3541-inst-2025::sec::important-information::b06); the engine does not track that basis.",
);

/*
 * A carryover stated after its period: "carried over for six years for the
 * original credit, and nine years for the new, program 3.0, soundstage
 * filming, and program 4.0 credit" (ca-3541-inst-2025::sec::d-carryover::b01),
 * counted from the year the certificate was issued. A gap, not 0: "The
 * carryover period for disallowed credit is extended by the number of taxable
 * years the credit was not allowed" (::important-information::b03), and the
 * engine does not know the earlier years' $5,000,000 limit. In 2025 only an
 * original credit issued before 2019 reaches it (QUESTIONS.md).
 */
export function carryoverPastPeriod(
  row: FilmCertificate,
  program: FilmProgram,
): Unsupported | undefined {
  const { yearIssued, carryover } = row;
  if (yearIssued === undefined || carryover === undefined || carryover <= 0) return undefined;
  const lastYear = yearIssued + program.carryoverYears;
  if (FORM_YEAR <= lastYear) return undefined;
  return unsupported(
    `The ${program.carryoverYears}-year carryover of a certificate issued in ${yearIssued} ended in ${lastYear} (ca-3541-inst-2025::sec::d-carryover::b01); it lasts longer only for years the $5,000,000 business credit limit disallowed it (::important-information::b03), which the engine does not track.`,
  );
}

/* The program of the certificate, a gap below 1000, or undefined while the number waits. */
export function certificateProgram(row: FilmCertificate): FilmProgram | Unsupported | undefined {
  if (row.certificateNumber === undefined) return undefined;
  return programOf(row.certificateNumber) ?? NO_PROGRAM;
}

/* Part I lines 1 to 5a and 9, which need only the stated amounts. */
export function statedPartI(row: FilmCertificate): PartILines | undefined {
  const { source, credit, carryover } = row;
  if (source === undefined || credit === undefined || carryover === undefined) return undefined;
  return partILines({
    source,
    credit,
    carryover,
    appliedToSalesAndUseTax: row.appliedToSalesAndUseTax,
  });
}

/* The program and Part I through line 11, or the gap that stops line 10 onwards. */
export function certificateFigures(
  row: FilmCertificate,
): CertificateFigures | Unsupported | undefined {
  const program = certificateProgram(row);
  if (program === undefined || "unsupported" in program) return program;
  const expired = carryoverPastPeriod(row, program);
  if (expired !== undefined) return expired;
  if (row.soldToOthers > 0) return CREDIT_SOLD;
  const partI = statedPartI(row);
  if (partI === undefined) return undefined;
  if (row.source === "purchased") {
    if (row.purchasePrice === undefined) return undefined;
    if (row.purchasePrice < (row.credit ?? 0) + (row.carryover ?? 0)) return BOUGHT_BELOW_CREDIT;
    if ((row.carryover ?? 0) > 0) return PURCHASED_CARRYOVER;
  }
  return { program, partI };
}
