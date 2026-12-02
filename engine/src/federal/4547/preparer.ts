/*
 * Form 4547's paid preparer section: "If Form 4547 is filed by a paid
 * preparer, the paid preparer may complete this section"
 * (irs-4547-inst-2025::sec::paid-preparer-section::b01). The answers are the
 * trump_account.paid_preparer fact (facts/kinds/trumpAccountElection.ts). With
 * no fact the filer prepares the form and the section stays blank.
 */

import {
  TRUMP_ACCOUNT_PAID_PREPARER_KEY,
  type TrumpAccountPaidPreparerFactValue,
} from "../../facts/index.js";
import type { ResolverInputs } from "../../resolverInputs.js";
import { ein, phone, type EIN, type Phone } from "../../values.js";

/* The section as it prints; a field that is not stated, or not readable, is undefined. */
export interface Form4547Preparer {
  name?: string;
  ptin?: string;
  /* "Check if self-employed": unchecked unless the preparer says so. */
  selfEmployed: boolean;
  firmName?: string;
  firmEin?: EIN;
  firmAddress?: string;
  firmPhone?: Phone;
  /* The stated answers that are blank or unreadable, so the form asks again. */
  unreadable: string[];
}

/* A PTIN is "P" and 8 digits (the widget holds 11 characters). */
const PTIN_PREFIX = "P";
const PTIN_DIGITS = 8;

const isDigit = (character: string) => character >= "0" && character <= "9";

export function isPtin(value: string): boolean {
  const digits = value.slice(PTIN_PREFIX.length);
  return (
    value.startsWith(PTIN_PREFIX) && digits.length === PTIN_DIGITS && [...digits].every(isDigit)
  );
}

const filled = (value: unknown): string | undefined =>
  typeof value === "string" && value.trim() !== "" ? value.trim() : undefined;

/* A stated number in its brand, or undefined when it is not stated or not readable. */
function readable<T>(value: string | undefined, parse: (raw: string) => T): T | undefined {
  if (value === undefined) return undefined;
  try {
    return parse(value);
  } catch {
    return undefined;
  }
}

/*
 * The section from the stated answers. The preparer's name and PTIN are what
 * identify a paid preparer, so the form asks for the fact again while either
 * is missing; the firm's lines print as stated. A firm EIN or phone that is
 * stated but not readable is asked again too.
 */
export function preparerFrom(value: TrumpAccountPaidPreparerFactValue): Form4547Preparer {
  const name = filled(value.name);
  const ptinText = filled(value.ptin)?.toUpperCase();
  const ptin = ptinText !== undefined && isPtin(ptinText) ? ptinText : undefined;
  const einText = filled(value.firmEin);
  const phoneText = filled(value.firmPhone);
  const firmEin = readable(einText, ein);
  const firmPhone = readable(phoneText, phone);
  const unreadable = [
    ...(name === undefined ? ["name"] : []),
    ...(ptin === undefined ? ["ptin"] : []),
    ...(einText !== undefined && firmEin === undefined ? ["firmEin"] : []),
    ...(phoneText !== undefined && firmPhone === undefined ? ["firmPhone"] : []),
  ];
  return {
    name,
    ptin,
    selfEmployed: value.selfEmployed === true,
    firmName: filled(value.firmName),
    firmEin,
    firmAddress: filled(value.firmAddress),
    firmPhone,
    unreadable,
  };
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/* The stated section, or undefined when no paid preparer is stated. A value that is not an object reads as empty. */
export function preparerOf(inputs: ResolverInputs): Form4547Preparer | undefined {
  if (!inputs.factByKey.has(TRUMP_ACCOUNT_PAID_PREPARER_KEY)) return undefined;
  const raw = inputs.factByKey.get(TRUMP_ACCOUNT_PAID_PREPARER_KEY);
  return preparerFrom(isRecord(raw) ? (raw as TrumpAccountPaidPreparerFactValue) : {});
}

/* The fact to ask again while a stated preparer is missing an answer. */
export const preparerMissingKeys = (preparer: Form4547Preparer | undefined): string[] =>
  preparer !== undefined && preparer.unreadable.length > 0 ? [TRUMP_ACCOUNT_PAID_PREPARER_KEY] : [];
