/*
 * The Forms 8283 of a return: which rows each printed form holds. Pure
 * functions; the resolver stores the result and spec.ts prints one form each.
 *
 * DECISION (2026-11-29, by the author, 8283-1): more gifts than a part prints
 * go on another Form 8283, not on an attached statement. The Section A header
 * says "If you need more space, attach a statement" (irs-8283-face-2025::sec::face-header::b01);
 * the instructions say "You must file one or more Forms 8283"
 * (irs-8283-inst-2025::sec::who-must-file::b01) and "File a separate Form 8283,
 * Section B, for: Each donee; and Each item of property, except for an item
 * that is part of a group of similar items given to the same donee"
 * (::section-b::b01). The engine prints forms, never statements, so one rule
 * covers both sections: Section A takes four rows a form, and a Section B group
 * of more than three items to one donee goes on to another form.
 */

import type { NoncashGiftFactValue, NoncashGiftPassThrough } from "../../facts/index.js";
import { groupKeyOf, type Form8283Row } from "./rows.js";

/* Section A has rows A–D. */
export const ROWS_PER_FORM = 4;
/* Section B line 3 has rows A–C. */
export const SECTION_B_ROWS = 3;
/* Line 2a: "Art (contribution of $20,000 or more)"; line 2c: less than $20,000. */
export const ART_BOX_LIMIT = 20000;

export type SectionBBox =
  "2a" | "2b" | "2c" | "2d" | "2e" | "2f" | "2g" | "2h" | "2i" | "2j" | "2k" | "2l";

/* One Form 8283's Section B: one item, or up to three items of one group to one donee. */
export interface SectionBPage {
  box: SectionBBox;
  rows: Form8283Row[];
}

export interface Form8283Copy {
  /* The entity that made the gifts on this form; absent for the taxpayer's own gifts. */
  entity?: NoncashGiftPassThrough;
  sectionA: Form8283Row[];
  sectionB?: SectionBPage;
}

/*
 * Line 2: the box for the kind of property (irs-8283-inst-2025::sec::line-2::b01–b02).
 * Art is box a when the item's or group's deduction is $20,000 or more, else c.
 * A publicly traded security reaches Section B only as a partial interest;
 * it is a security, box f. Inventory and "other" property are box l.
 *
 * A member of a pass-through entity checks the entity's box: "Members of a
 * pass-through entity should check the same box as indicated on the Form 8283
 * received from the contributing entity" (::line-2::b03). The kind of property
 * is the entity's; for art, the $20,000 test reads the entity's total appraised
 * FMV (column (c), from the entity's form), not the member's share. Until the
 * member states it, the member's form waits for column (c) (sectionBMissing.ts).
 */
const artAmount = (row: Form8283Row): number =>
  row.gift.passThrough?.totalAppraisedValue ?? row.groupDeduction;

export function lineTwoBox(row: Form8283Row): SectionBBox {
  const byType: Record<NoncashGiftFactValue["propertyType"], SectionBBox> = {
    art: artAmount(row) >= ART_BOX_LIMIT ? "2a" : "2c",
    conservation: "2b",
    real_estate: "2d",
    equipment: "2e",
    publicly_traded_security: "2f",
    other_security: "2f",
    collectible: "2g",
    intellectual_property: "2h",
    vehicle: "2i",
    clothing_household: "2j",
    digital_asset: "2k",
    inventory: "2l",
    other: "2l",
  };
  return byType[row.gift.propertyType];
}

const entityKeyOf = (gift: NoncashGiftFactValue): string =>
  gift.passThrough
    ? `${gift.passThrough.entityName.trim()}|${gift.passThrough.identifyingNumber.trim()}`
    : "";

const doneeKeyOf = (gift: NoncashGiftFactValue): string => {
  const { name, street, city, state, zip } = gift.donee;
  return [name, street, city, state, zip].map((part) => part.trim().toLowerCase()).join("|");
};

function chunk<T>(items: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let start = 0; start < items.length; start += size) {
    out.push(items.slice(start, start + size));
  }
  return out;
}

/*
 * Section B's forms: one for each donee and each item, or each group of
 * similar items to one donee (::section-b::b01), and one for each line 2 box
 * (::line-2::b01: "Complete as many separate Forms 8283 as necessary so that
 * only one box has to be checked"). Units keep the order their first gift was recorded.
 */
export function sectionBPages(rows: Form8283Row[]): SectionBPage[] {
  const units = new Map<string, Form8283Row[]>();
  for (const row of rows) {
    const key = [doneeKeyOf(row.gift), groupKeyOf(row), lineTwoBox(row)].join("#");
    units.set(key, [...(units.get(key) ?? []), row]);
  }
  return [...units.values()].flatMap((unit) =>
    chunk(unit, SECTION_B_ROWS).map((pageRows) => ({
      box: lineTwoBox(pageRows[0]),
      rows: pageRows,
    })),
  );
}

/* The entities in order: the taxpayer's own gifts first, then each entity as first recorded. */
function entityOrder(rows: Form8283Row[]): string[] {
  const keys = new Set<string>(rows.some((row) => !row.gift.passThrough) ? [""] : []);
  for (const row of rows) keys.add(entityKeyOf(row.gift));
  return [...keys];
}

/*
 * The forms of one entity (or of the taxpayer's own gifts): form i holds the
 * i-th four Section A rows and the i-th Section B page. Each entity's gifts
 * take their own forms (irs-8283-inst-2025::sec::business-entities::b03:
 * "submit separate Forms 8283 for each entity's contribution").
 */
function entityCopies(sectionA: Form8283Row[], sectionB: Form8283Row[]): Form8283Copy[] {
  const entity = (sectionA[0] ?? sectionB[0]).gift.passThrough;
  const aChunks = chunk(sectionA, ROWS_PER_FORM);
  const bPages = sectionBPages(sectionB);
  const count = Math.max(aChunks.length, bPages.length);
  return Array.from({ length: count }, (_, index) => ({
    ...(entity ? { entity } : {}),
    sectionA: aChunks[index] ?? [],
    ...(bPages[index] ? { sectionB: bPages[index] } : {}),
  }));
}

/* Every Form 8283 of the return; one empty form when no gift is listed. */
export function buildCopies(sectionA: Form8283Row[], sectionB: Form8283Row[]): Form8283Copy[] {
  const keys = entityOrder([...sectionA, ...sectionB]);
  const copies = keys.flatMap((key) =>
    entityCopies(
      sectionA.filter((row) => entityKeyOf(row.gift) === key),
      sectionB.filter((row) => entityKeyOf(row.gift) === key),
    ),
  );
  return copies.length > 0 ? copies : [{ sectionA: [] }];
}
