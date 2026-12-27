import { identifierLike, NINE_SHAPED } from "./idAccounts";
import { type Found, isClaimNumber, labelFromPrint } from "./idFields";
import { NOT_IDENTIFIERS } from "./idLabels";
import { valueAt } from "./idText";
import { fieldKind, isMasked, type Kind } from "./kinds";
import { STATE_CODES } from "./placeWords";

/*
 * Identifiers that a page names. In a chat only a few labels count, because
 * people write amounts beside the same words. A form is stricter: what it prints
 * under "… number", "… no." or "… ID" is an identifier, whatever word comes
 * first ("Requester's vendor number", "Share register no.", "AE ID"). So here
 * the last word of the label decides, and a list says which numbers are public
 * or identify nothing ("OMB No.", "Phone no.", "Business code number").
 */

const NOUN = /(?:^| )(?:numbers?|nos?|num|ids?|identifier|pin|vin)$/;
const OTHER = new RegExp(`(?:^| )(?:${NOT_IDENTIFIERS.join("|")})(?= |$)|^numbers? of `);

/* The kind of the number under a label (labelFromPrint), where it is an account or another identifier. */
export function namedKind(label: string): Kind | undefined {
  const kind = fieldKind(label);
  if (kind) return kind === "ACCT" || kind === "ID" ? kind : undefined;
  return NOUN.test(label) && !OTHER.test(label) ? "ID" : undefined;
}

/* Words that each hold a digit; before them may stand a code in capitals. */
const WORD = "(?=\\S*\\d)[A-Za-z0-9]+(?:[-./_][A-Za-z0-9]+)*";
const CODE = new RegExp(`^(?:[A-Z]{1,6} )?${WORD}(?: ${WORD})*$`);
const FORM = /^(?:form|schedule|sch|box|line|part|page) /i;
/* An amount with cents, or a date. */
const NO_CODE =
  /^(?:\d+\.\d{2}|\d{1,2}[-/.]\d{1,2}[-/.](?:\d{2}|\d{4})|\d{4}[-/.]\d{1,2}[-/.]\d{1,2})$/;
const PIN = /(?:^| )pin$|personal identification/;
/* Ten digits in a phone's grouping, which some states give their employers. */
const PHONE_SHAPED = /^\d{3}-\d{3}-\d{4}$/;
const NO_PHONE = /(?:^| )(?:ids?|state .*)$/;

function isCode(value: string, label: string): boolean {
  if (!CODE.test(value) || NO_CODE.test(value) || FORM.test(value)) return false;
  if (isMasked(value) || isClaimNumber(value)) return false;
  /* A taxpayer's number, unless the label names another: "RECIPIENT'S ID no." may stand over an SSN. */
  if (NINE_SHAPED.test(value) && !fieldKind(label)) return false;
  if (PIN.test(label)) return /^\d{4,10}$/.test(value);
  if (PHONE_SHAPED.test(value)) return NO_PHONE.test(label);
  return identifierLike(value);
}

/* "NC NC-984-29173", "TX / 27-184-6193": the state in front stays in the clear, and so does a "#". */
const IN_FRONT = new RegExp(`^(?:(?:${STATE_CODES.join("|")})(?: ?/ ?| )|#)(?=\\S)`);

/* The identifiers in a box with this label. A column has one on each of its lines. */
export function boxedIds(text: string, label: string): Found[] {
  const kind = namedKind(label);
  if (!kind) return [];
  const found: Found[] = [];
  let at = 0;
  for (const line of text.split("\n")) {
    const start = at + (IN_FRONT.exec(line)?.[0].length ?? 0);
    const end = at + line.length;
    if (isCode(text.slice(start, end), label)) found.push({ kind, start, end, explicit: true });
    at = end + 1;
  }
  return found;
}

/*
 * The same within a line: "remitted under CA ID 800-457-1063", "Tracking no. AB-20417".
 * Up to four words before the noun belong to its label.
 */
const NAMED =
  /(?<![\w-])((?:[a-z][a-z.'\u2019/-]* ){0,4}?(?:number|no\.|num\.|#|(?-i:ID|PIN|VIN)))(?: ?\([^)\n]{0,30}\))?(?: is)? ?[:#]? {0,2}(?=[a-z]*[-\d])/gi;
/* A code of letters and digits right after the thing it stands for: "settlement claim HC-CLM-2024-007361". */
const CODED =
  /(?<![\w-])(?:claim|policy|loan|permit|licen[sc]e|certificate|contract|case|escrow|file|docket) (?=[a-z]+-|\d+-[a-z])/gi;

/* "SSN ending in 6152", "last four digits of your social security number: 6152". */
const PERSON =
  "(?:ssn|i?tin|social security (?:number|no\\.?)|taxpayer (?:id|identification) number)";
const LAST_FOUR = new RegExp(
  `(?<!\\w)(?:${PERSON}\\W{0,3}(?:ending|ends|last (?:four|4)(?: digits)?)|last (?:four|4)(?: digits)? of (?:\\w+ ){0,2}${PERSON})` +
    `(?: (?:in|with|are|is))?\\W{1,3}(\\d{4})(?![\\w-]|[.,]\\d)`,
  "gi",
);

/* An IBAN, in groups of four or not. A security's ISIN is shorter. */
const IBAN = /(?<!\w)[A-Z]{2}\d{2}(?: ?[A-Z\d]{4}){3,7}(?: ?[A-Z\d]{1,3})?(?!\w)/g;

/*
 * An account number with each group in a cell of its own: nothing but three groups
 * of one length on the line, beside the label or alone under it.
 */
const ACCOUNT_CELLS =
  /(?:account|acct)\.? (?:number|no\.?|#)(?: ?\([^)\n]{0,30}\))?:?(?: {2,}|[^\S\n]*\n\s*)(\d{3,6}(?: {2,}\d{3,6}){2,})(?=[^\S\n]*(?:\n|$))/gi;

/* Form 1040 has the dependents side by side, and one label for the row: "(3) SSN   666473826   666121234". */
const SSN_ROW =
  /^[^\S\n]*(?:\S[^\n]*? {2,})?(?:\(\d\) )?(?:SSN|[Ss]ocial [Ss]ecurity (?:[Nn]o\.?|[Nn]umbers?))((?: {2,}\d{3}([- ]?)\d{2}\2\d{4})+)(?= {2}|$)/gm;

/* The identifiers that a page's text names, or that have a form of their own. */
export function namedIds(text: string): Found[] {
  const found: Found[] = [];
  const add = (kind: Kind, start: number, end: number) =>
    found.push({ kind, start, end, explicit: true });
  for (const { 0: words, index } of text.matchAll(LAST_FOUR)) {
    add("SSN", index + words.length - 4, index + words.length);
  }
  for (const { 0: line, 1: cells, index } of text.matchAll(SSN_ROW)) {
    const from = index + line.length - cells.length;
    for (const cell of cells.matchAll(/\d(?:[- ]?\d){8}/g)) {
      add("SSN", from + cell.index, from + cell.index + cell[0].length);
    }
  }
  for (const { 0: iban, index } of text.matchAll(IBAN)) {
    if (/\d{4}.*\d{4}/.test(iban)) add("ACCT", index, index + iban.length);
  }
  for (const { 0: line, 1: cells, index } of text.matchAll(ACCOUNT_CELLS)) {
    const end = index + line.length;
    const [first, ...rest] = cells.split(/ +/);
    if (rest.every((group) => group.length === first.length)) add("ACCT", end - cells.length, end);
  }
  for (const match of text.matchAll(NAMED)) {
    const label = labelFromPrint(match[1]);
    const kind = namedKind(label);
    const value = kind && valueAt(text, match.index + match[0].length);
    if (value && isCode(value.raw, label)) add(kind, value.start, value.end);
  }
  for (const match of text.matchAll(CODED)) {
    const value = valueAt(text, match.index + match[0].length);
    if (value && isCode(value.raw, "")) add("ID", value.start, value.end);
  }
  return found;
}
