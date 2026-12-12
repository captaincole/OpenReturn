import type { GiftsByLimit } from "../../../federal/schedule-a/giftLimits.js";
import type { BaseFilingInfo } from "../../../filingInfo.js";
import type { OldCarryoverPart } from "../expiredCarryoverPart.js";

/* One contribution of Part I. A field is undefined while its answer waits. */
export interface NaturalHeritageContribution {
  factKey: string;
  donorName?: string;
  propertyType?: string;
  /* MM/DD/YYYY. */
  acceptedDate?: string;
  /* The approved fair market value, as stated. */
  fairMarketValue?: number;
  projectName?: string;
  wcbId?: string;
  /* The noncash gift fact that deducts the property on Schedule A; null when it is not deducted. */
  federalGiftFactKey?: string | null;
  /*
   * The federal deduction of that gift (Form 8283 column (h), after the
   * state tax credit reduction), which Schedule CA (540) line 12 column B
   * takes out. 0 when the property is not deducted; undefined while it waits.
   */
  federalGiftDeduction?: number;
  /*
   * The line of Pub. 526 Worksheet 2 that gift's deduction is on (federal
   * Schedule A's sorting, giftCategories.ts): California's worksheet takes it
   * off that line (schedule-ca/californiaGiftLimits.ts). Undefined with no
   * linked gift, or while the sorting waits.
   */
  federalGiftLimitLine?: keyof GiftsByLimit;
  throughDisregardedEntity: boolean;
}

/* One line 3 entity. A field is undefined while its answer waits. */
export interface NaturalHeritagePassThroughRow {
  factKey: string;
  entityName?: string;
  entityId?: string;
  /* As stated, with cents. */
  credit?: number;
  throughDisregardedEntity: boolean;
}

export interface NaturalHeritageInputs {
  contributions: NaturalHeritageContribution[];
  /* The entities with a credit above 0 or not stated yet. */
  passThroughRows: NaturalHeritagePassThroughRow[];
  /* Line 5; undefined while it waits. */
  carryover?: number;
  /* The prior-year carryover came from a disregarded entity (R&TC 17039(g)(2)). */
  carryoverThroughDisregardedEntity: boolean;
  /* The prior-year carryover includes a credit generated before January 1, 2015 (R&TC 17053.30(d)). */
  carryoverPre2015: boolean;
  /* With credit before 2015: its part of line 5, the limitation answer and the extended part (../expiredCarryoverPart.ts). */
  carryoverPre2015Answers?: OldCarryoverPart;
  /*
   * The tax on each disregarded LLC's income (ca_disregarded_entity.tax_on_income,
   * ../disregardedEntityCredit.ts); undefined while it waits, or when no
   * credit came through an LLC.
   */
  llcTaxes?: number[];
}

/*
 * FTB 3503 reads its inputs here. Schedule P (540) Section B2, Form 540 lines
 * 43 to 45, Schedule S line 2, FTB 3801-CR, FTB 3804-CR and Schedule CA (540)
 * line 12 read them too (creditUsed.ts, federalDeduction.ts).
 */
export interface Form3503FilingInfo extends BaseFilingInfo {
  /* Undefined when the form does not file. */
  naturalHeritage?: NaturalHeritageInputs;
}
