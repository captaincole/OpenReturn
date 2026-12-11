/*
 * Form 8858: one fact per foreign disregarded entity (FDE) or foreign branch
 * (FB). "Complete a separate Form 8858 and all applicable schedules for each
 * FDE or FB" (irs-8858-inst-2025::sec::who-must-file::b05). An FDE is a foreign
 * entity "disregarded as an entity separate from its owner" (a single-member
 * foreign LLC, a foreign company that elected on Form 8832); an FB is a
 * foreign branch or foreign qualified business unit
 * (foreign-disregarded-entity-fde::b01, foreign-branch-fb::b01).
 *
 * The fact holds page 1 of the form (the entity, its tax owner and its direct
 * owner) and the answers of the schedules inside it
 * (foreignDisregardedEntitySchedules.ts). The taxpayer states them from the
 * entity's books: no information return reports them.
 *
 * The entity's income is the owner's own income: a business the individual
 * owns through an FDE is on Schedule C, E or F from its own facts. Nothing
 * here adds an amount to the return.
 *
 * The key is foreign_disregarded_entity.<slug>. The slug names the entity once,
 * so Schedule M (Form 8858) for the same entity can attach to it as
 * foreign_disregarded_entity.<slug>.schedule_m: a key of three parts, which
 * isForeignDisregardedEntityFactKey leaves out.
 */

import type {
  ForeignEntityBalanceSheet,
  ForeignEntityEarnings,
  ForeignEntityIncomeStatement,
  ForeignEntityIncomeTax,
  ForeignEntityOtherInformation,
  ForeignEntitySection987,
} from "./foreignDisregardedEntitySchedules.js";

type FactRow = { key: string; value: unknown; category: string };

/* The checkboxes at the top of page 1: an FDE, or an FB that is not an entity. */
export type ForeignUnitKind = "disregarded_entity" | "branch";

/* A tax owner or a direct owner that is not the filer (lines 3 and 4). */
export interface ForeignEntityParty {
  /* Lines 3a, 4a: name and address on one line; a foreign address as city, province or state, and country. */
  nameAndAddress: string;
  /* Lines 3c(1), 4c: the U.S. identifying number (an EIN; an SSN for an individual). */
  usIdentifyingNumber?: string;
  /* Line 3c(2): the reference ID number (a CFC's Form 5471 item 1b(2), a CFP's Form 8865 item G2(b)). */
  referenceId?: string;
  /* Lines 3d, 4b: the country under whose laws it is organized. */
  countryOrganized: string;
  /* Lines 3e, 4d: the three-letter ISO 4217 code of its functional currency. */
  functionalCurrency: string;
}

/* An annual accounting period, YYYY-MM-DD. */
export interface AccountingPeriod {
  begin: string;
  end: string;
}

/*
 * Who the tax owner is, which sets the filer's category
 * (irs-8858-inst-2025::sec::who-must-file::b01 to b05):
 * - filer: categories 1 and 2, the filer is the tax owner (directly, or
 *   through tiers of FDEs when `directOwner` names the FDE above);
 * - cfc: category 3, the filer files Form 5471 for a CFC that is the tax owner;
 *   its Form 5471 category (4 or 5) says how much of this form to complete;
 * - cfp: category 4, the same for a CFP and Form 8865 (category 1 or 2);
 * - partnership: category 5, a partner who recognizes the section 987 gain or
 *   loss of the partnership's FDE or FB (page 1 and Schedule C-1 only).
 * The entity's annual accounting period is the tax owner's tax year
 * (identifying-information::b01): the filer's 2025, or the period stated here.
 */
export type ForeignEntityTaxOwner =
  | { kind: "filer" }
  | {
      kind: "cfc";
      party: ForeignEntityParty;
      accountingPeriod: AccountingPeriod;
      form5471Category: 4 | 5;
    }
  | {
      kind: "cfp";
      party: ForeignEntityParty;
      accountingPeriod: AccountingPeriod;
      form8865Category: 1 | 2;
    }
  | { kind: "partnership"; party: ForeignEntityParty; accountingPeriod: AccountingPeriod };

export interface ForeignDisregardedEntityFactValue {
  /* Whose entity it is on a joint return. Absent: the taxpayer. */
  owner?: "taxpayer" | "spouse";
  unit: ForeignUnitKind;
  /* Line 1a: name and address on one line. */
  nameAndAddress: string;
  /* Line 1b(1): the entity's EIN. Never an SSN (identifying-numbers::b02). */
  ein?: string;
  /* Line 1b(2): the filer's reference ID for the entity, required when there is no EIN. */
  referenceId?: string;
  /* Line 1c, an FDE only: the country (or countries) and the entity type under local tax law. */
  countryAndEntityType?: string;
  /* Line 1d: the date or dates of organization, YYYY-MM-DD. */
  organizedOn?: string[];
  /* Line 1e, an FDE only: the date its classification as disregarded took effect, YYYY-MM-DD. */
  effectiveAsFdeOn?: string;
  /*
   * Schedule G line 3, an FDE only: the date the Form 8832 election to be
   * disregarded was made (filed), YYYY-MM-DD, when different from
   * `effectiveAsFdeOn` (26 CFR 301.7701-3(c)(1)(iii); face-page-2::b03).
   * Absent: `effectiveAsFdeOn` is used.
   */
  electionMadeOn?: string;
  /* Line 1f: the treaty and article, when treaty benefits were claimed for its income. */
  treatyArticle?: string;
  /* Line 1g: the two-letter country code of the principal business activity ("US" for the United States). */
  principalBusinessCountry: string;
  /* Line 1h: the six-digit code from the Instructions for Form 5471. */
  activityCode: string;
  /* Line 1i. */
  activity: string;
  /*
   * Line 1j: the three-letter ISO 4217 code ("USD" for an entity on DASTM,
   * or the functional currency of its controlled foreign corporation tax
   * owner when that is not the dollar: 26 CFR 1.985-1(b)(2)(ii)(B)(1)).
   */
  functionalCurrency: string;
  /* Line 2a: the branch office or agent in the United States, with its number, when there is one. */
  usBranchOrAgent?: string;
  /* Line 2b: who keeps the books and records, and where. */
  booksCustodian: string;
  taxOwner: ForeignEntityTaxOwner;
  /* Line 4: the direct (legal) owner, when it is not the tax owner (direct-owner-of-fde::b01). */
  directOwner?: ForeignEntityParty;
  /* The tax owner formed or acquired the entity this year: the Initial box. */
  formedOrAcquiredThisYear?: boolean;
  /* The tax owner terminated or disposed of the entity this year: the Final box. */
  terminatedOrDisposedThisYear?: boolean;
  /*
   * Another person files this entity's Form 8858 for the filer: a category 1
   * filer of Form 8865 (who-must-file::b04), or one filer for several under
   * "Multiple filers of the same information" (exceptions-to-filing-form-8858::b01).
   */
  anotherPersonFiles?: boolean;
  /* The entity uses the U.S. dollar approximate separate transactions method (line-1j-functional-currency::b01). */
  usesDastm?: boolean;
  /* Schedule C. */
  incomeStatement?: ForeignEntityIncomeStatement;
  /* Schedule C-1. */
  section987?: ForeignEntitySection987;
  /* Schedule F. */
  balanceSheet?: ForeignEntityBalanceSheet;
  /* Schedule G. */
  otherInformation?: ForeignEntityOtherInformation;
  /* Schedule H. */
  earnings?: ForeignEntityEarnings;
  /* Schedule J, one entry per row. Absent: no income taxes. */
  incomeTaxes?: ForeignEntityIncomeTax[];
}

export interface ForeignDisregardedEntityFact {
  key: string;
  /* The slug the key names: the entity, for Form 8858 and later Schedule M (Form 8858). */
  slug: string;
  value: ForeignDisregardedEntityFactValue;
}

const ENTITY_CATEGORY = "foreign";
const ENTITY_PREFIX = "foreign_disregarded_entity";

export function makeForeignDisregardedEntityFactKey(entitySlug: string): string {
  return `${ENTITY_PREFIX}.${entitySlug}`;
}

export function isForeignDisregardedEntityFactKey(key: string): boolean {
  const parts = key.split(".");
  return parts.length === 2 && parts[0] === ENTITY_PREFIX && parts[1] !== "";
}

/* The entity's slug of any key under foreign_disregarded_entity (its own fact, or a later Schedule M fact). */
export function foreignDisregardedEntitySlugOf(key: string): string | undefined {
  const [prefix, slug] = key.split(".");
  return prefix === ENTITY_PREFIX && slug !== undefined && slug !== "" ? slug : undefined;
}

/* Every entity fact, in the order recorded: the order of the Forms 8858. */
export function getForeignDisregardedEntityFacts(
  facts: ReadonlyArray<FactRow>,
): ForeignDisregardedEntityFact[] {
  return facts
    .filter((row) => row.category === ENTITY_CATEGORY && isForeignDisregardedEntityFactKey(row.key))
    .map((row) => ({
      key: row.key,
      slug: foreignDisregardedEntitySlugOf(row.key) as string,
      value: row.value as ForeignDisregardedEntityFactValue,
    }));
}
