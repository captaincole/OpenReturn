/*
 * Form 8582 line 6 (modified AGI) is a gap on a return that needs it and has a
 * Schedule K-1, or a passive rental with a Form 4797 gain or loss. Line 6 is
 * used only in Part II, when Part IV's rental real estate with active
 * participation has a loss (line 1d) and line 3 is a loss
 * (irs-8582-inst-2025::sec::part-ii-special-allowance-for-rental::b01). magi.ts
 * builds line 6 from AGI's parts and does not yet count every K-1 amount the
 * way irs-8582-inst-2025::sec::line-6::b01 asks (QUESTIONS.md item 43), and it
 * reads Schedule 1 line 4 and Form 1040 line 7a, which carry a passive rental's
 * Form 4797 amount that line 6 leaves out (irs-pub-925-2025::sec::rental-activities::b10).
 * So line 6, the lines that read it (7 to 9, 11, Parts VI to IX) and Schedule
 * E's allowed rental loss are this gap rather than an amount from a blank. A
 * return with neither, or with no Part IV loss, is unchanged. The name stays
 * from the K-1 case: Schedule E and Form 8582-CR import it.
 */

import { numberOrBlank } from "../../money.js";
import { unsupported, type Unsupported } from "../../types.js";
import type { FieldReader } from "./allocation.js";

export const MAGI_WITH_K1_GAP =
  "Modified adjusted gross income (Form 8582 line 6) is not modeled for a return with both a rental real estate loss that takes the special allowance and a Schedule K-1.";

export const MAGI_WITH_FORM_4797_GAP =
  "Modified adjusted gross income (Form 8582 line 6) leaves out passive activity income and loss, and the engine does not take a passive rental's Form 4797 gain or loss back out of Schedule 1 line 4 and Form 1040 line 7a.";

/* What the gap reads besides Form 8582's lines: the K-1s, the rentals' Form 4797 amounts and the MFS caution's answers. */
export interface MagiGapInfo {
  passThroughEntities?: ReadonlyArray<unknown>;
  rentalProperties?: ReadonlyArray<{ factKey: string; passive?: boolean }>;
  form4797Activities?: {
    amounts: ReadonlyArray<{ key: string; total: number }>;
    section1231?: ReadonlyArray<{ key: string; amount: number }>;
  };
  filingStatus?: string;
  livedApartFromSpouseAllYear?: boolean;
}

/*
 * A passive rental on the return with a Form 4797 gain or loss (4797/activities.ts):
 * a total, or a Part I amount that a Part II amount offsets. Form 4797 takes such
 * a rental's allowed loss from Parts VII to IX (4797/passiveLimit.ts), which read
 * line 9, so line 6 must not read Schedule 1 line 4 then.
 */
function passiveForm4797Amount(info: MagiGapInfo): boolean {
  const passive = new Set(
    (info.rentalProperties ?? []).flatMap((property) =>
      property.passive === true ? [property.factKey] : [],
    ),
  );
  const activities = info.form4797Activities;
  return [
    ...(activities?.amounts ?? []).map((entry) => ({ key: entry.key, amount: entry.total })),
    ...(activities?.section1231 ?? []),
  ].some((entry) => entry.amount !== 0 && passive.has(entry.key));
}

/* The gap, or undefined when line 6 is not needed or the return has neither case. */
export function magiWithK1Gap(read: FieldReader, info: MagiGapInfo): Unsupported | undefined {
  const k1 = (info.passThroughEntities ?? []).length > 0;
  const form4797 = passiveForm4797Amount(info);
  if (!k1 && !form4797) return undefined;
  const line3 = numberOrBlank(read("form-8582.0.line.3_combined"));
  const line1d = numberOrBlank(read("form-8582.0.line.1d_rental_combined"));
  if (line3 === undefined || line3 >= 0 || (line1d ?? 0) >= 0) return undefined;
  // MFS spouses who lived together at any time skip Part II (part-ii-special-allowance-for-rental::b01).
  const mfs = info.filingStatus === "married_filing_separately";
  if (mfs && info.livedApartFromSpouseAllYear !== true) return undefined;
  return unsupported(k1 ? MAGI_WITH_K1_GAP : MAGI_WITH_FORM_4797_GAP);
}
