/*
 * Schedule LEP (Form 1040): a request that the IRS send its written
 * communications in another language, or a request to go back to English
 * (irs-1040slep-form-2025::sec::purpose-of-form::b01). One fact per person who
 * asks: "file a Schedule LEP with your tax return for each spouse who prefers
 * an alternative language ... even if both spouses prefer the same alternative
 * language" (joint-return::b01). The person states the choice; no document
 * holds it.
 *
 * Record a fact only for a change asked on this return. A choice made on an
 * earlier return "will be effective for future written communications ...
 * until the selection is changed or cancelled" (line-1::b01), so keeping it
 * needs no new Schedule LEP.
 */

type FactRow = { key: string; value: unknown; category: string };

/*
 * Line 1: the choices the form prints, "Check only one"
 * (irs-1040slep-form-2025::sec::face-page-1::b01). cancel_previous_election is
 * box 000, the return to English; the others are the 20 languages, 001 to 020.
 * A language that is not on the list cannot be asked for on this form.
 */
export const LANGUAGE_PREFERENCE_CHOICES = [
  "cancel_previous_election",
  "spanish",
  "korean",
  "vietnamese",
  "russian",
  "arabic",
  "haitian_creole",
  "tagalog",
  "portuguese",
  "polish",
  "farsi",
  "french",
  "japanese",
  "gujarati",
  "punjabi",
  "khmer",
  "urdu",
  "bengali",
  "italian",
  "chinese_traditional",
  "chinese_simplified",
] as const;

export type LanguagePreferenceChoice = (typeof LANGUAGE_PREFERENCE_CHOICES)[number];

export interface LanguagePreferenceFactValue {
  /* The one box the person checks on line 1. */
  choice: LanguagePreferenceChoice;
}

export type LanguagePreferenceOwner = "taxpayer" | "spouse";

export interface LanguagePreferenceFact {
  key: string;
  owner: LanguagePreferenceOwner;
  value: LanguagePreferenceFactValue;
}

const LANGUAGE_PREFERENCE_CATEGORY = "identity";
const LANGUAGE_PREFERENCE_PREFIX = "language_preference";
const OWNERS: readonly LanguagePreferenceOwner[] = ["taxpayer", "spouse"];

export function makeLanguagePreferenceFactKey(owner: LanguagePreferenceOwner): string {
  return `${LANGUAGE_PREFERENCE_PREFIX}.${owner}`;
}

export function isLanguagePreferenceFactKey(key: string): boolean {
  return OWNERS.some((owner) => key === makeLanguagePreferenceFactKey(owner));
}

export function isLanguagePreferenceChoice(value: unknown): value is LanguagePreferenceChoice {
  return LANGUAGE_PREFERENCE_CHOICES.some((choice) => choice === value);
}

const hasChoice = (value: unknown): value is LanguagePreferenceFactValue =>
  typeof value === "object" &&
  value !== null &&
  isLanguagePreferenceChoice((value as { choice?: unknown }).choice);

/* Each person's fact, the taxpayer first. A fact with no choice from the list is listed apart. */
export function getLanguagePreferenceFacts(facts: ReadonlyArray<FactRow>): {
  facts: LanguagePreferenceFact[];
  incompleteKeys: string[];
} {
  const found: LanguagePreferenceFact[] = [];
  const incompleteKeys: string[] = [];
  for (const owner of OWNERS) {
    const key = makeLanguagePreferenceFactKey(owner);
    const row = facts.find(
      (fact) => fact.category === LANGUAGE_PREFERENCE_CATEGORY && fact.key === key,
    );
    if (row === undefined) continue;
    if (!hasChoice(row.value)) {
      incompleteKeys.push(key);
      continue;
    }
    found.push({ key, owner, value: { choice: row.value.choice } });
  }
  return { facts: found, incompleteKeys };
}
