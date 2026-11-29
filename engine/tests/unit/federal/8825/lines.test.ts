/*
 * Form 8825's own arithmetic (federal/8825/lines.ts). The instructions publish
 * no example with numbers, so these are limit tests: each total equals its
 * parts, the rounding of a stated amount, the sign of line 20b in line 23, the
 * page 2 count and the property letters.
 */

import { describe, expect, it } from "vitest";
import type {
  EntityRentalEntityValue,
  EntityRentalPropertyValue,
} from "../../../../src/facts/index.js";
import {
  EXPENSE_LINES,
  form8825Totals,
  isPropertyTypeComplete,
  otherInformationText,
  pageTwoCount,
  propertyColumn,
  propertyLetter,
  propertyTypeText,
} from "../../../../src/federal/8825/lines.js";
import { isEntityComplete, isPropertyComplete } from "../../../../src/federal/8825/rows.js";

const property = (value: Partial<EntityRentalPropertyValue> = {}): EntityRentalPropertyValue => ({
  address: "1 Test Way, Austin, TX 78701",
  propertyType: 1,
  fairRentalDays: 365,
  personalUseDays: 0,
  grossRents: 12000,
  expenses: {},
  ...value,
});

const entity = (value: Partial<EntityRentalEntityValue> = {}): EntityRentalEntityValue => ({
  name: "Test Rentals LP",
  ein: "00-0000001",
  ...value,
});

describe("one property's column (face-page-1::b01, ::b02)", () => {
  it("line 2c adds 2a and 2b; line 18 adds lines 3 to 17; line 19 is 2c less 18", () => {
    const expenses = Object.fromEntries(EXPENSE_LINES.map(({ key }, index) => [key, index + 1]));
    const column = propertyColumn(property({ otherIncome: 500, expenses }));
    expect(column.line2c).toBe(12500);
    expect(column.line18).toBe(91); // 1 + 2 + ... + 13
    expect(column.line19).toBe(12500 - 91);
  });

  it("rounds each stated amount to the nearest dollar, and adds the rounded lines", () => {
    const column = propertyColumn(
      property({ grossRents: 1000.5, expenses: { interest: 100.49, repairs: 100.49 } }),
    );
    expect(column.line2a).toBe(1001);
    expect(column.expenses).toEqual({ interest: 100, repairs: 100 });
    expect(column.line18).toBe(200);
    expect(column.line19).toBe(801);
  });

  it("an absent line 2b and absent expenses print blank; line 19 is then line 2c", () => {
    const column = propertyColumn(property());
    expect(column.line2b).toBeUndefined();
    expect(column.expenses).toEqual({});
    expect(column.line18).toBeUndefined();
    expect(column.line19).toBe(12000);
  });

  it("a stated 0 prints 0", () => {
    const column = propertyColumn(property({ otherIncome: 0, expenses: { insurance: 0 } }));
    expect(column.line2b).toBe(0);
    expect(column.line18).toBe(0);
  });

  it("a loss: expenses more than income make line 19 negative", () => {
    expect(propertyColumn(property({ expenses: { depreciation: 15000 } })).line19).toBe(-3000);
  });
});

describe("lines 20a to 23 (face-page-1::b02, ::b03)", () => {
  const columns = [
    propertyColumn(property({ grossRents: 10000, expenses: { repairs: 4000 } })),
    propertyColumn(property({ grossRents: 6000, otherIncome: 250, expenses: { insurance: 8000 } })),
  ];

  it("line 20a adds every line 2c and line 20b every line 18", () => {
    const totals = form8825Totals(columns, entity());
    expect(totals.line20a).toBe(16250);
    expect(totals.line20b).toBe(12000);
  });

  it("line 23 combines 20a, minus 20b (printed in parentheses), 21 and 22a", () => {
    const totals = form8825Totals(
      columns,
      entity({
        form4797RentalGain: -1500,
        passThroughSources: [{ name: "A", ein: "00-0000002", netRentalIncome: 700 }],
      }),
    );
    expect(totals.line23).toBe(16250 - 12000 - 1500 + 700);
  });

  it("line 23 equals line 19 summed over the properties when 21 and 22a are blank", () => {
    const totals = form8825Totals(columns, entity());
    expect(totals.line23).toBe(columns[0].line19 + columns[1].line19);
  });

  it("line 22a keeps the K-1 cents while adding and rounds the total", () => {
    const totals = form8825Totals(
      [],
      entity({
        passThroughSources: [
          { name: "A", ein: "00-0000002", netRentalIncome: 100.4 },
          { name: "B", ein: "00-0000003", netRentalIncome: 100.4 },
        ],
      }),
    );
    expect(totals.line22a).toBe(201);
    expect(totals.line23).toBe(201);
  });

  it("no property and no other amount: every total is blank", () => {
    expect(form8825Totals([], entity())).toEqual({
      line20a: undefined,
      line20b: undefined,
      line21: undefined,
      line22a: undefined,
      line23: undefined,
    });
  });

  it("a partnership with only K-1 rental income: lines 20a and 20b blank, line 23 from 22a", () => {
    const totals = form8825Totals(
      [],
      entity({ passThroughSources: [{ name: "A", ein: "00-0000002", netRentalIncome: -950 }] }),
    );
    expect([totals.line20a, totals.line20b, totals.line23]).toEqual([undefined, undefined, -950]);
  });
});

describe("pages and letters (general-instructions::b01)", () => {
  it("page 1 holds four properties; each page 2 four more", () => {
    expect([0, 1, 4, 5, 8, 9, 12, 13].map(pageTwoCount)).toEqual([1, 1, 1, 1, 1, 2, 2, 3]);
  });

  it("letters run A to Z, then AA to ZZ, and stop past the two-letter box", () => {
    expect([0, 4, 25, 26, 27, 51, 52, 701].map(propertyLetter)).toEqual([
      "A",
      "E",
      "Z",
      "AA",
      "AB",
      "AZ",
      "BA",
      "ZZ",
    ]);
    expect(propertyLetter(702)).toBeUndefined();
  });
});

describe("line 1 columns (b) and (c) (line-1::b02; DECISIONS.md 8825-1)", () => {
  it("code 8 prints with its description and needs one", () => {
    expect(propertyTypeText(property({ propertyType: 8, otherTypeDescription: "Billboard" }))).toBe(
      "8 Billboard",
    );
    expect(isPropertyTypeComplete(property({ propertyType: 8 }))).toBe(false);
    expect(isPropertyTypeComplete(property({ propertyType: 9 }))).toBe(false);
    expect(isPropertyTypeComplete(property({ propertyType: 6 }))).toBe(true);
  });

  it("column (c) prints each code with its description, blank with none", () => {
    expect(otherInformationText(property())).toBeUndefined();
    expect(
      otherInformationText(
        property({
          otherInformation: [{ code: "B", description: "1031 exchange" }, { code: "G" }],
        }),
      ),
    ).toBe("B 1031 exchange; G");
  });
});

describe("answers that are not complete wait", () => {
  it("a property needs its address, type, days and gross rents", () => {
    expect(isPropertyComplete(property())).toBe(true);
    expect(isPropertyComplete(property({ address: " " }))).toBe(false);
    expect(isPropertyComplete(property({ fairRentalDays: 1.5 }))).toBe(false);
    expect(isPropertyComplete({ ...property(), grossRents: undefined as unknown as number })).toBe(
      false,
    );
    expect(isPropertyComplete(property({ otherInformation: [{ code: "E" as "A" }] }))).toBe(false);
  });

  it("the entity needs its name and a nine-digit EIN", () => {
    expect(isEntityComplete(entity())).toBe(true);
    expect(isEntityComplete(entity({ ein: "12-345" }))).toBe(false);
    expect(isEntityComplete(entity({ name: "" }))).toBe(false);
    expect(
      isEntityComplete(
        entity({ passThroughSources: [{ name: "A", ein: "1", netRentalIncome: 1 }] }),
      ),
    ).toBe(false);
  });
});
