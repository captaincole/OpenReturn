/*
 * FTB 3805P Part II: "Complete this part if you included an amount in income
 * on Schedule CA (540 or 540NR) from a Coverdell education savings account
 * (ESA), a qualified tuition program (QTP), or an ABLE account"
 * (ca-3805p-face-2025::sec::face-part-ii::b01). One yes/no answer for each
 * person: the form is the person's own (ca-3805p-inst-2025::sec::b-who-must-file::b03).
 *
 * The question is California's own. California does not conform to the 2025
 * federal rules that make K-12 and credential expenses qualified for a QTP, so
 * "the earnings portion of a non-qualified distribution ... is includable in
 * California taxable income and subject to an additional tax of 2½%"
 * (ca-3805p-inst-2025::sec::what-s-new::b01): a QTP distribution can be in
 * California income and not in federal income.
 *
 * The engine reads no Form 1099-Q or 1099-QA, so a yes makes Part II a gap
 * (state/ca/3805p/QUESTIONS.md). Absent means no. The person states it; no
 * document carries the answer.
 */

export const CA_EDUCATION_ABLE_DISTRIBUTION_KEYS = {
  taxpayer: "ca_return.education_able_distribution_in_income",
  spouse: "ca_return.spouse_education_able_distribution_in_income",
} as const;
