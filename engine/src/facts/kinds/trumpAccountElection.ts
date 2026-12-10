/*
 * Form 4547, Trump Account Election(s): one fact per child, category
 * dependents, keyed trump_account.election.<childSlug>. The fact holds what the
 * filer states for the child; no document holds these answers. The child's
 * name, SSN, date of birth and relationship come from the dependent fact with
 * the same slug (dependent.<childSlug>). A child who is not a dependent on this
 * return carries them in `child`: "if you are filing Form 4547 with your 2025
 * income tax return, then you do not have to have claimed the child as your
 * dependent" (irs-4547-inst-2025::sec::authorized-individual::b03).
 *
 * Every answer is optional in the shape: Form 4547's rules (federal/4547/lines.ts)
 * say which answers a child's column needs, and the form waits on this fact
 * while one is missing. Neither election defaults to yes.
 */

import type { DependentFactValue } from "./dependents.js";

type FactRow = { key: string; value: unknown; category: string };

/* Who makes the election and is named in Part I; on a joint return it can be the spouse. */
export type TrumpAccountElector = "taxpayer" | "spouse";

/*
 * Lines 5a to 5i: the child's home address when the child does not live at the
 * Part I address. A foreign address names the country; lines 5d to 5f then
 * stay blank (irs-4547-inst-2025::sec::part-ii-child-s-information::b01).
 */
export interface TrumpAccountAddress {
  street: string;
  apartment?: string;
  city: string;
  /* A U.S. address: "The word 'county' includes a parish or any other equivalent subdivision". */
  county?: string;
  state?: string;
  zip?: string;
  /* A foreign address: "Don't abbreviate the country name." */
  foreignCountry?: string;
  foreignProvince?: string;
  foreignPostalCode?: string;
}

/* The child's own details, for a child with no dependent fact on this return. */
export type TrumpAccountChild = Pick<
  DependentFactValue,
  | "firstName"
  | "lastName"
  | "ssn"
  | "ssnNotValidForEmployment"
  | "dob"
  | "relationship"
  | "usCitizenOrResident"
>;

export interface TrumpAccountElectionFactValue {
  /* Absent: the taxpayer. */
  elector?: TrumpAccountElector;
  /* Line 1b, as on the child's social security card. Absent: the child has no middle name. */
  middleName?: string;
  /*
   * The filer elects to open an initial Trump account for the child. False when
   * the child already has an open Trump account and the filer elects only the
   * pilot program contribution (irs-4547-inst-2025::sec::line-6::b01).
   */
  openAccount?: boolean;
  /*
   * Line 6: the filer is an authorized individual for the child: "a legal
   * guardian, parent, adult sibling, or grandparent of the child, in that order
   * of priority" (irs-4547-inst-2025::sec::authorized-individual::b01). Asked
   * when openAccount is true and line 7 is not checked: a filer who also elects
   * the pilot program contribution is authorized by anticipating that the
   * child will be the filer's qualifying child (::b03).
   */
  authorizedToOpen?: boolean;
  /*
   * Line 6: a Trump account election was filed on the child's behalf before
   * (by this filer or another authorized individual). Such a child cannot have
   * another initial account: the child "Has not had a Trump account election
   * filed on their behalf" (irs-4547-inst-2025::sec::account-beneficiary::b01).
   * Asked when openAccount is true.
   */
  priorAccountElection?: boolean;
  /*
   * The year the election is made: the year Form 4547 is filed ("Form 4547 can
   * be filed at any time", irs-4547-inst-2025::sec::when-to-file::b01). The
   * child must be under 18 at the end of it (account-beneficiary::b01). Absent:
   * 2026, the year the 2025 return is due; a late return filed in 2027 or later
   * states its year.
   */
  electionYear?: number;
  /* Line 7: the filer wants the $1,000 pilot program contribution for the child. */
  pilotContribution?: boolean;
  /* Line 7 test: the child is a U.S. citizen (irs-4547-inst-2025::sec::part-iii-pilot-program-contribution::b01). */
  usCitizen?: boolean;
  /*
   * Line 7 test: the filer anticipates that the child will be the filer's
   * qualifying child for the year in which the election is made
   * (irs-4547-inst-2025::sec::authorized-individual::b03).
   */
  anticipatedQualifyingChild?: boolean;
  /* Line 7 test: a pilot program contribution election was processed for the child before. */
  priorPilotElection?: boolean;
  /* Line 5: the child lives with the filer at the Part I address. */
  livesWithYou?: boolean;
  /* Lines 5a to 5i, when livesWithYou is false. */
  address?: TrumpAccountAddress;
  /* The child's details when no dependent.<childSlug> fact exists. */
  child?: TrumpAccountChild;
}

/*
 * The paid preparer section of Form 4547: "If Form 4547 is filed by a paid
 * preparer, the paid preparer may complete this section"
 * (irs-4547-inst-2025::sec::paid-preparer-section::b01). One fact for the
 * return, category other, keyed trump_account.paid_preparer; every copy of the
 * form prints it. No fact means the filer prepares the form, and the section
 * stays blank. The preparer gives these answers to the filer; no document
 * holds them. A shared preparer fact for every form's signing block is a
 * proposal for a person (federal/4547/QUESTIONS.md).
 */
export const TRUMP_ACCOUNT_PAID_PREPARER_KEY = "trump_account.paid_preparer";

export interface TrumpAccountPaidPreparerFactValue {
  /* "Print/Type preparer's name". */
  name?: string;
  /* "PTIN": the preparer tax identification number as issued ("P" and 8 digits). */
  ptin?: string;
  /* "Check if self-employed": absent means the preparer works for a firm. */
  selfEmployed?: boolean;
  /* "Firm's name". */
  firmName?: string;
  /* "Firm's EIN": 9 digits, with or without the dash. */
  firmEin?: string;
  /* "Firm's address", on one line. */
  firmAddress?: string;
  /* "Phone no.": 10 digits, with or without dashes. */
  firmPhone?: string;
}

export interface TrumpAccountElectionFact {
  key: string;
  childSlug: string;
  value: TrumpAccountElectionFactValue;
}

const ELECTION_CATEGORY = "dependents";
const ELECTION_PREFIX = "trump_account.election.";

export function makeTrumpAccountElectionFactKey(childSlug: string): string {
  return `${ELECTION_PREFIX}${childSlug}`;
}

/* The child slug of a trump_account.election.<slug> key; undefined for any other key. */
function childSlugOf(key: string): string | undefined {
  if (!key.startsWith(ELECTION_PREFIX)) return undefined;
  const slug = key.slice(ELECTION_PREFIX.length);
  return slug === "" || slug.includes(".") ? undefined : slug;
}

export function isTrumpAccountElectionFactKey(key: string): boolean {
  return childSlugOf(key) !== undefined;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/* Every election fact, in the order recorded; a value that is not an object reads as an empty answer. */
export function getTrumpAccountElectionFacts(
  facts: ReadonlyArray<FactRow>,
): TrumpAccountElectionFact[] {
  return facts.flatMap((row) => {
    const childSlug = childSlugOf(row.key);
    if (row.category !== ELECTION_CATEGORY || childSlug === undefined) return [];
    const value = isRecord(row.value) ? (row.value as TrumpAccountElectionFactValue) : {};
    return [{ key: row.key, childSlug, value }];
  });
}
