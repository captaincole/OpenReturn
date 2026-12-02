/*
 * The Nonrefundable Renter's Credit Qualification Record: the questions a
 * taxpayer answers to see if the credit applies
 * (ca-540-2ez-booklet-2025::sec::nonrefundable-renter-s-credit-qualification-record::b02
 * to b05). The taxpayer keeps the record; no document carries it. One fact holds
 * the answers to questions 3 and 5 to 10. The engine answers the others: question
 * 1 is the residency decision, question 2 compares the return's California AGI
 * with the limit, question 4 is the answer that someone can claim the taxpayer as
 * a dependent (caDependentOfAnother.ts), and question 8 is the filing status.
 */

/* Questions 7 and 9: who claimed the homeowner's property tax exemption during 2025. */
export type CaHomeownersExemptionClaimant = "none" | "taxpayer" | "spouse" | "both";

export interface CaRentersCreditFactValue {
  /*
   * Question 3: rent paid for at least half of 2025 on property in California
   * (a mobile home owned on rented land counts) that was the principal
   * residence. false: the credit does not apply, and no other answer is needed.
   */
  paidRentHalfYear: boolean;
  /*
   * Question 5, asked only of a taxpayer whom someone can claim as a dependent:
   * for more than half of 2025, the taxpayer lived in the home of that person.
   */
  livedWithClaimerHalfYear?: boolean;
  /*
   * Question 6: for more than half of 2025 the rented property was exempt from
   * property tax, and no one paid possessory interest taxes on it.
   */
  exemptPropertyHalfYear?: boolean;
  /* Questions 7 and 9. */
  homeownersExemption?: CaHomeownersExemptionClaimant;
  /*
   * Question 10, asked only when one spouse claimed the exemption: the spouses
   * kept separate residences for all of 2025.
   */
  separateResidencesAllYear?: boolean;
}

export const CA_RENTERS_CREDIT_KEY = "ca_renters_credit.record";

/*
 * The Form 540NR record, question 11: "the number of full months you were a
 * resident of and rented property in California in 2025", 0 to 12
 * (ca-540nr-booklet-2025::sec::nonrefundable-renter-s-credit-qualification-record::b01).
 * Asked of a part-year resident whose record says rent was paid; question 1
 * ("at least six full months") reads the same number. A number in the
 * category of the record.
 */
export const CA_RENTERS_CREDIT_MONTHS_KEY = "ca_renters_credit.months_resident_and_renting";
