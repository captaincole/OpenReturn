/*
 * The 28% Rate Gain Worksheet—Line 18 of the Schedule D instructions
 * (irs-1040sd-inst-2025::sec::line-18::b02, b03). Line 7 goes on Schedule D
 * line 18 when it is more than zero. Every input is whole dollars, except
 * line 2, which rounds once (irs-1040sd-inst-2025::sec::specific-instructions::b01:
 * "include cents when adding the amounts and round off only the total").
 */

import { atLeast, roundDollars, sum } from "../../money.js";

export interface Rate28GainInputs {
  /* Line 1: "the total of all collectibles gain or (loss) from items you reported on Form 8949, Part II". */
  form8949Collectibles: number;
  /* Line 2: the section 1202 exclusion entries, as a positive number (sales.ts). */
  section1202Exclusion: number;
  /* Line 3: collectibles gain or (loss) from Forms 4684, 6252, 6781 Part II and 8824. */
  otherFormsCollectibles: number;
  /* Line 4: collectibles gain reported on Form 1099-DIV box 2d, Form 2439 box 1d and Schedules K-1. */
  reportedCollectibles: number;
  /* Line 5: Schedule D line 14, a positive amount. */
  longTermLossCarryover: number;
  /* Line 6: the (loss) on Schedule D line 7, a positive amount; 0 for a gain. */
  scheduleDLine7Loss: number;
}

export interface Rate28GainLines {
  line1: number;
  line2: number;
  line3: number;
  line4: number;
  /* Lines 5 and 6 print in parentheses: negative here. */
  line5: number;
  line6: number;
  line7: number;
}

export function rate28GainWorksheet(inputs: Rate28GainInputs): Rate28GainLines {
  const line1 = inputs.form8949Collectibles;
  const line2 = roundDollars(inputs.section1202Exclusion);
  const line3 = inputs.otherFormsCollectibles;
  const line4 = inputs.reportedCollectibles;
  const line5 = -inputs.longTermLossCarryover;
  const line6 = -inputs.scheduleDLine7Loss;
  // Line 7: "Combine lines 1 through 6. If zero or less, enter -0-."
  const line7 = atLeast(0, sum(line1, line2, line3, line4, line5, line6));
  return { line1, line2, line3, line4, line5, line6, line7 };
}

/*
 * Line 14 of the Unrecaptured Section 1250 Gain Worksheet: "If you had any
 * section 1202 gain or collectibles gain or (loss), enter the total of lines 1
 * through 4 of the 28% Rate Gain Worksheet. Otherwise, enter -0-"
 * (irs-1040sd-inst-2025::sec::unrecaptured-section-1250-gain-worksheet-line-19::b03).
 */
export function linesOneThroughFour(lines: Rate28GainLines): number {
  return sum(lines.line1, lines.line2, lines.line3, lines.line4);
}
