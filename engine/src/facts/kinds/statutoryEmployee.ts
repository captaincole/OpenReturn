/*
 * A statutory employee's Form W-2 (box 13 "Statutory employee" checked) is a
 * Schedule C business, not wages: "Statutory employees report the amount shown
 * in box 1 of Form W-2 on a Schedule C along with any related business
 * expenses" (irs-1040-inst-2025::sec::were-you-a-statutory::b01). "Enter your
 * statutory employee income from box 1 of Form W-2 on line 1 of Schedule C and
 * check the box on that line ... If you had both self-employment income and
 * statutory employee income, you must file two Schedules C. You cannot combine
 * these amounts on a single Schedule C" (irs-1040sc-inst-2025::sec::line-1::b01).
 *
 * So each such W-2 is one business of its own. A business fact names its W-2
 * (statutoryEmployeeW2) and holds the expenses and the header answers; its
 * line 1 is the W-2's box 1. A W-2 that no business names is a business with
 * box 1 alone and no answers, keyed statutoryBusinessKey(w2 key): Schedule C
 * lists that key as missing, so Cade records the business under it.
 */

import { ssnOf } from "../../values.js";
import type { BusinessFactValue } from "./business.js";
import type { W2FactValue } from "./wages.js";

type FactRow = { key: string; value: unknown; category: string };
type Business = { key: string; value: BusinessFactValue };

const W2_KEY_PREFIX = "employer.";
const STATUTORY_BUSINESS_PREFIX = "business.statutory-employee-";

/* Line A of a business that no fact describes yet. */
export const STATUTORY_EMPLOYEE_ACTIVITY = "Statutory employee";

export const isStatutoryEmployeeW2 = (w2: W2FactValue | undefined): boolean =>
  w2?.box13?.statutoryEmployee === true;

const isW2Row = (row: FactRow): boolean =>
  row.category === "wages" && row.key.startsWith(W2_KEY_PREFIX) && row.key.split(".").length === 2;

/* The W-2 facts with box 13 "Statutory employee" checked. */
export function statutoryEmployeeW2Rows(
  facts: ReadonlyArray<FactRow>,
): Array<{ key: string; value: W2FactValue }> {
  return facts
    .filter(isW2Row)
    .filter((row) => isStatutoryEmployeeW2(row.value as W2FactValue))
    .map((row) => ({ key: row.key, value: row.value as W2FactValue }));
}

// A stored W-2 can lack box 1: no wages.
const box1Of = (w2: W2FactValue): number => (Number.isFinite(w2.box1) ? w2.box1 : 0);

/* The fact key a W-2's business takes when Cade records it: business.statutory-employee-<employer>. */
export function statutoryBusinessKey(w2Key: string): string {
  return `${STATUTORY_BUSINESS_PREFIX}${w2Key.slice(W2_KEY_PREFIX.length)}`;
}

/* A business whose line 1 is a statutory employee's W-2 box 1 (Schedule C line 1's box). */
export const isStatutoryEmployeeBusiness = (business: BusinessFactValue | undefined): boolean =>
  business?.statutoryEmployeeW2 !== undefined;

/* The W-2 a business names: by its field, or by the key Cade was asked to record. */
function namedW2Key(business: Business, w2Keys: ReadonlySet<string>): string | undefined {
  const stated = business.value.statutoryEmployeeW2;
  if (stated !== undefined) return stated;
  return [...w2Keys].find((w2Key) => statutoryBusinessKey(w2Key) === business.key);
}

/*
 * Whose W-2 it is: the fact's owner, else the employee SSN (box a) against the
 * taxpayer's (as w2Owner in resolverInputs.ts); the taxpayer's when neither
 * places it, and on a return that is not joint.
 */
function w2OwnerOf(
  w2: W2FactValue,
  facts: ReadonlyArray<FactRow>,
  joint: boolean,
): "taxpayer" | "spouse" {
  if (!joint) return "taxpayer";
  if (w2.owner !== undefined) return w2.owner;
  const taxpayerSsn = facts.find((row) => row.key === "identity.ssn")?.value;
  const employee = ssnOf(w2.employee?.ssn);
  const taxpayer = ssnOf(typeof taxpayerSsn === "string" ? taxpayerSsn : undefined);
  return employee !== undefined && taxpayer !== undefined && employee !== taxpayer
    ? "spouse"
    : "taxpayer";
}

/*
 * The stated businesses with each statutory employee's W-2 joined in. A business
 * that names a W-2 takes its box 1 as line 1 (its own grossReceipts is not
 * read). A business that names a W-2 without box 13 checked, or a W-2 that
 * another business names first, is malformed: Cade asks again. Each W-2 that
 * no business names is a business of box 1 alone.
 */
export function withStatutoryEmployees(
  read: { businesses: Business[]; malformedKeys: string[] },
  facts: ReadonlyArray<FactRow>,
  joint: boolean,
): { businesses: Business[]; malformedKeys: string[] } {
  const w2s = new Map(statutoryEmployeeW2Rows(facts).map((row) => [row.key, row.value]));
  const named = new Set<string>();
  const malformed: string[] = [];
  const businesses = read.businesses.flatMap((business): Business[] => {
    const w2Key = namedW2Key(business, new Set(w2s.keys()));
    if (w2Key === undefined) return [business];
    const w2 = w2s.get(w2Key);
    if (w2 === undefined || named.has(w2Key)) {
      malformed.push(business.key);
      return [];
    }
    named.add(w2Key);
    const owner = business.value.owner ?? w2OwnerOf(w2, facts, joint);
    const value = {
      ...business.value,
      owner,
      statutoryEmployeeW2: w2Key,
      grossReceipts: box1Of(w2),
    };
    return [{ key: business.key, value }];
  });
  const unnamed = [...w2s.entries()]
    .filter(([w2Key]) => !named.has(w2Key))
    .map(([w2Key, w2]) => ({
      key: statutoryBusinessKey(w2Key),
      value: {
        owner: w2OwnerOf(w2, facts, joint),
        activity: STATUTORY_EMPLOYEE_ACTIVITY,
        grossReceipts: box1Of(w2),
        statutoryEmployeeW2: w2Key,
      },
    }));
  return {
    businesses: [...businesses, ...unnamed],
    malformedKeys: [...read.malformedKeys, ...malformed],
  };
}
