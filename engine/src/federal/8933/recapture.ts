/*
 * Schedule D (Form 8933) as figures: Part II lines 5 and 9, and each
 * supplier's Part III line 8 (irs-8933-schd-face-2025::sec::face-part-ii::b01
 * to face-part-iii::b03). Form 8933 line 10 takes the credit the taxpayer
 * must recapture ("Add to your Form 8933, Part III, line 10", face-part-iii::b03).
 */

import {
  getCarbonOxideRecaptureFacts,
  type CarbonOxideRecaptureFact,
  type CarbonOxideRecaptureFactValue,
  type RecaptureSupplier,
} from "../../facts/index.js";
import { roundDollars, sum } from "../../money.js";
import type { ResolverInputs } from "../../resolverInputs.js";
import { sameTin } from "./cells.js";

export const TAX_YEAR = 2025;
/* Rows A to C: the 1st, 2nd and 3rd previous tax years. */
export const LOOK_BACK_YEARS = 3;

export interface RecapturePartII {
  /* Line 5: "Subtract line 1 from line 3. If greater than zero, a recapture event has occurred". */
  line5: number;
  /* Line 9 column (c), rows A to C. */
  subjectToRecapture: [number, number, number];
  line9Dc: number;
  /* Column (i) of rows A to C, and of row D. */
  allocatedTotals: [number, number, number];
  line9Di: number;
  /* Columns (d) to (h) of row D, one for each owner. */
  ownerTotals: number[];
  line9E: number;
}

/*
 * Line 9 column (c): "Recapture amounts are calculated on a last-in-first-out
 * basis (LIFO), such that the leaked amount ... that exceeds the amount ...
 * securely stored in the current taxable year will be deemed attributable
 * first to the prior taxable year, then to taxable year before that, and then
 * up to a maximum of the third preceding year" (cfr-26-2025::sec::s1.45q-5::g-2;
 * line 5 points to "Regulations section 1.45Q-5(d)").
 */
/*
 * DECISION (2026-11-28, by the author): line 9E is line 5 less line 9D column
 * (c). The form: "E Metric tons of carbon oxide not subject to recapture due
 * to look-back being limited to THREE tax years. Subtract Part II, line 5,
 * from line 9D, column (c)" (irs-8933-schd-face-2025::sec::face-part-ii-2::b02),
 * which is line 9D(c) less line 5. LIFO never puts more than line 5 in column
 * (c), so that difference is never above zero, while the line's own words
 * name the tons left over after three years: line 5 less column (c). The
 * engine prints the tons the label names. docs/rule-decisions.md, "Decided by
 * the author".
 */
export function recapturePartII(value: CarbonOxideRecaptureFactValue): RecapturePartII {
  const line5 = value.leakedWillMigrate - value.storedThisYear;
  let left = Math.max(0, line5);
  const subjectToRecapture = value.priorYearsStored.map((stored) => {
    const taken = Math.min(left, stored);
    left -= taken;
    return taken;
  }) as [number, number, number];
  const line9Dc = sum(...subjectToRecapture);
  const allocatedTotals = [0, 1, 2].map((row) =>
    sum(...value.allocations.map((owner) => owner.tons[row])),
  ) as [number, number, number];
  return {
    line5,
    subjectToRecapture,
    line9Dc,
    allocatedTotals,
    line9Di: sum(...allocatedTotals),
    ownerTotals: value.allocations.map((owner) => sum(...owner.tons)),
    line9E: Math.max(0, line5) - line9Dc,
  };
}

export interface SupplierRow {
  year: number;
  stored: number;
  subject: number;
  yourTons: number;
  rate: number;
  electedTons: number;
  /* Column (g): "Multiply column (f) by column (e)". */
  electedCredit: number;
  /* Column (h): "Subtract column (f) from column (d)". */
  otherTons: number;
  /* Column (i): "Multiply column (h) by column (e)". */
  otherCredit: number;
}

export interface SupplierRecapture {
  rows: SupplierRow[];
  line8D: number;
  /* "Amount ... you must recapture this year for carbon oxide supplied by this supplier". */
  line8E: number;
  line8F: number;
  /* "Amount ... the supplier of carbon oxide must recapture this year". */
  line8G: number;
}

/* Part III line 8 of one supplier: rows A to C from Part II line 9, and the totals D to G. */
export function supplierRecapture(
  partII: RecapturePartII,
  value: CarbonOxideRecaptureFactValue,
  supplier: RecaptureSupplier,
): SupplierRecapture {
  const rows = supplier.years.map((year, index) => {
    const electedCredit = roundDollars(year.electedTons * year.rate);
    const otherTons = Math.max(0, year.yourTons - year.electedTons);
    return {
      year: TAX_YEAR - 1 - index,
      stored: value.priorYearsStored[index]!,
      subject: partII.subjectToRecapture[index]!,
      yourTons: year.yourTons,
      rate: year.rate,
      electedTons: year.electedTons,
      electedCredit,
      otherTons,
      otherCredit: roundDollars(otherTons * year.rate),
    };
  });
  return {
    rows,
    line8D: sum(...rows.map((row) => row.electedTons)),
    line8E: sum(...rows.map((row) => row.electedCredit)),
    line8F: sum(...rows.map((row) => row.otherTons)),
    line8G: sum(...rows.map((row) => row.otherCredit)),
  };
}

/* Part III column (f) elected tons must be within [0, column (d)] under 26 CFR § 1.45Q-5(g)(4)(i). */
export function supplierRecaptureGap(supplier: RecaptureSupplier): string | undefined {
  for (const year of supplier.years) {
    if (year.electedTons < 0 || year.electedTons > year.yourTons) {
      return `Schedule D Part III column (f) elected tons (${year.electedTons}) must be between 0 and column (d) your metric tons subject to recapture (${year.yourTons}), allocated pro rata under 26 CFR § 1.45Q-5(g)(4)(i).`;
    }
  }
  return undefined;
}

/* First Part III elected-tons gap across a recapture event's suppliers, if any. */
export function recaptureGapOf(value: CarbonOxideRecaptureFactValue): string | undefined {
  for (const supplier of value.suppliers) {
    const gap = supplierRecaptureGap(supplier);
    if (gap !== undefined) return gap;
  }
  return undefined;
}

/* A recapture event occurred during the recapture period without an applicable exception (26 CFR § 1.45Q-5(a), (f), (i)). */
export const recaptureEventOccurred = (value: CarbonOxideRecaptureFactValue) =>
  value.monitoringEnded !== true &&
  value.limitedException !== true &&
  value.priorCreditClaimed !== false &&
  recapturePartII(value).line5 > 0;

/*
 * The credit one Schedule D fact recaptures on the taxpayer's own Form 8933
 * line 10: line 8E of every supplier, and line 8G of a supplier that is the
 * taxpayer itself (the EINs match), since that supplier's own Form 8933 is
 * the taxpayer's.
 */
export function recaptureOnLine10(value: CarbonOxideRecaptureFactValue): number {
  const partII = recapturePartII(value);
  return sum(
    ...value.suppliers.map((supplier) => {
      const figures = supplierRecapture(partII, value, supplier);
      return sameTin(supplier.ein, value.owner.tin)
        ? figures.line8E + figures.line8G
        : figures.line8E;
    }),
  );
}

/* The Schedule D facts with a recapture event, in the order recorded. */
export const recaptureEvents = (inputs: ResolverInputs): CarbonOxideRecaptureFact[] =>
  getCarbonOxideRecaptureFacts(inputs.facts).filter(({ value }) => recaptureEventOccurred(value));

/* Schedule D recapture events that flow to Form 8933 line 10 (suppressed when must_file_8933_schedule_d is explicitly false). */
export const activeRecaptureEvents = (inputs: ResolverInputs): CarbonOxideRecaptureFact[] =>
  inputs.decisionByKey.get("decisions.scope.must_file_8933_schedule_d") === false
    ? []
    : recaptureEvents(inputs);
