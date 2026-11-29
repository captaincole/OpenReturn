/*
 * The two people Form 1310's header names: the decedent, from the return, and
 * the person who claims the refund, from the claim fact or, for a surviving
 * spouse who states no other name and address, from the return.
 */

import {
  SPOUSE_KEYS,
  type DeceasedRefundClaimFactValue,
  type Decedent,
  type RefundClaimantPerson,
} from "../../facts/index.js";
import { text, type ResolverInputs } from "../../resolverInputs.js";
import { Phone, ssnOf, type SSN } from "../../values.js";
import type { Form1310Claimant } from "./filingInfo.js";
import { cityLineOf, fullNameOf } from "./lines.js";

/* The identity keys of one person on the return. */
interface PersonKeys {
  first: string;
  middleInitial: string;
  last: string;
  ssn: string;
}

const PERSON_KEYS: Record<Decedent, PersonKeys> = {
  taxpayer: {
    first: "identity.name.first",
    middleInitial: "identity.name.middle_initial",
    last: "identity.name.last",
    ssn: "identity.ssn",
  },
  spouse: {
    first: SPOUSE_KEYS.firstName,
    middleInitial: SPOUSE_KEYS.middleInitial,
    last: SPOUSE_KEYS.lastName,
    ssn: SPOUSE_KEYS.ssn,
  },
};

const HOME_ADDRESS_KEYS = {
  street: "identity.address.street",
  apt: "identity.address.apt",
  city: "identity.address.city",
  state: "identity.address.state",
  zip: "identity.address.zip",
};

const survivorOf = (decedent: Decedent): Decedent =>
  decedent === "taxpayer" ? "spouse" : "taxpayer";

/* A person on the return: the name and SSN, and the answers they need (undefined while missing). */
export function personOnReturn(
  inputs: ResolverInputs,
  person: Decedent,
): { name?: string; ssn?: SSN; required: Record<string, unknown> } {
  const keys = PERSON_KEYS[person];
  const first = text(inputs, keys.first);
  const last = text(inputs, keys.last);
  const ssn = ssnOf(text(inputs, keys.ssn));
  return {
    name: fullNameOf(first, text(inputs, keys.middleInitial), last),
    ssn,
    required: { [keys.first]: first, [keys.last]: last, [keys.ssn]: ssn },
  };
}

const PHONE_DIGITS = 10;

const isDigit = (character: string) => character >= "0" && character <= "9";

/* Part III's optional phone as 123-456-7890; blank when it is missing or not 10 digits. */
function phoneText(raw: string | undefined): string | undefined {
  const digits = [...(raw ?? "")].filter(isDigit).join("");
  return digits.length === PHONE_DIGITS ? Phone.format(digits as Phone) : undefined;
}

function claimantOfPerson(person: RefundClaimantPerson): Form1310Claimant {
  return {
    name: fullNameOf(person.firstName, person.middleInitial, person.lastName),
    ssn: ssnOf(person.ssn),
    street: person.address?.street || undefined,
    apt: person.address?.apt || undefined,
    cityLine: cityLineOf(person.address),
    phone: phoneText(person.phone),
  };
}

/* The header has every part of the claimant it needs (the apartment and phone are optional). */
export const claimantComplete = (claimant: Form1310Claimant): boolean =>
  claimant.name !== undefined &&
  claimant.ssn !== undefined &&
  claimant.street !== undefined &&
  claimant.cityLine !== undefined;

/*
 * The claimant block and the answers it needs. A stated claimant prints as
 * stated, and the claim fact is missing while a part is. A surviving spouse
 * with no stated claimant is the other person on the return, at the home
 * address on the return.
 */
export function claimantOf(
  inputs: ResolverInputs,
  decedent: Decedent,
  claim: DeceasedRefundClaimFactValue,
): { claimant: Form1310Claimant; required: Record<string, unknown> } {
  if (claim.claimant !== undefined || claim.claimantRole !== "surviving_spouse") {
    const claimant = claim.claimant === undefined ? {} : claimantOfPerson(claim.claimant);
    return { claimant, required: {} };
  }
  const survivor = personOnReturn(inputs, survivorOf(decedent));
  const street = text(inputs, HOME_ADDRESS_KEYS.street);
  const city = text(inputs, HOME_ADDRESS_KEYS.city);
  const state = text(inputs, HOME_ADDRESS_KEYS.state);
  const zip = text(inputs, HOME_ADDRESS_KEYS.zip);
  const claimant: Form1310Claimant = {
    name: survivor.name,
    ssn: survivor.ssn,
    street,
    apt: text(inputs, HOME_ADDRESS_KEYS.apt),
    cityLine:
      city === undefined ? undefined : cityLineOf({ street: street ?? "", city, state, zip }),
  };
  const address = {
    [HOME_ADDRESS_KEYS.street]: street,
    [HOME_ADDRESS_KEYS.city]: city,
    [HOME_ADDRESS_KEYS.state]: state,
    [HOME_ADDRESS_KEYS.zip]: zip,
  };
  return { claimant, required: { ...survivor.required, ...address } };
}
