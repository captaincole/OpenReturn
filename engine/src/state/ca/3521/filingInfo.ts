import type { CaHousingEntityType } from "../../../facts/index.js";
import type { BaseFilingInfo } from "../../../filingInfo.js";
import type { PartIIIColumn } from "./lines.js";

/* One building the taxpayer owns directly. A field is undefined while its answer waits. */
export interface HousingBuildingRow {
  factKey: string;
  buildingIdentificationNumber?: string;
  /* YYYY-MM. */
  placedInService?: string;
  eligibleBasisDecreased?: boolean;
  /* Part III lines 16 to 20, with a decrease. */
  partIII?: PartIIIColumn;
  /* The building's share of line 2. */
  credit?: number;
  throughDisregardedSmllc: boolean;
}

/* One line 3 entity. A field is undefined while its answer waits. */
export interface HousingPassThroughRow {
  factKey: string;
  entityType?: CaHousingEntityType;
  entityName?: string;
  entityId?: string;
  buildingIdentificationNumber?: string;
  /* Whole dollars (the DECISION in resolveInfo.ts). */
  credit?: number;
  passive?: boolean;
  before1990?: boolean;
  publiclyTradedPartnership?: boolean;
  throughDisregardedSmllc: boolean;
}

/* Lines 2 to 6 and 8, from the facts. A line is undefined while an answer waits. */
export interface HousingFigures {
  line2?: number;
  line3?: number;
  line4?: number;
  /* Undefined while it waits; `passiveGap` holds its gap. */
  line5?: number;
  line6?: number;
  line8?: number;
}

/*
 * FTB 3521 reads its inputs here. FTB 3801-CR reads the passive credits
 * (passive.ts); Schedule P (540), Form 540 lines 43 to 45, Schedule S line 2
 * and FTB 3804-CR read the credit through FTB 3801-CR's creditUsed.ts.
 */
export interface Form3521FilingInfo extends BaseFilingInfo {
  /* Undefined while FTB 3521 does not file. */
  form3521?: {
    buildings: HousingBuildingRow[];
    passThroughRows: HousingPassThroughRow[];
    figures: HousingFigures;
    /* Why line 5 cannot be figured: the credit stated twice. */
    passiveGap?: string;
    /* A positive line 8 carryover came from a disregarded SMLLC (R&TC 17039(g)(2)). */
    carryoverThroughDisregardedSmllc: boolean;
    /*
     * The tax on each disregarded LLC's income (ca_disregarded_entity.tax_on_income,
     * ../disregardedEntityCredit.ts); undefined while it waits, or when no
     * credit came through an LLC.
     */
    llcTaxes?: number[];
  };
}
