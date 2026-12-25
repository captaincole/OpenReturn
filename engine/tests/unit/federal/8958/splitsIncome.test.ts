/*
 * The question that finds community income: a separate return waits until the
 * filer says whether it divides income with a spouse or partner
 * (irs-8958-form-2025::sec::community-or-separate-income::b01), and it is asked
 * only when the facts show both another person and a community property state.
 * The synthetic careane return is the base: Texas, married filing separately,
 * a W-2 of $72,000 with $19,000 withheld.
 */

import { describe, expect, it } from "vitest";
import {
  CA_FILING_STATUS_KEY,
  COMMUNITY_PROPERTY_KEYS,
  COMMUNITY_PROPERTY_PAY_KEYS,
  FEDERAL_RETURN_KEYS,
  HEAD_OF_HOUSEHOLD_KEYS,
  isW2FactKey,
  makeCommunityPropertyItemFactKey,
  PRIOR_YEAR_MINIMUM_TAX_KEYS,
  PRIOR_YEAR_RETURN_KEYS,
  RDP_COMMUNITY_INCOME_SPLIT_KEY,
  SPOUSE_KEYS,
  type CommunityPropertyItemFactValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario, pendingInputs, readyToFile } from "../../../../src/index.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { careaneScenario as base } from "../../../scenarios/synthetic/careane/index.js";

const QUESTION = COMMUNITY_PROPERTY_KEYS.splitsIncome;
const STATUS = "decisions.scope.filing_status";
const RESIDENCY = "decisions.scope.ca_residency";
const { taxpayer: OWN_PAY, spouse: SPOUSE_PAY } = COMMUNITY_PROPERTY_PAY_KEYS;

type Changes = Record<string, unknown>;

/* The careane return with none of its community property answers, and these facts and decisions; undefined drops one. */
function evaluate(changes: Changes = {}) {
  const facts: TaxFactRow[] = base.facts
    .filter((fact) => !fact.key.startsWith("community_property.") && !(fact.key in changes))
    .concat(
      Object.entries(changes)
        .filter(([key, value]) => !key.startsWith("decisions.") && value !== undefined)
        .map(([key, value]) => ({
          ...(base.facts.find((fact) => fact.key === key) ?? base.facts[0]!),
          category: base.facts.find((fact) => fact.key === key)?.category ?? "other",
          key,
          value,
        })),
    );
  const decisions: AIDecisionRow[] = base.decisions
    .filter((row) => !(row.decisionKey in changes))
    .concat(
      Object.entries(changes)
        .filter(([key]) => key.startsWith("decisions."))
        .map(([key, decision]) =>
          decisionRow({
            userId: base.userId,
            taxYear: base.taxYear,
            key,
            decision,
            rationale: "test",
          }),
        ),
    );
  const result = evaluateScenario({
    filing: { id: "splits-income", taxYear: base.taxYear },
    facts,
    decisions,
    authEmail: null,
  });
  const pending = pendingInputs(result);
  const form = result.forms.get("form-8958")!;
  return {
    pending: pending.pendingFacts,
    ready: readyToFile(pending),
    files: form.mustFile.ok && form.mustFile.value,
    line: (id: string, formId = "form-1040") => {
      const found = result.forms
        .get(formId)
        ?.fields.find((field) => field.fieldId === `${formId}.line.${id}`)?.result;
      return found?.ok ? found.value : found?.reason;
    },
  };
}

const asks = (changes: Changes = {}) => evaluate(changes).pending.includes(QUESTION);

const w2 = base.facts.find((fact) => isW2FactKey(fact.key))!;
const florida = { "identity.address.state": "FL" };
const w2With = (change: object) => ({ [w2.key]: { ...(w2.value as object), ...change } });
/* Her W-2 with no Texas address, so nothing on file names a community property state. */
const floridaW2 = w2With({ employee: undefined });

const pay = (
  owner: "taxpayer" | "spouse",
  amount: number,
  federalWithholding: number,
): CommunityPropertyItemFactValue => ({
  line: "wages",
  description: `${owner} pay`,
  amount,
  basis: "community",
  owner,
  federalWithholding,
});

describe("who is asked whether the return divides community income", () => {
  it("a married person who files separately in a community property state", () => {
    const run = evaluate();
    expect(run.pending).toEqual([QUESTION]);
    expect(run.ready).toBe(false);
  });

  it("a no settles it: Form 8958 does not file and the return is ready", () => {
    const run = evaluate({ [QUESTION]: false });
    expect([run.pending, run.ready, run.files]).toEqual([[], true, false]);
  });

  it("nobody whose facts name no community property state", () => {
    expect(asks({ ...florida, ...floridaW2 })).toBe(false);
    expect(asks({ [COMMUNITY_PROPERTY_KEYS.domicileState]: "FL" })).toBe(false);
  });

  it("a person who moved: an old address or state on the W-2, or part of the year in California", () => {
    expect(asks(florida)).toBe(true);
    expect(asks({ ...florida, ...w2With({ employee: undefined, box15: "AZ" }) })).toBe(true);
    expect(asks({ ...florida, ...floridaW2, [RESIDENCY]: "part_year" })).toBe(true);
  });

  it("nobody on a joint return, or a surviving spouse whose spouse died before the year", () => {
    expect(asks({ [STATUS]: "married_filing_jointly" })).toBe(false);
    expect(asks({ [STATUS]: "qualifying_surviving_spouse" })).toBe(false);
  });

  it("an unmarried filer only when a fact shows a marriage in the year", () => {
    const single = { [STATUS]: "single" };
    expect(asks(single)).toBe(false);
    expect(asks({ ...single, [COMMUNITY_PROPERTY_KEYS.marriedDuringYear]: true })).toBe(true);
    expect(asks({ ...single, [FEDERAL_RETURN_KEYS.formerSpouseSsn]: "400-00-8959" })).toBe(true);
    // The marriage ended before the year began.
    const lastYearJoint = { [PRIOR_YEAR_MINIMUM_TAX_KEYS.filingStatus]: "married_filing_jointly" };
    expect(asks({ ...single, ...lastYearJoint })).toBe(true);
    expect(
      asks({ ...single, ...lastYearJoint, [COMMUNITY_PROPERTY_KEYS.marriedDuringYear]: false }),
    ).toBe(false);
  });

  it("a single filer whose 2024 return on file was joint", () => {
    const lastYear = { returnYear: 2024, itemized: false, lines: {} };
    const asked = (filingStatus: string) =>
      asks({
        [STATUS]: "single",
        [PRIOR_YEAR_RETURN_KEYS.form1040]: { ...lastYear, filingStatus },
      });
    expect([asked("married_filing_jointly"), asked("single")]).toEqual([true, false]);
  });

  it("a head of household who is married and lives apart, not one who never married", () => {
    const hoh = { [STATUS]: "head_of_household" };
    expect(asks(hoh)).toBe(false);
    expect(asks({ ...hoh, [SPOUSE_KEYS.livedApartLastSixMonths]: true })).toBe(true);
    const californiaStatus = (status: string) => ({
      ...hoh,
      [HEAD_OF_HOUSEHOLD_KEYS.caMaritalStatus]: status,
    });
    expect(asks(californiaStatus("not_married"))).toBe(false);
    expect(asks(californiaStatus("surviving_spouse"))).toBe(false);
    expect(asks(californiaStatus("divorced_or_separated"))).toBe(true);
    expect(asks(californiaStatus("married_lived_apart"))).toBe(true);
  });

  it("a registered domestic partner in California, not in Texas", () => {
    const partner = { [STATUS]: "single", [CA_FILING_STATUS_KEY]: "married_filing_jointly" };
    expect(asks({ ...partner, "identity.address.state": "CA" })).toBe(true);
    expect(asks(partner)).toBe(false);
  });

  it("a partner who files separately in California answers the same question once", () => {
    const run = evaluate({
      [STATUS]: "single",
      [CA_FILING_STATUS_KEY]: "married_filing_separately",
      "identity.address.state": "CA",
    });
    expect(run.pending).toContain(RDP_COMMUNITY_INCOME_SPLIT_KEY);
    expect(run.pending).not.toContain(QUESTION);
  });

  it("nobody who stated the items, or decided that Form 8958 does not file", () => {
    expect(asks({ [OWN_PAY]: pay("taxpayer", 72000, 19000) })).toBe(false);
    expect(asks({ "decisions.scope.must_file_8958": false })).toBe(false);
  });
});

/* A yes, with pay only: her W-2 of $72,000 and $40,000 of his, $8,000 withheld. */
const payOnly = {
  [QUESTION]: true,
  [COMMUNITY_PROPERTY_KEYS.domicileState]: "TX",
  [OWN_PAY]: pay("taxpayer", 72000, 19000),
  [SPOUSE_PAY]: pay("spouse", 40000, 8000),
};

/* The careane return without the income that no Form W-2 shows. */
const onlyPay = Object.fromEntries(
  base.facts
    .filter((fact) =>
      /^(investment_income|capital_gains|self_employment|rental|retirement)$/.test(fact.category),
    )
    .map((fact) => [fact.key, undefined]),
);

describe("a yes", () => {
  it("files Form 8958 and waits for the state and for the pay of each", () => {
    const run = evaluate({ [QUESTION]: true });
    expect(run.files).toBe(true);
    expect(run.pending).toEqual([COMMUNITY_PROPERTY_KEYS.domicileState, SPOUSE_PAY, OWN_PAY]);
  });

  it("finishes a return with pay only: half of what both earned and had withheld", () => {
    const run = evaluate({ ...onlyPay, ...payOnly });
    expect([run.pending, run.ready]).toEqual([[], true]);
    expect([run.line("1a"), run.line("25a")]).toEqual([56000, 13500]);
  });

  it("waits while the filer's items do not add up to the Forms W-2", () => {
    const { [OWN_PAY]: _own, ...spouseOnly } = payOnly;
    expect(evaluate({ ...onlyPay, ...spouseOnly }).pending).toEqual([OWN_PAY]);
    const noWithholding = { ...payOnly, [OWN_PAY]: pay("taxpayer", 72000, 0) };
    expect(evaluate({ ...onlyPay, ...noWithholding }).pending).toEqual([OWN_PAY]);
  });

  it("takes 0 for a spouse with no pay", () => {
    const run = evaluate({ ...onlyPay, ...payOnly, [SPOUSE_PAY]: pay("spouse", 0, 0) });
    expect([run.pending, run.line("1a"), run.line("25a")]).toEqual([[], 36000, 9500]);
  });

  /*
   * FTB Pub. 1031 (2025), p. 11, example 2. The first $30,000 is shared.
   * The remaining $30,000 and $10,000 are separate. Each W-2 withholds 10%.
   */
  it("divides only the pay through the California separation on a divorce-year return", () => {
    const run = evaluate({
      ...onlyPay,
      ...payOnly,
      ...w2With({ box1: 60000, box2: 6000 }),
      [STATUS]: "single",
      [COMMUNITY_PROPERTY_KEYS.marriedDuringYear]: true,
      [COMMUNITY_PROPERTY_KEYS.domicileState]: "CA",
      [OWN_PAY]: {
        ...pay("taxpayer", 60000, 6000),
        basis: "part_community",
        communityAmount: 30000,
      },
      [SPOUSE_PAY]: { ...pay("spouse", 10000, 1000), basis: "separate" },
    });
    expect([run.files, run.line("1a"), run.line("25a")]).toEqual([true, 45000, 4500]);
  });

  it("checks both boxes to the cent before dividing the wages or withholding", () => {
    const changes = { ...onlyPay, ...payOnly };
    for (const box of [{ box1: 72000.51 }, { box2: 19000.51 }]) {
      expect(evaluate({ ...changes, ...w2With(box) }).pending).toEqual([OWN_PAY]);
    }
    const exact = evaluate({
      ...changes,
      ...w2With({ box1: 72000.51, box2: 19000.51 }),
      [OWN_PAY]: pay("taxpayer", 72000.51, 19000.51),
    });
    expect([exact.pending, exact.line("1a"), exact.line("25a")]).toEqual([[], 56000, 13500]);
  });

  it("asks for the specific W-2 whose withholding is missing, including a second employer", () => {
    const second = makeCommunityPropertyItemFactKey("part_time");
    const { federalWithholding: _box2, ...missing } = pay("spouse", 10000, 0);
    const items = { ...onlyPay, ...payOnly, [second]: missing };
    expect(evaluate(items).pending).toEqual([second]);
    const answered = evaluate({ ...items, [second]: pay("spouse", 10000, 1000) });
    expect([answered.pending, answered.line("1a"), answered.line("25a")]).toEqual([
      [],
      61000,
      14000,
    ]);
  });

  it("keeps the spouse-only living-apart exception off an RDP return", () => {
    const changes = {
      ...onlyPay,
      ...payOnly,
      [COMMUNITY_PROPERTY_KEYS.domicileState]: "WA",
      [COMMUNITY_PROPERTY_KEYS.marriedDuringYear]: false,
      [COMMUNITY_PROPERTY_KEYS.spousesLivingApartRules]: true,
      [STATUS]: "single",
      [SPOUSE_PAY]: undefined,
    };
    expect(evaluate(changes).pending).toContain(SPOUSE_PAY);
    const married = evaluate({
      ...changes,
      [STATUS]: "married_filing_separately",
      [COMMUNITY_PROPERTY_KEYS.marriedDuringYear]: true,
    });
    expect(married.pending).not.toContain(SPOUSE_PAY);
    expect(married.line("1a")).toBe(72000);
  });

  it("leaves a line whose income no item states to a CPA, with the reason", () => {
    const run = evaluate(payOnly);
    expect(run.line("2b")).toContain(
      "no item of Form 8958 line 2 (interest) says whose the $1,200",
    );
    expect(run.line("8")).toContain("says whose the $33,000");
    expect(run.line("24")).toContain("$1,200");
  });

  it("does not use the spouse's separate interest to clear the filer's $1,200", () => {
    const other = {
      ...payOnly,
      [makeCommunityPropertyItemFactKey("separate")]: {
        line: "interest",
        description: "Separate account",
        owner: "spouse",
        amount: 200,
        basis: "separate",
      },
    };
    expect(evaluate(other).line("2b")).toContain("Form 8958 line 2");
  });

  it("does not use a spouse's separate dividend to clear the filer's ordinary dividends", () => {
    const key = makeCommunityPropertyItemFactKey("stock");
    const separateDividend = {
      line: "dividends",
      description: "Spouse's account",
      owner: "spouse",
      amount: 200,
      basis: "separate",
    };
    const other = {
      ...onlyPay,
      ...payOnly,
      "account.lone-star-energy.dividends": { payerName: "Test fund", box1a: 2000, box1b: 500 },
      [key]: separateDividend,
    };
    expect(evaluate(other).line("3b")).toContain("Form 8958 line 3");
    const own = { ...separateDividend, owner: "taxpayer", amount: 2000 };
    const confirmed = evaluate({ ...other, [key]: own });
    expect([confirmed.line("3a"), confirmed.line("3b")]).toEqual([500, 2000]);
  });

  it("allocates actual withholding when a W-2 spans two periods", () => {
    const run = evaluate({
      ...onlyPay,
      ...payOnly,
      ...w2With({ box1: 60000, box2: 6000 }),
      [STATUS]: "single",
      [COMMUNITY_PROPERTY_KEYS.marriedDuringYear]: true,
      [COMMUNITY_PROPERTY_KEYS.domicileState]: "CA",
      [OWN_PAY]: pay("taxpayer", 30000, 4000),
      [makeCommunityPropertyItemFactKey("after")]: {
        ...pay("taxpayer", 30000, 2000),
        basis: "separate",
      },
      [SPOUSE_PAY]: pay("spouse", 0, 0),
    });
    expect([run.line("1a"), run.line("25a")]).toEqual([45000, 4000]);
  });

  it("keeps the filer's separate income and names the CPA for shared interest", () => {
    const interest = (basis: "separate" | "community") => ({
      ...payOnly,
      [makeCommunityPropertyItemFactKey("savings")]: {
        line: "interest",
        description: "Savings",
        amount: 1200,
        basis,
        owner: "taxpayer",
      },
    });
    expect(evaluate(interest("separate")).line("2b")).toBe(1200);
    expect(evaluate(interest("community")).line("2b")).toContain("a CPA has to finish this return");
  });

  it.each([18000, 18000.4])(
    "leaves itemized deductions stated as %s to a CPA, not the standard deduction",
    (amount) => {
      const itemized = {
        ...onlyPay,
        ...payOnly,
        "state_local_tax.real_estate": 18000.4,
        "decisions.scope.must_file_schedule_a": true,
        "decisions.itemize_vs_standard": "itemized",
      };
      const noOthers = Object.fromEntries(evaluate(itemized).pending.map((key) => [key, 0]));
      const reason = evaluate({ ...noOthers, ...itemized }).line("12e");
      expect(reason).toContain("no item of Form 8958 line 12 (other items) says whose the $18,000");
      // A generic line 12 item might be a payment or income, even for the same amount.
      const unrelated = {
        [makeCommunityPropertyItemFactKey("unrelated")]: {
          line: "other",
          description: "Unemployment",
          amount,
          basis: "separate",
          owner: "taxpayer",
        },
      };
      expect(evaluate({ ...noOthers, ...itemized, ...unrelated }).line("12e")).toContain(
        "Form 8958",
      );
      expect(evaluate({ ...onlyPay, ...payOnly }).line("12e")).toBe(15750);
    },
  );

  it("leaves the California tax withheld from shared pay to a CPA, not the filer's own", () => {
    const california = {
      ...onlyPay,
      "identity.address.state": "CA",
      ...w2With({ box15: "CA", box16: 72000, box17: 3000 }),
      [RESIDENCY]: "full_year",
      "decisions.scope.must_file_ca_540": true,
    };
    const withheld = (changes: Changes) =>
      evaluate({ ...california, ...changes }).line("71_ca_income_tax_withheld", "form-540");
    expect(withheld({ [QUESTION]: false })).toBe(3000);
    expect(withheld(payOnly)).toContain("does not divide the California tax withheld");
    // Equal wages do not tell us what California withheld from the other W-2.
    const equal = { ...payOnly, [SPOUSE_PAY]: pay("spouse", 72000, 19000) };
    expect(withheld(equal)).toContain("does not divide the California tax withheld");
    expect(withheld({ ...equal, [COMMUNITY_PROPERTY_KEYS.spousesLivingApartRules]: true })).toBe(
      3000,
    );
  });

  it("gives way to a later no, also with the items on file", () => {
    const run = evaluate({ ...onlyPay, ...payOnly, [QUESTION]: false });
    expect([run.ready, run.files, run.line("1a")]).toEqual([true, false, 72000]);
  });

  it("changes nothing on a joint return", () => {
    expect(evaluate({ ...payOnly, [STATUS]: "married_filing_jointly" }).files).toBe(false);
  });
});
