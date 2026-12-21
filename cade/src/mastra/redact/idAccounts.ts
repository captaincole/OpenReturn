import { bankNamedAfter, fieldLike, type Hit, valueAfter } from "./idEvidence";
import { accountQuestion } from "./idQuestion";
import {
  type Reading,
  TOKEN_CHAR,
  TOKEN_NAME,
  type Value,
  valueAt,
  writtenAsAmount,
} from "./idText";

/*
 * Bank account numbers and labeled identifiers (control number, policy number,
 * NMLS…). Neither has a shape of its own, so the label decides: the value right
 * after it, if it is plausible as a number and not an amount, a date or a form.
 *
 * Plausibility follows an earlier redaction tool: at most 22 characters;
 * after a bare "account", "checking" or "savings" six digits or more, because
 * people write amounts there ("IRA account 7000", "savings 25000"); four with
 * a number word or a routing number beside it ("account #00456"); never one to
 * three digits.
 */

const MAX_LENGTH = 22;
/* This many digits are not an amount by chance. redact/outboundCheck.ts looks for accounts of the same length. */
export const SURE_ACCOUNT_DIGITS = 8;

/* Shapes a value near "account" is not: a phone, a date, a ZIP+4, a year, a form, a plan, a token. */
const NOT_A_NUMBER = [
  /^\d{3}[- ]\d{3}[- ]\d{4}$/,
  /^\d{1,2}-\d{1,2}-(?:\d{2}|\d{4})$/,
  /^\d{4}-\d{1,2}-\d{1,2}$/,
  /^\d{5}-\d{4}$/,
  /^(?:19|20)\d{2}$/,
  /^\d{3,4}-?[a-z]{1,5}$/i,
  /^[a-z]{1,2}-?\d{1,2}[a-z]?$/i,
  /^(?:form|schedule|sch|statement|attachment)-/i,
  TOKEN_NAME,
];

const digitCount = (raw: string) => raw.replace(/\D/g, "").length;
const stripped = (raw: string) => raw.replace(/[- ]/g, "");

/*
 * Nine digits alone or in the SSN or EIN grouping, also with the SSA's claim
 * suffix: the nine-digit rules decide those, with the label as evidence.
 */
const NINE_SHAPED =
  /^(?:\d{9}|\d{3}[- ]\d{2}[- ]\d{4}|\d{2}-\d{7}|\d{3}-\d{2}-\d{4}-?(?:[A-Z]{1,2}|[A-Z]\d))$/;

function numberLike(raw: string): boolean {
  return stripped(raw).length <= MAX_LENGTH && !NOT_A_NUMBER.some((pattern) => pattern.test(raw));
}

/* `numbered`: a number word, "#" or a routing number stands beside the value. */
function accountLike(raw: string, numbered: boolean): boolean {
  if (!numberLike(raw)) return false;
  const digits = digitCount(raw);
  return /[a-z]/i.test(raw) ? digits >= 3 : digits >= (numbered ? 4 : 6);
}

/* A labeled identifier: 6 to 22 characters with at least four digits. */
export const identifierLike = (raw: string) =>
  numberLike(raw) && stripped(raw).length >= 6 && digitCount(raw) >= 4;

export interface Labeled extends Value {
  kind: "ACCT" | "ID";
}

/*
 * A form's text reads row by row: a row of box labels, then the rows of their
 * values. A label that leads its line ("d Control number 12a Code …") owns the
 * first value of the next line. One that ends its line may have its value
 * further along the rows below ("Employer's state ID no." above an address and
 * "CO CO-EMP-748392-15"): there only a word with letters and digits counts,
 * since a bare number in those rows is as likely another box's amount.
 */
const LEADS_LINE = /\n[^\S\n]*(?:[a-z0-9]{1,3}[^\S\n]+)?$/i;
/* A word with a dash, or a token. */
const ROW_VALUE = new RegExp(`[a-z0-9]+(?:-[a-z0-9]+)+|${TOKEN_CHAR}+`, "gi");
const ENDS_LINE = /^(?:[^\S\n]|:)*\n/;
/* Text extracted from a form pads its columns with spaces. */
const REACH = 200;
function below(src: string, hit: Hit): number[] {
  /* Only what stands close: a long paste on one line must not be searched again for each label. */
  const near = src.slice(Math.max(0, hit.start - REACH), hit.start);
  const leads = LEADS_LINE.test(hit.start <= REACH ? `\n${near}` : near);
  const ends = ENDS_LINE.test(src.slice(hit.end, hit.end + REACH));
  const lineEnd = leads || ends ? src.indexOf("\n", hit.end) : -1;
  if (lineEnd < 0) return [];
  const rows = /^(?:[^\n]*\n){0,2}[^\n]*/.exec(src.slice(lineEnd + 1, lineEnd + 400))?.[0] ?? "";
  const places: number[] = [];
  if (leads) {
    places.push(lineEnd + 1 + (/^\s*/.exec(rows)?.[0].length ?? 0));
  }
  if (ends) {
    for (const word of rows.matchAll(ROW_VALUE)) {
      if (!/^[\d-]+$/.test(word[0])) places.push(lineEnd + 1 + word.index);
    }
  }
  return places;
}

/*
 * The value of each account or ID label. A nine-digit value is left to the
 * nine-digit rules, which get the label as evidence.
 */
export function labeledValues({ src }: Reading, hits: Hit[]): Labeled[] {
  const found: Labeled[] = [];
  for (const hit of hits) {
    if (hit.cls !== "acct" && hit.cls !== "id") continue;
    const isId = hit.cls === "id";
    for (const at of hit.numbered || isId ? [hit.valueAt, ...below(src, hit)] : [hit.valueAt]) {
      /* A token there is this label's number: the next one is not. */
      if (src[at] === TOKEN_CHAR) break;
      const value = at < 0 ? undefined : valueAt(src, at);
      if (!value) continue;
      if (NINE_SHAPED.test(value.raw)) break;
      if (!(isId ? identifierLike(value.raw) : accountLike(value.raw, hit.numbered))) continue;
      found.push({ ...value, kind: isId ? "ID" : "ACCT" });
      break;
    }
  }
  return found;
}

/*
 * The account number beside a routing number: right after it on the line
 * ("011000015 / 4455667788", "… and B87654321"), or introduced in a few words
 * ("routing is 011000015, the other is 4455667788"), then six digits or more.
 */
const BESIDE = /[^\S\n]*[,;/&|\u2446-\u2449:-]*[^\S\n]*(?:and[^\S\n]+)?/iy;
export function accountAfterRouting(src: string, end: number): Value | undefined {
  BESIDE.lastIndex = end;
  const gap = BESIDE.exec(src)?.[0] ?? "";
  const beside = gap ? valueAt(src, end + gap.length) : undefined;
  if (beside) return accountLike(beside.raw, true) ? beside : undefined;
  const { at } = valueAfter(src, end);
  const introduced = at < 0 ? undefined : valueAt(src, at);
  return introduced && accountLike(introduced.raw, false) ? introduced : undefined;
}

/*
 * A number named by the phrase after it: "4455667788 is my checking account",
 * "CHK-0045-9981 (account number)". Six digits or more, or an identifier with
 * letters; never "85000 is my checking balance" (the phrase rules see to that).
 */
export function accountsNamedAfter({ src, from, runs }: Reading): Value[] {
  const found: Value[] = [];
  for (const { end } of runs) {
    if (/[a-z0-9-]/i.test(src[end] ?? "") || bankNamedAfter(src, end) !== "account") continue;
    let start = end;
    while (start > from && end - start <= MAX_LENGTH + 8 && /[a-z0-9-]/i.test(src[start - 1])) {
      start -= 1;
    }
    const value = valueAt(src, start);
    if (value?.end !== end || writtenAsAmount(src, start, end)) continue;
    const { raw } = value;
    if (/[a-z]/i.test(raw) ? identifierLike(raw) : numberLike(raw) && digitCount(raw) >= 6) {
      found.push(value);
    }
  }
  return found;
}

/* The whole reply is the number ("87654321", "It's B-0721"): four digits are enough. */
const BARE_REPLY =
  /^(\s*(?:(?:it['’]?s|ok(?:ay)?|sure|yes|yep|yeah)[,:.]?\s+)?#?)([a-z0-9]+(?:-[a-z0-9]+)*|\d{2,6}(?: \d{2,6}){1,4})[.!]?\s*$/i;
/* In a longer reply, where the number that answers stands: first on a line, or after "is", "it's" or punctuation. */
const ANSWERS = /(?:^|[.!?,;:]|(?<![a-z])(?:is|it['’]?s))[^\S\n]*#?/gim;

/*
 * The account numbers a reply gives, as spans of `src` (the reply starts at
 * `from`). To a question that asks for one ("What's your account number?") a
 * bare "00456" is one. To a question that only mentions an account ("Is account
 * number [ACCT-1] correct?") an amount is as likely, so only a number too long
 * to be one counts. "What were the dividends from your Schwab account?" asks
 * for an amount, so "1250" stays.
 */
export function repliedAccounts({ src, from }: Reading, context: string): Value[] {
  /* A field's name is no question: idFields.ts reads the value of an account field. */
  const question = fieldLike(context) ? undefined : accountQuestion(context);
  if (!question) return [];
  const longEnough = (raw: string) => question === "asks" || digitCount(raw) >= SURE_ACCOUNT_DIGITS;
  const reply = src.slice(from);
  const bare = BARE_REPLY.exec(reply);
  if (bare) {
    const [, lead, raw] = bare;
    const start = from + lead.length;
    const given = numberLike(raw) && digitCount(raw) >= 4 && longEnough(raw);
    return given ? [{ start, end: start + raw.length, raw }] : [];
  }
  const found: Value[] = [];
  for (const lead of reply.matchAll(ANSWERS)) {
    const value = valueAt(src, from + lead.index + lead[0].length);
    if (value && accountLike(value.raw, false) && longEnough(value.raw)) found.push(value);
  }
  return found;
}
