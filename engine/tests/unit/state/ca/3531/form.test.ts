/*
 * FTB 3531 on a whole return: who files, what it asks, line 8a with and
 * without Schedule P (540), the gaps, the credit owner line, Form 540 lines
 * 43 to 45 and 63, and "no facts, nothing changes". The synthetic balwer and
 * elyndria scenarios are the bases.
 */

import { describe, expect, it } from "vitest";
import {
  CA_COMPETES_KEYS,
  CA_CREDIT_LIMITATION_KEYS,
  CA_DISREGARDED_ENTITY_CREDIT_KEYS,
} from "../../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../../src/facts/rows.js";
import { balwerScenario as balwer } from "../../../../scenarios/synthetic/balwer/index.js";
import { elyndriaScenario as elyndria } from "../../../../scenarios/synthetic/elyndria/index.js";
import {
  competesRows,
  evaluate,
  isGap,
  reasonOf,
  replacing,
  withDecision,
  withoutCompetes,
} from "./helpers.js";

const rows = competesRows(elyndria);
const K1 = {
  entityName: "Delta Breeze Robotics LP",
  entityIdType: "fein" as const,
  entityId: "843531907",
  agreementNumber: "240918-0001",
  yearEarned: 2025,
};
const AGREEMENT = { agreementNumber: "250101-0001", milestonesFromMoreThanOneYear: false };
/* elyndria without her PTE and Colorado credits: one credit, no Schedule P. */
const aloneFacts = elyndria.facts.filter(
  (fact) => !fact.key.startsWith("ca_pte") && !fact.key.startsWith("other_state"),
);
const noCompetes = withoutCompetes(aloneFacts);

describe("FTB 3531 who files", () => {
  it("files with balwer's and elyndria's credits and asks nothing", () => {
    for (const scenario of [balwer, elyndria]) {
      const run = evaluate(scenario, scenario.facts);
      expect(run.files("form-3531")).toBe(true);
      expect(run.missing).toEqual([]);
    }
  });

  it("files with an agreement, a K-1 credit, a carryover or a recapture alone", () => {
    const cases = [
      [rows.agreement("own", { ...AGREEMENT, creditEarned: 3000 }), rows.carryovers([])],
      [rows.passThrough("k1", { ...K1, credit: 900 }), rows.carryovers([])],
      [rows.carryovers([{ agreementNumber: "230101-0001", yearEarned: 2023, amount: 800 }])],
      [rows.recapture({ recaptured: 2000, previouslyUsed: 1500 }), rows.carryovers([])],
    ];
    for (const extra of cases) {
      const run = evaluate(elyndria, [...noCompetes, ...extra]);
      expect(run.files("form-3531")).toBe(true);
      expect(run.missing).toEqual([]);
    }
  });

  it("does not file with no facts, credits of 0 or a recapture of 0", () => {
    const zero = [
      rows.agreement("own", { ...AGREEMENT, creditEarned: 0 }),
      rows.passThrough("k1", { ...K1, credit: 0 }),
      rows.carryovers([{ agreementNumber: "230101-0001", yearEarned: 2023, amount: 0 }]),
      rows.recapture({ recaptured: 0, previouslyUsed: 0 }),
    ];
    expect(evaluate(elyndria, noCompetes).files("form-3531")).toBe(false);
    expect(evaluate(elyndria, [...noCompetes, rows.carryovers([])]).files("form-3531")).toBe(false);
    expect(evaluate(elyndria, [...noCompetes, ...zero]).files("form-3531")).toBe(false);
  });

  it("follows the explicit decision", () => {
    const decisions = withDecision(balwer, "decisions.scope.must_file_3531", false);
    expect(evaluate(balwer, balwer.facts, decisions).files("form-3531")).toBe(false);
  });
});

describe("FTB 3531 asks", () => {
  it("for the carryover list, an incomplete agreement or K-1 row, a recapture over line 10a", () => {
    const facts = [
      ...noCompetes,
      rows.agreement("own", { creditEarned: 3000 }),
      rows.passThrough("k1", { ...K1, yearEarned: 2031, credit: 900 }),
      rows.recapture({ recaptured: 1000, previouslyUsed: 1500 }),
    ];
    const run = evaluate(elyndria, facts);
    expect(run.missing).toEqual([
      "ca_competes_agreement.own",
      "ca_competes_pass_through.k1",
      CA_COMPETES_KEYS.carryovers,
      CA_COMPETES_KEYS.recapture,
    ]);
    expect(run.line("7_total_available_credit")).toBeUndefined();
    expect(run.line("10b_previously_used_recaptured_credit")).toBeUndefined();
    expect(run.value("form-540.line.64_total_tax")).toBeUndefined();
  });

  it("for a carryover list whose row is not complete", () => {
    const facts = replacing(elyndria.facts, rows.carryovers([{ yearEarned: 2023, amount: 50 }]));
    expect(evaluate(elyndria, facts).missing).toEqual([CA_COMPETES_KEYS.carryovers]);
  });

  it("files and asks on a carryover-only return with an incomplete carryover row", () => {
    const single = evaluate(elyndria, [
      ...noCompetes,
      rows.carryovers([{ yearEarned: 2023, amount: 5000 }]),
    ]);
    expect(single.files("form-3531")).toBe(true);
    expect(single.missing).toEqual([CA_COMPETES_KEYS.carryovers]);
    expect(single.line("7_total_available_credit")).toBeUndefined();

    const mixed = evaluate(elyndria, [
      ...noCompetes,
      rows.carryovers([
        { agreementNumber: "230101-0001", yearEarned: 2023, amount: 5000 },
        { yearEarned: 2024, amount: 1000 },
      ]),
    ]);
    expect(mixed.files("form-3531")).toBe(true);
    expect(mixed.missing).toEqual([CA_COMPETES_KEYS.carryovers]);
    expect(mixed.line("7_total_available_credit")).toBeUndefined();
  });

  it("waits on credit lines when a K-1 credit is missing yearEarned even with carryovers stated", () => {
    const facts = [
      ...noCompetes,
      rows.passThrough("k1", { ...K1, yearEarned: 2031, credit: 900 }),
      rows.carryovers([]),
    ];
    const run = evaluate(elyndria, facts);
    expect(run.missing).toEqual(["ca_competes_pass_through.k1"]);
    expect(run.line("4a_pass_through_credit_k1")).toBeUndefined();
    expect(run.line("7_total_available_credit")).toBeUndefined();
  });
});

describe("line 8a", () => {
  it("without Schedule P: line 7 up to the tax, on Form 540 line 43", () => {
    const run = evaluate(elyndria, aloneFacts);
    expect(run.files("schedule-p")).toBe(false);
    expect(run.line("8a_credit_claimed")).toBe(5000);
    expect(run.value("form-540.line.43_credit_code")).toBe("233");
    expect(run.value("form-540.line.43_credit_name")).toBe("California Competes Tax");
    expect(run.value("form-540.line.43_credit_amount")).toBe(5000);
    expect(run.value("form-540.line.45_schedule_p_credits")).toBeUndefined();
  });

  it("without Schedule P and a short tax: the tax, and line 9 carries the rest", () => {
    const tax = evaluate(elyndria, aloneFacts).value("form-540.line.35_total_tax_after_credits");
    const facts = replacing(aloneFacts, rows.passThrough("delta-breeze", { ...K1, credit: 40000 }));
    const run = evaluate(elyndria, facts);
    expect(run.line("8a_credit_claimed")).toBe(tax);
    expect(run.line("9_credit_carryover_future_years")).toBe(40000 - (tax as number));
    expect(run.line("11_row1_credit_carryover_col_e")).toBe(40000 - (tax as number));
    expect(run.value("form-540.line.48_tax_after_credits")).toBe(0);
  });

  it("with Schedule P: its Section B2 column (b), and Form 540 line 45 with three credits", () => {
    const run = evaluate(elyndria, elyndria.facts);
    expect(run.value("schedule-p.3.part3.16_credit_code")).toBe("233");
    expect(run.line("8a_credit_claimed")).toBe(5000);
    expect(run.value("form-540.line.43_credit_amount")).toBeUndefined();
    expect(run.value("form-540.line.45_schedule_p_credits")).toBe(7880);
  });
});

describe("FTB 3531 gaps", () => {
  const gapOf = (facts: Parameters<typeof replacing>[0], line = "8a_credit_claimed") =>
    evaluate(elyndria, facts).field(`form-3531.0.line.${line}`);

  it("a third agreement of the taxpayer's own", () => {
    const facts = [
      ...elyndria.facts,
      ...["a", "b", "c"].map((slug) => rows.agreement(slug, { ...AGREEMENT, creditEarned: 100 })),
    ];
    expect(reasonOf(gapOf(facts, "1a_credit_earned"))).toContain("more than two credit agreements");
  });

  it("a carryover earned before 2019 waits for the limitation answer; a 2019 row does not", () => {
    const old = rows.carryovers([{ agreementNumber: "180101-0001", yearEarned: 2018, amount: 50 }]);
    const run = evaluate(elyndria, replacing(elyndria.facts, old));
    expect(run.line("8a_credit_claimed")).toBeUndefined();
    expect(isGap(run.field("form-3531.0.line.8a_credit_claimed"))).toBe(false);
    expect(run.missing).toEqual([CA_CREDIT_LIMITATION_KEYS.deniedOnEarlierReturn]);
    const last = rows.carryovers([
      { agreementNumber: "190101-0001", yearEarned: 2019, amount: 50 },
    ]);
    const lastRun = evaluate(elyndria, replacing(elyndria.facts, last));
    expect(lastRun.line("6_credit_carryover_prior_year")).toBe(50);
    expect(lastRun.missing).toEqual([]);
  });

  it("a carryover earned before 2019 with no limitation: expired, off line 6 and Part IV", () => {
    const old = rows.carryovers([
      { agreementNumber: "180101-0001", yearEarned: 2018, amount: 50 },
      { agreementNumber: "190101-0001", yearEarned: 2019, amount: 70 },
    ]);
    const run = evaluate(elyndria, replacing(elyndria.facts, old, rows.limitationDenied(false)));
    expect(run.missing).toEqual([]);
    expect(run.line("6_credit_carryover_prior_year")).toBe(70);
    expect(run.line("11_row1_year_credit_earned_col_b")).toBe("2019");
  });

  it("a carryover earned before 2019 that a limitation may have extended: a gap", () => {
    const old = rows.carryovers([{ agreementNumber: "180101-0001", yearEarned: 2018, amount: 50 }]);
    const run = evaluate(elyndria, replacing(elyndria.facts, old, rows.limitationDenied(true)));
    expect(reasonOf(run.field("form-3531.0.line.8a_credit_claimed"))).toContain("before 2019");
    expect(run.missing).toEqual([]);
  });

  it("more than six Part IV rows: the rows only, line 8a stays", () => {
    const carried = [2019, 2020, 2021, 2022, 2023, 2024].map((year) => ({
      agreementNumber: "190101-0001",
      yearEarned: year,
      amount: 100,
    }));
    const run = evaluate(elyndria, replacing(elyndria.facts, rows.carryovers(carried)));
    expect(isGap(run.field("form-3531.0.line.11_row1_credit_claimed_col_d"))).toBe(true);
    expect(run.line("8a_credit_claimed")).toBe(5600);
    expect(run.line("11_total_credit_claimed_col_d")).toBe(5600);
  });

  it("a pass-through K-1 credit earned before 2019: waits, expired with no limitation, a gap with one", () => {
    const old = rows.passThrough("delta-breeze", { ...K1, yearEarned: 2018, credit: 10000 });
    const waits = evaluate(elyndria, replacing(aloneFacts, old, rows.carryovers([])));
    expect(waits.line("4a_pass_through_credit_k1")).toBeUndefined();
    expect(waits.missing).toEqual([CA_CREDIT_LIMITATION_KEYS.deniedOnEarlierReturn]);
    const extended = evaluate(
      elyndria,
      replacing(aloneFacts, old, rows.carryovers([]), rows.limitationDenied(true)),
    );
    expect(reasonOf(extended.field("form-3531.0.line.8a_credit_claimed"))).toContain("before 2019");
    expect(reasonOf(extended.field("form-3531.0.line.4a_pass_through_credit_k1"))).toContain(
      "before 2019",
    );
    const fresh = rows.agreement("own", { ...AGREEMENT, creditEarned: 3000 });
    const expired = evaluate(
      elyndria,
      replacing(aloneFacts, old, fresh, rows.carryovers([]), rows.limitationDenied(false)),
    );
    expect(expired.line("4a_pass_through_credit_k1")).toBeUndefined();
    expect(expired.line("7_total_available_credit")).toBe(3000);
    const last = rows.passThrough("delta-breeze", { ...K1, yearEarned: 2019, credit: 10000 });
    const lastRun = evaluate(elyndria, replacing(aloneFacts, last, rows.carryovers([])));
    expect(lastRun.line("4a_pass_through_credit_k1")).toBe(10000);
  });

  it("line 4b with K-1 credits of two agreements", () => {
    const facts = [
      ...elyndria.facts,
      rows.passThrough("second", { ...K1, agreementNumber: "230202-0002", credit: 100 }),
    ];
    expect(isGap(gapOf(facts, "4b_pass_through_agreement_number"))).toBe(true);
  });
});

describe("the header", () => {
  it("names the entity for a K-1 credit alone, else 'same'", () => {
    const run = evaluate(elyndria, elyndria.facts);
    expect(run.value("form-3531.0.header.credit_owner_name")).toBe("Delta Breeze Robotics LP");
    expect(run.value("form-3531.0.header.credit_owner_id_type")).toBe("fein");
    expect(run.value("form-3531.0.header.credit_owner_id_number")).toBe("843531907");
    const own = evaluate(balwer, balwer.facts);
    expect(own.value("form-3531.0.header.credit_owner_name")).toBe("same");
    expect(own.value("form-3531.0.header.credit_owner_id_type")).toBeUndefined();
  });
});

describe("no facts, nothing changes", () => {
  it("Form 540 lines 43 to 48 and 63 match the return without FTB 3531", () => {
    const run = evaluate(elyndria, noCompetes);
    expect(run.files("form-3531")).toBe(false);
    expect(run.value("form-540.line.43_credit_amount")).toBeUndefined();
    expect(run.value("form-540.line.63_other_taxes_credit_recapture")).toBeUndefined();
    expect(run.value("form-540.line.48_tax_after_credits")).toBe(
      run.value("form-540.line.35_total_tax_after_credits"),
    );
  });

  it("the recapture alone adds line 10b to Form 540 line 63 and 64", () => {
    const before = evaluate(elyndria, noCompetes);
    const facts = [
      ...noCompetes,
      rows.carryovers([]),
      rows.recapture({ recaptured: 2000, previouslyUsed: 1500 }),
    ];
    const run = evaluate(elyndria, facts);
    expect(run.line("10a_credit_recapture")).toBe(2000);
    expect(run.value("form-540.line.63_other_taxes_credit_recapture")).toBe(1500);
    const total = before.value("form-540.line.64_total_tax") as number;
    expect(run.value("form-540.line.64_total_tax")).toBe(total + 1500);
    expect(run.value("form-540.line.43_credit_amount")).toBeUndefined();
  });
});

/*
 * The limit on a credit through a disregarded single member LLC
 * (ca-3531-inst-2025::sec::d-limitations::b01; ca-rtc-2025::sec::s17039::g-2):
 * the stated tax on the LLC's income caps line 8a and Schedule P (540) column
 * (b); the rest carries over on line 9 (::g-3). 3531-F1.
 */
describe("FTB 3531 credit through a disregarded single member LLC", () => {
  const LLC_KEY = CA_DISREGARDED_ENTITY_CREDIT_KEYS.taxOnIncome;
  const llcTax = rows.llcTax;
  const llcCarryover = rows.carryovers([
    {
      agreementNumber: "240101-0001",
      yearEarned: 2024,
      amount: 4000,
      throughDisregardedSmllc: true,
    },
  ]);
  const carryoverRun = (...extra: TaxFactRow[]) =>
    evaluate(elyndria, [...noCompetes, llcCarryover, ...extra]);

  it("waits for the tax on the LLC's income and asks for it", () => {
    const run = carryoverRun();
    expect(run.missing).toEqual([LLC_KEY]);
    expect(run.line("7_total_available_credit")).toBe(4000);
    expect(isGap(run.field("form-3531.0.line.8a_credit_claimed"))).toBe(false);
    expect(run.line("8a_credit_claimed")).toBeUndefined();
  });

  it("without Schedule P: the tax on the LLC's income when it is below the credit", () => {
    const run = carryoverRun(llcTax(1500));
    expect(run.files("schedule-p")).toBe(false);
    expect(run.missing).toEqual([]);
    expect(run.line("8a_credit_claimed")).toBe(1500);
    expect(run.line("9_credit_carryover_future_years")).toBe(2500);
    expect(run.value("form-540.line.43_credit_amount")).toBe(1500);
  });

  it("without Schedule P: the whole credit when the tax on the LLC's income is above it", () => {
    const run = carryoverRun(llcTax(9000));
    expect(run.line("8a_credit_claimed")).toBe(4000);
    expect(run.line("9_credit_carryover_future_years")).toBe(0);
  });

  it("with Schedule P: column (b) up to the tax on the LLC's income, the rest in column (d)", () => {
    const k1 = rows.passThrough("delta-breeze", {
      ...K1,
      credit: 5000,
      throughDisregardedSmllc: true,
    });
    const run = evaluate(elyndria, replacing(elyndria.facts, k1, llcTax(1000)));
    expect(run.value("schedule-p.3.part3.16_credit_code")).toBe("233");
    expect(run.value("schedule-p.3.part3.16_credit_amount_col_a")).toBe(5000);
    expect(run.value("schedule-p.3.part3.16_credit_used_col_b")).toBe(1000);
    expect(run.value("schedule-p.3.part3.16_credit_carryover_col_d")).toBe(4000);
    expect(run.line("8a_credit_claimed")).toBe(1000);
    expect(run.line("9_credit_carryover_future_years")).toBe(4000);
  });

  it("is a gap when the credits came through more than one LLC", () => {
    const run = carryoverRun(llcTax(1500, 800));
    expect(reasonOf(run.field("form-3531.0.line.8a_credit_claimed"))).toContain(
      "more than one disregarded single member LLC",
    );
  });

  it("asks nothing and changes nothing with no LLC, even with the answer stated", () => {
    const direct = rows.carryovers([
      { agreementNumber: "240101-0001", yearEarned: 2024, amount: 4000 },
    ]);
    const run = evaluate(elyndria, [...noCompetes, direct, llcTax(1500)]);
    expect(run.missing).toEqual([]);
    expect(run.line("8a_credit_claimed")).toBe(4000);
  });
});
