/*
 * Form 8865: a foreign partnership whose interest an individual reports under
 * section 6038, 6038B or 6046A (irs-8865-inst-2025::sec::purpose-of-form::b01).
 * One fact per partnership, category foreign, key foreign_partnership.<slug>:
 * "Complete a separate Form 8865 and the applicable schedules for each foreign
 * partnership" (irs-8865-inst-2025::sec::who-must-file::b01). It holds the
 * partnership's identity, the filer's interest, and the answers of pages 1 and
 * 2 of Form 8865 with its Schedules A, A-1, A-2 and A-3. No official document
 * carries them, so they are stated answers.
 *
 * The slug names the partnership for every form about it. The partnership's
 * own statements (Schedules B, K, L, M, M-1, M-2, N) are a second fact under
 * the same slug (foreignPartnershipStatements.ts), and a later fact for
 * Schedule G, H, O or P (Form 8865) uses makeForeignPartnershipPartKey(slug,
 * part): foreign_partnership.<slug>.<part>. foreignPartnershipSlugOf reads the
 * slug of any of these keys.
 *
 * Every amount is in the partnership's functional currency (G8a), except where
 * a field says U.S. dollars; Form 8865 translates them (federal/8865/translate.ts).
 * The engine never prepares the partnership's return (Form 1065). The filer's
 * share of the partnership's income reaches Form 1040 only through a Schedule
 * K-1 fact (scheduleK1.ts), never through this fact; k1Key names that K-1.
 */

type FactRow = { key: string; value: unknown; category: string };

/* A person on Schedule A, Schedule A-1 or item F. */
export interface ForeignPartnershipPerson {
  name: string;
  address: string;
  /* "Identification number (if any)". */
  identificationNumber?: string;
  /* "Check if foreign person" (Schedules A and A-1). */
  foreignPerson?: boolean;
  /* "Check if direct partner" (Schedule A only). */
  directPartner?: boolean;
}

/*
 * Item F: another Category 1 or 2 filer whose information this form reports
 * under the multiple Category 1 filers exception
 * (irs-8865-inst-2025::sec::item-f::b01).
 */
export interface ForeignPartnershipOtherFiler {
  name: string;
  address: string;
  identificationNumber?: string;
  category: 1 | 2;
  /* The person constructively owned an interest during the partnership's tax year. */
  constructiveOwner: boolean;
}

/* A row of Schedule A-2: a foreign partner of a section 721(c) partnership. */
export interface ForeignPartnerOf721cPartnership {
  name: string;
  address: string;
  /* The 2-letter country code, for a partner other than an individual. */
  countryCode?: string;
  usTaxpayerId?: string;
  /* Related to the U.S. transferor and not a U.S. person (schedule-a-2-foreign-partners-of::b01). */
  relatedToTransferor: boolean;
  /* Percent of capital and of profits right after the last gain deferral contribution. */
  capitalPercent: number;
  profitsPercent: number;
}

/* A row of Schedule A-3: a partnership the foreign partnership owns an interest in. */
export interface AffiliatedPartnership {
  name: string;
  address: string;
  ein?: string;
  /* The foreign partnership's share of its ordinary income or (loss), signed. */
  ordinaryIncome?: number;
  foreignPartnership: boolean;
}

/*
 * The filer's interest, as the Categories of Filers read it
 * (irs-8865-inst-2025::sec::who-must-file::b03, ::b04). Percentages are 0 to 100.
 */
export interface ForeignPartnershipInterest {
  /* Schedule A box a: the filer owns a direct interest. */
  ownsDirectInterest: boolean;
  /*
   * The largest share of capital, of profits, or of deductions or losses that
   * the filer owned at any time during the partnership's tax year, directly or
   * constructively (when-and-where-to-file::b04, ::b05).
   */
  largestPercent: number;
  /* The partnership was controlled by U.S. persons each owning at least a 10% interest. */
  controlledByTenPercentUsPersons: boolean;
  /* Another U.S. person controlled the partnership (more than 50%) during its tax year. */
  anotherCategory1Filer: boolean;
  /* The filer is a U.S. transferor that reports for a section 721(c) partnership. */
  section721cTransferor?: boolean;
}

/* A section 721 transfer during the filer's tax year (Category 3, who-must-file::b04). */
export interface ForeignPartnershipContribution {
  /* The filer's interest right after the contribution, direct and constructive, in percent. */
  percentAfter: number;
  /*
   * The value of the property contributed, with any other property the filer or
   * a related person contributed in the 12 months ending on the date of
   * transfer, in U.S. dollars: the $100,000 test is in dollars.
   */
  valueInDollars: number;
  /* The filer transferred only cash (the Schedule A-1 exception). */
  cashOnly: boolean;
}

/*
 * A filing exception that takes a category off this form
 * (irs-8865-inst-2025::sec::exceptions-to-filing::b01, ::b03, ::b04): another
 * Category 1 filer files for the partnership, or the filer owns no direct
 * interest and another U.S. person files for the interest it owns constructively.
 */
export type ForeignPartnershipFilingException =
  "multiple_category_1_filers" | "constructive_owners";

export interface ForeignPartnershipFactValue {
  /* G1: the name, and the address in the order city, province, country. */
  name: string;
  address: string;
  /* G2(a) and G2(b): one of them at least (item-g2-a::b01). */
  ein?: string;
  referenceId?: string;
  /* G3: the country under whose laws the partnership is organized, not abbreviated. */
  country: string;
  /* G4: "MM/DD/YYYY". */
  dateOrganized: string;
  /* G5, G6 (the principal business activity code), G7. */
  principalPlaceOfBusiness: string;
  businessActivityCode: string;
  businessActivity: string;
  /* G8a: the ISO 4217 code of the functional currency ("EUR"; "USD" when the dollar). */
  functionalCurrency: string;
  /* The partnership's tax year, "MM/DD/YYYY" each; absent means the calendar year. */
  taxYear?: { begins: string; ends: string };
  /* Whose interest it is on a joint return; absent means both spouses'. */
  owner?: "taxpayer" | "spouse";
  interest: ForeignPartnershipInterest;
  contribution?: ForeignPartnershipContribution;
  /* Category 3: the partnership disposed of appreciated property the filer contributed earlier. */
  disposedOfContributedProperty?: boolean;
  /*
   * Category 4: a reportable event under section 6046A during the filer's tax
   * year (an acquisition, a disposition, or a change in proportional interest
   * of at least 10%). byContribution: the event is the contribution reported
   * under Category 3 (exceptions-to-filing::b06).
   */
  section6046AEvent?: { byContribution: boolean };
  filingException?: ForeignPartnershipFilingException;
  /* C: the filer's share of liabilities at the end of the partnership's tax year. */
  liabilities?: { nonrecourse?: number; qualifiedNonrecourse?: number; other?: number };
  /* E: this form is counted on the filer's Form 8938, Part IV, line 19 (item-e::b01). */
  countedOnForm8938?: boolean;
  /* F: the other filers this form reports for. */
  otherFilers?: ForeignPartnershipOtherFiler[];
  /* H1: name, address and identification number of the agent in the United States. */
  usAgent?: string;
  /* H3, H4. */
  foreignAgent?: string;
  booksCustodian?: string;
  /* H2: the returns the partnership must file, and where Form 1065 is filed. */
  partnershipFiles: {
    form1042: boolean;
    form8804: boolean;
    form1065: boolean;
    form1065ServiceCenter?: string;
  };
  /* H5: interest and royalties whose deduction section 267A disallows; 0 for "No". */
  section267ADisallowed: number;
  /* H6, and for Schedule A-2 the gain deferral answers (schedule-a-2-foreign-partners-of::b01). */
  section721cPartnership: boolean;
  gainDeferral?: { contributionThisYear: boolean; methodAppliedThisYear: boolean };
  /* H7. */
  specialAllocations: boolean;
  /* H8a: the number of Forms 8858 attached for the partnership's disregarded entities and branches. */
  forms8858: number;
  /* H9: the classification under the law of the country of organization. */
  classification: string;
  /* Line 13: foreign partners subject to section 864(c)(8). */
  foreignPartners864c8: number;
  /* Line 14: transfers subject to the disclosure of Regulations section 1.707-8. */
  disclosedTransfers: boolean;
  /* Schedule A: the persons whose interests the filer constructively owns. */
  constructiveOwnership?: ForeignPartnershipPerson[];
  /* Schedule A-1: U.S. persons with a 10% direct interest, and related direct partners. */
  tenPercentPartners?: ForeignPartnershipPerson[];
  /* Schedule A-2 rows, and "any other foreign person as a direct partner?". */
  foreignPartnersOf721c?: ForeignPartnerOf721cPartnership[];
  otherForeignDirectPartner?: boolean;
  /* Schedule A-3. */
  affiliatedPartnerships?: AffiliatedPartnership[];
  /*
   * The filer's own Schedule K-1 for this partnership: the key of its K-1 fact,
   * a Schedule K-1 (Form 8865) ("k1.foreign_partnership.<id>",
   * makeForeignPartnershipK1FactKey). "All Category 1 and 2 filers must
   * complete Schedule K-1 (Form 8865) for any direct interest they hold in the
   * partnership" (irs-8865-inst-2025::sec::schedule-k-1::b01), and that K-1
   * carries the share of income to Form 1040. When the partnership files Form
   * 1065 (H2), its Form 1065 K-1 may take the place of the Form 8865 one
   * (relief-for-category-1-and-2-filers-when-the::b02): a Form 1065 K-1 fact
   * with foreignPartnership: true. Form 8865 waits for it from such a filer
   * (federal/8865/ownK1.ts). A share with no amounts is a K-1 fact with no boxes.
   */
  k1Key?: string;
}

export interface ForeignPartnershipFact {
  key: string;
  slug: string;
  value: ForeignPartnershipFactValue;
}

export const FOREIGN_PARTNERSHIP_CATEGORY = "foreign";
const FOREIGN_PARTNERSHIP_PREFIX = "foreign_partnership";

export function makeForeignPartnershipFactKey(slug: string): string {
  return `${FOREIGN_PARTNERSHIP_PREFIX}.${slug}`;
}

/* A fact about one schedule or statement of the partnership: foreign_partnership.<slug>.<part>. */
export function makeForeignPartnershipPartKey(slug: string, part: string): string {
  return `${FOREIGN_PARTNERSHIP_PREFIX}.${slug}.${part}`;
}

/* The slug of a partnership fact or of one of its parts; undefined for any other key. */
export function foreignPartnershipSlugOf(key: string): string | undefined {
  const parts = key.split(".");
  const isOurs = parts[0] === FOREIGN_PARTNERSHIP_PREFIX && parts.length <= 3;
  return isOurs && parts[1] !== "" && parts.every((part) => part !== "") ? parts[1] : undefined;
}

/* The partnership's own fact: exactly two parts. */
export function isForeignPartnershipFactKey(key: string): boolean {
  return key.split(".").length === 2 && foreignPartnershipSlugOf(key) !== undefined;
}

const isText = (value: unknown): boolean => typeof value === "string" && value.trim() !== "";
const isNumber = (value: unknown): boolean => typeof value === "number" && Number.isFinite(value);
const isFlag = (value: unknown): boolean => typeof value === "boolean";
const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const TEXT_FIELDS = [
  "name",
  "address",
  "country",
  "dateOrganized",
  "principalPlaceOfBusiness",
  "businessActivityCode",
  "businessActivity",
  "functionalCurrency",
  "classification",
] as const;
const NUMBER_FIELDS = ["section267ADisallowed", "forms8858", "foreignPartners864c8"] as const;
const FLAG_FIELDS = ["section721cPartnership", "specialAllocations", "disclosedTransfers"] as const;

function isInterest(value: unknown): boolean {
  return (
    isRecord(value) &&
    isFlag(value.ownsDirectInterest) &&
    isNumber(value.largestPercent) &&
    isFlag(value.controlledByTenPercentUsPersons) &&
    isFlag(value.anotherCategory1Filer)
  );
}

function isPartnershipFiles(value: unknown): boolean {
  return (
    isRecord(value) && isFlag(value.form1042) && isFlag(value.form8804) && isFlag(value.form1065)
  );
}

const PROHIBITED_EINS = new Set(["FOREIGNUS", "APPLIED FOR"]);

/* Item G2(a) and G2(b): at least one of EIN or reference ID, and never "FOREIGNUS" or "APPLIED FOR" (item-g2-a::b01). */
function hasValidEinOrReferenceId(value: Record<string, unknown>): boolean {
  const ein = typeof value.ein === "string" ? value.ein.trim() : undefined;
  if (ein !== undefined && ein !== "" && PROHIBITED_EINS.has(ein.toUpperCase())) return false;
  return isText(value.ein) || isText(value.referenceId);
}

/* The answers every partnership states; the lists and the optional answers are not checked. */
export function isForeignPartnershipValue(value: unknown): value is ForeignPartnershipFactValue {
  return (
    isRecord(value) &&
    TEXT_FIELDS.every((field) => isText(value[field])) &&
    hasValidEinOrReferenceId(value) &&
    NUMBER_FIELDS.every((field) => isNumber(value[field])) &&
    FLAG_FIELDS.every((field) => isFlag(value[field])) &&
    isInterest(value.interest) &&
    isPartnershipFiles(value.partnershipFiles)
  );
}

/* Every partnership fact, in the order recorded (the order of the copies), and the malformed ones. */
export function readForeignPartnershipFacts(facts: ReadonlyArray<FactRow>): {
  partnerships: ForeignPartnershipFact[];
  malformedKeys: string[];
} {
  const rows = facts.filter(
    (row) => row.category === FOREIGN_PARTNERSHIP_CATEGORY && isForeignPartnershipFactKey(row.key),
  );
  const wellFormed = rows.filter((row) => isForeignPartnershipValue(row.value));
  return {
    partnerships: wellFormed.map((row) => ({
      key: row.key,
      slug: foreignPartnershipSlugOf(row.key) as string,
      value: row.value as ForeignPartnershipFactValue,
    })),
    malformedKeys: rows.filter((row) => !wellFormed.includes(row)).map((row) => row.key),
  };
}
