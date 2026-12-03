/*
 * Answers about a person's elective deferrals that W-2 box 12 does not show,
 * asked only when the answer changes Form 1040 line 1h (federal/1040/excessDeferrals.ts).
 * One fact per answer: retirement.elective_deferrals.<owner>.<answer>.
 */

export type DeferralOwner = "taxpayer" | "spouse";

export const ELECTIVE_DEFERRAL_ANSWERS = [
  /*
   * Boolean: the person's SIMPLE plan has the higher limits, $17,600 and a
   * $3,850 catch-up (irs-1040-inst-2025::sec::line-1h::b02), not $16,500.
   */
  "simple_higher_limit",
  /*
   * Amount, 0 to $3,000: the 403(b) limit's increase under the 15-year rule
   * in Pub. 571 (irs-pub-525-2025::sec::elective-deferrals::b04, b05); 0 when
   * the person does not qualify.
   */
  "section_403b_15_year_increase",
  /*
   * Amount: the section 457(b) plan's 2025 limit for the person under its
   * catch-up for the 3 years before normal retirement age, up to $47,000
   * (irs-pub-525-2025::sec::elective-deferrals::b07); 0 when it did not apply.
   */
  "section_457b_special_limit",
  /*
   * Amount: the part of the excess over the 401(k), 403(b), SARSEP and SIMPLE
   * limit that was designated Roth contributions, which stay off line 1h
   * (irs-1040-inst-2025::sec::line-1h::b01).
   */
  "excess_roth_part",
  /* Amount: the same for the excess over the section 457(b) limit (code EE). */
  "section_457b_excess_roth_part",
] as const;

export type ElectiveDeferralAnswer = (typeof ELECTIVE_DEFERRAL_ANSWERS)[number];

const PREFIX = "retirement.elective_deferrals.";

export function makeElectiveDeferralKey(owner: DeferralOwner, answer: ElectiveDeferralAnswer) {
  return `${PREFIX}${owner}.${answer}`;
}

export function isElectiveDeferralAnswerKey(key: string): boolean {
  if (!key.startsWith(PREFIX)) return false;
  const [owner, answer, ...rest] = key.slice(PREFIX.length).split(".");
  return (
    rest.length === 0 &&
    (owner === "taxpayer" || owner === "spouse") &&
    (ELECTIVE_DEFERRAL_ANSWERS as readonly string[]).includes(answer ?? "")
  );
}
