/*
 * A home office by actual expenses (Form 8829), part of a business fact
 * (business.ts, homeOfficeActual). The taxpayer states these answers; there is
 * no information return for them.
 */

/* Form 8829 lines 18–22, one amount each, in column (a) (direct) or (b) (indirect). */
export interface HomeExpenses {
  insurance?: number; // 18
  rent?: number; // 19
  repairsAndMaintenance?: number; // 20
  utilities?: number; // 21
  other?: number; // 22
}

/* Form 8829 lines 4 and 5: a daycare facility used regularly, but not exclusively, for the business. */
export interface HomeDaycare {
  /* Line 4: the hours the facility was used for daycare in 2025. */
  hoursUsed: number;
  /* Line 5: the days the home was available for daycare, when the daycare started or stopped in 2025; absent is the whole year (8,760 hours). */
  daysAvailable?: number;
  /* Part of the daycare area is used exclusively for the business: the special computation, with an attached statement. */
  someAreaUsedExclusively?: boolean;
}

/* Form 8829 Part III: the depreciation of an owned home. */
export interface HomeDepreciation {
  /* Line 37: the smaller of the home's adjusted basis (land included) or its fair market value, on the date of first business use. */
  basisOrValue: number;
  /* Line 38: the land's basis, or its fair market value if less, on that date. */
  landValue: number;
  /* Line 41: the year and month (1–12) the home was first used for business. */
  firstUsedYear: number;
  firstUsedMonth: number;
  /* The business use stopped before the end of 2025 (line 41: Pub. 946's adjusted percentage). */
  stoppedBeforeYearEnd?: boolean;
  /* Additions or improvements placed in service after the first business use (line 42: an attached statement). */
  improvementsAfterFirstUse?: boolean;
}

/*
 * A 2025 casualty or theft of the home: the loss as Form 4684 figures it (the
 * smaller of the decrease in fair market value or the adjusted basis, less
 * insurance), before the $100 and 10% limits on a personal loss.
 */
export interface HomeCasualty {
  /* Column (a): the loss to the business part of the home only. */
  direct?: number;
  /* Column (b): the loss to the whole home. */
  indirect?: number;
  /* The loss is from a federally declared disaster. */
  federallyDeclaredDisaster?: boolean;
}

/*
 * Never stated: the hold of the return's deduction choice
 * (decisions.itemize_vs_standard) on an owned home's mortgage interest, real
 * estate taxes and casualty loss (federal/8829/deductionChoice.ts sets it).
 */
export type HomeDeductionChoiceHold = { kind: "waits" } | { kind: "gap"; reason: string };

/*
 * Line 30 by actual expenses: Form 8829, for one home. These are the answers
 * Cade's record-business tool takes (its schema names each key).
 */
export interface HomeOfficeActual {
  /* Form 8829 line 1: the area used regularly and exclusively for the business, or regularly for daycare. */
  businessSquareFeet: number;
  /* Line 2: the total area of the home. */
  homeSquareFeet: number;
  /* Line 8: all of the business's gross income is from this business use of the home. */
  allGrossIncomeFromHome?: boolean;
  /*
   * Asked when the same owner has another business whose home office is by the
   * simplified method: true when this office is in that same home. The
   * simplified election then covers this office too, and its line 30 is figured
   * by the Simplified Method Worksheet (simplifiedHomeElection.ts); false when
   * it is in another home, which keeps Form 8829.
   */
  inSimplifiedMethodHome?: boolean;
  /* The taxpayer owns the home: mortgage interest, real estate taxes and Part III. */
  ownsHome?: boolean;
  /* Column (a): expenses for the business part of the home only. */
  direct?: HomeExpenses;
  /* Column (b): expenses for the whole home. */
  indirect?: HomeExpenses;
  /* Line 25: operating expenses carried over (2024 Form 8829 line 43). */
  operatingExpenseCarryover?: number;
  /* Line 31: excess casualty losses and depreciation carried over (2024 Form 8829 line 44). */
  casualtyAndDepreciationCarryover?: number;
  /*
   * The part of casualtyAndDepreciationCarryover that is excess casualty
   * losses, 0 for none: line 35 takes the casualty part of line 33 to Form 4684
   * line 27 (irs-8829-inst-2025::sec::line-35::b01), not line 36. Asked when the
   * carryover is above 0.
   */
  casualtyCarryover?: number;
}

/* The answers of Form 8829 that the record-business tool does not take yet: daycare, an owned home, a casualty. */
export interface HomeOfficeActualMore {
  /* Lines 4–6: the daycare facility is not used exclusively for the business. */
  daycare?: HomeDaycare;
  /* An owner: the 2025 home mortgage interest on loans used to buy, build or substantially improve the home. */
  mortgageInterest?: number;
  /* An owner: the 2025 real estate taxes paid on the home. */
  realEstateTaxes?: number;
  /*
   * An owner: Part III. Null states explicitly that no home depreciation is
   * claimed for the year (leaving Part III and line 30 blank; basis still
   * adjusts for allowable depreciation on disposition under IRC § 1016(a)(2),
   * irs-pub-587-2025::sec::depreciating-your-home::b01, b03). Undefined waits.
   */
  homeDepreciation?: HomeDepreciation | null;
  /* Lines 9, 29 and 35. */
  casualty?: HomeCasualty;
  /* Never stated (see HomeDeductionChoiceHold). */
  deductionChoiceHold?: HomeDeductionChoiceHold;
}

/* Every answer Form 8829 reads for one home. */
export type HomeOfficeAnswers = HomeOfficeActual & HomeOfficeActualMore;

const HOURS_PER_DAY = 24;
const DAYS_IN_2025 = 365;

const isAmount = (value: unknown): boolean =>
  value === undefined || (typeof value === "number" && Number.isFinite(value) && value >= 0);

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const isOptionalBoolean = (value: unknown): boolean =>
  value === undefined || typeof value === "boolean";

const isHomeExpenses = (value: unknown) =>
  value === undefined || (isRecord(value) && Object.values(value).every(isAmount));

/* Line 4 is below line 5: the hours used fit in the hours available. */
export const isHomeDaycare = (value: unknown) =>
  value === undefined ||
  (isRecord(value) &&
    typeof value.hoursUsed === "number" &&
    isAmount(value.hoursUsed) &&
    isAmount(value.daysAvailable) &&
    isOptionalBoolean(value.someAreaUsedExclusively) &&
    ((value.daysAvailable as number | undefined) ?? 0) <= DAYS_IN_2025 &&
    value.hoursUsed <
      HOURS_PER_DAY * ((value.daysAvailable as number | undefined) ?? DAYS_IN_2025));

const isMonth = (value: unknown) =>
  typeof value === "number" && Number.isInteger(value) && value >= 1 && value <= 12;

const isHomeDepreciation = (value: unknown) =>
  value === undefined ||
  value === null ||
  (isRecord(value) &&
    typeof value.basisOrValue === "number" &&
    isAmount(value.basisOrValue) &&
    typeof value.landValue === "number" &&
    isAmount(value.landValue) &&
    value.landValue <= value.basisOrValue &&
    typeof value.firstUsedYear === "number" &&
    Number.isInteger(value.firstUsedYear) &&
    isMonth(value.firstUsedMonth) &&
    isOptionalBoolean(value.stoppedBeforeYearEnd) &&
    isOptionalBoolean(value.improvementsAfterFirstUse));

const isHomeCasualty = (value: unknown) =>
  value === undefined ||
  (isRecord(value) &&
    isAmount(value.direct) &&
    isAmount(value.indirect) &&
    isOptionalBoolean(value.federallyDeclaredDisaster));

/* Undefined, or a home office whose amounts are numbers. */
export const isHomeOfficeActual = (value: unknown) =>
  value === undefined ||
  (isRecord(value) &&
    typeof value.homeSquareFeet === "number" &&
    isAmount(value.homeSquareFeet) &&
    typeof value.businessSquareFeet === "number" &&
    isAmount(value.businessSquareFeet) &&
    isOptionalBoolean(value.allGrossIncomeFromHome) &&
    isOptionalBoolean(value.inSimplifiedMethodHome) &&
    isOptionalBoolean(value.ownsHome) &&
    isHomeExpenses(value.direct) &&
    isHomeExpenses(value.indirect) &&
    isAmount(value.operatingExpenseCarryover) &&
    isAmount(value.casualtyAndDepreciationCarryover) &&
    isAmount(value.casualtyCarryover) &&
    isAmount(value.mortgageInterest) &&
    isAmount(value.realEstateTaxes) &&
    isHomeDaycare(value.daycare) &&
    isHomeDepreciation(value.homeDepreciation) &&
    isHomeCasualty(value.casualty));
