/*
 * Form 4547 rules with no fact reading: who a child's column can hold, the
 * line 6 and line 7 boxes, the line 5 address, and how the children fill the
 * copies. The form has no amounts: the $1,000 pilot program contribution is
 * paid to the child's Trump account and is not a line of this return
 * (26 U.S.C. 6434(a)-(b), usc-26-2025::sec::s6434::a, ::b).
 */

import {
  ageAtYearEnd,
  hasWorkValidSsn,
  type TrumpAccountAddress,
  type TrumpAccountElectionFactValue,
  type TrumpAccountElector,
} from "../../facts/index.js";
import type { Phone, SSN } from "../../values.js";

export const TAX_YEAR = 2025;

/*
 * The year the election is made when the filer states none. The engine
 * prepares the 2025 return, due in 2026, and the form files with it ("file
 * Form 4547 with your current-year e-filed tax return",
 * irs-4547-inst-2025::sec::where-to-file::b01). The instructions' example is
 * this year: "for an election in 2026, the child must have been born after
 * December 31, 2008" (irs-4547-inst-2025::sec::account-beneficiary::b01).
 */
export const ELECTION_YEAR = TAX_YEAR + 1;

/* The year this election is made: the stated year of a late return, else 2026. */
export const electionYearOf = (election: TrumpAccountElectionFactValue): number =>
  election.electionYear ?? ELECTION_YEAR;

/* "Is under age 18 at the end of the year in which the election was made" (account-beneficiary::b01). */
export const ACCOUNT_AGE_LIMIT = 18;

/*
 * "Is born after December 31, 2024, and before January 1, 2029"
 * (irs-4547-inst-2025::sec::pilot-program-contribution-election::b01; the face:
 * "born in 2025–2028", irs-4547-face-2025::sec::face-part-iii::b01).
 */
export const PILOT_FIRST_BIRTH_YEAR = 2025;
export const PILOT_LAST_BIRTH_YEAR = 2028;

/*
 * The form has columns for two children. "If you have more than two children
 * for whom you are electing to open a Trump account, attach as many copies of
 * Form 4547 as are needed" (irs-4547-inst-2025::sec::part-ii-child-s-information::b01).
 */
export const CHILDREN_PER_FORM = 2;

/* A box: true checked, false unchecked, undefined while an answer is missing. */
export type Box = boolean | undefined;

/* One child's column, as the resolver reads it from the facts. */
export interface Form4547Child {
  /* The trump_account.election.<slug> fact. */
  factKey: string;
  /* The dependent.<slug> fact, when the child is a dependent on this return. */
  dependentKey?: string;
  elector: TrumpAccountElector;
  firstName?: string;
  middleName?: string;
  lastName?: string;
  /*
   * True when a dependent fact or the election's `child` holds the child's
   * details. Only then does a missing SSN mean the child has none.
   */
  detailsRecorded: boolean;
  ssn?: SSN;
  /* The child's answer: the SSN is not valid for employment, or was issued late (facts-2). */
  ssnNotValidForEmployment?: boolean;
  /* MM/DD/YYYY, as the dependent fact holds it. */
  dob?: string;
  relationship?: string;
  /* The dependent fact's answer: false means not a U.S. citizen. */
  usCitizenOrResident?: boolean;
  election: TrumpAccountElectionFactValue;
}

/* The year of birth; undefined when the date is missing or unreadable. */
export function birthYear(dob: string | undefined): number | undefined {
  const age = ageAtYearEnd(dob, TAX_YEAR);
  return age === undefined ? undefined : TAX_YEAR - age;
}

/*
 * A child can have an initial Trump account when the child "Is under age 18
 * at the end of the year in which the election was made" and "Has a valid
 * social security number issued before the election is made"
 * (irs-4547-inst-2025::sec::account-beneficiary::b01). The SSN counts unless
 * its answer marks it not valid (hasSsn, facts-2). Undefined while the
 * date of birth or the child's details are missing.
 */
export function accountEligible(child: Form4547Child): boolean | undefined {
  const ssn = hasSsn(child);
  if (ssn === false) return false;
  const age = ageAtYearEnd(child.dob, electionYearOf(child.election));
  if (age === undefined) return undefined;
  if (age >= ACCOUNT_AGE_LIMIT) return false;
  return ssn;
}

/*
 * "Has a valid social security number issued before the election is made"
 * (irs-4547-inst-2025::sec::account-beneficiary::b01). Recorded details with no
 * SSN mean no SSN; no details yet means the answer is not known, so it waits.
 * "A valid SSN for purposes of Form 4547 is one that is valid for employment
 * and that is issued by the Social Security Administration (SSA) before the
 * Trump account election is made" (the same block; section 6434(e)): an SSN
 * the child's answer marks not valid does not count (facts-2).
 *
 * DECISION (2026-12-10, by the author, 4547-3): the answer says the SSN is not
 * valid for employment "or was issued after the due date of the return"
 * (facts-2); Form 4547 asks for one "issued ... before the Trump account
 * election is made" (account-beneficiary::b01). The engine reads the answer
 * as no valid SSN for the election too: the form files with the return, so
 * its election is made by the due date, and a number issued after that date
 * was not issued before it.
 */
function hasSsn(child: Form4547Child): boolean | undefined {
  if (child.ssn !== undefined) return hasWorkValidSsn(child);
  return child.detailsRecorded ? false : undefined;
}

/*
 * Line 6: "For each child, check the box if you are authorized to open the
 * initial Trump account for the child" (irs-4547-inst-2025::sec::line-6::b01).
 * Unchecked when the filer does not open an account: "If your child already has
 * an open Trump account and you are only filing Form 4547 to elect the pilot
 * program contribution, all of Part II must be completed with your child's
 * information (except for line 6)" (the same block). Unchecked too when the
 * filer is not an authorized individual or the child cannot have an account.
 *
 * Who is authorized depends on the elections. Opening only: "a legal guardian,
 * parent, adult sibling, or grandparent of the child, in that order of
 * priority" (irs-4547-inst-2025::sec::authorized-individual::b01), the filer's
 * authorizedToOpen answer. Opening and the pilot contribution together: "an
 * individual who anticipates that the child will be his or her qualifying
 * child" (::b03), the line 7 test, so a checked line 7 authorizes line 6.
 *
 * A child who "Has not had a Trump account election filed on their behalf"
 * (account-beneficiary::b01; "no prior Trump account election has been made
 * for the child", authorized-individual::b01) is the only one an account can be
 * opened for: a prior election unchecks line 6, and the answer is asked.
 *
 * DECISION (2026-11-28, by the author, 4547-1): the line 6 instruction wins over
 * "The authorized individual must check the boxes on Form 4547, lines 6 and 7"
 * (irs-4547-inst-2025::sec::authorized-individual::b04) for a child whose
 * account is already open: the line's own instruction names that case, and the
 * general sentence describes a filer who opens the account and elects the
 * contribution together.
 */
export function line6(child: Form4547Child): Box {
  const { openAccount, authorizedToOpen, priorAccountElection } = child.election;
  if (openAccount !== true) return openAccount;
  const eligible = accountEligible(child);
  if (eligible === false || priorAccountElection === true) return false;
  const pilot = line7(child);
  const authorized = pilot === true ? true : authorizedToOpen;
  // Not authorized by the priority list: line 7 may still authorize it.
  if (authorized === false) return pilot === undefined ? undefined : false;
  if (eligible === undefined || authorized === undefined) return undefined;
  return priorAccountElection === undefined ? undefined : true;
}

/* Born in 2025 through 2028; undefined while the date of birth is missing. */
function bornInPilotYears(dob: string | undefined): boolean | undefined {
  const year = birthYear(dob);
  if (year === undefined) return undefined;
  return year >= PILOT_FIRST_BIRTH_YEAR && year <= PILOT_LAST_BIRTH_YEAR;
}

/*
 * The line 7 tests the filer states: "Be anticipated to be a qualifying child
 * of the authorized individual", "Have not had a prior pilot program
 * contribution election processed for them", "Be a U.S. citizen"
 * (irs-4547-inst-2025::sec::part-iii-pilot-program-contribution::b01). A
 * dependent recorded as neither a citizen nor a resident is not a citizen.
 *
 * DECISION (2026-11-28, by the author, 4547-2): the face says the child "must be a
 * qualifying child of the individual opening the Trump account"
 * (irs-4547-face-2025::sec::face-part-iii::b01); the instructions say "Be
 * anticipated to be a qualifying child of the authorized individual"
 * (irs-4547-inst-2025::sec::part-iii-pilot-program-contribution::b01), and the
 * elections "may still be effective" if the child turns out not to be one
 * (irs-4547-inst-2025::sec::authorized-individual::b03). The engine follows the
 * instructions and reads the filer's stated anticipation: the face line ends
 * "See instructions", and a form's own instructions decide how it is filled.
 */
function statedPilotTests(child: Form4547Child): Box[] {
  const { usCitizen, anticipatedQualifyingChild, priorPilotElection } = child.election;
  return [
    child.usCitizenOrResident === false ? false : usCitizen,
    anticipatedQualifyingChild,
    priorPilotElection === undefined ? undefined : !priorPilotElection,
  ];
}

/*
 * Line 7: "check the box if the child is eligible for, and you want the child
 * to receive, a pilot program contribution"; "If your child is not eligible
 * for a pilot program contribution, don't check the box on line 7"
 * (irs-4547-inst-2025::sec::part-iii-pilot-program-contribution::b01). The
 * child must also "Have a valid SSN" and be born in 2025 through 2028 (the same
 * block). A test that fails unchecks the box with no other answer asked.
 */
export function line7(child: Form4547Child): Box {
  const wants = child.election.pilotContribution;
  if (wants !== true) return wants;
  const tests = [hasSsn(child), bornInPilotYears(child.dob), ...statedPilotTests(child)];
  if (tests.includes(false)) return false;
  return tests.includes(undefined) ? undefined : true;
}

/*
 * A child is on the form when the filer makes, or may still make, one of the
 * two elections for the child: "For each child that is eligible and for whom
 * you want to open a Trump account, complete Parts I, II, and IV", and "For
 * each child that is eligible to receive a $1,000 Pilot Program Contribution,
 * check the box in Part III, line 7" (irs-4547-face-2025::sec::face-header::b01).
 */
export const childIsOnForm = (child: Form4547Child): boolean =>
  line6(child) !== false || line7(child) !== false;

/* Lines 5 to 5i of one child's column. */
export interface ChildAddressLines {
  sameAsPartI: Box;
  street?: string;
  apartment?: string;
  city?: string;
  county?: string;
  state?: string;
  zip?: string;
  foreignCountry?: string;
  foreignProvince?: string;
  foreignPostalCode?: string;
}

/*
 * "If the child lives with you at the address provided in Part I, check the
 * box. Otherwise, print or type the information in the spaces provided for the
 * child on lines 5a–i." A foreign address takes the city on line 5c and
 * "complete lines 5g, 5h, and 5i" (irs-4547-inst-2025::sec::part-ii-child-s-information::b01,
 * irs-4547-face-2025::sec::face-part-ii::b01); lines 5d to 5f stay blank.
 */
/* A foreign address names its country; an empty name is no country (a U.S. address). */
const isForeign = (address: TrumpAccountAddress): boolean =>
  address.foreignCountry !== undefined && address.foreignCountry.trim() !== "";

export function childAddressLines(election: TrumpAccountElectionFactValue): ChildAddressLines {
  const sameAsPartI = election.livesWithYou;
  const address = election.address;
  if (sameAsPartI !== false || address === undefined) return { sameAsPartI };
  const shared = { sameAsPartI, street: address.street, apartment: address.apartment };
  if (isForeign(address)) {
    return {
      ...shared,
      city: address.city,
      foreignCountry: address.foreignCountry,
      foreignProvince: address.foreignProvince,
      foreignPostalCode: address.foreignPostalCode,
    };
  }
  const { city, county, state, zip } = address;
  return { ...shared, city, county, state, zip };
}

/* A U.S. address needs lines 5a, 5c to 5f; a foreign one 5a, 5c and the country (5b, 5h, 5i when they exist). */
function addressComplete(lines: ChildAddressLines): boolean {
  if (lines.sameAsPartI !== false) return lines.sameAsPartI === true;
  const base = [lines.street, lines.city];
  const rest = lines.foreignCountry !== undefined ? [] : [lines.county, lines.state, lines.zip];
  return [...base, ...rest].every((part) => part !== undefined && part !== "");
}

/*
 * The facts a child's column waits on: the election fact while an answer is
 * missing, and the dependent fact while its date of birth is.
 */
export function childMissingKeys(child: Form4547Child): string[] {
  const identity = [child.firstName, child.lastName, child.relationship];
  const waits =
    identity.includes(undefined) ||
    line6(child) === undefined ||
    line7(child) === undefined ||
    !addressComplete(childAddressLines(child.election));
  if (!waits) return [];
  const dobKey =
    child.dob === undefined && child.dependentKey !== undefined ? [child.dependentKey] : [];
  return [child.factKey, ...dobKey];
}

/*
 * The elector's own name and contact lines of Part I (resolveInfo.ts): the
 * full middle name "match[es] your social security card"
 * (irs-4547-inst-2025::sec::specific-instructions::b01), and the phone and
 * email are the responsible party's (irs-4547-face-2025::sec::face-part-i::b01).
 */
export interface Form4547Elector {
  middleName?: string;
  phone?: Phone;
  email?: string;
}

/* One copy of the form: one elector in Part I and up to two children in Part II. */
export interface Form4547Copy {
  elector: TrumpAccountElector;
  /* Part I's own lines of the elector; set by the resolver. */
  electorLines?: Form4547Elector;
  children: Form4547Child[];
  /* Why the copy cannot be printed (one sentence); every field is then a gap. */
  gap?: string;
}

const ELECTOR_ORDER: readonly TrumpAccountElector[] = ["taxpayer", "spouse"];

/*
 * The copies: one Part I names one person, "the responsible party for the
 * Trump account" (irs-4547-face-2025::sec::face-part-i::b01), so each elector
 * files their own forms; each form holds two children, in the order recorded.
 */
export function copiesOf(children: readonly Form4547Child[]): Form4547Copy[] {
  return ELECTOR_ORDER.flatMap((elector) => {
    const mine = children.filter((child) => child.elector === elector);
    const copies: Form4547Copy[] = [];
    for (let start = 0; start < mine.length; start += CHILDREN_PER_FORM) {
      copies.push({ elector, children: mine.slice(start, start + CHILDREN_PER_FORM) });
    }
    return copies;
  });
}
