/* How last year's filers became this year's (DECISION priorYear-1). */

import type { BaseFilingInfo } from "../../baseFilingInfo.js";
import {
  ANOTHER_PERSON_ITEM_ID,
  makeYearOverYearAnswerKey,
  type PriorYearForm1040FactValue,
  type PriorYearPersonInfo,
  type YearOverYearAnswerFactValue,
} from "../../facts/index.js";
import type { FilingStatus } from "../../values.js";

/*
 * "separated": a joint return, then a single, head of household or separate one.
 * "widowed": then a qualifying surviving spouse's. "joined": a return of one of the
 * two, then a joint one. "remarried": two joint returns, with another spouse.
 */
export type FilersChange = "none" | "separated" | "widowed" | "joined" | "remarried";

/* Who filed last year, and how. */
type LastYearsFilers = Partial<
  Pick<PriorYearForm1040FactValue, "filingStatus" | "taxpayer" | "spouse">
>;

/* What this pass reads of this year's return. */
export type ThisYearsFilers = Pick<
  BaseFilingInfo,
  | "filingStatus"
  | "californiaFilingStatus"
  | "taxpayerFirstName"
  | "taxpayerLastName"
  | "taxpayerSSN"
  | "spouseFirstName"
  | "spouseLastName"
  | "spouseSSN"
  | "jointAmountsNotRead"
>;

const JOINT: FilingStatus = "married_filing_jointly";

export function filersChange(
  last: FilingStatus | undefined,
  now: FilingStatus | undefined,
): FilersChange {
  if (!last || !now || (last === JOINT) === (now === JOINT)) return "none";
  if (now === JOINT) return "joined";
  return now === "qualifying_surviving_spouse" ? "widowed" : "separated";
}

/* The first name, and the last four digits of the number: a copy can mask the rest, and Kate can be Katherine. */
export function marksOf({ firstName, ssn }: { firstName?: string; ssn?: string }): string[] {
  const name = (firstName ?? "").trim().toLowerCase().split(/[\s-]/)[0]!;
  const digits = (ssn ?? "").replace(/\D/g, "").slice(-4);
  return [name, ...(digits.length === 4 ? [digits] : [])];
}

type Person = Pick<PriorYearPersonInfo, "firstName" | "ssn">;

/* A digit or two can be misread. An ITIN starts with 9, and its holder can get a Social Security number. */
function numbersDiffer(one: Person, other: Person): boolean {
  const digitsOf = ({ ssn }: Person) => (ssn ?? "").replace(/\D/g, "");
  const [ours, theirs] = [digitsOf(one), digitsOf(other)];
  const areWhole = ours.length === 9 && theirs.length === 9;
  const areOneKind = ours.startsWith("9") === theirs.startsWith("9");
  return areWhole && areOneKind && [...ours].filter((digit, at) => digit !== theirs[at]).length > 2;
}

/* By the name or the number. With both numbers in full, a father and a son of one name are two people. */
export const isSamePerson = (one: Person, other: Person): boolean =>
  !numbersDiffer(one, other) && marksOf(one).some((mark) => marksOf(other).includes(mark));

/* Both last names are known and share no part: "Sample" can be "Sample-Okoro" after a marriage. */
function lastNamesDiffer(one: { lastName?: string }, other: { lastName?: string }): boolean {
  const partsOf = ({ lastName }: { lastName?: string }) =>
    (lastName ?? "")
      .toLowerCase()
      .split(/[\s-]+/)
      .filter(Boolean);
  const [ours, theirs] = [partsOf(one), partsOf(other)];
  return ours.length > 0 && theirs.length > 0 && !ours.some((part) => theirs.includes(part));
}

/*
 * Nobody on last year's return is on this one: the wrong file, unless the taxpayer
 * said that it is theirs. A joint return can list either spouse first. With no number
 * to compare, because the page masks it or the reader leaves it out, the last name
 * must be another one too: Bob can be Robert.
 */
export function isAnotherPersons(
  last: LastYearsFilers | undefined,
  now: ThisYearsFilers,
  fact: (key: string) => unknown,
): boolean {
  const answer = fact(makeYearOverYearAnswerKey(ANOTHER_PERSON_ITEM_ID)) as
    YearOverYearAnswerFactValue | undefined;
  const filers = [
    { firstName: now.taxpayerFirstName, lastName: now.taxpayerLastName, ssn: now.taxpayerSSN },
    { firstName: now.spouseFirstName, lastName: now.spouseLastName, ssn: now.spouseSSN },
  ].filter(({ firstName }) => firstName);
  const isOther = (person: PriorYearPersonInfo) => {
    const [name, number] = marksOf(person);
    const isKnown = number || filers.every((filer) => lastNamesDiffer(filer, person));
    return Boolean(name && isKnown) && !filers.some((filer) => isSamePerson(filer, person));
  };
  const couple = [last?.taxpayer, last?.spouse].filter((person) => person !== undefined);
  return (
    answer?.outcome !== "expected" &&
    filers.flatMap(marksOf).length >= 2 &&
    last?.taxpayer !== undefined &&
    couple.every(isOther)
  );
}

/*
 * The spouse of a joint 2024 return who is not on this year's joint return. Either of
 * the couple can come first on a return, so one of the two is found here and one is
 * not; with neither found, it is another couple's return.
 */
export function formerSpouse(
  last: LastYearsFilers | undefined,
  now: ThisYearsFilers,
): PriorYearPersonInfo | undefined {
  if (last?.filingStatus !== JOINT || now.filingStatus !== JOINT) return undefined;
  if (!now.taxpayerFirstName || !now.spouseFirstName) return undefined;
  const here = [
    ...marksOf({ firstName: now.taxpayerFirstName, ssn: now.taxpayerSSN }),
    ...marksOf({ firstName: now.spouseFirstName, ssn: now.spouseSSN }),
  ];
  const couple = [last.taxpayer, last.spouse].filter((person) => person?.firstName);
  const gone = couple.filter((person) => !marksOf(person!).some((mark) => here.includes(mark)));
  return couple.length === 2 && gone.length === 1 ? gone[0] : undefined;
}

export const filersOf = (last: LastYearsFilers | undefined, now: ThisYearsFilers): FilersChange =>
  formerSpouse(last, now) ? "remarried" : filersChange(last?.filingStatus, now.filingStatus);

/* Last year's return was joint, and one of the two is not on this one: each keeps what is their own. */
export const isSplit = (filers: FilersChange): boolean =>
  filers === "separated" || filers === "widowed" || filers === "remarried";

/* A surviving spouse files no separate return, so the applied payment and the 2024 tax stay whole. */
export const dividesPayments = (filers: FilersChange): boolean =>
  isSplit(filers) && filers !== "widowed";

/* This year's joint return has a spouse whose 2024 return is not on file. */
export const hasNewSpouse = (filers: FilersChange): boolean =>
  filers === "joined" || filers === "remarried";
