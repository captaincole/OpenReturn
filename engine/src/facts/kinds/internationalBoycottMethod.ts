/*
 * How a filer who took part in an international boycott figures the loss of
 * tax benefits: "To figure the loss of all other applicable tax benefits, you
 * may either use the international boycott factor or you may specifically
 * attribute taxes and income by operation on Schedule B (Form 5713)"
 * (irs-5713-scha-form-2025::sec::who-must-file::b01). Schedule C (Form 5713)
 * line 1 checks the same choice: box 1a, the factor from Schedule A, or box
 * 1b, the taxes and income of Schedule B (irs-5713-schc-form-2025::sec::face-page-1::b01).
 *
 * One fact for the return, a stated answer: no IRS document holds it.
 * Schedules A, B and C (Form 5713) read the same fact.
 */

type FactRow = { key: string; value: unknown; category: string };

export const INTERNATIONAL_BOYCOTT_METHOD_KEY = "international_boycott.loss_method";
const METHOD_CATEGORY = "foreign";

/* "boycott_factor": Schedule A (section 999(c)(1)); "specific_attribution": Schedule B (section 999(c)(2)). */
export const INTERNATIONAL_BOYCOTT_METHODS = ["boycott_factor", "specific_attribution"] as const;
export type InternationalBoycottMethod = (typeof INTERNATIONAL_BOYCOTT_METHODS)[number];

const isMethod = (value: unknown): value is InternationalBoycottMethod =>
  typeof value === "string" && (INTERNATIONAL_BOYCOTT_METHODS as readonly string[]).includes(value);

/* The stated method; undefined while it is not stated or is not one of the two. */
export function readInternationalBoycottMethod(
  facts: ReadonlyArray<FactRow>,
): InternationalBoycottMethod | undefined {
  const row = facts.find(
    (each) => each.category === METHOD_CATEGORY && each.key === INTERNATIONAL_BOYCOTT_METHOD_KEY,
  );
  return row !== undefined && isMethod(row.value) ? row.value : undefined;
}
