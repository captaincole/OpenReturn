/*
 * Form 8933, the carbon oxide sequestration credit (section 45Q). "If you own
 * multiple facilities that took different carbon oxide sequestration paths,
 * you must complete a separate Form 8933 for each facility"
 * (irs-8933-inst-2025::sec::line-3::b01): one fact is one facility whose
 * carbon capture equipment the taxpayer owns, and one Form 8933. The taxpayer
 * states each answer from the facility's records, its EPA filings and its LCA
 * approval letter; no information return reports them.
 *
 * A credit on a Schedule K-1 is not stated here: the K-1 fact holds it
 * (box 15 or box 13, code AW, passThrough), and Form 3800 takes it directly
 * (irs-8933-inst-2025::sec::line-8-2::b01).
 */

import type { CreditTransfer, PassiveCreditActivity } from "./generalBusinessCredit.js";

type FactRow = { key: string; value: unknown; category: string };

/* Part III lines a to c of one sequestration path, in metric tons (irs-8933-face-2025::sec::face-part-iii::b01). */
export interface CarbonOxideTonnage {
  /* Line 1a, 2a or 3a: captured and measured at the point of disposal, injection or utilization. */
  measured: number;
  /* Line 1b, 2b or 3b: captured and stored, injected or utilized by the taxpayer. */
  byYou: number;
  /* Line 1c, 2c or 3c: captured and stored, injected or utilized by another person. */
  byAnother: number;
}

export interface CarbonOxideUtilizationTonnage extends CarbonOxideTonnage {
  /*
   * Line 3g: the displacement factor the Department of Energy approved for the
   * LCA, "limited to the range between zero (0.00) and one (1.00) rounded to
   * the nearest one hundredth" (irs-8933-inst-2025::sec::line-3g::b01).
   */
  displacementFactor: number;
}

/* Part I Section 2, lines 9 to 15: the industrial facility (skipped for a DAC facility). */
export interface CarbonOxideIndustrialFacility {
  /* Line 9. */
  electricityGenerating: boolean;
  /*
   * IRC § 45Q(d)(2)(B)(ii): for an electricity generating facility, the carbon
   * capture equipment for the applicable electric generating unit has a capture
   * design capacity of not less than 75% of the baseline carbon oxide
   * production of the unit. Required when electricityGenerating is true: Form
   * 8933's credit lines wait without it, and false means the facility does
   * not qualify (federal/8933/qualification.ts).
   */
  meets75PercentCaptureDesignCapacity?: boolean;
  /* Line 11: the nature of a facility that is neither electricity generating nor DAC ("ethanol production"). */
  nature?: string;
  /*
   * Lines 12 to 12d: the facility processes carbon dioxide or other gas from
   * underground deposits; absent means No to line 12.
   */
  undergroundDeposits?: {
    /* Line 12a: any gas came from a carbon dioxide production well or a natural subsurface spring. */
    productionWell: boolean;
    /* Line 12c, asked after Yes to 12a: the commercially viable product exception is attested. */
    commerciallyViableException?: boolean;
    /* Line 12d, asked after Yes to 12c: an independent registered engineer's letter is attached. */
    engineerLetterAttached?: boolean;
  };
  /* Lines 13 to 13b: emissions in metric tons (released plus captured), and the carbon dioxide and monoxide in them. */
  emissions: { total: number; carbonDioxide: number; carbonMonoxide: number };
  /* Lines 14 and 14a: the annualized first-year emissions; absent means No to line 14. */
  annualizedEmissions?: number;
  /* Line 15: aggregation of several facilities was needed to meet the capture threshold. */
  aggregated: boolean;
}

/* Lines 23 to 23f: additional equipment installed on or after February 9, 2018. */
export interface CarbonOxideAdditionalEquipment {
  /* Line 23c: the placed-in-service date follows the 80/20 rule. */
  eightyTwentyRule: boolean;
  /* Line 23d(i) and (ii), with Yes to 23c. */
  newEquipmentInvestment?: number;
  preexistingEquipmentValue?: number;
  /* Lines 23e and 23f, with Yes to 23c: the pipeline investment counted as new equipment. */
  pipelineInvestment?: number;
}

export interface CarbonOxideFacilityFactValue {
  /* Line 2: the EPA e-GGRT ID number(s), "if available". */
  eggrtIds?: string;
  /* Line 4a: only when the owner is not the filer. */
  owner?: { name: string; tin: string };
  /* Line 4b: the facility's address, "if applicable". */
  address?: string;
  /* Line 4c: decimal degrees, north and east positive, for a facility with no address. */
  coordinates?: { latitude: number; longitude: number };
  /* Line 5, YYYY-MM-DD: construction began (Physical Work Test or Five Percent Safe Harbor). */
  constructionBegan: string;
  /*
   * Line 6, YYYY-MM-DD: the carbon capture equipment was placed in service (the
   * 80/20 rule's date for equipment it covers). The rates of Part III follow it
   * (irs-8933-inst-2025::sec::line-28b::b01, line-28c::b01).
   */
  placedInService: string;
  /* Line 10 (and 16): a direct air capture facility; Section 2 is skipped ("skip to line 16"). */
  directAirCapture: boolean;
  /* Section 2, for a facility that is not a DAC facility. */
  industrial?: CarbonOxideIndustrialFacility;
  /* Line 20: the taxpayer owns the carbon capture equipment; line 20a states the authority when not. */
  ownsEquipment: boolean;
  authorityForClaiming?: string;
  /* Line 22: the carbon capture capacity, metric tons a year. */
  captureCapacity: number;
  /* Line 23: absent means No. */
  additionalEquipment?: CarbonOxideAdditionalEquipment;
  /* Lines 24 to 24b (and line 7, the same total): carbon oxide captured in 2025, metric tons. */
  captured: { total: number; carbonDioxide: number; carbonMonoxide: number };
  /* Lines 25 and 25a: the annualized first-year amount; absent means No to line 25. */
  annualizedCapture?: number;
  /* Line 26: other parties contractually ensure the disposal, injection or utilization. */
  contractingParties: boolean;
  /* Line 28 and Part II line 6: the section 45Q(b)(3) election of the $20 and $10 rates. */
  section45QB3Election: boolean;
  /* Line 29 and Part II line 7: an applicable facility with the section 45Q(f)(6) election. */
  section45QF6Election: boolean;
  /* Part II line 8: the section 45Q(f)(9) election (a federally declared disaster). */
  section45QF9Election: boolean;
  /*
   * Line 33: the prevailing wage and apprenticeship requirements are met. Asked
   * only for a facility placed in service after 2022 whose construction began
   * on or after January 29, 2023: one whose construction began earlier gets
   * the increased amount without them
   * (irs-8933-inst-2025::sec::increased-credit-amount-for-facilities::b02).
   */
  prevailingWageAndApprenticeship?: boolean;
  /* Part III line 1 (line 30 Yes): disposal in secure geological storage. */
  disposal?: CarbonOxideTonnage;
  /* Part III line 2 (line 31 Yes): a tertiary injectant in an EOR or natural gas project. */
  injection?: CarbonOxideTonnage;
  /* Part III line 3 (line 32 Yes): utilization under section 45Q(f)(5). */
  utilization?: CarbonOxideUtilizationTonnage;
  /*
   * Line 5a: tax-exempt bond proceeds that financed the facility and the
   * additions to its capital account, each for 2025 and all earlier years, as
   * of the end of 2025. Absent: no bond financed it.
   */
  financing?: { bondProceeds: number; capitalAccountAdditions: number };
  /*
   * Line 10: the recapture a disposal site or EOR project owner reported to the
   * taxpayer, the supplier, on Schedule D (Form 8933) Part III line 8G ("The
   * supplier must add this amount to its Form 8933, Part III, line 10",
   * irs-8933-schd-face-2025::sec::face-part-iii::b03).
   */
  recapturesReported?: Array<{ siteOwner: string; amount: number }>;
  /* From an activity that is passive for the taxpayer: Form 3800 column (d), Form 8582-CR. */
  passive: boolean;
  passiveActivity?: PassiveCreditActivity;
  /* A section 6418 transfer of all or part of the credit (Form 3800 Part III line 1x, column (f)). */
  transfer?: CreditTransfer;
  /* A section 6417 elective payment election (Form 3800 Part III line 1x, column (h)). */
  electivePayment?: { amount: number; registrationNumber: string };
}

export interface CarbonOxideFacilityFact {
  key: string;
  value: CarbonOxideFacilityFactValue;
}

const CATEGORY = "other";
const FACILITY_PREFIX = "carbon_oxide.facility.";

export const makeCarbonOxideFacilityFactKey = (slug: string) => `${FACILITY_PREFIX}${slug}`;

export const isCarbonOxideFacilityFactKey = (key: string) =>
  key.startsWith(FACILITY_PREFIX) &&
  key.length > FACILITY_PREFIX.length &&
  !key.slice(FACILITY_PREFIX.length).includes(".");

/* Every facility fact, in the order recorded: the order of the Forms 8933. */
export function getCarbonOxideFacilityFacts(
  facts: ReadonlyArray<FactRow>,
): CarbonOxideFacilityFact[] {
  return facts
    .filter((row) => row.category === CATEGORY && isCarbonOxideFacilityFactKey(row.key))
    .map((row) => ({ key: row.key, value: row.value as CarbonOxideFacilityFactValue }));
}
