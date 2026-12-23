import { fieldLike } from "./idEvidence";
import type { Found } from "./idFields";
import type { KnownId, Span } from "./idKnown";
import { aboutBank, asksForPhone } from "./idQuestion";
import type { Reading } from "./idText";
import { KINDS } from "./kinds";
import { EXTENSION, phoneDigits, phoneLike, publicLine, tollFree } from "./phones";

/*
 * Phone numbers and email addresses. An address has a form nothing else has. A
 * phone number is told by the label it stands behind, by the field it is in, by
 * the question it answers, or by its written form ("(713) 555-0123").
 *
 * The numbers a tax document prints for everyone stay: a help line is what Cade
 * sends a person to. Those are the lines in phones.ts, and any other toll-free
 * number that stands in a sentence. "Phone: 800-555-0123" is a payer's own.
 */

/* Quotes and brackets around it and a sentence's period stay outside it. */
const EMAIL =
  /(?<![\p{L}\d._%+&-])[\p{L}\d._%+&-](?:[\p{L}\d._%+'&-]*[\p{L}\d._%+&-])?@[\p{L}\d-]+(?:\.[\p{L}\d-]+)*\.\p{L}[\p{L}\d-]+/gu;
/* As a scan may give it, with a space beside the sign or a dot. Only after its label. */
const LOOSE_EMAIL =
  /e-?mail(?:[ _]?address)?["']?[ \t]*[:=]?[ \t]*["']?([\p{L}\d][\p{L}\d._%+'-]*(?: ?@ ?)[\p{L}\d-]+(?: ?\. ?[\p{L}\d-]+)*? ?\. ?(?:com|net|org|edu|gov|us|io|co|example)(?![\p{L}\d]))/giu;

function emails({ src, from }: Reading): Found[] {
  const found: Found[] = [];
  if (!src.includes("@")) return found;
  const add = (start: number, value: string) => {
    const end = start + value.length;
    if (start < from || found.some((each) => start < each.end && end > each.start)) return;
    found.push({ kind: "EMAIL", start, end, explicit: true });
  };
  for (const email of src.matchAll(EMAIL)) add(email.index, email[0]);
  for (const { 0: whole, 1: value, index } of src.matchAll(LOOSE_EMAIL)) {
    add(index + whole.length - value.length, value);
  }
  return found;
}

/* What may stand between the groups of a number, in one column of a page. */
const GAP = "[-./ ]{0,3}";
const EDGE = String.raw`(?<![\d$€£]|\d[-/.,]|[A-Za-z]-)`;
/* Not the start of a longer number, of a decimal or of a percentage. */
const END = String.raw`(?!\d|[-/]\d|\.\d|%)`;
/* A country code; a U.S. number, its 1 and area code with or without brackets; one with no area code. */
const FORMS = [
  String.raw`\+(?!1\D)\d{1,3}(?:[-. ()]{0,2}\d){6,13}`,
  String.raw`(?:\+?1${GAP})?(?:\(\d{3}\)|\d{3})${GAP}\d{3}${GAP}\d{4}`,
  String.raw`\d{3}[-. ]\d{4}`,
];
const PHONE = new RegExp(`${EDGE}(?:${FORMS.join("|")})${EXTENSION}${END}`, "gi");

/* "(713) 555-0123", "713-555-0123", "713.555.0123", "+44 20 7946 0958": no amount and no account is written so. */
const WRITTEN_FORM =
  /^(?:\+|(?:1[-. ]{1,2})?(?:\(\d{3}\) {0,3}[2-9]\d{2}[-. ]?|[2-9]\d{2}[-.][2-9]\d{2}[-. ])\d{4})/;

const PHONE_WORD =
  "(?:tele|cell|home|work|mobile|daytime|i)?[ -]?phones?|telephones?|tel|cell(?:ular)?|mobile|fax|ph";
/* Labels that make the number something else, of the person's or of nobody's. The nearest one counts. */
const ID_WORD =
  "accounts?|acct|routing|aba|rtn|ssn|social security|ein|itin|tin|ids?|policy|claim|control|loan|member|certificate|licen[sc]e";
const REFERENCE_WORD =
  "orders?|ref|reference|invoice|confirmation|tracking|case|cusip|lot|check|serial|docket|transaction|txn|ticket|receipt|parcel|box";
const LABEL = new RegExp(
  `(?<![a-z])(?:(${PHONE_WORD})|(${ID_WORD})|(?:${REFERENCE_WORD}))(?![a-z])`,
  "gi",
);
/* A label in a field's name too: "homePhone", "phone_number". */
const CAMEL_LABEL = /(phone|fax|mobile)(?:[ _]?(?:number|num|no))?["']/gi;
/* Between a label and its own number. */
const TIGHT =
  /^(?:\s|[-:#=.()"'*_|\\]|(?:number|numbers|num|no|is|was|at|on|and|or|day|night|evening|time|home|work|office|direct|line|us|me|include area code|with area code)(?![a-z]))*$/i;
const CALLS = /(?<![a-z])(?:call|text|reach|contact|ring|dial)(?![a-z])[^\d\n]{0,30}$/i;
const NAMED_AFTER = new RegExp(
  `^ ?[,(-]? ?(?:(?:is|was) )?(?:(?:my|his|her|the|our|their) )?(?:\\w+ )?(?:${PHONE_WORD})(?![a-z])(?!\\s*(?:number|no\\.?)?\\s*[:#]?\\s*[(+]?\\d)`,
  "i",
);

/* The number's own label, a phone label some words away, a label of another kind, or none. */
type Said = "own" | "near" | "id" | "reference" | undefined;
/* A second number of the same label: "Phone 713-555-0123 or 555-0199". */
const NUMBERS = /[+(]?\d[-\d./() ]{5,}\d/g;

/* What the words before a number, on its line and in its sentence, call it. */
function calledBefore(src: string, from: number, start: number): Said {
  const line = src.slice(Math.max(from, start - 80), start);
  const words = line
    .slice(line.lastIndexOf("\n") + 1)
    .split(/[.?!]\s+(?=[A-Z])/)
    .at(-1)!;
  const camel = [...words.matchAll(CAMEL_LABEL)].at(-1);
  const label = [...words.matchAll(LABEL)].at(-1);
  const last = camel && (!label || camel.index + camel[0].length > label.index) ? camel : label;
  if (!last) return undefined;
  if (!last[1]) return last[2] ? "id" : "reference";
  const between = words.slice(last.index + last[0].length).replace(NUMBERS, "");
  return TIGHT.test(between) ? "own" : "near";
}

/*
 * What the reading's context says of a number in it: the field it came from, the
 * label of its box ("Payer's name, address and telephone no.", where it stands on
 * a line of its own), or the question it answers.
 */
function calledByContext(
  { src, from }: Reading,
  context: string,
): (at: { start: number; end: number }) => boolean {
  if (!context) return () => false;
  if (!fieldLike(context)) {
    const asked = asksForPhone(context);
    return () => asked;
  }
  if (!KINDS.PHONE.field.test(context)) return () => false;
  return ({ start, end }) => {
    const before = src.slice(Math.max(from, src.lastIndexOf("\n", start - 1) + 1), start);
    const after = src.slice(end).split("\n", 1)[0];
    return !/[\p{L}\d]/u.test(before + after);
  };
}

/* "What are your account number and your phone number?" "4455667788, 7135550123": either may be either. */
const bankOrPhone = (value: string, context: string) =>
  /^\d+$/.test(value) && !fieldLike(context) && aboutBank(context);

function phones(reading: Reading, context: string): Found[] {
  const { src, from } = reading;
  const inContext = calledByContext(reading, context);
  const found: Found[] = [];
  for (const { 0: value, index: start } of src.matchAll(PHONE)) {
    const end = start + value.length;
    const digits = phoneDigits(value);
    if (start < from || publicLine(digits)) continue;
    const called = calledBefore(src, from, start);
    const add = (explicit: boolean) => found.push({ kind: "PHONE", start, end, explicit });
    if (called === "own" || NAMED_AFTER.test(src.slice(end, end + 40))) add(true);
    else if (!called && inContext({ start, end })) {
      if (bankOrPhone(value, context)) {
        found.push({ kind: "ACCT", also: "PHONE", start, end, explicit: true });
      } else add(true);
    } else if (called === "reference" || digits.length < 9 || tollFree(digits)) continue;
    else if (called === "near") add(true);
    else if (WRITTEN_FORM.test(value)) add(false);
    else if (!called && CALLS.test(src.slice(Math.max(from, start - 40), start))) add(false);
  }
  /* A field called "phone" holds one, in whatever groups another country writes it. */
  const whole = src.slice(from).trim();
  if (found.length === 0 && fieldLike(context) && KINDS.PHONE.field.test(context)) {
    const start = src.indexOf(whole, from);
    if (phoneLike(whole) && !publicLine(phoneDigits(whole)))
      found.push({ kind: "PHONE", start, end: start + whole.length, explicit: true });
  }
  return found;
}

export function findContacts(reading: Reading, context: string): Found[] {
  const mail = emails(reading);
  if (!/\d{4}/.test(reading.src.slice(reading.from))) return mail;
  return [...mail, ...phones(reading, context)];
}

/*
 * A phone number on file, wherever it stands and however it is grouped: ten
 * digits are not an amount by chance. An address is found by its form each time.
 */
interface PhoneIndex {
  count: number;
  digits: Set<string>;
}
/* A vault's list only grows, so its index is kept and extended. */
const INDEXES = new WeakMap<ReadonlyArray<KnownId>, PhoneIndex>();
function digitsOf(known: ReadonlyArray<KnownId>): Set<string> {
  const index = INDEXES.get(known) ?? { count: 0, digits: new Set() };
  INDEXES.set(known, index);
  for (; index.count < known.length; index.count += 1) {
    const { kind, value } = known[index.count];
    if (kind === "PHONE") index.digits.add(phoneDigits(value));
  }
  return index.digits;
}

const BETWEEN = /^[-./()\s]{1,4}$/;
/* Seven digits run together may be an amount: without an area code, a separator has to part them. */
const PARTED = /^(?:1[-./(\s]{0,4})?\d{3}[-. ]\d{4,5}$/;
const EXTENSION_AT = new RegExp(EXTENSION, "iy");

/* The longest number on file that starts with a run of digits. */
function phoneAt({ src, runs }: Reading, first: number, digits: Set<string>): Span | undefined {
  const { start } = runs[first];
  let number = "";
  let end = 0;
  for (let last = first; last < runs.length && number.length < 16; last += 1) {
    const run = runs[last];
    if (run.token || (last > first && !BETWEEN.test(src.slice(runs[last - 1].end, run.start))))
      break;
    number += src.slice(run.start, run.end);
    if (number.length < 9 && !PARTED.test(src.slice(start, run.end))) continue;
    if (digits.has(number) || (number[0] === "1" && digits.has(number.slice(1)))) end = run.end;
  }
  if (!end) return undefined;
  EXTENSION_AT.lastIndex = end;
  end += EXTENSION_AT.exec(src)?.[0].length ?? 0;
  return { start: /[+(]/.test(src[start - 1] ?? "") ? start - 1 : start, end, kind: "PHONE" };
}

export function knownContacts(reading: Reading, known: ReadonlyArray<KnownId>): Span[] {
  const digits = digitsOf(known);
  if (digits.size === 0) return [];
  const found: Span[] = [];
  reading.runs.forEach(({ start }, first) => {
    if (start < Math.max(reading.from, found.at(-1)?.end ?? 0)) return;
    const phone = phoneAt(reading, first, digits);
    if (phone) found.push(phone);
  });
  return found;
}
