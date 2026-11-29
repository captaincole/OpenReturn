/*
 * Schedule LEP line 1: the box of each choice and the code the form prints
 * beside it (irs-1040slep-form-2025::sec::face-page-1::b01). "Select only one
 * of the listed options by checking the appropriate box" (line-1::b01): a
 * request holds one choice, so one box is checked and the other 20 are blank.
 * No amount: the form has no tax effect.
 */

import type { LanguagePreferenceChoice, LanguagePreferenceOwner } from "../../facts/index.js";
import type { ScheduleLep } from "./types.js";

/* One person's request: the copy of Schedule LEP that person files. */
export interface ScheduleLepRequest {
  key: string;
  owner: LanguagePreferenceOwner;
  choice: LanguagePreferenceChoice;
}

export type Line1BoxField = Extract<keyof ScheduleLep, `0.line.1_${string}`>;

export interface Line1Box {
  choice: LanguagePreferenceChoice;
  /* The three-digit code printed before the language: 000 cancels, 001 to 020 are languages. */
  code: number;
  field: Line1BoxField;
}

/* The 21 boxes in the order of their codes (face-page-1::b01). */
export const LINE_1_BOXES: readonly Line1Box[] = [
  { choice: "cancel_previous_election", code: 0, field: "0.line.1_cancel_previous_election" },
  { choice: "spanish", code: 1, field: "0.line.1_language_spanish" },
  { choice: "korean", code: 2, field: "0.line.1_language_korean" },
  { choice: "vietnamese", code: 3, field: "0.line.1_language_vietnamese" },
  { choice: "russian", code: 4, field: "0.line.1_language_russian" },
  { choice: "arabic", code: 5, field: "0.line.1_language_arabic" },
  { choice: "haitian_creole", code: 6, field: "0.line.1_language_haitian_creole" },
  { choice: "tagalog", code: 7, field: "0.line.1_language_tagalog" },
  { choice: "portuguese", code: 8, field: "0.line.1_language_portuguese" },
  { choice: "polish", code: 9, field: "0.line.1_language_polish" },
  { choice: "farsi", code: 10, field: "0.line.1_language_farsi" },
  { choice: "french", code: 11, field: "0.line.1_language_french" },
  { choice: "japanese", code: 12, field: "0.line.1_language_japanese" },
  { choice: "gujarati", code: 13, field: "0.line.1_language_gujarati" },
  { choice: "punjabi", code: 14, field: "0.line.1_language_punjabi" },
  { choice: "khmer", code: 15, field: "0.line.1_language_khmer" },
  { choice: "urdu", code: 16, field: "0.line.1_language_urdu" },
  { choice: "bengali", code: 17, field: "0.line.1_language_bengali" },
  { choice: "italian", code: 18, field: "0.line.1_language_italian" },
  { choice: "chinese_traditional", code: 19, field: "0.line.1_language_chinese_traditional" },
  { choice: "chinese_simplified", code: 20, field: "0.line.1_language_chinese_simplified" },
];

/* Line 1, one box: checked when it is the request's choice, else blank. */
export function isBoxChecked(request: ScheduleLepRequest | undefined, box: Line1Box): boolean {
  return request !== undefined && request.choice === box.choice;
}

/* The code of the one box the request checks (000 cancels a previous election). */
export function line1Code(choice: LanguagePreferenceChoice): number | undefined {
  return LINE_1_BOXES.find((box) => box.choice === choice)?.code;
}
