import {
  bankNamedAfter,
  fieldLike,
  type Hit,
  negativeBefore,
  otherFieldBefore,
  valueAfter,
} from "./idEvidence";
import { MONEY_WORDS } from "./idLabels";
import { aboutBank, asksForAccount, asksForIdentifier } from "./idQuestion";
import {
  dateLike,
  type Reading,
  type Run,
  TOKEN_CHAR,
  TOKEN_NAME,
  type Value,
  valueAt,
  writtenAsAmount,
} from "./idText";

/*
 * Bank account numbers and labeled identifiers (control number, policy number,
 * NMLS…). Neither has a shape of its own, so its length and its label decide.
 *
 * Eight digits in a row are not an amount by chance: near any bank word, or in
 * the reply to a message about a bank account, they are an account number,
 * whatever the sentence is like (sureAccounts).
 *
 * A shorter one could be an amount, so the rules for it are narrow: right after
 * its label, named by the phrase after it, or in answer to a question that asks
 * for it. After a bare "account", "checking" or "savings" it has six digits or
 * more and is no round thousand, because people write amounts there ("IRA
 * account 7000", "savings 250000"); with a number word or a routing number
 * beside it, four ("account #00456"); never one to three. At most 22
 * characters. These lengths are those of an earlier redaction tool.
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
  if (/[a-z]/i.test(raw)) return digits >= 3;
  /* An amount has no zero in front. */
  if (numbered || raw.startsWith("0")) return digits >= 4;
  return digits >= 6 && !(digits < SURE_ACCOUNT_DIGITS && raw.endsWith("000"));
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

/* A label or a plain word joined to a number is no part of it: "Acct-4455667788", "44556677-checking", "Chase-…". */
const PLAIN_WORD = /^(?:[a-z]{5,}|acct|bank|no|num|aba|rtn)$/i;
const GLUED_LABEL = /^(?:accounts?|acct|checking|savings|number|no)(?=\d)/i;
function withoutWords(value: Value): Value {
  let { start, end } = value;
  const parts = value.raw.split("-");
  const plain = (part: string) =>
    /^[a-z]+$/i.test(part) && (PLAIN_WORD.test(part) || /[a-z][A-Z]/.test(part));
  while (parts.length > 1 && plain(parts[0])) start += parts.shift()!.length + 1;
  while (parts.length > 1 && plain(parts.at(-1)!)) end -= parts.pop()!.length + 1;
  const glued = GLUED_LABEL.exec(parts[0])?.[0].length ?? 0;
  return { start: start + glued, end, raw: parts.join("-").slice(glued) };
}

/* The whole word that ends with this run of digits: "CHK-0045-9981". */
function wordEndingWith(src: string, from: number, { start, end }: Run): Value | undefined {
  let first = start;
  while (first > from && end - first <= MAX_LENGTH + 8 && /[a-z0-9-]/i.test(src[first - 1])) {
    first -= 1;
  }
  const value = valueAt(src, first);
  return value && withoutWords(value);
}

/*
 * A number named by the phrase after it: "4455667788 is my checking account",
 * "CHK-0045-9981 (account number)". Six digits or more, or an identifier with
 * letters; never "85000 is my checking balance" (the phrase rules see to that).
 */
export function accountsNamedAfter({ src, from, runs }: Reading): Value[] {
  const found: Value[] = [];
  for (const run of runs) {
    const { end } = run;
    if (/[a-z0-9-]/i.test(src[end] ?? "") || bankNamedAfter(src, end) !== "account") continue;
    const value = wordEndingWith(src, from, run);
    if (value?.end !== end || writtenAsAmount(src, value.start, end)) continue;
    const { raw } = value;
    if (/[a-z]/i.test(raw) ? identifierLike(raw) : numberLike(raw) && digitCount(raw) >= 6) {
      found.push(value);
    }
  }
  return found;
}

/* Right before a number that could be an amount, one of these says it is: "box 1 wages 250000", "line 9981". */
const AMOUNT_BEFORE = new RegExp(
  `\\b(?:${MONEY_WORDS.join("|")}|made|got|spent|withholding|withheld|form|line|box(?: \\d+[a-z]?)?)\\)?[^\\S\\n]*(?:is|of|was|were|:|=)?[^\\S\\n]*$`,
  "i",
);
const AMOUNT_AFTER = /^\s*(?:in|on)\s+(?:box|line|wages)\b/i;
export const amountByWords = (before: string, after = "") =>
  AMOUNT_BEFORE.test(before) || AMOUNT_AFTER.test(after);

/* "1234 5678 9012" is one number in groups, "85000 9000" two amounts. */
function oneNumber(raw: string): boolean {
  const lengths = raw.split(" ").map((group) => group.length);
  const [first] = lengths;
  return lengths.slice(0, lengths.length > 2 ? -1 : undefined).every((each) => each === first);
}

/* How far from a number a bank word counts, on either side. */
const NEAR = 120;
/* Three groups or more, as an account number is printed on a check: "0012 3456 7890", "1234-5678-9012". */
const GROUPED = /(?<![\w-])(?:\d{3,6}(?: \d{3,6}){2,4}|\d{3,6}(?:-\d{3,6}){2,4})(?!\w|-\w)/g;
/* A bank word and no number, amount or line between it and here: "Checking: BofA ". */
const BANK_LEADS = /\b(?:checking|savings|accounts?|accts?)\b[^\d\n$]{0,30}$/i;

/*
 * The numbers that are long enough to be sure, with a bank word near. Nine
 * digits are left to the nine-digit rules, which cover them anyway. In groups
 * they could also be a row of amounts, so there the message has to ask for the
 * number, a bank word leads to it, or its zero in front says it is no amount.
 */
export function sureAccounts({ src, from, runs }: Reading, context: string): Value[] {
  /* A field's name is no message: idFields.ts reads the value of an account field. */
  const replied = !fieldLike(context) && aboutBank(context);
  if (!replied && !aboutBank(src)) return [];
  const found: Value[] = [];
  const add = (value: Value) => {
    const { start, end } = value;
    const before = src.slice(Math.max(from, start - 48), start);
    if (writtenAsAmount(src, start, end) || amountByWords(before)) return;
    if (otherFieldBefore(before) || negativeBefore(src, start)) return;
    if (!replied && !aboutBank(src.slice(Math.max(from, start - NEAR), end + NEAR))) return;
    found.push(value);
  };
  for (const run of runs) {
    const { start, end } = run;
    const length = end - start;
    if (run.token || start < from || length < SURE_ACCOUNT_DIGITS || length === 9) continue;
    const raw = src.slice(start, end);
    if (length > MAX_LENGTH || dateLike(raw)) continue;
    /* Whole, with the code or the suffix it is written with ("CHK-44556677", "44556677-01"). */
    const value = wordEndingWith(src, from, run);
    const whole = value && value.start <= start && value.end >= end && numberLike(value.raw);
    add(whole ? value : { start, end, raw });
  }
  const asks = replied && asksForAccount(context);
  for (const { 0: raw, index: start } of src.matchAll(GROUPED)) {
    const sure = digitCount(raw) >= 10 && numberLike(raw) && oneNumber(raw.replaceAll("-", " "));
    if (start < from || !sure) continue;
    const led = BANK_LEADS.test(src.slice(Math.max(from, start - 48), start));
    if (asks || led || raw.startsWith("0")) add({ start, end: start + raw.length, raw });
  }
  return found;
}

/* The whole reply is the number ("87654321", "It's B-0721"): four digits are enough. */
const BARE_REPLY =
  /^(\s*(?:(?:it['’]?s|ok(?:ay)?|sure|yes|yep|yeah)[,:.]?\s+)?#?)([a-z0-9]+(?:-[a-z0-9]+)*|\d{2,6}(?: \d{2,6}){1,4})[.!]?\s*$/i;
/* In a longer reply, where the number that answers stands: first on a line, or after "is", "it's" or punctuation. */
const ANSWERS = /(?:^|[.!?,;:]|(?<![a-z])(?:is|it['’]?s))[^\S\n]*#?/gim;

/*
 * The numbers a reply gives to a question that asks for one, as spans of `src`
 * (the reply starts at `from`). To "What's your account number?" a bare "00456"
 * is one. "What were the dividends from your Schwab account?" asks for an
 * amount, so "1250" stays. The question for a policy or a control number works
 * the same way, for a value that has an identifier's form.
 */
export function repliedNumbers({ src, from }: Reading, context: string): Labeled[] {
  if (fieldLike(context)) return [];
  const account = asksForAccount(context);
  if (!account && !asksForIdentifier(context)) return [];
  const kind = account ? "ACCT" : "ID";
  const found: Labeled[] = [];
  const add = (start: number, raw: string, alone: boolean) => {
    const value = withoutWords({ start, end: start + raw.length, raw });
    const fits = account
      ? oneNumber(raw) &&
        (alone ? numberLike(raw) && digitCount(raw) >= 4 : accountLike(value.raw, false))
      : identifierLike(value.raw) && !NINE_SHAPED.test(value.raw);
    if (fits) found.push({ ...value, kind });
  };
  const reply = src.slice(from);
  const bare = BARE_REPLY.exec(reply);
  if (bare) {
    const [, lead, raw] = bare;
    add(from + lead.length, raw, true);
    return found;
  }
  for (const lead of reply.matchAll(ANSWERS)) {
    const value = valueAt(src, from + lead.index + lead[0].length);
    if (value) add(value.start, value.raw, false);
  }
  return found;
}
