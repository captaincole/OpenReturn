import type { IdMatch } from "./idMatcher";

/* "routingNumber" → "routing number", "employee_ssn" → "employee ssn": a field name as label text. */
export function labelFromKey(key: string): string {
  return key
    .replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2")
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/[_.]+/g, " ")
    .toLowerCase()
    .trim();
}

/* Distinguish a structured field's role from a label near a number in prose. */
function fieldKind(label: string): IdMatch["kind"] | undefined {
  if (/(?:^| )(?:account|acct)(?: number| no| num)?$/.test(label)) return "ACCT";
  if (/(?:^| )(?:rtn|aba|routing)(?: number| no| num)?$/.test(label)) return "RTN";
  if (/(?:^| )(?:ssn|social security)(?: number)?$/.test(label)) return "SSN";
  if (/(?:^| )itin$/.test(label)) return "ITIN";
  if (/(?:^| )atin$/.test(label)) return "ATIN";
  if (/(?:^| )(?:ein|fein|employer id)$/.test(label)) return "EIN";
  if (/(?:^| )(?:tin|ptin|tax id|id number|identifying number|identification number)$/.test(label))
    return "TIN";
  return undefined;
}

/* The vault checks these fields even if a tool returned a number instead of text. */
export function isIdField(field: string): boolean {
  const label = labelFromKey(field);
  return label === "form id" || label === "distribution id" || fieldKind(label) !== undefined;
}

/*
 * The 1099-NEC, K and G ingest tools put a slug of the payer's TIN and,
 * when present, a slug of the account number in the key. The dot before
 * 1099 is a field separator even though it sits between digits. The tools
 * also return that last component on its own as formId.
 */
const PAYER_KEY = /\bpayer\.tin-([a-z0-9-]+)\.1099(?:nec|k|g)\.([a-z0-9-]+)/gi;
const AMOUNT_ID = /^(?:nec|unemployment|gross)-\d+$/i;
const FORM_NAME = /^(?:form|schedule|sch|statement|attachment)-/i;
const TOKEN = /^(?:ssn|itin|atin|ein|tin|acct|rtn|bank)[-_ ]?\d{1,3}$/i;

/* A payer's TIN may be an EIN with its distinctive 2-7 grouping. */
const tinKind = (raw: string) => (/^\d{2}-\d{7}$/.test(raw) ? "EIN" : "TIN");

function structuredKind(value: string, label: string): IdMatch["kind"] | undefined {
  if (TOKEN.test(value)) return undefined;
  if (label === "form id" && (AMOUNT_ID.test(value) || FORM_NAME.test(value))) return undefined;
  if (label === "form id" || label === "distribution id") {
    return /^[a-z0-9-]+$/i.test(value) && /\d/.test(value) ? "ACCT" : undefined;
  }
  const kind = fieldKind(label);
  if (kind === "ACCT" && /^[a-z0-9]+(?:[-./_ ]+[a-z0-9]+)*$/i.test(value)) return kind;
  if (/^[a-z0-9-]+$/i.test(value) && /\d/.test(value))
    return kind === "TIN" ? tinKind(value) : kind;
  return undefined;
}

/*
 * A rejected tool call or an error can contain serialized fields. Work
 * on the original text so the JSON, including spacing, survives a round trip.
 */
const SERIALIZED_FIELD =
  /\b([a-z][\w.]{0,64})\\?["']?\s*[:=]\s*(?:\\?["']([a-z0-9./_ -]+)\\?["']|([a-z0-9]+(?:[-./_][a-z0-9]+)*))/gi;

export function fieldMatches(text: string, normalized: string, context: string): IdMatch[] {
  const matches: IdMatch[] = [];
  const add = (kind: IdMatch["kind"], start: number, length: number) => {
    const end = start + length;
    if (matches.some((other) => start < other.end && end > other.start)) return;
    matches.push({ kind, start, end, value: text.slice(start, end) });
  };
  const value = normalized.trim();
  const kind = structuredKind(value, context);
  if (kind) add(kind, normalized.indexOf(value), value.length);
  for (const field of normalized.matchAll(SERIALIZED_FIELD)) {
    const [, name, quoted, bare] = field;
    const label = labelFromKey(name);
    if (!quoted && !label.includes(" ")) continue;
    const raw = quoted ?? bare;
    const role = structuredKind(raw, label);
    if (role) add(role, field.index + field[0].lastIndexOf(raw), raw.length);
  }
  for (const key of normalized.matchAll(PAYER_KEY)) {
    const [, tin, form] = key;
    add(tinKind(tin), key.index + "payer.tin-".length, tin.length);
    if (!AMOUNT_ID.test(form)) add("ACCT", key.index + key[0].length - form.length, form.length);
  }
  /*
   * In a 1099-R distributionId the account slug and the fallback amount
   * have the same shape. Protect the complete slug in any key that uses it.
   */
  for (const slug of normalized.matchAll(/\bcode-[a-z0-9]+-[a-z0-9-]+/gi)) {
    add("ACCT", slug.index, slug[0].length);
  }
  for (const ptin of normalized.matchAll(/\bp\d{8}\b/gi)) add("TIN", ptin.index, ptin[0].length);
  return matches.sort((left, right) => left.start - right.start);
}

/* Shapes a digit run near "account" is not: a phone, a date, a ZIP+4, a year. */
const NOT_AN_ACCOUNT = [
  /^\d{3}[- ]\d{3}[- ]\d{4}$/,
  /^\d{1,2}-\d{1,2}-(?:\d{2}|\d{4})$/,
  /^\d{4}-\d{1,2}-\d{1,2}$/,
  /^\d{5}-\d{4}$/,
  /^(19|20)\d{2}$/,
];

export const otherNumber = (raw: string) => NOT_AN_ACCOUNT.some((pattern) => pattern.test(raw));

/* A ZIP+4 written without its dash follows a state code or a ZIP label. */
const STATE_CODES =
  "AL|AK|AZ|AR|CA|CO|CT|DE|DC|FL|GA|HI|ID|IL|IN|IA|KS|KY|LA|ME|MD|MA|MI|MN|MS|MO|MT|NE|NV|NH|NJ|NM|NY|NC|ND|OH|OK|OR|PA|RI|SC|SD|TN|TX|UT|VT|VA|WA|WV|WI|WY";
const STATE_BEFORE = new RegExp(`\\b(?:${STATE_CODES}),?\\s+$`);
const ZIP_LABEL_BEFORE = /\bzip(?: ?code)?\s*[:#]?\s*$/i;
export const zipPlusFour = (text: string, start: number) => {
  const before = text.slice(Math.max(0, start - 12), start);
  return STATE_BEFORE.test(before) || ZIP_LABEL_BEFORE.test(before);
};

/*
 * The box label often follows "Employee" or another tax word. These
 * money, contact and W-2 labels apply even to digits seen in a prior turn.
 */
const OTHER_FIELD =
  /\b(?:control|phone|telephone|mobile|fax|zip(?: code)?|box\s*(?:\d+[a-z]?|d)(?: code [a-z])?)(?:[ _]*(?:number|no\.?|num|id))?["']?\s*(?:is\s*)?[:#=]?\s*["']?$/i;

export function otherField(before: string): boolean {
  return OTHER_FIELD.test(before);
}

/* A filename often joins a form and a tax ID with underscores or dashes. */
export function filenameAt(text: string, end: number): boolean {
  return /^(?:[-_.][\w.-]*)?\.(?:pdf|png|jpe?g|tiff?|heic|webp|csv|txt)\b/i.test(
    text.slice(end, end + 100),
  );
}

/* A year or some explanation may separate the label in a question from its reply. */
export function replyLabel(context: string, text: string): string {
  if (!/\b(?:account|acct|checking|savings|direct deposit)\b/i.test(context)) return context;
  if (!/^\s*(?:it['’]s\s+)?[a-z0-9-]{1,17}[.!]?\s*$/i.test(text) || !/\d/.test(text))
    return context;
  return /\b(?:routing|aba|rtn)\b/i.test(context) ? "routing and account" : "account";
}
