/*
 * Form 9000: the format in which a person with a print disability asks the IRS
 * to send written communications (irs-9000-form-2025::sec::who-can-file::b01).
 * One fact per person who asks, in category identity, as the person states it:
 * the taxpayer's key, and the spouse's key on a joint return ("file a separate
 * form for each spouse making an election",
 * irs-9000-form-2025::sec::department-of-the-treasury::b01). A person who does
 * not ask has no fact. "standard_print" cancels an earlier election
 * (irs-9000-form-2025::sec::line-1::b01).
 */

export const ALTERNATIVE_MEDIA_KEYS = {
  taxpayer: "identity.alternative_media_format",
  spouse: "identity.spouse.alternative_media_format",
} as const;

/* The six boxes of line 1, in form order (00 to 05). */
export const ALTERNATIVE_MEDIA_FORMATS = [
  "standard_print",
  "large_print",
  "braille",
  "audio_mp3",
  "plain_text",
  "braille_ready_file",
] as const;

export type AlternativeMediaFormat = (typeof ALTERNATIVE_MEDIA_FORMATS)[number];

export function isAlternativeMediaFormat(value: unknown): value is AlternativeMediaFormat {
  return (ALTERNATIVE_MEDIA_FORMATS as readonly unknown[]).includes(value);
}
