import type { Scope } from "../db/appDb";
import { allValues } from "../db/idVault";

/*
 * The last look at a request before it leaves for the model. The tokenizer has
 * already replaced every ID number it found, and this check does not find any:
 * it takes the numbers the filing's vault holds and confirms each is gone. It
 * shares no code with the matcher on purpose, so a fault there cannot hide here
 * too. A number that is still in the request means such a fault, and the request
 * is stopped instead of sent.
 *
 * It looks only for numbers that can be nothing else, and picks them by their
 * digits, not by the kind the vault filed them under (a kind is a label, and a
 * label can be wrong):
 *
 * - a nine-digit number (a tax ID or a routing number): run together, or grouped
 *   as an SSN (3-2-4) or an EIN (2-7);
 * - an all-digit number of eight digits or more (an account): run together;
 * - a phone number of ten digits, with or without its 1: run together, or in its
 *   three groups;
 * - an email address, in either case.
 *
 * A shorter account can equal an amount, and stopping a turn over an amount
 * would be a fault of its own.
 */

/* What the check reads of a vault entry. A phone number and an address were called so, or have the form. */
interface HeldValue {
  value: string;
  kind?: string;
}

/* A whole run of digits, or nine digits in one of the two groupings, with no digit on either side. */
const DIGITS = /(?<!\d)(?:\d{3}-\d{2}-\d{4}|\d{2}-\d{7}|\d+)(?!\d)/g;

export class OutboundIdError extends Error {
  constructor(readonly count: number) {
    super(
      `The request to the model was stopped and nothing was sent: an ID number on file was ` +
        `still in it after redaction (${count} found). This is a fault in REDACT_IDS, not in ` +
        `what you typed. Please report it.`,
    );
    this.name = "OutboundIdError";
  }
}

const TEN_DIGITS = /(?<!\d)\(?\d{3}\)?[-. ]{0,2}\d{3}[-. ]?\d{4}(?!\d)/g;
/* Counts the phone numbers and addresses on file in a text; undefined when none are. */
function contactsIn(held: ReadonlyArray<HeldValue>): ((text: string) => number) | undefined {
  const phones = new Set<string>();
  const addresses = new Set<string>();
  for (const { kind, value } of held) {
    if (kind === "EMAIL") addresses.add(value.replace(/\s/g, "").toLowerCase());
    if (kind !== "PHONE") continue;
    const groups = /^\D*1?\D*(\d{3})\D*(\d{3})\D*(\d{4})(?:\D|$)/.exec(value);
    if (groups) phones.add(groups.slice(1).join(""));
  }
  if (phones.size + addresses.size === 0) return undefined;
  return (text) => {
    const numbers = text.match(TEN_DIGITS) ?? [];
    const lower = text.includes("@") ? text.toLowerCase() : "";
    return (
      numbers.filter((number) => phones.has(number.replace(/\D/g, ""))).length +
      [...addresses].filter((address) => lower.includes(address)).length
    );
  };
}

/* How many times a value from `held` is written out under `request`, in any string, key or number. */
export function heldIdsIn(request: unknown, held: ReadonlyArray<HeldValue>): number {
  const numbers = new Set<string>();
  for (const { value } of held) {
    const digits = value.replace(/[^a-z0-9]/gi, "");
    if (/^\d{9}$/.test(digits)) numbers.add(digits);
    else if (/^\d{8,}$/.test(value)) numbers.add(value);
  }
  const contacts = contactsIn(held);
  if (numbers.size === 0 && !contacts) return 0;

  const inText = (text: string) => {
    let found = contacts?.(text) ?? 0;
    for (const [written] of text.matchAll(DIGITS)) {
      if (numbers.has(written.replaceAll("-", ""))) found += 1;
    }
    return found;
  };
  const under = (value: unknown): number => {
    if (typeof value === "string") return inText(value);
    /* A provider is sent a number as its digits. */
    if (typeof value === "number") return inText(String(value));
    if (Array.isArray(value)) return value.reduce<number>((sum, item) => sum + under(item), 0);
    /* File bytes are not text; redact/attachments.ts withholds files before this. */
    if (value === null || typeof value !== "object" || ArrayBuffer.isView(value)) return 0;
    return Object.entries(value).reduce((sum, [key, item]) => sum + inText(key) + under(item), 0);
  };
  return under(request);
}

/*
 * Throws when a number the filing's vault holds is still in the request. The
 * count goes straight to the console: with REDACT_IDS on, the logger withholds
 * every message it is given, and an operator has to be able to see that this
 * happened. The line holds the count and nothing from the request.
 */
export async function stopIfHeldIdsRemain(request: unknown, scope: Scope): Promise<void> {
  const count = heldIdsIn(request, await allValues(scope));
  if (count === 0) return;
  console.error(
    `[id-redactor] request stopped before the model: ${count} ID number(s) on file still in it`,
  );
  throw new OutboundIdError(count);
}
