/*
 * Home mortgage answers for Schedule A line 8 (one Form 1098 is supported). Cade's
 * ingest-1098 records the lender's boxes; the "not on a 1098" amounts and the
 * answers about the loans are stated by the taxpayer.
 */
export const MORTGAGE_KEYS = {
  /* Line 8a: box 1 interest plus box 6 points reported on the Form 1098. */
  interestForm1098: "mortgage.interest_form_1098",
  /* Box 2: outstanding principal, which decides whether the acquisition-debt limit applies. */
  outstandingPrincipalForm1098: "mortgage.outstanding_principal_form_1098",
  /* Box 3: origination date, MM/DD/YYYY; loans from December 16, 2017 on take the $750,000 limit. */
  originationDateForm1098: "mortgage.origination_date_form_1098",
  /*
   * Line 8b: the interest paid in 2025 on home loans not reported on a Form 1098
   * (a seller-financed loan, a loan from a person not in the lending business, a
   * share of interest on another borrower's Form 1098). Pub. 936 Table 1 line 13
   * counts it with the Form 1098 interest (irs-pub-936-2025::sec::line-13::b01),
   * and the line prints its deductible part (line-8b::b01).
   */
  interestNotForm1098: "mortgage.interest_not_form_1098",
  /*
   * The principal of the loans whose interest is on line 8b, on January 1, 2025
   * (or when taken out in 2025): with box 2 it says whether the debt limit applies.
   */
  principalNotForm1098: "mortgage.outstanding_principal_not_form_1098",
  /* Line 8c: points not reported on a Form 1098. */
  pointsNotForm1098: "mortgage.points_not_form_1098",
  /*
   * Pub. 936 Table 1, asked only when it applies (a debt over the limit, or a
   * loan's proceeds not all used for the home). Each is the 2025 average balance
   * of all such debt on the main and second home
   * (irs-pub-936-2025::sec::part-i-qualified-loan-limit::b01).
   * Line 1: grandfathered debt (secured on October 13, 1987).
   */
  averageBalanceGrandfathered: "mortgage.average_balance_grandfathered",
  /* Line 2: home acquisition debt taken out after October 13, 1987, and before December 16, 2017. */
  averageBalanceAcquisitionBefore2018: "mortgage.average_balance_acquisition_before_dec_16_2017",
  /* Line 7: home acquisition debt taken out after December 15, 2017. */
  averageBalanceAcquisitionAfter2017: "mortgage.average_balance_acquisition_after_dec_15_2017",
  /* Line 12: every home mortgage, home equity debt included. */
  averageBalanceAllMortgages: "mortgage.average_balance_all_mortgages",
  /*
   * The line 8 box, for the loan on the Form 1098: true when not all of its proceeds
   * were used to buy, build, or substantially improve the home
   * (irs-1040sa-inst-2025::sec::line-8::b01). Absent: all were.
   */
  form1098ProceedsNotAllForHome: "mortgage.form_1098_proceeds_not_all_for_home",
  /* The same answer for a loan whose interest is on line 8b. Absent: all were. */
  otherProceedsNotAllForHome: "mortgage.other_proceeds_not_all_for_home",
  /*
   * Line 8b: true when some of its interest was paid to the person from whom the
   * taxpayer bought the home, who sent no Form 1098 (line-8b::b02).
   */
  paidToSeller: "mortgage.interest_not_form_1098_paid_to_seller",
  /* The seller's name, SSN or EIN, and address, printed next to line 8b (line-8b::b02). */
  sellerName: "mortgage.seller_name",
  sellerIdentifyingNumber: "mortgage.seller_identifying_number",
  sellerAddress: "mortgage.seller_address",
  /*
   * Line 8b: true when some of its interest was reported on another borrower's
   * Form 1098; a paper return names that person in an attached statement
   * (line-8b::b02). Absent: none was.
   */
  interestOnOtherPersonsForm1098: "mortgage.interest_on_other_persons_form_1098",
} as const;
