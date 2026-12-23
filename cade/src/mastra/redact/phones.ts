import { plainNumber } from "./idText";

/*
 * How a phone number is written, and which ones are nobody's. Pure forms: which
 * of them a text holds, contacts.ts decides by the words around it.
 */

/* "x45", "ext. 45". It is part of what was written and no part of the number. */
export const EXTENSION = String.raw`(?:,? ?(?:x|ext\.?|extension) ?\d{1,6}(?!\d))?`;
const EXTENSION_END = /(?:x|ext\.?|extension) ?\d{1,6}$/i;

/*
 * The number itself, to compare two spellings: ten digits for a U.S. number, with
 * or without its 1; the digits with the country code for another; what digits
 * there are when the area code is missing.
 */
export function phoneDigits(value: string): string {
  const digits = plainNumber(value).trim().replace(EXTENSION_END, "").replace(/\D/g, "");
  return digits.length === 11 && digits.startsWith("1") ? digits.slice(1) : digits;
}

/* Digits with what people put between them, and enough of them. */
export const phoneLike = (value: string): boolean => {
  const digits = phoneDigits(value);
  const plain = plainNumber(value).trim().replace(EXTENSION_END, "");
  return /^\+?[\d\s().,/-]+$/.test(plain) && digits.length >= 7 && digits.length <= 15;
};

const COUNTRY = /^\+(?!1(?:\D|\d{10}$))/;
/*
 * What a phone field gets: "713-555-0123", which every form's phone line takes.
 * A number with another country's code stays as it is. The model cannot see that
 * digits are missing, so one that no form could print is refused here.
 */
export function phoneForField(value: string): string {
  const plain = plainNumber(value).trim();
  if (COUNTRY.test(plain)) return plain;
  const digits = phoneDigits(plain);
  if (digits.length !== 10) {
    const why = digits.length === 7 ? "has no area code" : "does not have ten digits";
    throw new Error(
      `This phone number ${why}, so nothing was done. Leave the field out if the tool allows ` +
        `it, or ask the taxpayer for the number with its area code.`,
    );
  }
  return `${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6)}`;
}

/* What an address field gets. A scan may part an address, "dana @example.com", or lose its sign. */
export function emailForField(value: string): string {
  const address = value.replace(/\s+/g, "");
  if (/^[^@]+@[^@]+\.[^@.]{2,}$/.test(address)) return address;
  throw new Error(
    `This is no email address that can be read. Nothing was done. Ask the taxpayer for it.`,
  );
}

export const tollFree = (digits: string) => /^8(?:00|33|44|55|66|77|88)\d{7}$/.test(digits);

/*
 * The lines tax documents and their instructions print for everyone: the IRS, the
 * SSA, the Marketplace, the FTB and others they send a taxpayer to. They are
 * nobody's number, whatever label stands before them. A toll-free line that is
 * not here is left alone too, unless a phone label is its own (contacts.ts).
 */
const PUBLIC_LINES = new Set([
  /* IRS: individuals, businesses, forms, TTY, refunds, transcripts, tax credits, EFTPS. */
  "8008291040",
  "8008294933",
  "8008293676",
  "8008294059",
  "8008291954",
  "8009089946",
  "8009190452",
  "8005554477",
  "8007334829",
  /* IRS: from abroad, and about information returns. */
  "2679411000",
  "8664557438",
  "3042638700",
  "3045794827",
  /* Taxpayer Advocate, the inspector general, volunteer help, relay service. */
  "8777774778",
  "8003664484",
  "8009069887",
  "8882277669",
  "8008778339",
  /* SSA, and its TTY line; the Marketplace; the FTB; the Wildlife Conservation Board, on form 3503. */
  "8007721213",
  "8003250778",
  "8003182596",
  "8003380505",
  "8008525711",
  "9164458448",
]);
/* 916-845 is the FTB's own exchange. */
export const publicLine = (digits: string) =>
  PUBLIC_LINES.has(digits) || /^916845\d{4}$/.test(digits);
