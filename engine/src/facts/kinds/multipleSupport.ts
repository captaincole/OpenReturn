/*
 * Form 2120 answers, category dependents: the support of one qualifying
 * relative whom the taxpayer claims under a multiple support agreement (the
 * dependent fact's multipleSupportAgreement answer). One fact per dependent,
 * keyed by the dependent fact's slug: form2120.<dependentSlug>. These are
 * stated answers; the signed statements stay with the taxpayer ("Don't file
 * the signed statement with your return",
 * irs-2120-form-2025::sec::signed-statement::b01).
 *
 * The amounts are what each one paid for the person's support during the
 * calendar year, in dollars. The form only compares shares of the total
 * ("over 10%", "over half"), so the amounts need no rounding.
 */

import { ssnOf } from "../../values.js";
import type { W2Address } from "./wages.js";

type FactRow = { key: string; value: unknown; category: string };

/*
 * Another eligible person: "someone who could have claimed a person as a
 * dependent except that he or she didn't pay over half of that person's
 * support" (irs-2120-form-2025::sec::omb-no-1545-0074::b02). Whether a person
 * is eligible is the taxpayer's answer: a supporter who is not eligible (the
 * person's own funds, the state, an unrelated friend the person does not live
 * with) is part of totalSupport only.
 */
export interface MultipleSupportEligiblePerson {
  firstName: string;
  lastName: string;
  supportPaid: number;
  /* The SSN and address the form lists; needed only for a person who paid over 10%. */
  ssn?: string;
  address?: W2Address;
  /*
   * The person gave the taxpayer a signed statement waiving the claim for the
   * year. Needed only for a person who paid over 10%
   * (irs-2120-form-2025::sec::claiming-a-qualifying-relative::b01, condition 5).
   */
  signedStatement?: boolean;
}

export interface MultipleSupportFactValue {
  /*
   * The person's total support for the year from every source, the person's
   * own funds spent on support included (irs-pub-501-2025::sec::support-test-to-be-a-qualifying-2::b01).
   */
  totalSupport: number;
  /* What this return's filer paid; on a joint return, what both spouses paid. */
  supportYouPaid: number;
  /* Each other eligible person, in the order recorded; the form lists those over 10%. */
  otherEligiblePersons: MultipleSupportEligiblePerson[];
}

export interface MultipleSupportFact {
  key: string;
  dependentSlug: string;
  value: MultipleSupportFactValue;
}

const MULTIPLE_SUPPORT_CATEGORY = "dependents";
const MULTIPLE_SUPPORT_PREFIX = "form2120.";

export function makeMultipleSupportFactKey(dependentSlug: string): string {
  return `${MULTIPLE_SUPPORT_PREFIX}${dependentSlug}`;
}

/* The dependent slug of a form2120.<slug> key; undefined for any other key. */
function slugOf(key: string): string | undefined {
  if (!key.startsWith(MULTIPLE_SUPPORT_PREFIX)) return undefined;
  const slug = key.slice(MULTIPLE_SUPPORT_PREFIX.length);
  return slug === "" || slug.includes(".") ? undefined : slug;
}

export function isMultipleSupportFactKey(key: string): boolean {
  return slugOf(key) !== undefined;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isAmount = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value) && value >= 0;

const isText = (value: unknown) => typeof value === "string" && value.trim() !== "";

/* Nine digits, with or without dashes, when present: a malformed number is an answer still missing. */
const isOptionalSsn = (value: unknown) =>
  value === undefined || (typeof value === "string" && ssnOf(value) !== undefined);

const isOptionalAddress = (value: unknown) =>
  value === undefined ||
  (isRecord(value) &&
    isText(value.line1) &&
    isText(value.city) &&
    isText(value.state) &&
    isText(value.zip));

function isEligiblePerson(value: unknown): boolean {
  return (
    isRecord(value) &&
    isText(value.firstName) &&
    isText(value.lastName) &&
    isAmount(value.supportPaid) &&
    isOptionalSsn(value.ssn) &&
    isOptionalAddress(value.address) &&
    (value.signedStatement === undefined || typeof value.signedStatement === "boolean")
  );
}

function isMultipleSupport(value: unknown): boolean {
  return (
    isRecord(value) &&
    isAmount(value.totalSupport) &&
    value.totalSupport > 0 &&
    isAmount(value.supportYouPaid) &&
    Array.isArray(value.otherEligiblePersons) &&
    value.otherEligiblePersons.every(isEligiblePerson)
  );
}

/* Each form2120 fact in the order recorded; a fact missing an answer is listed apart. */
export function getMultipleSupportFacts(facts: ReadonlyArray<FactRow>): {
  facts: MultipleSupportFact[];
  incompleteKeys: string[];
} {
  const found: MultipleSupportFact[] = [];
  const incompleteKeys: string[] = [];
  for (const row of facts) {
    const dependentSlug = slugOf(row.key);
    if (row.category !== MULTIPLE_SUPPORT_CATEGORY || dependentSlug === undefined) continue;
    if (isMultipleSupport(row.value)) {
      found.push({ key: row.key, dependentSlug, value: row.value as MultipleSupportFactValue });
    } else {
      incompleteKeys.push(row.key);
    }
  }
  return { facts: found, incompleteKeys };
}
