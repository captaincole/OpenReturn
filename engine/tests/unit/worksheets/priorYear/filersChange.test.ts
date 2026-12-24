import { describe, expect, it } from "vitest";
import {
  CA_FILING_STATUS_KEY,
  CA_NOL_KEYS,
  CA_PRIOR_YEAR_AMT_KEYS,
  CARRYOVER_FROM_FORM_8283_GIFT,
  FOREIGN_TAX_CARRYOVER_KEYS,
  NOL_KEYS,
  PRIOR_YEAR_KEYS,
  PRIOR_YEAR_MINIMUM_TAX_KEYS,
  PRIOR_YEAR_RETURN_CATEGORY,
  PRIOR_YEAR_RETURN_KEYS,
  type TaxFactRow,
} from "../../../../src/facts/index.js";
import {
  evaluateScenario,
  pendingInputs,
  priorYearWorkpaper,
  readyToFile,
  resolvePriorYearFacts,
} from "../../../../src/index.js";
import type { FilingStatus } from "../../../../src/values.js";
import { amountInWords } from "../../../../src/worksheets/priorYear/index.js";
import {
  base2025Decisions,
  base2025Facts,
  fieldValue,
  FILING,
  makeDecision,
  makeFact,
} from "../../../helpers/priorYearFiler.js";

const JOINT: FilingStatus = "married_filing_jointly";
type FormName = keyof typeof PRIOR_YEAR_RETURN_KEYS;

const last = (form: FormName, value: object) =>
  makeFact(PRIOR_YEAR_RETURN_CATEGORY, PRIOR_YEAR_RETURN_KEYS[form], {
    returnYear: 2024,
    ...value,
  });
const stated = (key: string, value: unknown) => makeFact("other", key, value);

const LINES_1040 = {
  line11: 397_000,
  line15: 367_800,
  line22: 75_000,
  line24: 75_000,
  line36: 9_000,
};
const form1040 = (value: object = {}) =>
  last("form1040", { filingStatus: JOINT, lines: LINES_1040, ...value });
const form540 = last("form540", {
  returnForm: "540",
  lines: { line17: 390_000, line48: 24_000, line71: 23_900, line98: 4_200 },
});
const LAST_YEAR = [
  form1040(),
  last("scheduleD", { line7: -5_000, line15: -40_000, line16: -45_000, line21: -3_000 }),
  last("charitableCarryover", { totalCarryover: 2_000, fromForm8283Gift: true }),
  form540,
];

describe("a joint return last year, not a joint one this year (priorYear-1)", () => {
  interface Changes {
    facts?: TaxFactRow[];
    stored?: TaxFactRow[];
    decisions?: Record<string, unknown>;
    withheld?: number;
  }
  const evaluate = (status: FilingStatus | undefined, changes: Changes = {}) => {
    const { facts = [], stored = LAST_YEAR, decisions = {}, withheld = 35_000 } = changes;
    const own = base2025Facts().map((fact) =>
      fact.category === "wages"
        ? { ...fact, value: { ...(fact.value as object), box2: withheld } }
        : fact,
    );
    const answers = {
      ...Object.fromEntries(base2025Decisions().map((row) => [row.decisionKey, row.decision])),
      "decisions.scope.filing_status": status,
      ...decisions,
    };
    return evaluateScenario({
      filing: FILING,
      facts: [...facts, ...own, ...stored],
      decisions: Object.entries(answers)
        .filter(([, answer]) => answer !== undefined)
        .map(([key, answer]) => makeDecision(key, answer)),
    });
  };
  type Scenario = ReturnType<typeof evaluate>;
  const divided = (scenario: Scenario) => scenario.jointAmountsToDivide.map(({ key }) => key);
  const pendingFacts = (scenario: Scenario) => pendingInputs(scenario).pendingFacts;
  const line26 = (scenario: Scenario) =>
    fieldValue(scenario.forms.get("form-1040")!.fields, "form-1040.line.26");
  const files = (scenario: Scenario, formId: string) => scenario.forms.get(formId)!.mustFile;

  const waiting = [
    "ca_payments.prior_year_overpayment_applied",
    "capital_gains.long_term_loss_carryover",
    "capital_gains.short_term_loss_carryover",
    "estimated_tax.prior_year_overpayment_applied",
    "prior_year.federal_tax",
  ];

  it("puts no joint amount on the return and waits for this filer's share of each", () => {
    const scenario = evaluate("single");
    expect(line26(scenario)).toBeUndefined();
    expect(files(scenario, "schedule-d")).toMatchObject({ ok: true, value: false });
    expect(pendingFacts(scenario)).toEqual(waiting);
    expect(readyToFile(pendingInputs(scenario))).toBe(false);
    const { warnings, derivedFacts } = priorYearWorkpaper(scenario);
    expect(warnings.join()).toContain("the federal refund put toward 2025 tax ($9,000)");
    /* What describes last year's return stays: its AGI, not a share of it. */
    expect(derivedFacts.map((fact) => fact.key)).toContain(PRIOR_YEAR_KEYS.federalAgi);
  });

  it("uses nothing of another person's return until the taxpayer says that it is theirs", () => {
    const delphine = { firstName: "Delphine", lastName: "Okoro", ssn: "400-00-0999" };
    const ari = { firstName: "Ari", lastName: "Okoro", ssn: "400-00-0998" };
    const answered = (outcome?: string, couple = [delphine, ari]) =>
      evaluate("single", {
        stored: [form1040({ taxpayer: couple[0], spouse: couple[1] }), ...LAST_YEAR.slice(1)],
        facts: outcome ? [stated("year_over_year.household.another_person", { outcome })] : [],
      });
    const withNone = pendingFacts(evaluate("single", { stored: [] }));
    /* The desktop reader leaves the numbers out. */
    const noNumbers = [delphine, ari].map((person) => ({ ...person, ssn: "" }));
    for (const scenario of [answered(), answered("not_sure"), answered(undefined, noNumbers)]) {
      expect(pendingFacts(scenario)).toEqual(withNone);
      expect(line26(scenario)).toBeUndefined();
      const { derivedFacts, warnings } = priorYearWorkpaper(scenario);
      expect(derivedFacts).toEqual([]);
      expect(warnings).toEqual([
        "The return on file is for another person, so nothing of it is used.",
      ]);
    }
    expect(pendingFacts(answered("expected"))).toEqual(waiting);
  });

  it("takes each stated share, 0 included, and stops asking", () => {
    const facts = waiting.map((key, index) => stated(key, index * 1_000));
    const scenario = evaluate("single", { facts });
    expect(line26(scenario)).toBe(3_000);
    expect(scenario.jointAmountsToDivide).toEqual([]);
    expect(pendingFacts(scenario)).toEqual([]);
  });

  it("asks for nothing more when no part of any amount is this filer's", () => {
    const stored = [
      ...LAST_YEAR,
      last("form6251", { line1: 367_800, line10: 75_000, line11: 6_000 }),
      last("form8801", { line26: 1_500 }),
      last("nol", { carryovers: [{ yearOfLoss: 2022, carryoverTo2025: 10_000 }] }),
    ];
    const none = divided(evaluate("single", { stored })).map((key) => stated(key, 0));
    expect(none).toHaveLength(waiting.length + 3);
    const scenario = evaluate("single", { facts: none, stored });
    expect(pendingFacts(scenario)).toEqual([]);
    /* A net operating loss is read as rows: a 0 is no rows, not an answer that cannot be read. */
    const line22 = (at: Scenario) =>
      fieldValue(at.forms.get("form-1040")!.fields, "form-1040.line.22");
    expect(line22(scenario)).toBe(line22(evaluate("single", { stored: [] })));
  });

  it("asks for the 2024 tax only when Form 2210 can show a penalty", () => {
    /* A refund: less than $1,000 is left after withholding, so line 8 is never read. */
    const refund = evaluate("single", { withheld: 45_000 });
    expect(files(refund, "form-2210")).toMatchObject({ ok: true, value: false });
    expect(pendingFacts(refund)).toEqual(waiting.slice(0, 4));
    expect(priorYearWorkpaper(refund).warnings.join()).toMatch(
      /No form of this return uses .*: gifts to charity not deducted yet \(\$2,000\)\.$/,
    );
    /* Not known yet: nobody has decided that Form 1040 files, so there is no tax to compare. */
    const early = evaluate("single", {
      decisions: { "decisions.scope.must_file_federal": undefined },
    });
    expect(files(early, "form-2210")).toMatchObject({ ok: true, value: true });
    expect(pendingFacts(early)).not.toContain(PRIOR_YEAR_KEYS.federalTax);
    expect(pendingFacts(early)).toContain(waiting[3]);
  });

  it("has nothing to divide in a joint tax of 0", () => {
    const stored = [form1040({ lines: { ...LINES_1040, line22: 0, line24: 0 } })];
    const scenario = evaluate("single", { stored });
    expect(divided(scenario)).toEqual([waiting[3]]);
    expect(priorYearWorkpaper(scenario).derivedFacts).toContainEqual(
      expect.objectContaining({ key: PRIOR_YEAR_KEYS.federalTax, value: 0 }),
    );
  });

  it("asks for a share only of what a form of this return reads", () => {
    const stored = [
      ...LAST_YEAR,
      last("form1116", { passiveCarryover: 700, generalCarryover: 50 }),
      last("form8995", {
        formKind: "8995",
        qbiLossCarryforward: 4_000,
        reitPtpLossCarryforward: 300,
      }),
      last("scheduleDCa", { capitalLossCarryover: 42_000 }),
      last("ftb3526", { line7: 2_400 }),
      last("ftb3805v", {
        carryovers: [
          { yearOfLoss: 2022, type: "GEN", initialLoss: 9_000, carryoverFrom2024: 7_000 },
        ],
      }),
      last("schedulePCa", { amt: 400, creditCarryover: 60 }),
    ];
    const noCalifornia = { "decisions.scope.must_file_ca_540": false };
    const scenario = evaluate("single", { stored, decisions: noCalifornia });
    expect(divided(scenario).sort()).toEqual(waiting.slice(1));
    /* Not read means that the whole amount changes nothing either. */
    const { jointAmountsNotRead: notRead = [] } = scenario.filingInfo;
    expect(notRead).toHaveLength(11);
    const { unstated } = resolvePriorYearFacts(scenario.facts, scenario.filingInfo);
    const whole = unstated
      .filter(({ key }) => notRead.includes(key))
      .map(({ key, category, value }) => makeFact(category, key, value));
    const lines = (at: Scenario) =>
      ["form-1040", "schedule-d", "form-2210"].flatMap((formId) =>
        at.forms
          .get(formId)!
          .fields.map(({ fieldId, result }) => [fieldId, result.ok ? result.value : null]),
      );
    const withThem = evaluate("single", { stored, decisions: noCalifornia, facts: whole });
    expect(lines(withThem)).toEqual(lines(scenario));

    /* The same amounts are asked once their forms file. */
    const itemized = evaluate("single", {
      stored,
      decisions: { "decisions.itemize_vs_standard": "itemized" },
    });
    expect(divided(itemized)).toEqual(
      expect.arrayContaining([
        "charitable.carryover",
        "capital_gains.ca_loss_carryover",
        CA_NOL_KEYS.priorYearCarryovers,
        CA_PRIOR_YEAR_AMT_KEYS.creditCarryover,
      ]),
    );
  });

  it("asks for the California payment that Schedule A deducts, with no California return", () => {
    const decisions = {
      "decisions.scope.must_file_ca_540": false,
      "decisions.itemize_vs_standard": "itemized",
    };
    expect(divided(evaluate("single", { stored: [form1040(), form540], decisions }))).toContain(
      waiting[0],
    );
  });

  it("asks for a share that decides which form files, when no form reads the amount yet", () => {
    /* Itemized without the gifts is $15,000, under the standard deduction: $12,000 more can win. */
    const gifts = (totalCarryover: number) =>
      evaluate("single", { stored: [form1040(), last("charitableCarryover", { totalCarryover })] });
    const federal = gifts(2_000).deductions.comparison!.federal!;
    expect(federal.recommendation).toBe("standard");
    expect(divided(gifts(-federal.margin))).not.toContain("charitable.carryover");
    expect(divided(gifts(-federal.margin + 1))).toContain("charitable.carryover");

    /* $250 of foreign tax is a credit with no Form 1116, unless an earlier year's is left. */
    const stored = [form1040(), last("form1116", { passiveCarryover: 3_000 })];
    const abroad = (box7: number, facts: TaxFactRow[] = []) =>
      evaluate("single", {
        stored,
        facts: [
          makeFact("investment_income", "account.fund.dividends", {
            payerName: "Fund",
            box1a: 20_000,
            box7,
          }),
          ...facts,
        ],
      });
    const key = PRIOR_YEAR_KEYS.foreignTaxCarryoverPassive;
    expect(files(abroad(250), "form-1116")).toMatchObject({ value: false });
    expect(divided(abroad(250))).toContain(key);
    expect(files(abroad(250, [stated(key, 1_500)]), "form-1116")).toMatchObject({ value: true });
    expect(divided(abroad(0))).not.toContain(key);
  });

  it("asks for the California payment that rules Form 540 2EZ out", () => {
    const decisions = {
      "decisions.scope.must_file_ca_540": undefined,
      "decisions.scope.must_file_540_2ez": true,
    };
    const scenario = evaluate("single", { stored: [form1040(), form540], decisions });
    expect(files(scenario, "form-540-2ez")).toMatchObject({ value: true });
    expect(divided(scenario)).toContain(waiting[0]);
  });

  it("uses the 2024 tax whole after an answer that gives no share", () => {
    const answer = stated("year_over_year.household.joint_split", {
      outcome: "not_sure",
      keys: waiting,
    });
    const scenario = evaluate("single", { facts: [answer] });
    expect(pendingFacts(scenario)).toEqual([]);
    expect(scenario.jointAmountsToDivide).toEqual([]);
    const { warnings, derivedFacts } = priorYearWorkpaper(scenario);
    expect(derivedFacts).toContainEqual(
      expect.objectContaining({ key: PRIOR_YEAR_KEYS.federalTax, value: 75_000 }),
    );
    expect(warnings.join()).toContain("The taxpayer gave no share of these amounts");
    expect(line26(scenario)).toBeUndefined();
  });

  it("still names the 2024 tax to the CPA when the whole of it takes Form 2210 off the return", () => {
    const stored = [form1040({ lines: { ...LINES_1040, line36: 0 } })];
    const key = PRIOR_YEAR_KEYS.federalTax;
    expect(divided(evaluate("single", { stored, withheld: 30_000 }))).toEqual([key]);
    const answer = stated("year_over_year.household.joint_split", {
      outcome: "not_sure",
      prior: null,
      current: null,
      keys: [key],
    });
    const scenario = evaluate("single", { stored, withheld: 30_000, facts: [answer] });
    expect(files(scenario, "form-2210")).toMatchObject({ value: false });
    expect(priorYearWorkpaper(scenario).warnings.join()).toContain(
      "a CPA must divide them: the 2024 federal tax ($75,000).",
    );
  });

  it("asks for no federal amount on a California return alone", () => {
    const federal = { "decisions.scope.must_file_federal": false };
    const scenario = evaluate("single", { stored: [form1040(), form540], decisions: federal });
    expect(files(scenario, "form-2210")).toMatchObject({ value: false });
    expect(pendingFacts(scenario)).toEqual([waiting[0]]);
  });

  it("leaves a surviving spouse the payments and the 2024 tax whole, and divides the carryovers", () => {
    const scenario = evaluate("qualifying_surviving_spouse");
    expect(line26(scenario)).toBe(9_000);
    expect(divided(scenario)).toEqual([
      "capital_gains.short_term_loss_carryover",
      "capital_gains.long_term_loss_carryover",
    ]);
    expect(priorYearWorkpaper(scenario).derivedFacts.map(({ key }) => key)).toEqual(
      expect.arrayContaining(["prior_year.federal_tax", "prior_year.ca_tax", waiting[0]]),
    );
  });

  it("asks for both spouses' 2024 tax and AGI after a marriage, when Form 2210 needs them", () => {
    const stored = [form1040({ filingStatus: "single" }), ...LAST_YEAR.slice(1)];
    const asked = [PRIOR_YEAR_KEYS.federalAgi, PRIOR_YEAR_KEYS.federalTax];
    const owing = evaluate(JOINT, { stored, withheld: 5_000 });
    expect(line26(owing)).toBe(9_000);
    expect(owing.jointAmountsToDivide).toEqual([]);
    expect(pendingFacts(owing)).toEqual(asked);
    const { warnings, derivedFacts } = priorYearWorkpaper(owing);
    expect(warnings).toHaveLength(2);
    expect(warnings.join()).toContain("FTB 5805 needs the 2024 California tax and adjusted gross");
    const derived = derivedFacts.map(({ key }) => key);
    for (const key of [...asked, PRIOR_YEAR_KEYS.caTax, PRIOR_YEAR_KEYS.caAgi]) {
      expect(derived).not.toContain(key);
    }
    /* With a refund, a couple is asked for neither. */
    expect(pendingFacts(evaluate(JOINT, { stored }))).toEqual([]);
  });

  it("uses the amounts whole on a joint return, and while the status is undecided", () => {
    for (const status of [JOINT, undefined] as const) {
      const scenario = evaluate(status);
      expect(scenario.jointAmountsToDivide).toEqual([]);
      expect(line26(scenario)).toBe(9_000);
    }
  });

  it("follows the California status for California amounts", () => {
    const keys = divided(evaluate("single", { facts: [stated(CA_FILING_STATUS_KEY, JOINT)] }));
    expect(keys).toContain(waiting[3]);
    expect(keys).not.toContain(waiting[0]);
  });
});

describe("the facts derived when the filers changed", () => {
  const resolve = (stored: TaxFactRow[], status: FilingStatus, facts: TaxFactRow[] = []) =>
    resolvePriorYearFacts([...facts, ...stored], {
      filingStatus: status,
      californiaFilingStatus: status,
    });
  const valueOf = ({ facts }: ReturnType<typeof resolve>, key: string) =>
    facts.find((fact) => fact.key === key)?.value;

  it("takes the California status from Form 540 before Form 1040", () => {
    /* Registered domestic partners: single on Form 1040, joint on Form 540. */
    const partners = [
      form1040({ filingStatus: "single" }),
      last("form540", { returnForm: "540", filingStatus: JOINT, lines: { line98: 4_200 } }),
    ];
    expect(resolve(partners, "single").unstated.map(({ key }) => key)).toEqual([
      "ca_payments.prior_year_overpayment_applied",
    ]);
  });

  it("carries no detail of a joint amount to the return of one spouse", () => {
    const stored = [
      ...LAST_YEAR,
      last("form1116", {
        passiveCarryover: 700,
        generalCarryover: 50,
        passiveByYear: { "2024": 700 },
        generalByYear: { "2024": 50 },
      }),
      last("schedulePCa", { amt: 400, creditCarryover: 60, exclusions: { line1: 5 } }),
    ];
    const details = [
      FOREIGN_TAX_CARRYOVER_KEYS.byYear.passive,
      FOREIGN_TAX_CARRYOVER_KEYS.byYear.general,
      CARRYOVER_FROM_FORM_8283_GIFT,
      CA_PRIOR_YEAR_AMT_KEYS.exclusions,
    ];
    for (const key of details) {
      expect(valueOf(resolve(stored, JOINT), key), key).toBeDefined();
      expect(valueOf(resolve(stored, "single"), key), key).toBeUndefined();
    }
  });

  it("tells Form 8801 of a 2024 Form 2555 once a share of the minimum tax is stated", () => {
    const { creditCarryforward, filedForm2555 } = PRIOR_YEAR_MINIMUM_TAX_KEYS;
    const stored = [form1040({ filedForm2555: true }), last("form8801", { line26: 1_500 })];
    const withShare = (share: number) =>
      valueOf(resolve(stored, "single", [stated(creditCarryforward, share)]), filedForm2555);
    expect(valueOf(resolve(stored, "single"), filedForm2555)).toBeUndefined();
    expect(withShare(0)).toBeUndefined();
    expect(withShare(600)).toBe(true);
  });

  it("says that FTB 5805 takes the joint amounts whole, when the couple divides them", () => {
    const warningsOf = (status: FilingStatus) => resolve(LAST_YEAR, status).warnings.join();
    expect(warningsOf("single")).toContain("FTB 5805 takes the tax, the withholding");
    expect(warningsOf("qualifying_surviving_spouse")).not.toContain("FTB 5805");
    expect(warningsOf(JOINT)).toBe("");
  });

  it("keeps what only describes the 2024 return, the lump-sum tax of Form 540 included", () => {
    const lines = { line17: 390_000, line34: 700, line48: 24_000, line71: 23_900 };
    const stored = [form1040(), last("form540", { returnForm: "540", lines })];
    expect(valueOf(resolve(stored, "single"), PRIOR_YEAR_KEYS.caLumpSumTax)).toBe(700);
  });

  it("reads a share of a net operating loss as the rows of the form", () => {
    const row = { yearOfLoss: 2023, carryoverTo2025: 8_000 };
    const other = { yearOfLoss: 2022, carryoverTo2025: 2_000 };
    const nolOf = (rows: object[], share: unknown) => {
      const stored = [form1040(), last("nol", { carryovers: rows })];
      const resolved = resolve(stored, "single", [stated(NOL_KEYS.carryovers, share)]);
      const waits = resolved.toDivide.filter(({ key }) => key === NOL_KEYS.carryovers);
      return { value: valueOf(resolved, NOL_KEYS.carryovers), waits: waits.map(amountInWords) };
    };
    expect(nolOf([row], 3_000)).toEqual({ value: [{ ...row, carryoverTo2025: 3_000 }], waits: [] });
    expect(nolOf([row, other], 10_000)).toEqual({ value: [row, other], waits: [] });
    expect(nolOf([row, other], [other])).toEqual({ value: [other], waits: [] });
    /* $3,000 of two years' losses does not say which year's: it is asked by year. */
    expect(nolOf([row, other], 3_000)).toEqual({
      value: undefined,
      waits: ["unused net operating losses ($8,000 from 2023, $2,000 from 2022)"],
    });
    /* A loss with a part for Form 8995: the number does not say how much of that part. */
    expect(nolOf([{ ...row, excessBusinessLossQbi: 500 }], 3_000).value).toBeUndefined();
    const californian = {
      yearOfLoss: 2023,
      type: "GEN",
      initialLoss: 9_000,
      carryoverFrom2024: 7_000,
    };
    const resolved = resolve(
      [form1040(), last("ftb3805v", { carryovers: [californian] })],
      "single",
      [stated(CA_NOL_KEYS.priorYearCarryovers, 3_000)],
    );
    expect(valueOf(resolved, CA_NOL_KEYS.priorYearCarryovers)).toEqual([
      { ...californian, carryoverFrom2024: 3_000 },
    ]);
  });

  it("uses nothing of a return for another year: its refund went to that year's tax", () => {
    const stored = [form1040({ returnYear: 2023, filingStatus: "single" }), ...LAST_YEAR.slice(1)];
    const { derived, warnings } = resolvePriorYearFacts(stored, { filingStatus: "single" });
    expect(derived).toEqual([]);
    expect(warnings).toEqual([
      "The return on file is for 2023, not for 2024, so nothing of it is used.",
    ]);
  });

  it("divides the amounts of a joint return with a former spouse", () => {
    const alex = { firstName: "Alex", ssn: "400-00-0001" };
    const robin = { firstName: "Robin", ssn: "400-00-7777" };
    const stored = [form1040({ taxpayer: robin, spouse: alex }), ...LAST_YEAR.slice(1)];
    const withSpouse = (firstName: string, spouseSSN?: string) =>
      resolvePriorYearFacts(stored, {
        filingStatus: JOINT,
        californiaFilingStatus: JOINT,
        taxpayerFirstName: "Alex",
        spouseFirstName: firstName,
        ...(spouseSSN ? { spouseSSN: spouseSSN as never } : {}),
      });
    const remarried = withSpouse("Dana", "400-00-1234");
    expect(remarried.toDivide.map(({ key }) => key)).toEqual([
      "estimated_tax.prior_year_overpayment_applied",
      "capital_gains.short_term_loss_carryover",
      "capital_gains.long_term_loss_carryover",
      "charitable.carryover",
      "ca_payments.prior_year_overpayment_applied",
    ]);
    /* Form 2210 line 8 takes the new spouse's 2024 tax too. */
    expect(remarried.derived.map(({ key }) => key)).not.toContain(PRIOR_YEAR_KEYS.federalTax);
    /* The same spouse: by the name, or by the number under another name. */
    expect(withSpouse("Robin").toDivide).toEqual([]);
    expect(withSpouse("Bobbie", "400-00-7777").toDivide).toEqual([]);
    /* Nobody of the 2024 couple is here, or only one of them was read: nothing is decided. */
    const casey = { firstName: "Casey", ssn: "400-00-5555" };
    for (const couple of [{ taxpayer: robin, spouse: casey }, { taxpayer: robin }]) {
      stored[0] = form1040(couple);
      expect(withSpouse("Dana", "400-00-1234").toDivide).toEqual([]);
    }
  });
});
