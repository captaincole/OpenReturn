import { identifierLike } from "./idAccounts";
import { type Claims, type Reading, ssnFamilyKind, TOKEN_NAME } from "./idText";
import { alike, fieldKind, isMasked, type Kind, KINDS } from "./kinds";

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

/*
 * "b Employer's identification number (EIN)" → "employers identification number":
 * a label as a form prints it, without its box number and remarks. It ends with
 * the word for what it holds: "7 List account number(s) here" → "list account number".
 */
const REMARK =
  /(?: (?:enter it|here|if any|if known|if applicable|optional|see instr(?:uctions)?))+$/;
export const labelFromPrint = (printed: string): string =>
  printed
    .toLowerCase()
    .replace(/\be-(?=mail)/g, "e")
    .replace(/\([^)]*(?:\)|$)/g, " ")
    .replace(/['\u2019]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/^(?:[a-z]|\d{1,2}[a-z]?) (?=\S)/, "")
    .replace(REMARK, "");

/*
 * A labeled identifier (a control number) fits only a field that is no tax or
 * bank field; a control-number field takes any token.
 */
export function tokenFitsField(field: string, kind: Kind): boolean {
  const expected = fieldKind(labelFromKey(field));
  return !expected || expected === "ID" || alike(expected, kind);
}

/*
 * Whether a value may go in a field. Nine bare digits are a valid SSN, EIN,
 * routing number and account number alike, so the digits cannot say; what the
 * number was called can. `said` holds the kinds the taxpayer or a tool called
 * it outright: one of them must fit the field. A number nobody called anything
 * (nine digits taken for an SSN) goes wherever its form fits: refusing it
 * would leave no way to record it.
 */
export function valueFitsField(field: string, value: string, said: readonly Kind[]): boolean {
  const expected = fieldKind(labelFromKey(field));
  if (!expected) return true;
  if (said.length === 0) return KINDS[expected].fits(value);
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

/* An SSN with the SSA's suffix, as an SSA-1099 calls its claim number: "666-47-3826A", "…-C1". */
export const isClaimNumber = (value: string) =>
  /^\d{3}-\d{2}-\d{4}-?(?:[A-Z]{1,2}|[A-Z]\d)$/.test(value);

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
const slugKind = (value: string): Kind | undefined =>
  /^[a-z0-9-]+$/i.test(value) &&
  /\d{4}/.test(value) &&
  !AMOUNT_ID.test(value) &&
  !FORM_NAME.test(value)
    ? "ACCT"
    : undefined;

/* The kind of a whole value in a field with this name, if the value has that ID's shape. */
function valueKind(value: string, label: string): Kind | undefined {
  if (TOKEN_NAME.test(value)) return undefined;
  if (SLUG_LABELS.has(label)) return slugKind(value);
  const kind = fieldKind(label);
  /* A phone number or a date is read by its own finder (contacts.ts). */
  if (!kind || KINDS[kind].family !== "number") return undefined;
  if (kind === "ID" && isClaimNumber(value)) return undefined;
  if (kind === "ACCT") {
    const account = value.length <= 34 && /\d/.test(value) && ONE_VALUE.test(value);
    return account && !NOT_AN_ACCOUNT.test(value) ? kind : undefined;
  }
  if (isMasked(value) && alike(kind, "SSN")) return "SSN";
  /* A TIN says by its grouping whose it is: 2-7 is a business's, 3-2-4 a person's. */
  if (KINDS.TIN.fits(value)) {
    if (kind === "TIN" && /^\d{2}-\d{7}$/.test(value)) return "EIN";
    const person = kind === "TIN" && /^\d{3}[- ]\d{2}[- ]\d{4}$/.test(value);
    return person ? ssnFamilyKind(value.replace(/\D/g, "")) : kind;
  }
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
  kind: Kind;
  start: number;
  end: number;
  /* Whether the kind was said (a label, a field name, a written form) or assumed. */
  explicit: boolean;
  also?: Kind;
}

/* The IDs that a field's name, a serialized field, a key's slug or a fixed form gives away. */
export function structuredIds({ src, from }: Reading, context: string, claims: Claims): Found[] {
  const found: Found[] = [];
  const add = (kind: Kind | undefined, start: number, end: number) => {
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
