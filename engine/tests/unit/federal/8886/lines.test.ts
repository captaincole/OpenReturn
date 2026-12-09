/*
 * Form 8886 layout rules (federal/8886/lines.ts) and the reportable transaction
 * fact kind. The instructions publish no example with tax amounts; the two
 * worked examples they give (item A and item B) are tests here.
 */

import { describe, expect, it } from "vitest";
import {
  getReportableTransactionFacts,
  isReportableTransactionFactKey,
  makeReportableTransactionFactKey,
  missingReportableTransactionAnswers,
} from "../../../../src/facts/index.js";
import {
  FORM_TAX_YEAR,
  TAX_RETURN_FORM,
  descriptionRows,
  einDigits,
  lastNameFirst,
  namesShownOnReturn,
  statementNumber,
  textRows,
  wholeDollars,
} from "../../../../src/federal/8886/lines.js";

describe("Form 8886 header", () => {
  it("item A example: 'statement number 1 of 3' (irs-8886-inst-2025::sec::item-a::b01)", () => {
    expect(statementNumber(0, 3)).toEqual({ number: 1, of: 3 });
    expect(statementNumber(2, 3)).toEqual({ number: 3, of: 3 });
  });

  it("item A stays blank with one Form 8886", () => {
    expect(statementNumber(0, 1)).toBeUndefined();
    expect(statementNumber(0, 0)).toBeUndefined();
  });

  it("item B example: the form number 'Form 1040' and the calendar year (item-b::b01)", () => {
    expect(TAX_RETURN_FORM).toBe("Form 1040");
    expect(String(FORM_TAX_YEAR)).toBe("2025");
  });

  it("an individual's name is last name, first name, middle initial", () => {
    expect(lastNameFirst("Vasha", "Merrowind", "K")).toBe("Merrowind, Vasha K");
    expect(lastNameFirst("Vasha", "Merrowind")).toBe("Merrowind, Vasha");
    expect(lastNameFirst(undefined, "Merrowind")).toBeUndefined();
  });

  it("a joint return names both spouses; the same last name prints once", () => {
    const taxpayer = { first: "Vasha", middleInitial: "K", last: "Merrowind" };
    expect(namesShownOnReturn(taxpayer, undefined)).toBe("Merrowind, Vasha K");
    expect(
      namesShownOnReturn(taxpayer, { first: "Oren", middleInitial: "L", last: "Merrowind" }),
    ).toBe("Merrowind, Vasha K & Oren L");
    expect(namesShownOnReturn(taxpayer, { first: "Oren", last: "Talvane" })).toBe(
      "Merrowind, Vasha K & Talvane, Oren",
    );
    expect(namesShownOnReturn(taxpayer, { first: "Oren" })).toBeUndefined();
  });
});

describe("Form 8886 amounts", () => {
  it("fees and lines 7b and 7d round to the nearest dollar", () => {
    expect(wholeDollars(62500.4)).toBe(62500);
    expect(wholeDollars(18749.5)).toBe(18750);
    expect(wholeDollars(0)).toBe(0);
    expect(wholeDollars(undefined)).toBeUndefined();
  });

  it("line 5c prints the nine digits of the EIN", () => {
    expect(einDigits("88-0001234")).toBe("880001234");
    expect(einDigits(undefined)).toBeUndefined();
  });
});

describe("Form 8886 description rows", () => {
  it("a row holds exactly its width; one more character starts the next row", () => {
    expect(textRows("abcde fghij", 11)).toEqual(["abcde fghij"]);
    expect(textRows("abcde fghijk", 11)).toEqual(["abcde", "fghijk"]);
  });

  it("a word longer than a row is cut at the row's width", () => {
    expect(textRows("abcdefghij", 4)).toEqual(["abcd", "efgh", "ij"]);
  });

  it("a line break starts a new row; an empty paragraph takes none", () => {
    expect(textRows("one\n\ntwo", 20)).toEqual(["one", "two"]);
  });

  it("text that needs exactly the paper's rows fits; one row more overflows", () => {
    expect(descriptionRows("a\nb\nc", 10, 3)).toEqual({ kind: "rows", rows: ["a", "b", "c"] });
    expect(descriptionRows("a\nb\nc\nd", 10, 3)).toEqual({ kind: "overflow", rowsNeeded: 4 });
  });
});

describe("reportable transaction fact", () => {
  const COMPLETE = {
    name: "A",
    initialYear: 2025,
    types: ["loss"],
    similarTransactions: 1,
    initialYearFiler: true,
    protectiveDisclosure: false,
    taxBenefits: ["capital_loss"],
    totalTaxBenefits: 0,
    benefitYears: 1,
    totalInvestment: 0,
    description: "A loss.",
  };
  const read = (value: unknown) =>
    getReportableTransactionFacts([
      { key: makeReportableTransactionFactKey("t"), value, category: "other" },
    ])[0];

  it("the key is reportable_transaction.<slug>", () => {
    expect(isReportableTransactionFactKey("reportable_transaction.t")).toBe(true);
    expect(isReportableTransactionFactKey("reportable_transaction.")).toBe(false);
    expect(isReportableTransactionFactKey("reportable_transaction.t.x")).toBe(false);
  });

  it("a complete transaction needs nothing more", () => {
    expect(read(COMPLETE).missing).toEqual([]);
  });

  it("line 3 is needed with box 2a or 2e only", () => {
    expect(read({ ...COMPLETE, types: ["listed"] }).missing).toEqual(["publishedGuidance"]);
    expect(read({ ...COMPLETE, types: ["transaction_of_interest"] }).missing).toEqual([
      "publishedGuidance",
    ]);
    expect(read({ ...COMPLETE, types: ["confidential"] }).missing).toEqual([]);
  });

  it("'Other' needs its description; an unknown kind or category is left out", () => {
    expect(read({ ...COMPLETE, taxBenefits: ["other"] }).missing).toEqual(["otherTaxBenefit"]);
    expect(read({ ...COMPLETE, taxBenefits: ["rebate"] }).missing).toEqual(["taxBenefits"]);
    expect(read({ ...COMPLETE, types: [] }).missing).toEqual(["types"]);
  });

  it("an answer of the wrong type is missing; a count below 1 is missing", () => {
    const wrong = read({ ...COMPLETE, totalTaxBenefits: "lots", similarTransactions: 0 });
    expect(wrong.missing).toEqual(["similarTransactions", "totalTaxBenefits"]);
  });

  it("each entity, fee recipient and party is checked on its own", () => {
    const value = {
      ...COMPLETE,
      entities: [{ type: "trust", name: "T", k1Received: true }],
      feeRecipients: [{ name: "F", address: { line1: "1 Main", city: "Reno", state: "NV" } }],
      parties: [{ name: "P" }],
    };
    expect(missingReportableTransactionAnswers(read(value).value)).toEqual([
      "entities.0.k1ReceivedDate",
      "feeRecipients.0.feesPaid",
      "feeRecipients.0.address.zip",
      "parties.0.description",
    ]);
  });

  it("a K-1 date must be YYYY-MM-DD; an EIN that is not nine digits is left out", () => {
    const entity = (extra: object) =>
      read({ ...COMPLETE, entities: [{ type: "trust", name: "T", ...extra }] });
    expect(entity({ k1Received: true, k1ReceivedDate: "3/14/2026" }).missing).toEqual([
      "entities.0.k1ReceivedDate",
    ]);
    expect(entity({ k1Received: true, k1ReceivedDate: "2026-03-14" }).missing).toEqual([]);
    expect(entity({ k1Received: false, ein: "12-345" }).value.entities[0].ein).toBeUndefined();
  });

  it("rejects prohibited upon-request placeholder statements in disclosure text fields", () => {
    for (const phrase of [
      "Information provided upon request",
      "Details available upon request.",
      "Information will be provided upon request",
      "Provided upon request",
      "Upon request",
      "Loss transaction. Details available upon request.",
    ]) {
      const parsed = read({ ...COMPLETE, description: phrase });
      expect(parsed.value.description).toBeUndefined();
      expect(parsed.missing).toEqual(["description"]);
    }

    const otherFields = read({
      ...COMPLETE,
      name: "Information provided upon request",
      taxBenefits: ["other"],
      otherTaxBenefit: "Details available upon request",
      parties: [{ name: "Broker", description: "Information will be furnished upon request." }],
    });
    expect(otherFields.missing).toEqual(["name", "otherTaxBenefit", "parties.0.description"]);
    expect(otherFields.value.name).toBeUndefined();
    expect(otherFields.value.otherTaxBenefit).toBeUndefined();
    expect(otherFields.value.parties[0].description).toBeUndefined();
  });

  it("allows ordinary prose mentioning 'upon request'", () => {
    for (const prose of [
      "The advisor refunds its fee upon request if the deferral is disallowed.",
      "The trustee distributes principal to the beneficiary upon request.",
      "Partnership distributes quarterly details available upon request of limited partners.",
    ]) {
      const parsed = read({ ...COMPLETE, description: prose });
      expect(parsed.value.description).toBe(prose);
      expect(parsed.missing).toEqual([]);
    }
  });

  it("requires 4-digit YYYY integers for initialYear", () => {
    for (const bad of [25, 999, 20250, 10000, 2025.5]) {
      const parsed = read({ ...COMPLETE, initialYear: bad });
      expect(parsed.value.initialYear).toBeUndefined();
      expect(parsed.missing).toEqual(["initialYear"]);
    }
    expect(read({ ...COMPLETE, initialYear: 1999 }).missing).toEqual([]);
  });

  it("validates initialYears for grouped transactions and rejects invalid or inconsistent entries", () => {
    const grouped = read({ ...COMPLETE, similarTransactions: 2, initialYears: [2024, 2022, 2022] });
    expect(grouped.value.initialYears).toEqual([2022, 2024]);
    expect(grouped.missing).toEqual([]);

    const singleDistinct = read({
      ...COMPLETE,
      similarTransactions: 1,
      initialYears: [2023, 2023],
    });
    expect(singleDistinct.value.initialYears).toEqual([2023]);
    expect(singleDistinct.missing).toEqual([]);

    const singleConflict = read({
      ...COMPLETE,
      similarTransactions: 1,
      initialYears: [2022, 2024],
    });
    expect(singleConflict.value.initialYears).toBeUndefined();
    expect(singleConflict.missing).toEqual(["initialYear"]);

    for (const bad of [[], [2023, 25], [2023, 20250]]) {
      const parsed = read({ ...COMPLETE, similarTransactions: 2, initialYears: bad });
      expect(parsed.value.initialYears).toBeUndefined();
      expect(parsed.missing).toEqual(["initialYear"]);
    }
  });
});
