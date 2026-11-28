/*
 * FTB 3504, Enrolled Tribal Member Certification: an enrolled member of a
 * federally recognized California Indian tribe who lives in California Indian
 * country declares it, and lists the income from Indian country that California
 * does not tax (ca-3504-inst-2025::sec::a-purpose::b01). One fact per member:
 * the form is the member's own ("Your first name", "SSN"), so a joint return
 * where both spouses are members has two facts and two forms. Every value is an
 * answer the member states; the tribal enrollment card and the designee's
 * signature are not documents the product reads.
 */

type FactRow = { key: string; value: unknown; category: string };

/*
 * Line 4 column (c), and the Schedule CA (540) line that takes the amount:
 * - wages: W-2 wages (federal Form 1040 line 1a), Schedule CA line 1a column B.
 * - military: military compensation, "considered income from reservation
 *   sources" (ca-540-sched-ca-inst-2025::sec::line-1a-through-line-1i-and-line-1z::b02);
 *   W-2 wages too, so line 1a column B.
 * - per_capita: per capita income from the tribe (federal Schedule 1 line 8z,
 *   from Form 1099-MISC box 3), Schedule CA line 8z column B
 *   (ca-540-sched-ca-inst-2025::sec::line-8-other-income::b15).
 * - other: any other earned income (professional fees, a business on the
 *   reservation); its Schedule CA line is not settled (state/ca/3504/QUESTIONS.md).
 */
export type CaTribalIncomeType = "wages" | "military" | "per_capita" | "other";

/* Line 2: one reservation the member lived on, with the dates (YYYY-MM-DD). */
export interface CaTribalResidence {
  reservation: string;
  from: string;
  to: string;
}

/* Line 4: one exempt income source (ca-3504-inst-2025::sec::part-iii-income-exemption-information::b01). */
export interface CaTribalExemptIncome {
  /* Column (a): the employer or the source of the exempt income. */
  source: string;
  /* Column (b): where the member worked, "if applicable"; absent for per capita income. */
  workAddress?: string;
  /* Column (c), as a closed list: it also names the Schedule CA line. */
  type: CaTribalIncomeType;
  /* Column (c)'s words for "other" income (required for it); absent for the other types. */
  description?: string;
  /*
   * Column (d): "the amount that qualifies as exempt income", with cents: only
   * the income earned or received while the member lived in California Indian
   * country, from a source within it (ca-3504-inst-2025::sec::exemption-requirements::b01).
   */
  amount: number;
  /*
   * Per capita income only: the whole amount of this source in federal income
   * (its Form 1099-MISC box 3), when only part of it qualifies (the member
   * moved into the tribe's Indian country during the year). Absent: all of it
   * qualifies. Schedule CA line 8z column B takes `amount`, and the rest of the
   * same payment stays taxed with no adjustment.
   */
  federalAmount?: number;
}

/* Line 5: a residential property the member owns outside California Indian country. */
export interface CaTribalProperty {
  address: string;
  /* "Property usage (personal, rental, vacation, etc.)". */
  usage: string;
  /* "Who resided in this property?". */
  whoResided: string;
  /* "Dates you resided in property (if applicable)" (YYYY-MM-DD); absent when the member did not. */
  from?: string;
  to?: string;
}

/* Part II: the tribal designee who verifies the residency (ca-3504-inst-2025::sec::part-ii-residency-verification::b01). */
export interface CaTribalDesignee {
  name: string;
  title: string;
}

export interface CaTribalMemberFactValue {
  /* Line 1: the tribe the member is enrolled in, and the enrollment number. */
  tribeName: string;
  enrollmentNumber: string;
  /*
   * The first exemption requirement: "an enrolled member of a federally
   * recognized California Indian tribe" (::exemption-requirements::b01). False:
   * no exemption and no form.
   */
  federallyRecognizedCaliforniaTribe: boolean;
  /*
   * The member lives in the Indian country of the tribe they are enrolled in.
   * Per capita income is exempt only then: "You must reside in your tribe's
   * California Indian country" (::exemption-requirements::b01). False: line 1
   * asks for a copy of the enrollment card, and a per capita row is not exempt.
   */
  residesInOwnTribesIndianCountry: boolean;
  /* Line 2, in the order lived. */
  residences: CaTribalResidence[];
  /* Part II; absent until the member names the designee on file with the FTB. */
  designee?: CaTribalDesignee;
  /* Line 4; an empty list is an answer (no exempt income). */
  exemptIncome: CaTribalExemptIncome[];
  /* Line 5; an empty list is an answer (no property outside California Indian country). */
  propertiesOutsideIndianCountry: CaTribalProperty[];
}

export type CaTribalPerson = "taxpayer" | "spouse";

export const CA_TRIBAL_MEMBER_KEYS = {
  taxpayer: "ca_tribal_member.taxpayer",
  spouse: "ca_tribal_member.spouse",
} as const satisfies Record<CaTribalPerson, string>;

export const CA_TRIBAL_MEMBER_CATEGORY = "other";

export interface CaTribalMemberFact {
  person: CaTribalPerson;
  key: string;
  value: Partial<CaTribalMemberFactValue>;
}

const PEOPLE: readonly CaTribalPerson[] = ["taxpayer", "spouse"];

/* The members' facts, the taxpayer first; a value that is not an object is left out. */
export function getCaTribalMemberFacts(facts: ReadonlyArray<FactRow>): CaTribalMemberFact[] {
  return PEOPLE.flatMap((person) => {
    const key = CA_TRIBAL_MEMBER_KEYS[person];
    const row = facts.find(
      (fact) => fact.category === CA_TRIBAL_MEMBER_CATEGORY && fact.key === key,
    );
    if (row === undefined || typeof row.value !== "object" || row.value === null) return [];
    return [{ person, key, value: row.value as Partial<CaTribalMemberFactValue> }];
  });
}
