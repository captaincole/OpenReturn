/*
 * Form 9000 has no amounts. Its rules are who gets a copy and which line 1 box
 * each copy checks. Pure functions, so the unit tests and the blind check call
 * them with no return around them.
 */

import { isAlternativeMediaFormat, type AlternativeMediaFormat } from "../../facts/index.js";
import type { FilingStatus } from "../../values.js";

export type MediaOwner = "taxpayer" | "spouse";

/*
 * One Form 9000: the person who asks and the stated format (undefined when the
 * fact holds a value that is not one of the six boxes).
 */
export interface MediaFiler {
  owner: MediaOwner;
  format: AlternativeMediaFormat | undefined;
}

/* The six line 1 boxes, in form order: true for the one box the copy checks. */
export interface Line1Boxes {
  standardPrint: boolean;
  largePrint: boolean;
  braille: boolean;
  audioMp3: boolean;
  plainText: boolean;
  brailleReadyFile: boolean;
}

/*
 * The Forms 9000 of a return, the taxpayer first. The spouse's form files only
 * on a joint return: "If you're married and file a joint return, file a
 * separate form for each spouse making an election"
 * (irs-9000-form-2025::sec::department-of-the-treasury::b01). A spouse who
 * files a separate return attaches the form to that return. An undefined
 * statement means the person did not ask.
 */
export function form9000Filers(
  filingStatus: FilingStatus | undefined,
  taxpayerStatement: unknown,
  spouseStatement: unknown,
): MediaFiler[] {
  const filerOf = (owner: MediaOwner, statement: unknown): MediaFiler[] =>
    statement === undefined
      ? []
      : [{ owner, format: isAlternativeMediaFormat(statement) ? statement : undefined }];
  const joint = filingStatus === "married_filing_jointly";
  return [
    ...filerOf("taxpayer", taxpayerStatement),
    ...(joint ? filerOf("spouse", spouseStatement) : []),
  ];
}

/*
 * Line 1: "Check only one. Forms with more than one box checked will not be
 * processed" (irs-9000-form-2025::sec::face-page-1::b01). The one stated format
 * checks its box and leaves the other five unchecked.
 */
export function line1Boxes(format: AlternativeMediaFormat): Line1Boxes {
  return {
    standardPrint: format === "standard_print",
    largePrint: format === "large_print",
    braille: format === "braille",
    audioMp3: format === "audio_mp3",
    plainText: format === "plain_text",
    brailleReadyFile: format === "braille_ready_file",
  };
}
