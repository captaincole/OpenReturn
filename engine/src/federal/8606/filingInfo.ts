import type {
  IraOwner,
  RetirementDistributionFactValue,
  RothIraAnswers,
  TraditionalIraFactValue,
} from "../../facts/index.js";
import type { Schedule1FilingInfo } from "../schedule-1/filingInfo.js";

/* A person with a traditional IRA: their answers and 1099-R totals. */
export interface IraHolder {
  owner: IraOwner;
  ira?: TraditionalIraFactValue;
  /* 1099-R box 1 of this person's traditional, SEP and SIMPLE IRA distributions, cents kept. */
  iraDistributionsGross: number;
  /* Lines 1 + 2: nondeductible contributions for 2025 and the basis from earlier years. */
  basis: number;
  /* Line 7: the distributions less rollovers, Roth conversions and an HSA funding distribution, at least 0, cents kept. */
  line7: number;
  /* Box 2a of the code 8 rows (a 2025 contribution returned) and code 4 rows (an inherited IRA), not on line 7; line 4b takes them. */
  offLine7Taxable?: number;
  /* Part I applies (the bullets at the top of Part I). Then line 15c, not the 1099-Rs, gives 1040 line 4b. */
  partI: boolean;
  /*
   * Line 1 comes from the IRA Deduction Worksheet (only `contributions` is
   * stated) and may be above 0: lines 10 and 11 less line 12.
   */
  line1FromWorksheet: boolean;
  /* Why line 1 is a case the engine does not figure, or undefined. */
  line1Gap?: string;
  /* Worksheet line 8's wages (Schedule 1 answers.ts iraAnswers): line 10 adds alimony and self-employment earnings. */
  worksheetWages: number;
  /* A 1099-R with code J or T: a Roth IRA distribution that is not qualified (Part III). */
  rothDistribution: boolean;
  /* Part III: the person's code J and T 1099-Rs and their Roth IRA answers. */
  rothRows: RetirementDistributionFactValue[];
  roth?: RothIraAnswers;
  /*
   * Form 8915-F Part I column (b) of this person: the traditional IRA amount
   * (line 15b) and the code J and T Roth IRA amount (line 25b). Undefined with
   * no Form 8915-F distribution of that kind.
   */
  qualifiedDisasterTraditional?: number;
  qualifiedDisasterRoth?: number;
  /* Why Form 8915-F's IRA distributions for this person cannot be figured (lines 15b, 15c, 25b, 25c). */
  qualifiedDisasterGap?: string;
}

/* Line 1 on a joint return figures the worksheet's columns again, so it reads what Schedule 1 line 20 reads. */
export interface Form8606FilingInfo extends Schedule1FilingInfo {
  /* One Form 8606 per filer (form instructions: a separate form for each spouse). */
  form8606Filers?: IraHolder[];
  /* Which filer this copy is for (renderCopies sets it); absent means the first. */
  form8606CopyIndex?: number;
}
