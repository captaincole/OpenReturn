/*
 * A value of a document as one text, so that a stored fact and the expected one compare by what
 * the paper says: Cade can write a date with two digits of the year, or a box that is not
 * checked as `false`.
 */

const isDigits = (text: string) => [...text].every((char) => char >= "0" && char <= "9");

/* "12/01/21" and "12/1/2021" are the same day. */
function asDate(text: string): string | null {
  const parts = text.split("/");
  if (parts.length !== 3 || !parts.every((part) => part !== "" && isDigits(part))) return null;
  const [month, day, year] = parts;
  return `${month.padStart(2, "0")}/${day.padStart(2, "0")}/${year.length === 2 ? `20${year}` : year}`;
}

/* A row of box 12 or box 14: its code or label, and its amount. */
function asRow(row: Record<string, unknown>): string {
  const code = String(row.code ?? row.label)
    .split(" ")
    .join("")
    .toUpperCase();
  return `${code} ${String(row.amount)}`;
}

const checkedOf = (boxes: object) =>
  Object.entries(boxes)
    .filter(([, checked]) => checked === true)
    .map(([name]) => name);

export function asPrinted(value: unknown): string {
  if (value === undefined || value === null) return "(missing)";
  if (typeof value === "string") return asDate(value.trim()) ?? value.trim().toUpperCase();
  if (typeof value !== "object") return String(value);
  const parts = Array.isArray(value)
    ? value.map((row) => asRow(row as Record<string, unknown>))
    : checkedOf(value);
  return parts.sort().join(", ") || "(none)";
}

/* Names, addresses and the ids that Cade makes: a person writes them in more than one way. */
const NOT_COMPARED = [
  "employee",
  "employerName",
  "employerAddress",
  "payerName",
  "tradeId",
  "description",
];

/** The fields that the document prints and the stored fact does not have, or has wrong. */
export function misread(expected: object, stored: object): string[] {
  const got = stored as Record<string, unknown>;
  return Object.entries(expected)
    .filter(([field]) => !NOT_COMPARED.includes(field))
    .map(([field, value]) => ({ field, want: asPrinted(value), read: asPrinted(got[field]) }))
    .filter(({ want, read }) => want !== read)
    .map(({ field, want, read }) => `${field} want ${want}, got ${read}`);
}
