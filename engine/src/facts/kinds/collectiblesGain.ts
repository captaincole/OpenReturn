/*
 * The collectibles gain or (loss) inside the amounts that Forms 4684, 6252
 * and 8824 send to Schedule D: line 3 of the 28% Rate Gain Worksheet
 * (irs-1040sd-inst-2025::sec::line-18::b02). Those forms' facts do not say
 * whether a property was a collectible (works of art, coins, metals, gems:
 * line-18::b01), so the taxpayer states the part that was, as a stated answer:
 * a gain positive, a loss negative. Absent means none. Form 6781 Part II is
 * not in it: a straddle position states whether it is a collectible, and Form
 * 6781 figures its part (6781/plan.ts).
 */

export const COLLECTIBLES_GAIN_OTHER_FORMS_KEY = "capital_gains.collectibles_gain_other_forms";
