/*
 * Form 8840: one alien individual's claim to the closer connection exception
 * to the substantial presence test. "If you are an alien individual and you
 * meet the closer connection exception to the substantial presence test, you
 * must file Form 8840 with the IRS to establish your claim that you are a
 * nonresident of the United States by reason of that exception. Each alien
 * individual must file a separate Form 8840" (irs-8840-form-2025::sec::who-must-file::b01).
 * One fact per person: the key names whose claim it is.
 *
 * Every answer is stated: no document holds them. The engine tests only what
 * the form's instructions make a rule (the days, line 6, a tax home in the
 * United States); whether the contacts in Part IV make the connection closer
 * is for the person and the IRS (establishing-a-closer-connection::b01).
 *
 * Form 8843 (federal/8843) also asks for days of presence, in its own fact.
 * The days here are the days the substantial presence test counts.
 */

type FactRow = { key: string; value: unknown; category: string };

export type CloserConnectionOwner = "taxpayer" | "spouse";

export interface CloserConnectionFactValue {
  /*
   * Header: "Fill in your addresses only if you are filing this form by itself
   * and not with your U.S. tax return" (face-header::b01). Each is the address
   * as it prints; a line break ("\n") starts a new line in the box.
   */
  addressInCountryOfResidence?: string;
  /* Absent: the person has no address in the United States, and the box is blank. */
  addressInUnitedStates?: string;
  /*
   * Line 1: the visa type on the last day of the tax year ("B-2"), or with no
   * visa the immigration status ("VWP, United Kingdom") (specific-instructions::b01).
   */
  visaOrStatus: string;
  /* Line 1: the date the person entered the United States, YYYY-MM-DD. */
  entryDate: string;
  /* Lines 2 to 4: the countries of citizenship, the passport countries, the passport number(s). */
  citizenshipCountries: string;
  passportCountries: string;
  passportNumbers: string;
  /*
   * Line 5: the days of presence in each year, as the substantial presence
   * test counts them: the days the instructions list as not counted (a
   * commuter's days, days in transit, an exempt individual's days, a medical
   * condition) are left out (substantial-presence-test::b01 to b03).
   */
  daysPresent2025: number;
  daysPresent2024: number;
  daysPresent2023: number;
  /* Line 6: applied for, or took steps toward, lawful permanent resident status in 2025. */
  appliedForGreenCard: boolean;
  /*
   * "You are not eligible for the closer connection exception if ... You are a
   * lawful permanent resident of the United States (that is, you are a green
   * card holder)" (general-instructions::b01; IRC § 7701(b)(1)(A)(i), 26 CFR
   * § 301.7701(b)-1(b)(1): at any time during 2025). Not printed.
   */
  lawfulPermanentResident: boolean;
  /*
   * "If you had a tax home in the United States at any time during the year,
   * do not file Form 8840" (parts-ii-and-iii::b01). Not printed.
   */
  taxHomeInUnitedStates: boolean;
  /*
   * Part II or Part III "(but not both)" (parts-ii-and-iii::b01): true when the
   * tax home moved during 2025 from one foreign country to a second one.
   */
  taxHomeChanged: boolean;
  /* Part II, line 7: the tax home during 2025. */
  taxHome?: string;
  /* Part II, line 8: the foreign country of the closer connection. */
  closerConnectionCountry?: string;
  /* Part III, lines 9 and 10: the tax home on January 1, and after the change. */
  taxHomeJanuary1?: string;
  taxHomeAfterChange?: string;
  /* Part III, line 11: a closer connection to each country than to the United States. */
  closerConnectionToEach?: boolean;
  /* Part III, line 12: subject to tax as a resident in the countries of lines 9 and 10. */
  subjectToResidentTax?: boolean;
  /* Part III, line 13: filed or will file 2025 returns in those countries. */
  filedForeignReturns?: boolean;
  /* Part III: "If 'No' to either line 12 or line 13, please explain" (face-part-iii::b01). */
  foreignTaxExplanation?: string;
  /* Part IV, lines 14 to 19. Line 15 only with more than one permanent home. */
  permanentHome: string;
  otherPermanentHomes?: string;
  familyLocation: string;
  automobileLocation: string;
  automobileRegistration: string;
  belongingsLocation: string;
  /* Line 20, boxes a to d: where each bank is, one entry for each bank, in order. */
  bankLocations: string[];
  /* Line 21: business activities in a location other than the tax home, and where. */
  businessElsewhere: boolean;
  businessLocation?: string;
  /* Line 22a, and 22b for a second license. */
  driversLicense: string;
  secondDriversLicense?: string;
  /* Lines 23 and 24. */
  voterRegistration: string;
  residenceListedOnDocuments: string;
  /* Line 25a to 25c, with the forms named when 25c is Yes. */
  completedFormW8: boolean;
  completedFormW9: boolean;
  completedOtherUsForms: boolean;
  otherUsFormsListed?: string;
  /* Lines 26 and 27. */
  documentsCountries: string;
  incomeSourceCountries: string;
  /* Line 28, with the type when Yes. */
  usSourceIncome: boolean;
  usSourceIncomeType?: string;
  /* Line 29: "For stocks and bonds, indicate the country of origin of the stock company or debtor" (line-29::b01). */
  investmentCountries: string;
  /* Line 30, with the country when Yes and the explanation when No. */
  foreignHealthPlan: boolean;
  healthPlanCountry?: string;
  noHealthPlanExplanation?: string;
}

export interface CloserConnectionFact {
  key: string;
  owner: CloserConnectionOwner;
  /* The answers as recorded; an answer of the wrong type is left out. */
  value: Partial<CloserConnectionFactValue>;
  /* The answers the form needs that the fact does not hold (missingCloserConnectionAnswers). */
  missing: string[];
}

const CLOSER_CONNECTION_CATEGORY = "foreign";
const CLOSER_CONNECTION_PREFIX = "closer_connection.";
const OWNERS: ReadonlyArray<CloserConnectionOwner> = ["taxpayer", "spouse"];

export function makeCloserConnectionFactKey(owner: CloserConnectionOwner): string {
  return `${CLOSER_CONNECTION_PREFIX}${owner}`;
}

const ownerOfKey = (key: string): CloserConnectionOwner | undefined =>
  OWNERS.find((owner) => key === makeCloserConnectionFactKey(owner));

export function isCloserConnectionFactKey(key: string): boolean {
  return ownerOfKey(key) !== undefined;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const textOf = (value: unknown): string | undefined =>
  typeof value === "string" && value.trim() !== "" ? value : undefined;

const flagOf = (value: unknown): boolean | undefined =>
  typeof value === "boolean" ? value : undefined;

const daysOf = (value: unknown): number | undefined =>
  typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= 366
    ? value
    : undefined;

const textListOf = (value: unknown): string[] | undefined =>
  Array.isArray(value) && value.length > 0 && value.every((each) => textOf(each) !== undefined)
    ? (value as string[])
    : undefined;

const TEXT_ANSWERS = [
  "addressInCountryOfResidence",
  "addressInUnitedStates",
  "visaOrStatus",
  "entryDate",
  "citizenshipCountries",
  "passportCountries",
  "passportNumbers",
  "taxHome",
  "closerConnectionCountry",
  "taxHomeJanuary1",
  "taxHomeAfterChange",
  "foreignTaxExplanation",
  "permanentHome",
  "otherPermanentHomes",
  "familyLocation",
  "automobileLocation",
  "automobileRegistration",
  "belongingsLocation",
  "businessLocation",
  "driversLicense",
  "secondDriversLicense",
  "voterRegistration",
  "residenceListedOnDocuments",
  "otherUsFormsListed",
  "documentsCountries",
  "incomeSourceCountries",
  "usSourceIncomeType",
  "investmentCountries",
  "healthPlanCountry",
  "noHealthPlanExplanation",
] as const;

const FLAG_ANSWERS = [
  "appliedForGreenCard",
  "lawfulPermanentResident",
  "taxHomeInUnitedStates",
  "taxHomeChanged",
  "closerConnectionToEach",
  "subjectToResidentTax",
  "filedForeignReturns",
  "businessElsewhere",
  "completedFormW8",
  "completedFormW9",
  "completedOtherUsForms",
  "usSourceIncome",
  "foreignHealthPlan",
] as const;

const DAY_ANSWERS = ["daysPresent2025", "daysPresent2024", "daysPresent2023"] as const;

/* The recorded answers, each kept only when it has the right type. */
function answersOf(row: Record<string, unknown>): Partial<CloserConnectionFactValue> {
  const pick = <K extends string, V>(names: ReadonlyArray<K>, read: (value: unknown) => V) =>
    Object.fromEntries(names.map((name) => [name, read(row[name])]));
  const date = textOf(row.entryDate);
  return {
    ...pick(TEXT_ANSWERS, textOf),
    ...pick(FLAG_ANSWERS, flagOf),
    ...pick(DAY_ANSWERS, daysOf),
    entryDate: date !== undefined && isIsoDate(date) ? date : undefined,
    bankLocations: textListOf(row.bankLocations),
  } as Partial<CloserConnectionFactValue>;
}

/* YYYY-MM-DD with digits only: the form prints it as MM/DD/YYYY. */
function isIsoDate(text: string): boolean {
  const parts = text.split("-");
  const digits = (part: string, length: number) =>
    part.length === length && [...part].every((char) => char >= "0" && char <= "9");
  return parts.length === 3 && digits(parts[0]!, 4) && digits(parts[1]!, 2) && digits(parts[2]!, 2);
}

/* The answers every filed form needs, whatever the part. */
const ALWAYS_NEEDED = [
  "visaOrStatus",
  "entryDate",
  "citizenshipCountries",
  "passportCountries",
  "passportNumbers",
  ...DAY_ANSWERS,
  "appliedForGreenCard",
  "lawfulPermanentResident",
  "taxHomeInUnitedStates",
  "taxHomeChanged",
  "permanentHome",
  "familyLocation",
  "automobileLocation",
  "automobileRegistration",
  "belongingsLocation",
  "bankLocations",
  "businessElsewhere",
  "driversLicense",
  "voterRegistration",
  "residenceListedOnDocuments",
  "completedFormW8",
  "completedFormW9",
  "completedOtherUsForms",
  "documentsCountries",
  "incomeSourceCountries",
  "usSourceIncome",
  "investmentCountries",
  "foreignHealthPlan",
] as const;

const PART_II = ["taxHome", "closerConnectionCountry"] as const;
const PART_III = [
  "taxHomeJanuary1",
  "taxHomeAfterChange",
  "closerConnectionToEach",
  "subjectToResidentTax",
  "filedForeignReturns",
] as const;

/* The answers a "Yes" or a "No" calls for (face-part-iii::b01, face-part-iv::b01, b02). */
function followUpsNeeded(value: Partial<CloserConnectionFactValue>): string[] {
  const twelveOrThirteenNo =
    value.taxHomeChanged === true &&
    (value.subjectToResidentTax === false || value.filedForeignReturns === false);
  const followUps: Array<[boolean, keyof CloserConnectionFactValue]> = [
    [twelveOrThirteenNo, "foreignTaxExplanation"],
    [value.businessElsewhere === true, "businessLocation"],
    [value.completedOtherUsForms === true, "otherUsFormsListed"],
    [value.usSourceIncome === true, "usSourceIncomeType"],
    [value.foreignHealthPlan === true, "healthPlanCountry"],
    [value.foreignHealthPlan === false, "noHealthPlanExplanation"],
  ];
  return followUps.filter(([asked]) => asked).map(([, name]) => name);
}

/*
 * The answers a filed Form 8840 needs and the fact lacks. Part II or Part III
 * by taxHomeChanged; the follow-ups only with the answer that asks for them.
 * Line 15, line 22b and the address in the United States are optional; the
 * address in the country of residence is needed only on a form filed by
 * itself, which the resolver checks.
 */
export function missingCloserConnectionAnswers(
  value: Partial<CloserConnectionFactValue>,
): string[] {
  const part =
    value.taxHomeChanged === true ? PART_III : value.taxHomeChanged === false ? PART_II : [];
  const needed = [...ALWAYS_NEEDED, ...part, ...followUpsNeeded(value)];
  return needed.filter((name) => value[name as keyof CloserConnectionFactValue] === undefined);
}

/* Every closer connection fact, the taxpayer's first: the order of the Forms 8840. */
export function getCloserConnectionFacts(facts: ReadonlyArray<FactRow>): CloserConnectionFact[] {
  return OWNERS.flatMap((owner) =>
    facts
      .filter(
        (row) =>
          row.category === CLOSER_CONNECTION_CATEGORY &&
          row.key === makeCloserConnectionFactKey(owner),
      )
      .slice(-1)
      .map((row) => {
        const value = isRecord(row.value) ? answersOf(row.value) : {};
        return { key: row.key, owner, value, missing: missingCloserConnectionAnswers(value) };
      }),
  );
}
