/*
 * Which parts of Form 8858 a filer completes. The filer is an individual; the
 * category comes from the tax owner (irs-8858-inst-2025::sec::who-must-file::b01
 * to b05), and each category names its parts.
 */

import type {
  AccountingPeriod,
  ForeignDisregardedEntityFactValue,
  ForeignEntityTaxOwner,
} from "../../facts/index.js";
import { TAX_YEAR, US_DOLLAR } from "./translation.js";

export type FilerCategory = 1 | 2 | 3 | 4 | 5;

export interface Form8858Parts {
  scheduleC: boolean;
  scheduleC1: boolean;
  scheduleF: boolean;
  scheduleG: boolean;
  scheduleH: boolean;
  scheduleJ: boolean;
  /* Schedule G lines 7 and 8. */
  baseErosion: boolean;
  /* Schedule G line 9. */
  intracompany: boolean;
}

/*
 * Category 1: "directly a tax owner of an FDE or operates an FB"; category 2:
 * "indirectly through one or more tiers of FDEs" (who-must-file::b01), which a
 * direct owner other than the filer shows. Categories 3 and 4 file through a
 * CFC or a CFP; category 5 is a partner who recognizes the section 987 gain or
 * loss (::b01, ::b03, ::b04).
 */
export function filerCategoryOf(entity: ForeignDisregardedEntityFactValue): FilerCategory {
  const kind = entity.taxOwner.kind;
  if (kind === "cfc") return 3;
  if (kind === "cfp") return 4;
  if (kind === "partnership") return 5;
  return entity.directOwner === undefined ? 1 : 2;
}

/*
 * "Complete the entire Form 8858" for categories 1 and 2, a category 4 filer
 * of Form 5471 and a category 1 filer of Form 8865; "Complete only the
 * identifying information on page 1 ... and Schedules G, H, and J" for a
 * category 5 filer of Form 5471 and a category 2 filer of Form 8865
 * (who-must-file::b01, b03). Schedule M is a separate form.
 */
function completesEntireForm(taxOwner: ForeignEntityTaxOwner): boolean {
  if (taxOwner.kind === "cfc") return taxOwner.form5471Category === 4;
  if (taxOwner.kind === "cfp") return taxOwner.form8865Category === 1;
  return taxOwner.kind === "filer";
}

/*
 * The owner's functional currency, for Schedule C-1: "If the QBU has a
 * different functional currency than its owner, then such owner may be subject
 * to section 987" (schedule-c-1-section-987-gain-or::b01). An individual's is
 * the U.S. dollar; a category 5 filer is the partner who recognizes the gain.
 */
function ownerCurrency(taxOwner: ForeignEntityTaxOwner): string {
  return taxOwner.kind === "cfc" || taxOwner.kind === "cfp"
    ? taxOwner.party.functionalCurrency
    : US_DOLLAR;
}

/*
 * The parts of the form. Lines 7 and 8 of Schedule G: "Do not complete lines 7
 * and 8 if you are an individual who owns an FB or FDE directly or through
 * tiers of FBs and FDEs" (lines-7-and-8::b01); line 9 only "if the tax owner of
 * the FB or FDE is a CFC" (line-9::b01). Lines 10 to 13 are for a U.S.
 * corporation tax owner (lines-10-through-13::b01), and Schedule I for a
 * domestic corporation owner (schedule-i-transferred-loss-amount::b01), so an
 * individual completes neither.
 */
export function partsOf(entity: ForeignDisregardedEntityFactValue): Form8858Parts {
  const { taxOwner } = entity;
  const entire = completesEntireForm(taxOwner);
  const partial = taxOwner.kind === "cfc" || taxOwner.kind === "cfp";
  const differentCurrency = entity.functionalCurrency !== ownerCurrency(taxOwner);
  const scheduleG = entire || partial;
  return {
    scheduleC: entire,
    scheduleC1: (entire || taxOwner.kind === "partnership") && differentCurrency,
    scheduleF: entire,
    scheduleG,
    scheduleH: scheduleG,
    scheduleJ: scheduleG,
    baseErosion: scheduleG && partial,
    intracompany: scheduleG && taxOwner.kind === "cfc",
  };
}

/* "The annual accounting period of an FDE or FB is the annual accounting period or tax year of the tax owner" (identifying-information::b01). */
export function accountingPeriodOf(entity: ForeignDisregardedEntityFactValue): AccountingPeriod {
  const { taxOwner } = entity;
  return taxOwner.kind === "filer"
    ? { begin: `${TAX_YEAR}-01-01`, end: `${TAX_YEAR}-12-31` }
    : taxOwner.accountingPeriod;
}
