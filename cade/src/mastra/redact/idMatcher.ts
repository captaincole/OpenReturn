import type { PlaceholderKind } from "@openreturn/engine";
import {
  fieldMatches,
  filenameAt,
  isNarrative,
  joinsAmount,
  otherField,
  otherNumber,
  replyLabel,
  zipPlusFour,
} from "./idFields";
export { isIdField, labelFromKey } from "./idFields";

/*
 * Finds ID numbers in text: SSNs, ITINs, ATINs, EINs, other TINs, bank routing
 * numbers and account numbers. Pure: the vault (db/idVault.ts) turns each match
 * into a token, keyed by the number exactly as it was written.
 *
 * It errs toward covering a number: an SSN shape or a 9-digit number with no
 * label is taken for an SSN. A label such as "order" or "claim" skips one only
 * when it sits right before the number ("Order #666-12-3456", "Ref: …"). It
 * leaves alone what is not an ID: an amount (a comma, a decimal point, a dollar
 * sign, "dollars"), a ZIP+4, a date, a phone number, an SSN already masked to its
 * last four (***-**-1234), and digits inside a longer word or number.
 */

export type IdKind = PlaceholderKind;

export interface IdMatch {
  kind: IdKind;
  start: number;
  end: number;
  /* The number exactly as written, separators and all. */
  value: string;
}

/* Characters of label context looked at before a number, and after it for a few labels. */
const WINDOW_BEFORE = 100;
const WINDOW_AFTER = 40;
/* An account label counts only this close before the number. */
const ACCOUNT_LABEL_GAP = 30;

type LabelClass = "ssn" | "itin" | "atin" | "ein" | "tin" | "rtn" | "acct" | "negative";

/* Whole words, lower case ("ref" does not hit "refund"). */
const LABELS: Record<LabelClass, string[]> = {
  ssn: ["ssn", "ss#", "ss no", "social security", "soc sec", "social"],
  itin: ["itin"],
  atin: ["atin"],
  ein: ["ein", "fein", "employer identification", "employer id"],
  tin: ["tin", "tax id", "taxpayer identification", "identifying number", "identification number"],
  rtn: ["routing", "rtn", "aba", "transit", "direct deposit"],
  acct: ["account", "acct", "a/c", "checking", "savings", "direct deposit to"],
  /* Marks an SSN-shaped number as something else, but only right before it (NEGATIVE_ADJACENT). */
  negative: [
    "order",
    "ref",
    "reference",
    "txn",
    "transaction",
    "cheque",
    "policy",
    "cusip",
    "invoice",
    "confirmation",
    "tracking",
    "receipt",
    "ticket",
    "check",
    "case",
    "claim",
    "control",
    "document",
  ],
};

/* A positive label anywhere in the window keeps an SSN-shaped number, whatever else is there. */
const POSITIVE_WORDS = [
  ...LABELS.ssn,
  ...LABELS.itin,
  ...LABELS.atin,
  ...LABELS.tin,
  ...LABELS.ein,
  "taxpayer",
  "identification",
  "spouse",
  "wife",
  "husband",
  "dependent",
  "child",
  "son",
  "daughter",
  "recipient",
  "employee",
  "beneficiary",
];

const escapeRe = (text: string) => text.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");
const alternation = (words: string[]) =>
  words
    .slice()
    .sort((left, right) => right.length - left.length)
    .map((word) => `(?<![a-z0-9])${escapeRe(word)}${/[a-z0-9]$/.test(word) ? "(?![a-z0-9])" : ""}`)
    .join("|");
const wordRe = (words: string[]) => new RegExp(alternation(words), "g");

const LABEL_RES = Object.fromEntries(
  Object.entries(LABELS).map(([labelClass, words]) => [labelClass, wordRe(words)]),
) as Record<LabelClass, RegExp>;
const POSITIVE_RE = new RegExp(alternation(POSITIVE_WORDS));
/* A number can be named after it appears, as in "for the policy, ... is my SSN". */
const TAX_ID_AFTER =
  /^[\s,:-]*(?:(?:is|was)\s+(?:(?:my|the|our|his|her)\s+)?|\(\s*)(?:ssn|social security|itin|atin|ein|tin|tax id)\b/;

/*
 * A negative label right before the number: "Order #", "Ref:", "confirmation is",
 * "Claim no.". Words that are also verbs ("check", "claim") count only with a
 * number word after them, so "Can I claim my mother? 666-12-3456" is covered.
 */
const NEGATIVE_WITH_NUMBER = ["check", "case", "claim", "control", "document"];
const NUMBER_WORD = "(?:number|no\\.?|num|id|#)";
const NEGATIVE_ADJACENT = new RegExp(
  `(?:(?:${alternation(LABELS.negative.filter((word) => !NEGATIVE_WITH_NUMBER.includes(word)))})\\s*(?:${NUMBER_WORD}\\s*)?` +
    `|(?:${alternation(NEGATIVE_WITH_NUMBER)})\\s*${NUMBER_WORD}\\s*)(?:(?:is|was)\\s*)?[:#=]?\\s*$`,
);

/* Words that make a number next to "account" an amount, not an account number. */
const MONEY_WORDS =
  /(?<![a-z])(?:balance|worth|paid|pays?|shows?|showed|total|interest|dividends?|amount|value|contribut\w*|earned|owed?|cost|income|wages?|limit|into|from)(?![a-z])/;
const MONEY_AFTER = /^\s*(?:dollars?|usd|bucks)(?![a-z])/;
const MONEY_BEFORE = /(?:\$|usd)\s*$/;
/*
 * A label after the number, in a phrase that names it: "011000015 is my routing
 * number", "4455667788 is the checking account", "4455667788, checking",
 * "4455667788 (account number)". Not "150000 into my retirement account".
 */
const LABEL_PHRASES_AFTER = [
  /^[\s,:-]*(?:is|was|=)\s+(?:(?:my|the|our)\s+)?(?:[a-z]+\s+)?(routing|account|acct|checking|savings)\b/,
  /^[\s,:(-]*(routing|account|acct)(?:\s+account)?\s*(?:number|no\b|#)/,
  /^\s*,\s*(?:(?:my|the)\s+)?(checking|savings)\b/,
];
const labelPhraseAfter = (after: string): "routing" | "account" | undefined => {
  for (const re of LABEL_PHRASES_AFTER) {
    const label = re.exec(after)?.[1];
    if (label) return label === "routing" ? "routing" : "account";
  }
  return undefined;
};

/* A routing label with no other number between it and this one: the label is this number's. */
function routingLabelOwn(before: string): boolean {
  let end = -1;
  for (const match of before.matchAll(LABEL_RES.rtn)) end = match.index + match[0].length;
  return end >= 0 && !/\d/.test(before.slice(end));
}

/* The label class whose last match ends nearest the number; the longer match wins a tie. */
function nearestLabelBefore(window: string): LabelClass | undefined {
  let best: { labelClass: LabelClass; end: number; length: number } | undefined;
  for (const labelClass of Object.keys(LABEL_RES) as LabelClass[]) {
    for (const match of window.matchAll(LABEL_RES[labelClass])) {
      const end = match.index + match[0].length;
      if (!best || end > best.end || (end === best.end && match[0].length > best.length)) {
        best = { labelClass, end, length: match[0].length };
      }
    }
  }
  return best?.labelClass;
}

/* What lies between a label or a routing number and an account number: short, no digits, no money. */
const accountGap = (gap: string) =>
  gap.length <= ACCOUNT_LABEL_GAP &&
  !/\d/.test(gap) &&
  !gap.includes("$") &&
  !MONEY_WORDS.test(gap);

/* An account label close before the number ("checking is 4455667788", "account #12345678"). */
function accountLabelClose(before: string): boolean {
  let end = -1;
  for (const match of before.matchAll(LABEL_RES.acct)) end = match.index + match[0].length;
  return end >= 0 && accountGap(before.slice(end));
}

const isWordChar = (char: string | undefined) => !!char && /[A-Za-z0-9_]/.test(char);
const isDigit = (char: string | undefined) => !!char && /\d/.test(char);

/*
 * Part of a longer token or number, or an amount: a letter or digit touching it,
 * a dollar sign or "USD" before it, or a comma or decimal point joining it to
 * more digits.
 */
function inLargerToken(text: string, start: number, end: number): boolean {
  const before = text[start - 1];
  const after = text[end];
  if (
    after === "]" &&
    /\[(?:ssn|itin|atin|ein|tin|rtn|acct)-$/i.test(text.slice(Math.max(0, start - 6), start))
  )
    return true;
  if (isWordChar(before) || isWordChar(after)) {
    return !filenameAt(text, end) || /[a-z0-9]/i.test((before ?? "") + (after ?? ""));
  }
  if (MONEY_BEFORE.test(text.slice(Math.max(0, start - 5), start).toLowerCase())) return true;
  return joinsAmount(text, start - 1) || joinsAmount(text, end);
}

/* Attached to an identifier: "#123456789", "TXN-123-45-6789", "123-45-6789-01". */
function attachedToIdentifier(text: string, start: number, end: number): boolean {
  const before = text[start - 1];
  if (before === "#") return true;
  if ((before === "-" || before === "/" || before === ".") && isWordChar(text[start - 2])) {
    return true;
  }
  return text[end] === "-" && isWordChar(text[end + 1]);
}

/* Never issued by the SSA (area 000, group 00, serial 0000). 666 and 9xx stay: covered on purpose. */
function ssaShapeValid(digits: string): boolean {
  return digits.slice(0, 3) !== "000" && digits.slice(3, 5) !== "00" && digits.slice(5) !== "0000";
}

/* An SSN-shaped number by its digits: ITIN middle ranges, the ATIN's 93, else SSN. */
export function ssnFamilyKind(digits: string): "SSN" | "ITIN" | "ATIN" {
  if (digits[0] !== "9") return "SSN";
  const middle = Number(digits.slice(3, 5));
  if (middle === 93) return "ATIN";
  const itin =
    (middle >= 50 && middle <= 65) ||
    (middle >= 70 && middle <= 88) ||
    (middle >= 90 && middle <= 92) ||
    middle >= 94;
  return itin ? "ITIN" : "SSN";
}

/* The ABA routing-number checksum: 3, 7, 1 weights, a multiple of 10. */
export function abaChecksumValid(digits: string): boolean {
  if (!/^\d{9}$/.test(digits)) return false;
  const weights = [3, 7, 1, 3, 7, 1, 3, 7, 1];
  const total = weights.reduce((sum, weight, index) => sum + weight * Number(digits[index]), 0);
  return total % 10 === 0;
}

/*
 * Dash, space and digit look-alikes as ASCII, one character for one, so offsets
 * in the result are offsets in the original: en and em dashes, the minus sign,
 * a no-break or thin space, full-width digits.
 */
export function normalizeSeparators(text: string): string {
  return text
    .replace(/[\u2010-\u2015\u2212\uFE58\uFE63\uFF0D]/g, "-")
    .replace(/[\u00A0\u2002-\u200A\u202F\u205F\u3000]/g, " ")
    .replace(/[\uFF10-\uFF19]/g, (digit) => String.fromCharCode(digit.charCodeAt(0) - 0xfee0));
}

/* A separator inside an SSN or a known number: a dash or a dot, spaced or not, or a space. */
const SEP = "(?: ?[-.] ?| )";
const KNOWN_SEP = "(?: ?[-./_] ?| )?";

type Shape = "ssn" | "ein" | "nine" | "grouped" | "run" | "mixed";

interface Candidate {
  start: number;
  end: number;
  raw: string;
  shape: Shape;
}

/* A mixed account is a single word with both letters and digits, including any hyphens. */
function mixedAccount(text: string, raw: string, start: number): boolean {
  if (raw.length > 17 || !/[a-z]/i.test(raw) || !/\d/.test(raw)) return false;
  if (/^(?:(?:acct|rtn|ssn|itin|atin|ein|tin|bank)-\d+|w-?2|1099-?[a-z]+)$/i.test(raw))
    return false;
  const before = text.slice(Math.max(0, start - WINDOW_BEFORE), start).toLowerCase();
  return (
    accountLabelClose(before) ||
    /\b(?:routing|aba|rtn|direct deposit)\D{0,20}\d{9}[\s,/]+$/.test(before) ||
    labelPhraseAfter(
      text.slice(start + raw.length, start + raw.length + WINDOW_AFTER).toLowerCase(),
    ) === "account"
  );
}

function candidates(text: string): Candidate[] {
  const found: Candidate[] = [];
  const add = (re: RegExp, shape: Shape) => {
    for (const match of text.matchAll(re)) {
      const start = match.index;
      const end = start + match[0].length;
      if (isDigit(text[start - 1]) || isDigit(text[end])) continue;
      if (shape === "mixed" && !mixedAccount(text, match[0], start)) continue;
      if (found.some((other) => start < other.end && end > other.start)) continue;
      found.push({ start, end, raw: match[0], shape });
    }
  };
  add(/[a-z0-9]+(?:-[a-z0-9]+)*/gi, "mixed");
  add(new RegExp(`\\d{3}${SEP}\\d{2}${SEP}\\d{4}`, "g"), "ssn");
  add(/\d{2}-\d{7}/g, "ein");
  add(/\d{9}/g, "nine");
  /* Account numbers written in groups: "1234 5678 9012". */
  add(/\d{2,6}(?: \d{2,6}){1,4}/g, "grouped");
  /* Account numbers: digit groups joined by single dashes. */
  add(/\d+(?:-\d+)*/g, "run");
  return found.sort((left, right) => left.start - right.start);
}

interface Seen {
  candidate: Candidate;
  before: string;
  after: string;
  digits: string;
  nearest: LabelClass | undefined;
  /* Skipped as something else: a negative label right before it, or attached to an identifier. */
  suppressed: boolean;
  /* The number before it, a moment earlier, was a routing number. */
  afterRoutingNumber: boolean;
}

/* A 9-digit run: a tax ID by its label, a routing or account number by its label, else an SSN. */
function classifyNine(seen: Seen): IdKind | undefined {
  const { before, after, digits, nearest } = seen;
  if (seen.afterRoutingNumber) return "ACCT";
  if (nearest === "ein") return "EIN";
  if (nearest === "tin") return "TIN";
  const taxLabel = nearest === "ssn" || nearest === "itin" || nearest === "atin";
  if (!taxLabel) {
    const phrase = labelPhraseAfter(after);
    const routing = routingLabelOwn(before) || phrase === "routing";
    if (routing && (abaChecksumValid(digits) || !ssaShapeValid(digits))) return "RTN";
    if (accountLabelClose(before) || phrase === "account") return "ACCT";
  }
  if (seen.suppressed) return undefined;
  if (ssaShapeValid(digits)) return ssnFamilyKind(digits);
  return abaChecksumValid(digits) ? "RTN" : undefined;
}

/* A digit run or groups: an account number only next to an account label or a routing number. */
function classifyAccount(seen: Seen): IdKind | undefined {
  const { candidate, before, after, digits } = seen;
  if (/\bform\s*#?\s*$/.test(before)) return undefined;
  if (candidate.shape === "mixed") return "ACCT";
  if (digits.length > 17 || /(?:last four|ending in|[*x]{2,}-?)\s*$/.test(before)) return undefined;
  if (otherNumber(candidate.raw)) return undefined;
  if (seen.afterRoutingNumber) return "ACCT";
  if (
    digits.length < 4 &&
    !/\b(?:account|checking|savings)\s*(?:number|no\.?|#)?\s*[:=]?\s*$/.test(before)
  )
    return undefined;
  return accountLabelClose(before) || labelPhraseAfter(after) === "account" ? "ACCT" : undefined;
}

function classify(seen: Seen): IdKind | undefined {
  const { candidate, digits } = seen;
  if (candidate.shape === "ssn") {
    if (seen.suppressed || !ssaShapeValid(digits)) return undefined;
    return ssnFamilyKind(digits);
  }
  if (candidate.shape === "ein") return seen.suppressed ? undefined : "EIN";
  if (candidate.shape === "nine") return classifyNine(seen);
  return classifyAccount(seen);
}

/* The text between a routing number and the account number that follows it. */
const routingThenAccount = (gap: string) => accountGap(gap.toLowerCase()) && !/[.?!]\s/.test(gap);

function seenAt(full: string, candidate: Candidate, previous: IdMatch | undefined): Seen | null {
  const { start, end, raw } = candidate;
  if (inLargerToken(full, start, end)) return null;
  const before = full.slice(Math.max(0, start - WINDOW_BEFORE), start).toLowerCase();
  const after = full.slice(end, end + WINDOW_AFTER).toLowerCase();
  const namedAfter = TAX_ID_AFTER.test(after);
  const other = otherField(before) || MONEY_AFTER.test(after) || zipPlusFour(full, start, end);
  if (!namedAfter && other) return null;
  const positive = POSITIVE_RE.test(before) || namedAfter || filenameAt(full, end);
  const suppressed =
    !positive && (attachedToIdentifier(full, start, end) || NEGATIVE_ADJACENT.test(before));
  return {
    candidate,
    before,
    after,
    digits: raw.replace(/\D/g, ""),
    nearest: nearestLabelBefore(before),
    suppressed,
    afterRoutingNumber:
      previous?.kind === "RTN" && routingThenAccount(full.slice(previous.end, start)),
  };
}

/*
 * The ID numbers in `text`, in order. `context` is label text that stands before
 * it but is not part of it: the name of the field a value came from ("routing
 * number"), or the question a bare reply answers ("What are your routing and
 * account numbers?"), so a number with no label of its own still gets one.
 */
export function findIds(text: string, context = ""): IdMatch[] {
  const prefix = context ? `${replyLabel(context, text)}: ` : "";
  const full = normalizeSeparators(prefix + text);
  const matches = fieldMatches(text, full.slice(prefix.length), context);
  let previous: IdMatch | undefined;
  for (const candidate of candidates(full)) {
    if (candidate.start < prefix.length) continue;
    const seen = seenAt(full, candidate, previous);
    const kind = seen ? classify(seen) : undefined;
    if (!kind) continue;
    const start = candidate.start - prefix.length;
    const end = candidate.end - prefix.length;
    if (matches.some((other) => start < other.end && end > other.start)) continue;
    previous = { kind, start: candidate.start, end: candidate.end, value: "" };
    matches.push({ kind, start, end, value: text.slice(start, end) });
  }
  return matches.sort((left, right) => left.start - right.start);
}

type KnownId = Pick<IdMatch, "kind" | "value">;

/* Account letters matter. A numeric suffix alone is a different account. */
const compact = (value: string) =>
  normalizeSeparators(value)
    .replace(/[-./_ ]/g, "")
    .toLowerCase();

/* Reuse tax IDs, routing numbers and distinctive accounts. Four digits alone may be an unrelated amount. */
export function reusable(entry: KnownId): boolean {
  const value = compact(entry.value);
  if (value.length < 4 && /^\d+$/.test(value)) return false;
  return entry.kind !== "ACCT" || value.length >= 6 || (/[a-z]/.test(value) && /\d/.test(value));
}

/*
 * Where numbers already in the vault appear, written with or without separators,
 * with the kind they were kept as. A number the vault knows is that number
 * even when unlabelled. Explicit amounts, phone numbers, ZIPs and W-2
 * boxes or control numbers still keep their digits.
 */
export function findKnownValues(
  text: string,
  known: ReadonlyArray<KnownId>,
  context = "",
): Array<{ start: number; end: number; kind: IdKind }> {
  const normalized = normalizeSeparators(text);
  const found: Array<{ start: number; end: number; kind: IdKind }> = [];
  const patterns = new Set<string>();
  for (const entry of known) {
    /* Old tool calls expanded short account tokens in notes. Keep this local to prose fields. */
    const shortAccount =
      isNarrative(context) && entry.kind === "ACCT" && /^\d{4,5}$/.test(entry.value);
    if (!shortAccount && !reusable(entry)) continue;
    const key = compact(entry.value);
    if (!/^[a-z0-9]+$/.test(key) || patterns.has(key)) continue;
    patterns.add(key);
    const re = new RegExp(shortAccount ? key : key.split("").join(KNOWN_SEP), "gi");
    for (const match of normalized.matchAll(re)) {
      const start = match.index;
      const end = start + match[0].length;
      if (inLargerToken(normalized, start, end) || zipPlusFour(normalized, start, end)) continue;
      if (otherNumber(match[0])) continue;
      const before = context + " " + normalized.slice(Math.max(0, start - WINDOW_BEFORE), start);
      if (
        otherField(before, shortAccount) ||
        MONEY_AFTER.test(normalized.slice(end, end + WINDOW_AFTER).toLowerCase())
      )
        continue;
      found.push({ start, end, kind: entry.kind });
    }
  }
  return found.sort((left, right) => left.start - right.start);
}

/*
 * Keep the full span if a shorter known value overlaps a new match.
 * A tie goes to the known kind, so the vault can reuse its original token.
 */
export function findAllIds(text: string, known: ReadonlyArray<KnownId>, context = ""): IdMatch[] {
  const found = [...findKnownValues(text, known, context), ...findIds(text, context)];
  found.sort((left, right) => left.start - right.start || right.end - left.end);
  const spans: IdMatch[] = [];
  for (const { start, end, kind } of found) {
    const last = spans.at(-1);
    if (!last || start >= last.end) spans.push({ start, end, kind, value: text.slice(start, end) });
    else if (end > last.end) {
      last.end = end;
      last.value = text.slice(last.start, end);
    }
  }
  return spans;
}

/*
 * Each ID number in `texts` as a token numbered within this call, the same number
 * the same token: for text sent to a model that no tool reads back, so no vault
 * is needed (the Ask path, workflows/askTurn).
 */
export function maskIds(texts: string[], contexts: string[] = []): string[] {
  const known = texts.flatMap((text, index) => findIds(text, contexts[index]));
  const tokens = new Map<string, string>();
  const counts = new Map<IdKind, number>();
  const tokenOf = (match: IdMatch) => {
    const key = compact(match.value);
    let token = tokens.get(key);
    if (!token) {
      const count = (counts.get(match.kind) ?? 0) + 1;
      counts.set(match.kind, count);
      token = `[${match.kind}-${count}]`;
      tokens.set(key, token);
    }
    return token;
  };
  return texts.map((text, index) => {
    let out = "";
    let at = 0;
    for (const match of findAllIds(text, known, contexts[index])) {
      out += text.slice(at, match.start) + tokenOf(match);
      at = match.end;
    }
    return out + text.slice(at);
  });
}
