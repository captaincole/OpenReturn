import { identifierLike } from "./idAccounts";
import { ID_LABELS } from "./idLabels";
import type { IdKind } from "./idMatcher";
import {
  abaChecksumValid,
  type Claims,
  normalizeSeparators,
  type Reading,
  TOKEN_NAME,
} from "./idText";

/*
 * IDs in structured values: a tool's field, a serialized field inside text
 * ('"ssn":"…"'), a fact key's slug. The field's name says which ID to expect,
 * and the value must also look like one: "socialSecurity: 18000" is a benefit
 * amount and "account: savings" is a word, whatever the field is called.
 */

/* "routingNumber" → "routing number", "employee_ssn" → "employee ssn": a field name as label text. */
export function labelFromKey(key: string): string {
  return key
    .replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2")
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/[_.]+/g, " ")
    .toLowerCase()
    .trim();
}

const ID_FIELD = new RegExp(
  `(?:^| )(?:(?:${ID_LABELS.numbered.join("|")}) (?:number|no|num|id)|${ID_LABELS.alone.join("|")})$`,
);

/*
 * The ID a field holds, by its name. An account field must say "number"
 * (accountNumber, acct): a field named just "account" or "timberAccount" holds
 * a name or an amount as often as a number, and is read as ordinary text.
 */
export function fieldKind(label: string): IdKind | undefined {
  if (/(?:^| )(?:(?:account|acct)(?: number| no| num)|acct)$/.test(label)) return "ACCT";
  if (/(?:^| )(?:rtn|aba|routing)(?: number| no| num)?$/.test(label)) return "RTN";
  if (/(?:^| )(?:ssn|social security)(?: number)?$/.test(label)) return "SSN";
  if (/(?:^| )itin$/.test(label)) return "ITIN";
  if (/(?:^| )atin$/.test(label)) return "ATIN";
  if (/(?:^| )(?:ein|fein|employer id)$/.test(label)) return "EIN";
  if (/(?:^| )(?:tin|ptin|tax id|id number|identifying number|identification number)$/.test(label))
    return "TIN";
  return ID_FIELD.test(label) ? "ID" : undefined;
}

/*
 * A TIN can name either a person or a business. Bank fields are never tax IDs.
 * A labeled identifier (a control number) fits only a field that is no tax or
 * bank field; a control-number field takes any token.
 */
export function tokenFitsField(field: string, kind: IdKind): boolean {
  const expected = fieldKind(labelFromKey(field));
  if (!expected || expected === "ID" || expected === kind) return true;
  if (kind === "ID") return false;
  if (expected === "ACCT" || expected === "RTN" || kind === "ACCT" || kind === "RTN") return false;
  return expected === "TIN" || kind === "TIN" || (expected !== "EIN" && kind !== "EIN");
}

/* Nine digits, with or without separators between them. */
const NINE = /^\d(?:(?:\s*[-./_]\s*|\s+)?\d){8}$/;

/*
 * Whether a number's own form allows a kind, when nothing was said about it:
 * nine digits for a tax ID, nine that pass the bank checksum for a routing
 * number, 4 to 22 characters with a digit for an account number.
 */
export function hasShapeOf(kind: IdKind, written: string): boolean {
  if (kind === "ID") return true;
  const value = normalizeSeparators(written);
  if (kind === "ACCT") return value.length >= 4 && value.length <= 22 && /\d/.test(value);
  return NINE.test(value) && (kind !== "RTN" || abaChecksumValid(value.replace(/\D/g, "")));
}

/*
 * Whether a number may go in a field. Nine bare digits are a valid SSN, EIN,
 * routing number and account number alike, so the digits cannot say; what the
 * number was called can. `said` holds the kinds the taxpayer or a tool called
 * it outright: one of them must fit the field. A number nobody called anything
 * (nine digits taken for an SSN) goes wherever its form fits: refusing it
 * would leave no way to record it.
 */
export function numberFitsField(field: string, value: string, said: readonly IdKind[]): boolean {
  const expected = fieldKind(labelFromKey(field));
  if (!expected) return true;
  if (said.length === 0) return hasShapeOf(expected, value);
  return said.some((kind) => tokenFitsField(field, kind));
}

/* Free text copied from a tool into a later model request, including Canon's review. */
export const isNarrative = (label: string) =>
  /^(?:rationale|dissenting considerations|(?:source )?notes?)$/.test(label);

/* Slugs the ingest tools build from an account number. */
const SLUG_LABELS = new Set(["form id", "distribution id", "account slug"]);

/* The vault checks these fields even if a tool returned a number instead of text. */
export function isIdField(field: string): boolean {
  const label = labelFromKey(field);
  return SLUG_LABELS.has(label) || fieldKind(label) !== undefined;
}

const AMOUNT_ID = /^(?:nec|unemployment|gross)-\d+$/i;
const FORM_NAME = /^(?:form|schedule|sch|statement|attachment)-/i;
const ONE_VALUE = /^[a-z0-9#]+(?:[-./_ ]+[a-z0-9]+)*$/i;
/* A year, a date or an amount with cents. "123-45-6789" is none of them. */
const NOT_AN_ACCOUNT =
  /^(?:(?:19|20)\d{2}|\d{1,2}[-/.]\d{1,2}[-/.](?:\d{2}|\d{4})|\d{4}[-/.]\d{1,2}[-/.]\d{1,2}|\d+\.\d{1,2})$/;

/*
 * A slug is an account number only with a run of four digits or more:
 * "fidelity-401k" and "1st-source-bank" are names the model chose.
 */
const slugKind = (value: string): IdKind | undefined =>
  /^[a-z0-9-]+$/i.test(value) &&
  /\d{4}/.test(value) &&
  !AMOUNT_ID.test(value) &&
  !FORM_NAME.test(value)
    ? "ACCT"
    : undefined;

/* The kind of a whole value in a field with this name, if the value has that ID's shape. */
function valueKind(value: string, label: string): IdKind | undefined {
  if (TOKEN_NAME.test(value)) return undefined;
  if (SLUG_LABELS.has(label)) return slugKind(value);
  const kind = fieldKind(label);
  if (!kind) return undefined;
  if (kind === "ACCT") {
    const account = value.length <= 34 && /\d/.test(value) && ONE_VALUE.test(value);
    return account && !NOT_AN_ACCOUNT.test(value) ? kind : undefined;
  }
  /* A payer's TIN may be an EIN with its distinctive 2-7 grouping. */
  if (NINE.test(value)) return kind === "TIN" && /^\d{2}-\d{7}$/.test(value) ? "EIN" : kind;
  /* A foreign tax ID or a control number has no fixed shape. */
  const loose = (kind === "TIN" || kind === "ID") && ONE_VALUE.test(value);
  return loose && identifierLike(value) ? kind : undefined;
}

/*
 * A rejected tool call or an error can contain serialized fields. Work
 * on the original text so the JSON, including spacing, survives a round trip.
 */
const SERIALIZED_FIELD =
  /\b([a-z][\w.]{0,64})\\?["']?\s*[:=]\s*(?:\\?["']([a-z0-9./_ -]+)\\?["']|([a-z0-9]+(?:[-./_][a-z0-9]+)*))/gi;
/*
 * The 1099-NEC, K and G ingest tools end a fact key with a slug of the account
 * number (payer.tin-….1099nec.<slug>), and the 1099-R tool's distributionId
 * holds one after its code. The TIN in the key is found like any other.
 */
const KEY_SLUG = /\bpayer\.tin-[a-z0-9-]+\.1099(?:nec|k|g)\.([a-z0-9-]+)/gi;
const CODE_SLUG = /\bcode-[a-z0-9]+-[a-z0-9-]+/gi;
const PTIN = /\bp\d{8}\b/gi;
/*
 * An SSN masked to its last four ("XXX-XX-3826", "***-**-3826"): the digits
 * left still identify, so the whole form is one token and comes back as written.
 */
const MASKED_SSN = /(?<![a-z0-9*#])(?:\*{3}|x{3})[- ]?(?:\*{2}|x{2})[- ]?\d{4}(?![a-z0-9])/gi;

export interface Found {
  kind: IdKind;
  start: number;
  end: number;
  /* Whether the kind was said (a label, a field name, a written form) or assumed. */
  explicit: boolean;
}

/* The IDs that a field's name, a serialized field, a key's slug or a fixed form gives away. */
export function structuredIds({ src, from }: Reading, context: string, claims: Claims): Found[] {
  const found: Found[] = [];
  const add = (kind: IdKind | undefined, start: number, end: number) => {
    if (kind && start >= from && claims.take(start, end)) {
      found.push({ kind, start, end, explicit: true });
    }
  };
  const value = src.slice(from).trim();
  const whole = valueKind(value, context);
  if (whole) {
    const start = src.indexOf(value, from);
    add(whole, start, start + value.length);
    return found;
  }
  for (const field of src.matchAll(SERIALIZED_FIELD)) {
    const [, name, quoted, bare] = field;
    const label = labelFromKey(name);
    if (!quoted && !label.includes(" ")) continue;
    const raw = quoted ?? bare;
    const start = field.index + field[0].lastIndexOf(raw);
    add(valueKind(raw.trim(), label), start, start + raw.length);
  }
  for (const key of src.matchAll(KEY_SLUG)) {
    const end = key.index + key[0].length;
    add(slugKind(key[1]), end - key[1].length, end);
  }
  for (const slug of src.matchAll(CODE_SLUG)) {
    add(slugKind(slug[0]), slug.index, slug.index + slug[0].length);
  }
  for (const ptin of src.matchAll(PTIN)) add("TIN", ptin.index, ptin.index + ptin[0].length);
  for (const masked of src.matchAll(MASKED_SSN)) {
    add("SSN", masked.index, masked.index + masked[0].length);
  }
  return found;
}
