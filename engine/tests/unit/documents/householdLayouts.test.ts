/* The layouts of a W-2, a 1099-INT, a 1099-R and a 1098: each prints and records its value, whole. */

import { describe, expect, it } from "vitest";
import { drawnProblems, notRecorded } from "../../helpers/drawnValues.js";
import { interestLetter } from "../../scenarios/documents/bankInterestLetter.js";
import { distributionCustodian } from "../../scenarios/documents/custodianStatement.js";
import { mortgageIrs } from "../../scenarios/documents/form1098.js";
import { interestIrs } from "../../scenarios/documents/form1099Int.js";
import { distributionIrs } from "../../scenarios/documents/form1099R.js";
import { w2Irs } from "../../scenarios/documents/formW2.js";
import { w2FourUp } from "../../scenarios/documents/formW2FourUp.js";
import { w2Stacked } from "../../scenarios/documents/formW2Stacked.js";
import { drawDocument, type DrawLayout } from "../../scenarios/documents/layout.js";
import { mortgageServicer } from "../../scenarios/documents/mortgageServicerLetter.js";
import type { PrintedW2 } from "../../scenarios/documents/printedW2.js";
import { earningsRows, summaryColumns } from "../../scenarios/documents/w2EarningsSummary.js";
import * as made from "./householdValues.js";
import * as wages from "./w2Values.js";

interface Case {
  name: string;
  draw: () => ReturnType<typeof drawDocument>;
  value: object;
  parties: typeof made.PARTIES;
  notPrinted: string[];
  copies: number;
}

function cases<Value extends object>(
  name: string,
  layout: DrawLayout<Value>,
  values: Array<Value & { corrected?: boolean }>,
  { notPrinted = [], copies = 1 }: { notPrinted?: string[]; copies?: number } = {},
): Case[] {
  return values.map((value, index) => {
    /* The full values are the corrected ones; they go with the long names. */
    const parties = value.corrected ? made.LONG_PARTIES : made.PARTIES;
    const draw = () => drawDocument(layout, value, parties, 2025);
    return { name: `${name}, value ${index + 1}`, draw, value, parties, notPrinted, copies };
  });
}

/* A W-2 prints no phone and no account number; only the stacked one has a summary. */
const W2_LEAVES_OUT = ["issuer.phone", "accountNumber", "earnings"];
const W2_VALUES = [wages.W2, wages.W2_MOVE, wages.W2_FULL];

const CASES: Case[] = [
  ...cases("W-2 irs", w2Irs, W2_VALUES, { notPrinted: W2_LEAVES_OUT }),
  ...cases("W-2 four-up", w2FourUp, W2_VALUES, { notPrinted: W2_LEAVES_OUT, copies: 4 }),
  ...cases("W-2 stacked", w2Stacked, [...W2_VALUES, wages.W2_GROSS, wages.W2_FULL_GROSS], {
    notPrinted: W2_LEAVES_OUT.slice(0, 2),
    copies: 3,
  }),
  ...cases("1099-INT irs", interestIrs, [made.INTEREST, made.INTEREST_FULL]),
  ...cases("1099-INT letter", interestLetter, [
    made.INTEREST,
    made.INTEREST_ACCOUNTS,
    made.INTEREST_FULL_ACCOUNTS,
  ]),
  ...cases("1099-R irs", distributionIrs, [
    made.DISTRIBUTION,
    made.DISTRIBUTIONS,
    made.DISTRIBUTION_FULL,
  ]),
  ...cases("1099-R custodian", distributionCustodian, [
    made.DISTRIBUTION,
    made.DISTRIBUTIONS,
    made.DISTRIBUTION_FULL,
  ]),
  ...cases("1098 irs", mortgageIrs, [made.MORTGAGE, made.MORTGAGE_FULL], {
    notPrinted: ["account"],
  }),
  ...cases("1098 servicer", mortgageServicer, [
    made.MORTGAGE,
    made.MORTGAGE_ESCROW,
    made.MORTGAGE_FULL,
  ]),
];

describe.each(CASES)("$name", ({ draw, value, parties, notPrinted, copies }) => {
  it("draws every value and nothing else, with no overlap", async () => {
    const { drawn } = await draw();
    expect(drawnProblems(drawn, value, parties, notPrinted)).toEqual([]);
    expect(await notRecorded(draw, parties)).toEqual([]);
    const box1 = drawn.filter(({ field }) => field === "box1");
    expect(box1).toHaveLength(copies);
  });

  it("gives the same bytes each time", async () => {
    const [first, second] = [await draw(), await draw()];
    expect(Buffer.from(first.pdf).equals(Buffer.from(second.pdf))).toBe(true);
  });
});

describe("the check itself", () => {
  it("finds a missing value, a wrong digit, an unknown field and an overlap", async () => {
    const { drawn } = await drawDocument(interestIrs, made.INTEREST, made.PARTIES, 2025);
    const box1 = drawn.filter(({ field }) => field === "box1");
    const others = drawn.filter(({ field }) => field !== "box1");
    const problemsOf = (changed: typeof drawn) =>
      drawnProblems(changed, made.INTEREST, made.PARTIES);
    expect(problemsOf(others)).toEqual(["not drawn: box1 = 1688.41"]);
    const wrong = { ...box1[0], text: "$ 1,688.14" };
    expect(problemsOf([...others, wrong])).toHaveLength(1);
    const unknown = { ...box1[0], field: "box99" };
    /* An unknown value on top of a known one: two problems. */
    expect(problemsOf([...drawn, unknown])).toHaveLength(2);
  });
});

describe("a W-2 with more than one page holds", () => {
  it("prints the fifth code on a second form with the wages left blank", async () => {
    const { drawn } = await drawDocument(w2Irs, wages.W2_FULL, made.LONG_PARTIES, 2025);
    const pageOf = (field: string) => drawn.filter((entry) => entry.field === field)[0].page;
    expect(pageOf("box12.3.code")).toBe(1);
    expect(pageOf("box12.4.code")).toBe(2);
    expect(drawn.filter(({ field, page }) => field === "box1" && page > 1)).toEqual([]);
    expect(drawn.some(({ field, page }) => field === "recipient.tin" && page === 2)).toBe(true);
  });
});

describe("the earnings summary", () => {
  const cents = (dollars: number) => Math.round(dollars * 100);

  function columnTotals(w2: PrintedW2): number[] {
    const rows = earningsRows(w2, 2025);
    return summaryColumns(w2).map((_, column) =>
      rows.reduce((total, { label, cells }) => {
        const amount = cents(cells[column] ?? 0);
        return label.startsWith("Less") ? total - amount : total + amount;
      }, 0),
    );
  }

  it("ends each column at its box, whatever the details", () => {
    const pension: PrintedW2 = {
      employerName: "",
      employerEin: "",
      box1: 9120.33,
      box2: 0,
      box5: 40,
    };
    const values = [
      wages.W2,
      wages.W2_MOVE,
      wages.W2_GROSS,
      wages.W2_FULL,
      wages.W2_FULL_GROSS,
      pension,
    ];
    for (const w2 of values)
      expect(columnTotals(w2)).toEqual(summaryColumns(w2).map(({ amount }) => cents(amount)));
  });

  it("needs no other items when the details explain the boxes", () => {
    const labels = earningsRows(wages.W2_GROSS, 2025).map(({ label }) => label);
    expect(labels).toEqual([
      "Gross pay",
      "Plus group-term life (Box 12, code C)",
      "Less medical, dental and vision (Cafe 125)",
      "Less dependent care FSA (Cafe 125)",
      "Less 401(k) (Box 12, code D)",
      "Less wages over the Social Security limit",
    ]);
  });
});

describe("a document that contradicts itself is an error", () => {
  it("rejects accounts that do not add up to the boxes", async () => {
    const value = { ...made.INTEREST_ACCOUNTS, box1: 2912.78 };
    await expect(drawDocument(interestLetter, value, made.PARTIES, 2025)).rejects.toThrow("box1");
  });

  it("rejects an escrow account that does not balance", async () => {
    const { account } = made.MORTGAGE_ESCROW;
    const value = { ...made.MORTGAGE_ESCROW, account: { ...account!, propertyTax: 11482.61 } };
    await expect(drawDocument(mortgageServicer, value, made.PARTIES, 2025)).rejects.toThrow(
      "property tax",
    );
  });
});
