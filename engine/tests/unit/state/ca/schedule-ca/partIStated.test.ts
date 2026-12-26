/*
 * Schedule CA (540) Part I: column A copies of the federal lines, the columns
 * B and C the taxpayer states (facts/kinds/caScheduleCaAdjustments.ts), and
 * line 2 column B from Form 1099-INT box 3 (state/ca/schedule-ca/partIStated.ts).
 * The base is the synthetic taxpayer jisao: Form 540 line 14 is 3,300 and line
 * 16 is 14,100.
 */

import { describe, expect, it } from "vitest";
import {
  CA_HSA_EARNINGS_KEYS,
  CA_SCHEDULE_CA_STATED_ADDITIONS,
  CA_SCHEDULE_CA_STATED_SUBTRACTIONS,
  CA_SCHEDULE_CA_TEXT_KEYS,
  caScheduleCaAdditionKey,
  caScheduleCaSubtractionKey,
  makeInterestFactKey,
} from "../../../../../src/facts/index.js";
import type { ScheduleCaFilingInfo } from "../../../../../src/state/ca/schedule-ca/filingInfo.js";
import {
  partIStatedBindings,
  treasuryInterestColumnB,
} from "../../../../../src/state/ca/schedule-ca/partIStated.js";
import { jisao, run, stated, withFacts } from "./helpers.js";

const withInterest = (amount: number) => ({ amount, taxExemptInterest: 900 });
const LINE_14 = "form-540.line.14_ca_adjustments_subtractions";
const LINE_16 = "form-540.line.16_ca_adjustments_additions";

/* The schedule's field of a stated Part I line and column. */
function fieldOf(line: string, column: "subtractions" | "additions"): string {
  const page = line.startsWith("c24")
    ? 3
    : line.startsWith("c")
      ? 2
      : line.startsWith("b8")
        ? 1
        : 0;
  return `schedule-ca.${page}.line.${line}_${column}`;
}

/* A Section C line lowers line 27 (line 10 less line 26); Sections A and B raise it. */
const sectionC = (line: string) => line.startsWith("c");

/* Calls one binding with a plain form and info. */
function bind(field: string, form: Record<string, unknown>, info: Partial<ScheduleCaFilingInfo>) {
  const binding = (partIStatedBindings as Record<string, unknown>)[field] as (
    form: Record<string, unknown>,
    info: Partial<ScheduleCaFilingInfo>,
  ) => unknown;
  return binding(form, info);
}

describe("Part I stated columns reach Form 540 lines 14 and 16", () => {
  const partI = (line: string) => !line.startsWith("p2_");

  for (const line of CA_SCHEDULE_CA_STATED_SUBTRACTIONS.filter(partI)) {
    it(`line ${line}, column B`, () => {
      const key = caScheduleCaSubtractionKey(line);
      const without = jisao.facts.filter((fact) => fact.key !== key);
      const base = run(without);
      const after = run([...without, stated(key, 100)]);
      const field = fieldOf(line, "subtractions");
      const before = Number(base.value(field) ?? 0);
      expect(after.value(field)).toBe(before + 100);
      const change = sectionC(line) ? -100 : 100;
      expect(after.value(LINE_14)).toBe(Number(base.value(LINE_14)) + change);
    });
  }

  for (const line of CA_SCHEDULE_CA_STATED_ADDITIONS.filter(partI)) {
    it(`line ${line}, column C`, () => {
      const key = caScheduleCaAdditionKey(line);
      const without = jisao.facts.filter((fact) => fact.key !== key);
      // 0, not absent: line 2b waits for its answer beside her tax-exempt interest.
      const answer = (amount: number) => stated(key, line === "2b" ? withInterest(amount) : amount);
      const base = run([...without, answer(0)]);
      const after = run([...without, answer(100)]);
      const field = fieldOf(line, "additions");
      const before = Number(base.value(field) ?? 0);
      expect(after.value(field)).toBe(before + 100);
      const change = sectionC(line) ? -100 : 100;
      expect(after.value(LINE_16)).toBe(Number(base.value(LINE_16)) + change);
    });
  }
});

describe("no stated facts, nothing changes", () => {
  it("jisao without her California answers keeps only what the engine figures", () => {
    // The HSA earnings and line 2b column C stay, at 0: required answers, not stated differences.
    const hsaEarnings = new Set<string>(Object.values(CA_HSA_EARNINGS_KEYS));
    const facts = jisao.facts.filter(
      (fact) => !fact.key.startsWith("ca_540.schedule_ca.") || hsaEarnings.has(fact.key),
    );
    const { value } = run([...facts, stated(caScheduleCaAdditionKey("2b"), withInterest(0))]);
    expect(value("schedule-ca.0.line.2b_subtractions")).toBe(1800);
    expect(value("schedule-ca.0.line.2b_additions")).toBeUndefined();
    expect(value("schedule-ca.1.line.b8b_subtractions")).toBeUndefined();
    // Line 14: the Treasury interest; line 16: HSA employer money and alimony.
    expect(value(LINE_14)).toBe(1800);
    expect(value(LINE_16)).toBe(1500 + 12000);
  });

  it("a 0 states no difference and prints nothing", () => {
    const { value } = run(
      withFacts(jisao.facts, [stated(caScheduleCaAdditionKey("2b"), withInterest(0))]),
    );
    expect(value("schedule-ca.0.line.2b_additions")).toBeUndefined();
  });
});

describe("line 2 column B: U.S. obligations", () => {
  it("is the 1099-INT box 3 total", () => {
    expect(
      treasuryInterestColumnB({
        treasuryInterest: 1800,
        educationExclusion: 0,
        statedOther: undefined,
      }),
    ).toBe(1800);
  });

  it("leaves out the Form 8815 exclusion, which is not in column A", () => {
    expect(
      treasuryInterestColumnB({
        treasuryInterest: 1800,
        educationExclusion: 500,
        statedOther: 200,
      }),
    ).toBe(1500);
  });

  it("is never below 0 and blank with nothing to take out", () => {
    expect(
      treasuryInterestColumnB({
        treasuryInterest: 300,
        educationExclusion: 500,
        statedOther: undefined,
      }),
    ).toBeUndefined();
  });

  it("waits while a 1099-INT waits for its exchange rate", () => {
    expect(bind("0.line.2b_subtractions", {}, { caTreasuryInterest: "waits" })).toBeUndefined();
  });
});

describe("column A copies the federal line", () => {
  const copies: Array<[string, string]> = [
    ["0.line.1b_federal", "form-1040.line.1b"],
    ["0.line.1d_federal", "form-1040.line.1d"],
    ["0.line.1e_federal", "form-1040.line.1e"],
    ["0.line.1h_federal", "form-1040.line.1h_amount"],
    ["0.line.2a_federal", "form-1040.line.2a"],
    ["0.line.b1_federal", "schedule-1.0.line.1"],
    ["1.line.b8g_federal", "schedule-1.0.line.8g"],
    ["1.line.b8j_federal", "schedule-1.0.line.8j"],
    ["1.line.b8l_federal", "schedule-1.0.line.8l"],
    ["1.line.b8m_federal", "schedule-1.0.line.8m"],
    ["1.line.b8q_federal", "schedule-1.0.line.8q"],
    ["1.line.b8r_federal", "schedule-1.0.line.8r"],
    ["1.line.b8s_federal", "schedule-1.0.line.8s"],
    ["1.line.b8t_federal", "schedule-1.0.line.8t"],
    ["1.line.b8u_federal", "schedule-1.0.line.8u"],
    ["1.line.b8v_federal", "schedule-1.0.line.8v"],
    ["3.line.c24b_federal", "schedule-1.1.line.24b"],
    ["3.line.c24c_federal", "schedule-1.1.line.24c"],
    ["3.line.c24g_federal", "schedule-1.1.line.24g"],
    ["3.line.c24k_federal", "schedule-1.1.line.24k"],
    ["3.line.c24z_federal", "schedule-1.1.line.24z"],
  ];
  for (const [field, federal] of copies) {
    it(`${field} copies ${federal}; blank when it is 0 or blank`, () => {
      expect(bind(field, { [federal]: 1234 }, {})).toBe(1234);
      expect(bind(field, { [federal]: 0 }, {})).toBeUndefined();
      expect(bind(field, {}, {})).toBeUndefined();
    });
  }
});

describe("lines by rule", () => {
  it("line 1 column B is the state refund of column A", () => {
    expect(bind("0.line.b1_subtractions", { "0.line.b1_federal": 840 }, {})).toBe(840);
    expect(bind("0.line.b1_subtractions", {}, {})).toBeUndefined();
  });

  it("line 24c column B is blank: California conforms", () => {
    expect(bind("3.line.c24c_subtractions", { "3.line.c24c_federal": 5000 }, {})).toBeUndefined();
  });

  it("line 25 column C adds lines 24b, 24f, 24g and 24z", () => {
    const form = {
      "3.line.c24b_additions": 10,
      "3.line.c24f_additions": 20,
      "3.line.c24g_additions": 30,
      "3.line.c24z_additions": 40,
    };
    expect(bind("3.line.c25_additions", form, {})).toBe(100);
    expect(bind("3.line.c25_additions", {}, {})).toBeUndefined();
  });

  it("line 24z's type is Schedule 1's, else the stated type with a stated amount", () => {
    const info = {
      caStatedAmounts: { subtractions: { c24z: 75 }, additions: {} },
      caLine24zDescription: "Jury pay given back",
    };
    expect(bind("3.line.c24z_income_type", { "schedule-1.1.line.24z_type": "Fees" }, info)).toBe(
      "Fees",
    );
    expect(bind("3.line.c24z_income_type", {}, info)).toBe("Jury pay given back");
    expect(bind("3.line.c24z_income_type", {}, { caLine24zDescription: "x" })).toBeUndefined();
  });

  it("line 1h's type adds the stated item's type", () => {
    const facts = withFacts(jisao.facts, [
      stated(caScheduleCaSubtractionKey("1h"), 900),
      stated(CA_SCHEDULE_CA_TEXT_KEYS.line1hDescription, "Ridesharing benefits"),
    ]);
    const { value } = run(facts);
    expect(value("schedule-ca.0.line.1h_subtractions")).toBe(900);
    // jisao's employer HSA contribution is line 1h's other item (column C).
    expect(value("schedule-ca.0.line.1h_income_type")).toBe(
      "Employer HSA contribution, Ridesharing benefits",
    );
    expect(value("schedule-ca.0.line.1z_subtractions")).toBe(900);
  });

  it("line 1z column B keeps its reason with no row amount", () => {
    expect(run(jisao.facts).gap("schedule-ca.0.line.1z_subtractions")).toBe(true);
  });
});

it.each([0.49, 0.5])(
  "adds both sources of exempt interest before rounding with a fraction of %s",
  (fraction) => {
    const { value } = run(
      withFacts(jisao.facts, [
        stated(
          makeInterestFactKey("treasury-direct"),
          { payerName: "U.S. Treasury", box3: 1800 + fraction },
          "investment_income",
        ),
        stated(caScheduleCaSubtractionKey("2b"), 100 + fraction),
      ]),
    );
    // $1,900.98 and $1,901.00 both round to $1,901. Other subtractions are $1,500.
    expect(value("schedule-ca.0.line.2b_subtractions")).toBe(1901);
    expect(value(LINE_14)).toBe(3401);
  },
);
