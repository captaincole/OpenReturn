import { MONTH } from "./dates";
import {
  addressBefore,
  attached,
  bankNamedAfter,
  fieldLike,
  type Hit,
  negativeBefore,
  otherFieldBefore,
  valueAfter,
} from "./idEvidence";
import { ID_LABELS, MONEY_WORDS } from "./idLabels";
import {
  aboutBank,
  asksAgain,
  asksForAccount,
  asksForIdentifier,
  takesAccount,
} from "./idQuestion";
import {
  abaChecksumValid,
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

/* Shapes a value near "account" is not: a phone, a date, a year, a form, a plan, a token. */
const NOT_A_NUMBER = [
  /^(?:1[- ])?[2-9]\d{2}[- ][2-9]\d{2}[- ]\d{4}$/,
  /^\d{1,2}-\d{1,2}-(?:\d{2}|\d{4})$/,
  /^\d{4}-\d{1,2}-\d{1,2}$/,
  new RegExp(`^(?:${MONTH}-\\d{1,2}|\\d{1,2}-${MONTH})-(?:19|20)\\d{2}$`, "i"),
  /^(?:19|20)\d{2}$/,
  /^\d{3,4}-?[a-z]{1,5}$/i,
  /^[a-z]{1,2}-?\d{1,2}[a-z]?$/i,
  /^(?:form|schedule|sch|statement|attachment)-/i,
  TOKEN_NAME,
];

/* "2021-2024", "2023-24": years, unless a label says otherwise ("policy number: 2024-2031"). */
const YEARS = /^(?:19|20)\d{2}-(?:19|20)?\d{2}$/;

const digitCount = (raw: string) => raw.replace(/\D/g, "").length;
const stripped = (raw: string) => raw.replace(/[- ]/g, "");

/*
 * A label, a bank or a plain word joined to a number is no part of it:
 * "Acct-4455667788", "44556677-checking". It is part of a short one, which is
 * no number without it: "Account number ACCT-1234".
 */
const JOINED =
  "accounts?|acct|checking|savings|routing|number|num|no|bank|aba|rtn|ally|bofa|boa|chase|citi|hsbc|pnc|sofi|td|usaa|bmo|hsa|ira";
const PLAIN_WORD = new RegExp(`^(?:[a-z]{5,}|${JOINED})$`, "i");
const GLUED_WORD = new RegExp(`^(?:${JOINED})(?=\\d)`, "i");
function withoutWords(value: Value): Value {
  const words = value.raw.split("-");
  let { start, end } = value;
  while (PLAIN_WORD.test(words[0] ?? "")) start += words.shift()!.length + 1;
  while (PLAIN_WORD.test(words.at(-1) ?? "")) end -= words.pop()!.length + 1;
  start += GLUED_WORD.exec(words[0] ?? "")?.[0].length ?? 0;
  const raw = value.raw.slice(start - value.start, end - value.start);
  return raw.replace(/\D/g, "").length < 6 ? value : { start, end, raw };
}

/* An account number that starts at `at`. A labeled identifier keeps its letters (idText.ts, valueAt). */
function accountAt(src: string, at: number, afterDash = false): Value | undefined {
  const value = valueAt(src, at, afterDash);
  return value && withoutWords(value);
}

/*
 * Nine digits alone or in the SSN or EIN grouping, also with the SSA's claim
 * suffix: the nine-digit rules decide those, with the label as evidence.
 */
export const NINE_SHAPED =
  /^(?:\d{9}|\d{3}[- ]\d{2}[- ]\d{4}|\d{2}-\d{7}|\d{3}-\d{2}-\d{4}-?(?:[A-Z]{1,2}|[A-Z]\d))$/;

/* `labeled`: right after a whole label, "Member ID: 88412-0957", that is no ZIP+4. */
function numberLike(raw: string, labeled = false): boolean {
  if (stripped(raw).length > MAX_LENGTH || (!labeled && /^\d{5}-\d{4}$/.test(raw))) return false;
  return !NOT_A_NUMBER.some((pattern) => pattern.test(raw));
}

/* `numbered`: a number word, "#" or a routing number stands beside the value. */
function accountLike(raw: string, numbered: boolean): boolean {
  if (!numberLike(raw, numbered)) return false;
  const digits = digitCount(raw);
  if (/[a-z]/i.test(raw)) return digits >= 3;
  /* An amount has no zero in front. */
  if (numbered || raw.startsWith("0")) return digits >= 4;
  if (YEARS.test(raw)) return false;
  return digits >= 6 && !(digits < SURE_ACCOUNT_DIGITS && raw.endsWith("000"));
}

/* A labeled identifier: 6 to 22 characters with at least four digits. */
export const identifierLike = (raw: string, labeled = false) =>
  numberLike(raw, labeled) && stripped(raw).length >= 6 && digitCount(raw) >= 4;

export interface Labeled extends Value {
  kind: "ACCT" | "ID";
}

/*
 * An account number. `unsure`: it could also be a date ("10121985") or a row of
 * payments ("1250 1250 1300"), so it counts only where the text has no other account.
 */
export interface Account extends Value {
  unsure?: boolean;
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
      const value = at < 0 ? undefined : (isId ? valueAt : accountAt)(src, at);
      if (!value) continue;
      /* Not after a word joined to it ("Acct-445566778"): there those rules see a longer identifier. */
      if (value.start === at && NINE_SHAPED.test(value.raw)) break;
      /* The PIN that a taxpayer signs with has five digits. */
      const isPin = /^\d{5}$/.test(value.raw) && /pin/i.test(src.slice(hit.start, hit.end));
      const fits = isId
        ? isPin || identifierLike(value.raw, at === hit.valueAt)
        : accountLike(value.raw, hit.numbered);
      if (!fits) continue;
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
  const beside = gap ? accountAt(src, end + gap.length, true) : undefined;
  if (beside) return accountLike(beside.raw, true) ? beside : undefined;
  const { at } = valueAfter(src, end);
  const introduced = at < 0 ? undefined : accountAt(src, at);
  return introduced && accountLike(introduced.raw, false) ? introduced : undefined;
}

/* The whole word that ends with this run of digits: "CHK-0045-9981". */
function wordEndingWith(src: string, from: number, { start, end }: Run): Value | undefined {
  let first = start;
  while (first > from && end - first <= MAX_LENGTH + 8 && /[a-z0-9-]/i.test(src[first - 1])) {
    first -= 1;
  }
  return accountAt(src, first);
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
/* Equal or round groups are payments: "2525 2525 2525", "1250 1250 1300". */
const PAYMENTS = /^(?:(\d+)(?:[ -]\1)+|\d+0(?:[ -]\d+0)+)$/;
/* A bank word and no number, amount or line between it and here: "Checking: BofA ". */
const BANK_LEADS = /\b(?:checking|savings|accounts?|accts?|direct deposit)\b[^\d\n$]{0,30}$/i;
const BANK_FOLLOWS = new RegExp(
  `^[\\s,(-]*(?:is my\\s+)?(?:checking|savings|accounts?|accts?)\\b(?!\\s+(?:${MONEY_WORDS.join("|")}))`,
  "i",
);
const ROUTING = /\b(?:routing|rtn|aba)\b/i;
/* Nine digits that start as a bank's number does. */
const ROUTING_NUMBER = /(?<![\w-])(?:0[1-9]|1[0-2]|2[1-9]|3[0-2])\d{7}(?![\w-])/g;
/* A routing number says "bank" as well as the word: "Chase 322271627 4455667788". */
const nearBank = (text: string) =>
  aboutBank(text) ||
  [...text.matchAll(ROUTING_NUMBER)].some(([digits]) => abaChecksumValid(digits));
/* "Opened 01152024", "DOB 01151980". */
const DATED =
  /\b(?:on|opened|closed|since|from|until|dated?|as of|dob|born|birth(?:day)?|started?|moved|effective|debit(?:ed)?)\b[^\d\n]{0,12}$/i;
const dated = ({ src, from }: Reading, start: number) =>
  DATED.test(src.slice(Math.max(from, start - 48), start));
/* "Estimated payments 1255 1255 1310": a row of amounts, but "payments to Chase 1234 5678 9012" is no row. */
const ROW_BEFORE =
  /\b(?:estimate[sd]|payments|premiums|deposits|donations|contributions|installments)\b(?:(?!\bto\b)[^\n]){0,40}$/i;

/*
 * The numbers that are long enough to be sure, with a bank word or a routing
 * number near. In groups they could also be a row of amounts, so there the
 * message has to ask for the number, a bank word stands beside it, the word
 * "routing" is near, or its zero in front says it is no amount. Of nine digits,
 * those the nine-digit rules leave are here ("000123456" is no SSN).
 *
 * Eight digits that could be a date are an account number when the message asks
 * for one or a routing number is on the same line ("Chase 10121985, routing …").
 * "Savings at Chase 10121985" could be either: it stays, since a date behind a
 * token is lost to the model.
 */
export function sureAccounts(reading: Reading, context: string): Account[] {
  const { src, from, runs } = reading;
  /* A field's name is no message: idFields.ts reads the value of an account field. */
  const replied = !fieldLike(context) && (aboutBank(context) || asksAgain(context));
  if (!replied && !nearBank(src)) return [];
  const asked = replied && asksForAccount(context);
  const routed = (start: number, end: number) =>
    ROUTING.test(
      src
        .slice(Math.max(from, start - NEAR), start)
        .split("\n")
        .at(-1) ?? "",
    ) || ROUTING.test(src.slice(end, end + NEAR).split("\n")[0]);
  const found: Account[] = [];
  const add = (value: Account) => {
    const { start, end } = value;
    const before = src.slice(Math.max(from, start - 48), start);
    if (writtenAsAmount(src, start, end) || amountByWords(before)) return;
    if (otherFieldBefore(before) || negativeBefore(src, start)) return;
    if (!replied && !nearBank(src.slice(Math.max(from, start - NEAR), end + NEAR))) return;
    found.push(value);
  };
  for (const run of runs) {
    const { start, end } = run;
    const length = end - start;
    if (run.token || start < from || length < SURE_ACCOUNT_DIGITS) continue;
    /* The nine-digit rules leave a part of a code and a ZIP+4 on purpose. */
    if (length === 9 && (attached(src, start, end) || addressBefore(src, start))) continue;
    const raw = src.slice(start, end);
    const unsure = dateLike(raw);
    if (length > MAX_LENGTH || (unsure && dated(reading, start))) continue;
    if (unsure && !asked && !routed(start, end)) continue;
    /* Whole, with the code or the suffix it is written with ("CHK-44556677", "44556677-01"). */
    const value = wordEndingWith(src, from, run);
    const whole = value && value.start <= start && value.end >= end && numberLike(value.raw);
    add({ ...(whole ? value : { start, end, raw }), unsure });
  }
  for (const { 0: raw, index: start } of src.matchAll(GROUPED)) {
    const sure = digitCount(raw) >= 10 && numberLike(raw) && oneNumber(raw.replaceAll("-", " "));
    const unsure =
      PAYMENTS.test(raw) || ROW_BEFORE.test(src.slice(Math.max(from, start - 60), start));
    if (start < from || !sure || (!asked && unsure)) continue;
    const end = start + raw.length;
    const beside =
      BANK_LEADS.test(src.slice(Math.max(from, start - 48), start)) ||
      BANK_FOLLOWS.test(src.slice(end, end + 48)) ||
      ROUTING.test(src.slice(Math.max(from, start - NEAR), end + NEAR));
    if (asked || beside || (replied && takesAccount(context)) || raw.startsWith("0"))
      add({ start, end, raw, unsure });
  }
  return found;
}

/* The whole reply is the number ("87654321", "It's B-0721"): four digits are enough. */
const BARE_REPLY =
  /^(\s*(?:(?:it['’]?s|ok(?:ay)?|sure|yes|yep|yeah)[,:.]?\s+)?#?)([a-z0-9]+(?:-[a-z0-9]+)*|\d{2,6}(?: \d{2,6}){1,4})[.!]?\s*$/i;
/* In a longer reply, where the number that answers stands: first on a line, or after "is", "are", "it's" or punctuation. */
const ANSWERS = /(?:(?<![a-z])(?:is|are|it['’]?s|says)|[.!?,;:]|^)[^\S\n]*#?/gim;

/* To a question that asks for it, the word alone is label enough: "policy 0012345678 and 0098765432, premium 512". */
const ID_WORD = new RegExp(`\\b(?:${ID_LABELS.numbered.join("|")}|and)[^\\S\\n]+#?`, "gi");

/*
 * What answers a question for a policy or a control number: not a value that
 * could be something else the message asks for, which is an amount ("125000"),
 * a box 12 code with its amount ("DD-14500") or a date.
 */
const BOX_12 = /^(?:[A-Z]|AA|BB|DD|EE|FF|GG|HH|II)-?\d{1,5}$/i;
const ASKS_BOX_12 = /\bbox(?:es)?\b.{0,20}\b12|\bcodes?\b/i;
function answersIdentifier(raw: string, context: string, alone: boolean): boolean {
  if (!identifierLike(raw) || NINE_SHAPED.test(raw) || YEARS.test(raw)) return false;
  if (BOX_12.test(raw) && ASKS_BOX_12.test(context)) return false;
  if (dateLike(raw) && !(alone && !/\bdates?\b/i.test(context))) return false;
  return /[a-z-]|^\d{8,}$/i.test(raw);
}

/*
 * The numbers a reply gives to a question that asks for one, as spans of `src`
 * (the reply starts at `from`). To "What's your account number?" a bare "00456"
 * is one. "What were the dividends from your Schwab account?" asks for an
 * amount, so "1250" stays. A question for a policy or a control number works the
 * same way.
 */
export function repliedNumbers(reading: Reading, context: string): Array<Labeled & Account> {
  const { src, from } = reading;
  if (fieldLike(context)) return [];
  const reply = src.slice(from);
  const bare = BARE_REPLY.exec(reply);
  const places = bare
    ? [bare[1].length]
    : [...reply.matchAll(ANSWERS)].map((lead) => lead.index + lead[0].length);
  if (asksForAccount(context)) {
    return places.flatMap((place) => {
      const value = accountAt(src, from + place);
      if (!value || !oneNumber(value.raw)) return [];
      const { raw, start } = value;
      /* "Also my phone is 7135550123". */
      if (otherFieldBefore(src.slice(Math.max(from, start - 48), start))) return [];
      const date = dateLike(raw.replaceAll(" ", ""));
      if (date && dated(reading, start)) return [];
      const unsure = date || PAYMENTS.test(raw);
      const fits = bare ? numberLike(raw) && digitCount(raw) >= 4 : accountLike(raw, false);
      return fits ? [{ ...value, kind: "ACCT" as const, unsure }] : [];
    });
  }
  if (!asksForIdentifier(context)) return [];
  const named = [...reply.matchAll(ID_WORD)].map((word) => word.index + word[0].length);
  return [...places, ...named].flatMap((place) => {
    const value = valueAt(src, from + place);
    const fits = value && answersIdentifier(value.raw, context, !!bare);
    return fits ? [{ ...value, kind: "ID" as const }] : [];
  });
}
