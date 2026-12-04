export const SPOUSE_KEYS = {
  firstName: "identity.spouse.name.first",
  middleInitial: "identity.spouse.name.middle_initial",
  /* Form 4547 Part I: the full middle name, as on the social security card. */
  middleName: "identity.spouse.name.middle",
  lastName: "identity.spouse.name.last",
  ssn: "identity.spouse.ssn",
  /* 1040 Sign Here: the spouse's occupation, on a joint return. */
  occupation: "identity.spouse.occupation",
  /* Form 4547 Part I, a spouse who elects: the spouse's own phone number and email address. */
  phone: "identity.spouse.phone",
  email: "identity.spouse.email",
  /* 1040 line 12d and Schedule 1-A line 36b: born before January 2, 1961. */
  dob: "identity.spouse.dob",
  /* CA 540 line 5 (qualifying surviving spouse/RDP): the year the spouse died, as "2023". */
  yearOfDeath: "identity.spouse.year_of_death",
  /* 1040 line 6d and the Social Security Benefits Worksheet base amount. */
  livedApartAllYear: "filing_status.lived_apart_from_spouse_all_year",
  /* 1040 page 1 (MFS or HOH): lived apart from the spouse for the last 6 months of the year. */
  livedApartLastSixMonths: "filing_status.lived_apart_from_spouse_last_6_months",
  /* 1040 page 1 (MFS or HOH): legally separated under a written agreement or decree, and not in the spouse's household at year end. */
  legallySeparatedApartAtYearEnd: "filing_status.legally_separated_apart_at_year_end",
  /* 1040 line 12b: an MFS spouse who itemizes makes the standard deduction zero. */
  itemizesSeparately: "filing_status.spouse_itemizes",
  /*
   * 1040 line 12d (MFS): a boolean, the spouse "had no income, isn't filing a
   * return, and can't be claimed as a dependent on another person's return"
   * (irs-1040-inst-2025::sec::line-12d::b01). Then the spouse's age and
   * blindness boxes count. Asked on a separate return when the spouse does not
   * itemize and could check a box (not known to be under 65 and not blind).
   */
  noIncomeNoReturn: "filing_status.spouse_no_income_no_return",
} as const;
