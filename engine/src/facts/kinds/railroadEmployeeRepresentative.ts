/*
 * Form 8959: an employee representative subject to railroad retirement (RRTA)
 * taxes files Form CT-2 each quarter instead of receiving a W-2. The Form 8959
 * instructions take two totals from it: "An employee representative subject to
 * RRTA taxes should include the total compensation subject to Tier 1 Medicare
 * tax as reported on line 2 of Form CT-2 (include the total of the compensation
 * amounts from line 2 of all Forms CT-2 filed for 2025)"
 * (irs-8959-inst-2025::sec::line-14::b01), and "the total Additional Medicare
 * Tax paid as reported on line 3 of Form CT-2" (::line-23::b01).
 *
 * One fact per return, in category "other" (the "wages" category holds W-2s,
 * and many forms read each of its rows as one): the two totals of every Form
 * CT-2 filed for 2025, both spouses' on a joint return. The taxpayer states them
 * from the returns already filed. Absent: no Form CT-2.
 */

type FactRow = { key: string; value: unknown; category: string };

export interface RailroadEmployeeRepresentativeFactValue {
  /* The total of line 2 of all Forms CT-2 filed for 2025: compensation subject to Tier 1 Medicare tax. */
  compensation: number;
  /* The total of line 3 of all Forms CT-2 filed for 2025: Additional Medicare Tax paid. Absent: none. */
  additionalMedicareTaxPaid?: number;
  /*
   * The total of the tier 1 tax on line 1 of all Forms CT-2 filed for 2025.
   * Schedule 8812's Additional Medicare Tax and RRTA Tax Worksheet line 12
   * takes half of it (irs-1040s8-inst-2025::sec::additional-medicare-tax-and-rrta-tax-worksheet::b03).
   * Asked only while that worksheet counts toward the additional child tax credit.
   */
  tier1Tax?: number;
  /* The total of the tier 1 Medicare tax on line 2 of all Forms CT-2 filed for 2025 (worksheet line 13, half of it). */
  tier1MedicareTax?: number;
}

export const RAILROAD_EMPLOYEE_REPRESENTATIVE_KEY = "railroad.employee_representative_ct2";

const RAILROAD_EMPLOYEE_REPRESENTATIVE_CATEGORY = "other";

/* The stated Form CT-2 totals, or undefined when the return has none. */
export function getRailroadEmployeeRepresentativeFact(
  facts: ReadonlyArray<FactRow>,
): RailroadEmployeeRepresentativeFactValue | undefined {
  const row = facts.find(
    (fact) =>
      fact.category === RAILROAD_EMPLOYEE_REPRESENTATIVE_CATEGORY &&
      fact.key === RAILROAD_EMPLOYEE_REPRESENTATIVE_KEY,
  );
  return row ? (row.value as RailroadEmployeeRepresentativeFactValue) : undefined;
}
