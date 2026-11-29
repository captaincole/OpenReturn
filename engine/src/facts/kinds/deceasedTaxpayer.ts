/*
 * A person on the return who died, and the person who claims the refund due
 * that person (Form 1310).
 *
 * The date of death: one fact for the taxpayer and one for the spouse, as
 * "MM/DD/YYYY". Absent means the person did not die. Form 1040 checks the
 * "Deceased" box and enters the date (irs-1040-inst-2025::sec::death-of-a-taxpayer::b01);
 * Form 1310 enters it in its header. It is not SPOUSE_KEYS.yearOfDeath: that
 * is the year a qualifying surviving spouse's spouse died before 2025 (Form 540 line 5).
 *
 * The refund claim: one fact for each person on the return whose refund
 * someone claims. The person states who they are; the engine decides from it
 * whether Form 1310 files and which Part I line applies
 * (irs-1310-form-2025::sec::who-must-file::b01).
 */

/* Whose death: the taxpayer named first on the return, or the spouse on it. */
export type Decedent = "taxpayer" | "spouse";

export const DECEDENTS: readonly Decedent[] = ["taxpayer", "spouse"];

export const DATE_OF_DEATH_KEYS: Record<Decedent, string> = {
  taxpayer: "identity.date_of_death",
  spouse: "identity.spouse.date_of_death",
};

/*
 * Who claims the refund. A personal representative is the executor or
 * administrator of the estate, "as appointed or certified by the court"
 * (irs-1310-form-2025::sec::personal-representative::b01). A person in charge
 * of the property with no court appointment is "other_person".
 */
export type RefundClaimantRole = "surviving_spouse" | "personal_representative" | "other_person";

/* The form that claims the refund: the original return, or Form 1040-X or Form 843 (line B). */
export type RefundClaimForm = "original_return" | "form_1040x" | "form_843";

export interface RefundClaimantAddress {
  /* The number and street, or the P.O. box when the post office does not deliver to the home (p-o-box::b01). */
  street: string;
  apt?: string;
  /* A foreign city holds its postal code where the country writes it (foreign-address::b01). */
  city: string;
  state?: string;
  zip?: string;
  /* A foreign address: the province or state, and the country, not abbreviated. */
  foreignProvinceOrState?: string;
  foreignCountry?: string;
}

export interface RefundClaimantPerson {
  firstName: string;
  middleInitial?: string;
  lastName: string;
  ssn: string;
  address: RefundClaimantAddress;
  /* Part III: "Phone no. (optional)". */
  phone?: string;
}

export interface DeceasedRefundClaimFactValue {
  claimantRole: RefundClaimantRole;
  /*
   * A surviving spouse who received a refund check in both names and asks for
   * a new check in their own name (line A, irs-1310-form-2025::sec::line-a::b01).
   * Absent: no such check.
   */
  jointNameCheckReceived?: boolean;
  /* A personal representative: the form that claims the refund. Absent: the original return. */
  claimOn?: RefundClaimForm;
  /*
   * The person who claims the refund. A surviving spouse may leave it out: the
   * return's name, SSN and home address of that spouse fill the header.
   */
  claimant?: RefundClaimantPerson;
  /* Part II, line C only (irs-1310-form-2025::sec::lines-1-3::b01). */
  leftWill?: boolean;
  courtAppointedRepresentative?: boolean;
  /* Line 2b, asked only when 2a is No. */
  representativeWillBeAppointed?: boolean;
  /* Line 3: the claimant will pay out the refund under the law of the state where the decedent lived. */
  payOutUnderStateLaw?: boolean;
}

export interface DeceasedRefundClaimFact {
  key: string;
  decedent: Decedent;
  value: DeceasedRefundClaimFactValue;
}

const CLAIM_PREFIX = "refund_claim.decedent.";

export function makeDeceasedRefundClaimFactKey(decedent: Decedent): string {
  return `${CLAIM_PREFIX}${decedent}`;
}

/* The claim facts on record, the taxpayer's first. */
export function getDeceasedRefundClaimFacts(
  factByKey: ReadonlyMap<string, unknown>,
): DeceasedRefundClaimFact[] {
  return DECEDENTS.flatMap((decedent) => {
    const key = makeDeceasedRefundClaimFactKey(decedent);
    const value = factByKey.get(key) as DeceasedRefundClaimFactValue | undefined;
    return value === undefined ? [] : [{ key, decedent, value }];
  });
}

/* A date of death as the forms print it. */
export interface DateOfDeath {
  month: number;
  day: number;
  year: number;
}

const DAYS_IN_MONTH_MAX = 31;
const MONTHS = 12;

const wholeNumberOf = (part: string | undefined): number | undefined => {
  if (part === undefined || part === "" || part.length > 4) return undefined;
  const digits = [...part].every((character) => character >= "0" && character <= "9");
  return digits ? Number(part) : undefined;
};

/* An "MM/DD/YYYY" date; undefined when it is missing or does not read as one. */
export function readDateOfDeath(raw: unknown): DateOfDeath | undefined {
  if (typeof raw !== "string") return undefined;
  const parts = raw.trim().split("/");
  if (parts.length !== 3 || parts[2]?.length !== 4) return undefined;
  const [month, day, year] = parts.map(wholeNumberOf);
  if (month === undefined || day === undefined || year === undefined) return undefined;
  if (month < 1 || month > MONTHS || day < 1 || day > DAYS_IN_MONTH_MAX) return undefined;
  return { month, day, year };
}
