import type { PlaceholderKind } from "@openreturn/engine";
import { dateForField, dayKeys, yearIn } from "./dates";
import { ID_LABELS } from "./idLabels";
import { abaChecksumValid, compact, plainNumber, spelling } from "./idText";
import { orgKey } from "./knownOrgs";
import { emailForField, phoneDigits, phoneForField, phoneLike } from "./phones";
import { cityKey, streetKey, streetName } from "./placeWords";
import { fold, slugOf } from "./words";

/*
 * What a kind of value is, one row each: how a refusal names it, which fields
 * hold one, what form it has, and when two spellings are the same value. The
 * rules that find a value stand elsewhere (find.ts lists them); this table is
 * what everything else asks about a kind.
 * A new kind is a word in the engine's PLACEHOLDER_KINDS and a row here.
 */

export type Kind = PlaceholderKind;

/*
 * What the kinds of a family have in common, which is how a known one is found
 * again (find.ts, SWEEPERS) and what its field takes back (idResolve.ts):
 *
 * - a number, and a contact (a phone, an email, a date): the one value of its
 *   field, which takes no other kind;
 * - a word (of a name, a street, a city): its field may hold several, with other
 *   text between them, and anywhere else it may be an ordinary word.
 */
export type Family = "number" | "contact" | "word";

export interface KindRow {
  family: Family;
  /* As a refusal calls it: "was given as an SSN". */
  name: string;
  /* The names of the fields that hold one, as label text: "employee ssn" (idFields.ts, labelFromKey). */
  field: RegExp;
  /* Whether a value could be one by its form alone, when nobody said what it is. */
  fits(value: string): boolean;
  /*
   * What a value is, however it is written. Two that have a key in common are one:
   * they share a number and differ by a letter, [SSN-1] and [SSN-1b]. Each still
   * restores as it was written, and the model sees that both forms name the same
   * person. `held` is whether the value is on file, or a new one is looked up: a
   * new one may be less than what it stands for ("Stuart Street" for the house there).
   */
  keys(value: string, held: boolean): Array<string | undefined>;
  /*
   * What a field of this kind gets, when it takes one form only and a document may
   * use another. A value that cannot be given in that form is refused: it throws,
   * in words that tell the model what to ask and hold nothing of the value.
   * `held` is every value of the kind on file, for a form that only its neighbors explain.
   */
  inField?(value: string, held: readonly string[]): string;
  /* What a token shows of its value, because the model needs it: the year of a birth date. */
  shown?(value: string): string;
}

/* Nine digits, with or without separators between them. */
const NINE = /^\d(?:(?:\s*[-./_]\s*|\s+)?\d){8}$/;
const nineDigits = (value: string) => NINE.test(plainNumber(value));

/*
 * An SSN of which a form prints only the last four digits ("XXX-XX-3826"). It
 * names the same person as the full number, but it is no number to file with.
 */
export const isMasked = (value: string) =>
  /^[*x]{3}[- ]?[*x]{2}[- ]?\d{4}$/i.test(plainNumber(value));

/* The same, or what a page calls "SSN ending in 3826". */
export const isLastFour = (value: string) => isMasked(value) || /^\d{4}$/.test(value);

/*
 * A number cut to its last four digits is the full one that ends in them, and two full
 * ones are not each other for that. So a held number offers its ending to a cut one, and
 * a cut one offers it to all.
 */
function taxIdKeys(value: string, held: boolean): string[] {
  const four = plainNumber(value).slice(-4);
  const [ending, cut] = [`ends ${four}`, `cut ${four}`];
  if (isLastFour(value)) return held ? [ending, cut] : [ending];
  return [compact(value), held ? ending : cut];
}
const digitKeys = (value: string) => [compact(value)];

const field = (words: string) => new RegExp(`(?:^| )(?:${words})$`);
const taxId = (name: string, words: string): KindRow => ({
  family: "number",
  name,
  field: field(words),
  fits: nineDigits,
  keys: taxIdKeys,
});

/*
 * A field that holds a person's name, or a word of one. A field that is only
 * called "name" says nothing: tool output is full of the names of forms and rules.
 */
const NAME_FIELDS =
  "(?:first|last|middle|full|legal|maiden|given|family) ?names?|name (?:first|last|middle)|" +
  "(?:taxpayer|spouse|employee|dependent|child|student|recipient|borrower|insured|beneficiary|" +
  "partner|shareholder|owner|holder|designee|preparer|donor|participant|patient|person|claimant|" +
  "individual|decedent|executor|guardian|prior|annuitant|transferee|representative)s? names?|" +
  "name at birth|names on return";

/* A field that holds the name of an employer, a payer or a school, also one that is only called so. */
const ORG_FIELD =
  /(?:^| )(?:employer|payer|payor|lender|filer|issuer|insurer|vendor|provider|institution|school|college|partnership|corporation|entity|business|firm|company|trust|estate|plan|broker|donee|charity|organization|custodian|servicer|landlord|bank|seller) name$|^(?:employer|payer|payor|lender|institution|doing business as|dba)$/;

/* A line break or a gap inside a value is the document's, and no part of it. */
const onOneLine = (value: string) => value.replace(/\s+/g, " ");

/*
 * An account field must say "number" (accountNumber, acct): a field named just
 * "account" or "timberAccount" holds a name or an amount as often as a number,
 * and is read as ordinary text.
 */
export const KINDS: Record<Kind, KindRow> = {
  SSN: taxId("an SSN", "(?:ssn|social security)(?: number)?"),
  ITIN: taxId("an ITIN", "itin"),
  ATIN: taxId("an ATIN", "atin"),
  EIN: taxId("an EIN", "ein|fein|employer id"),
  /* Before the TIN: "state ID number" is no taxpayer ID number. */
  ID: {
    family: "number",
    name: "an identifier such as a control or policy number",
    field: field(
      `(?:${ID_LABELS.numbered.join("|")}) (?:number|no|num|id)|${ID_LABELS.alone.join("|")}`,
    ),
    fits: () => true,
    keys: digitKeys,
  },
  TIN: taxId(
    "a taxpayer ID number",
    "tin|ptin|tax id|id number|identifying number|identification (?:number|no)",
  ),
  RTN: {
    family: "number",
    name: "a routing number",
    field: field("(?:rtn|aba|routing)(?: number| no| num)?"),
    fits: (value) => nineDigits(value) && abaChecksumValid(plainNumber(value).replace(/\D/g, "")),
    keys: digitKeys,
    /* The return needs exactly nine digits. */
    inField: (value) => value.replace(/\D/g, ""),
  },
  ACCT: {
    family: "number",
    name: "an account number",
    field: field("(?:account|acct)(?: or [a-z]+)?(?: numbers?| nos?| num)|acct"),
    /* 4 to 22 characters with a digit. */
    fits: (value) => {
      const plain = plainNumber(value);
      return plain.length >= 4 && plain.length <= 22 && /\d/.test(plain);
    },
    keys: digitKeys,
    /* A form may print its groups in cells, far apart. */
    inField: onOneLine,
  },
  PHONE: {
    family: "contact",
    name: "a phone number",
    field: field(
      "(?:(?:tele|cell)?phone|mobile|cell phone|fax|tel)(?: number| no| num)?|(?:cell|contact|daytime) number",
    ),
    fits: phoneLike,
    keys: (value) => [phoneDigits(value)],
    inField: phoneForField,
  },
  EMAIL: {
    family: "contact",
    name: "an email address",
    field: field("e ?mail(?: address)?"),
    fits: (value) => /^\S+ ?@ ?\S+$/.test(value),
    keys: (value) => [spelling(value)],
    inField: emailForField,
  },
  DOB: {
    family: "contact",
    name: "a date of birth",
    field: field("dobs?|dates? of birth|birth ?dates?|birthdays?"),
    fits: (value) => !!yearIn(value),
    keys: dayKeys,
    inField: dateForField,
    shown: yearIn,
  },
  /*
   * A street, a P.O. box or a unit. A field called "line1" that takes text is a line
   * of an address; a form's own line 1 is an amount, and never text.
   */
  ADDR: {
    family: "word",
    name: "a street address",
    field:
      /(?:^| )(?:(?<!(?:^| )(?:e?mail|web|ip) )address(?: line ?[12])?|line[12]|street|apt|city state(?: and)? zip(?: code)?)$/,
    fits: (value) => /\p{L}/u.test(value),
    /* "Stuart Street" names the house on file. The other way round it could be any house there. */
    keys: (value, held) => [streetKey(value), held ? streetName(value) : undefined],
    inField: onOneLine,
  },
  CITY: {
    family: "word",
    name: "a city",
    field: field("city"),
    fits: (value) => /^\P{N}+$/u.test(value),
    keys: (value) => [cityKey(value)],
    inField: onOneLine,
  },
  /* A number, and never swept as one: five digits alone are an amount (knownPlaces.ts). */
  ZIP: {
    family: "number",
    name: "a ZIP code",
    field: /(?:^|(?<!state|state and) )(?:zip(?: code)?|postal code)$/,
    fits: (value) => /^\d{5}(?:-?\d{4})?$/.test(value) || /^(?=.*\d)[a-z\d -]{3,10}$/i.test(value),
    /* With four digits more it is the same place. */
    keys: (value) => [/^\d{5}/.exec(value)?.[0] ?? spelling(value)],
  },
  NAME: {
    family: "word",
    name: "a person's name",
    field: field(NAME_FIELDS),
    fits: (value) => /\p{L}{2}/u.test(value),
    /* In another case, without its accents, or as a slug. */
    keys: (value) => [fold(value), slugOf(value)],
    inField: onOneLine,
  },
  ORG: {
    family: "word",
    name: "the name of a company",
    field: ORG_FIELD,
    fits: (value) => /\p{L}{2}/u.test(value),
    keys: (value) => [orgKey(value)],
    inField: onOneLine,
  },
};

/* The ID a field holds, by its name as label text. */
export const fieldKind = (label: string): Kind | undefined =>
  (Object.keys(KINDS) as Kind[]).find((kind) => KINDS[kind].field.test(label));

/*
 * Kinds one value can have at the same time. A TIN names a person or a business;
 * a person's is an SSN, an ITIN or an ATIN. A payer can be a person, and a family or
 * a company may be called as its town or its street.
 */
const ALIKE: Kind[][] = [
  ["TIN", "SSN", "ITIN", "ATIN"],
  ["TIN", "EIN"],
  ["NAME", "ORG", "CITY", "ADDR"],
];
export const alike = (left: Kind, right: Kind) =>
  left === right || ALIKE.some((group) => group.includes(left) && group.includes(right));
