/*
 * Form 8838: one gain recognition agreement under section 367(a). A U.S.
 * transferor that transfers stock or securities to a foreign corporation and
 * enters such an agreement "must file Form 8838 (or a similar statement)"
 * (irs-8838-form-2025::sec::who-must-file::b01), with the return "for the tax
 * year the transfer is made" (how-to-file::b01). One fact per agreement: item
 * 5 of the form names one transfer (face-page-1::b03).
 *
 * Every answer is stated. The engine does not decide whether the transfer
 * needs an agreement, and it figures no gain: the gain the agreement defers is
 * not reported on the return. No document holds these answers.
 */

import { isIsoDate } from "./depreciation.js";

type FactRow = { key: string; value: unknown; category: string };

export type GainRecognitionAgreementOwner = "taxpayer" | "spouse";

export interface GainRecognitionAgreementFactValue {
  /* Whose transfer it is. A spouse's transfer is on a joint return only. Absent: the taxpayer. */
  owner?: GainRecognitionAgreementOwner;
  /* Item 5a, YYYY-MM-DD: the date of the transfer (the initial transfer for a successor, line-5::b01). */
  transferDate: string;
  /* Item 5b: the property transferred, "1,200 shares of common stock of ...". A line break starts a new row. */
  propertyDescription: string;
  /* Item 5c: the transferee foreign corporation's name. */
  transfereeName: string;
  /* Item 5c, "if any": the transferee's identifying number. Absent: the name alone. */
  transfereeIdentifyingNumber?: string;
  /*
   * Line 1, YYYY-MM-DD: a later expiration date the taxpayer agrees to. The
   * instructions ask for "at least 8 tax years following the tax year of the
   * transfer" (line-1::b01). Absent: the engine prints that minimum.
   */
  agreedExpirationDate?: string;
}

export interface GainRecognitionAgreementFact {
  key: string;
  owner: GainRecognitionAgreementOwner;
  /* The answers as recorded; an answer of the wrong type is left out. */
  value: Partial<GainRecognitionAgreementFactValue>;
  /* The answers the form needs that the fact does not hold. */
  missing: string[];
}

const GAIN_RECOGNITION_AGREEMENT_CATEGORY = "foreign";
const GAIN_RECOGNITION_AGREEMENT_PREFIX = "gain_recognition_agreement.";

export function makeGainRecognitionAgreementFactKey(agreementSlug: string): string {
  return `${GAIN_RECOGNITION_AGREEMENT_PREFIX}${agreementSlug}`;
}

export function isGainRecognitionAgreementFactKey(key: string): boolean {
  const parts = key.split(".");
  return (
    parts.length === 2 && `${parts[0]}.` === GAIN_RECOGNITION_AGREEMENT_PREFIX && parts[1] !== ""
  );
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const textOf = (value: unknown): string | undefined =>
  typeof value === "string" && value.trim() !== "" ? value : undefined;

const dateOf = (value: unknown): string | undefined => (isIsoDate(value) ? value : undefined);

function ownerOf(value: unknown): GainRecognitionAgreementOwner | undefined {
  if (value === "spouse") return "spouse";
  return value === "taxpayer" ? "taxpayer" : undefined;
}

/* The recorded answers, each kept only when it has the right type. */
function answersOf(row: Record<string, unknown>): Partial<GainRecognitionAgreementFactValue> {
  return {
    owner: ownerOf(row.owner),
    transferDate: dateOf(row.transferDate),
    propertyDescription: textOf(row.propertyDescription),
    transfereeName: textOf(row.transfereeName),
    transfereeIdentifyingNumber: textOf(row.transfereeIdentifyingNumber),
    agreedExpirationDate: dateOf(row.agreedExpirationDate),
  };
}

/* The answers a filed Form 8838 needs and the fact lacks: item 5a, 5b and the name in 5c. */
export function missingGainRecognitionAgreementAnswers(
  value: Partial<GainRecognitionAgreementFactValue>,
): string[] {
  const needed: Array<[string, unknown]> = [
    ["transferDate", value.transferDate],
    ["propertyDescription", value.propertyDescription],
    ["transfereeName", value.transfereeName],
  ];
  return needed.filter(([, answer]) => answer === undefined).map(([name]) => name);
}

/* Every gain recognition agreement fact, in the order recorded: the order of the Forms 8838. */
export function getGainRecognitionAgreementFacts(
  facts: ReadonlyArray<FactRow>,
): GainRecognitionAgreementFact[] {
  return facts
    .filter(
      (row) =>
        row.category === GAIN_RECOGNITION_AGREEMENT_CATEGORY &&
        isGainRecognitionAgreementFactKey(row.key),
    )
    .map((row) => {
      const value = isRecord(row.value) ? answersOf(row.value) : {};
      return {
        key: row.key,
        owner: value.owner ?? "taxpayer",
        value,
        missing: missingGainRecognitionAgreementAnswers(value),
      };
    });
}
