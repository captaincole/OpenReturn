/*
 * Form 8865 waits for the filer's own Schedule K-1: "All Category 1 and 2
 * filers must complete Schedule K-1 (Form 8865) for any direct interest they
 * hold in the partnership. A Category 1 or 2 filer that doesn't own a direct
 * interest is not required to complete Schedule K-1 (Form 8865)"
 * (irs-8865-inst-2025::sec::schedule-k-1::b01). The partnership fact names the
 * K-1 fact (k1Key). The synthetic bryne scenario is the base: a Category 1,
 * 3 and 4 filer with a direct interest, whose K-1 has no amounts. His
 * partnership files Form 1065, so his K-1 is the Form 1065 one
 * (relief-for-category-1-and-2-filers-when-the::b02).
 */

import { describe, expect, it } from "vitest";
import {
  makeForeignPartnershipFactKey,
  makeForeignPartnershipK1FactKey,
  makePartnershipK1FactKey,
  makeSCorporationK1FactKey,
  type ForeignPartnershipFactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario, pendingInputs } from "../../../../src/index.js";
import { bryneScenario as base } from "../../../scenarios/synthetic/bryne/index.js";

const PARTNERSHIP_KEY = makeForeignPartnershipFactKey("montebrisa");
const K1_KEY = makePartnershipK1FactKey("montebrisa");
const template = base.facts.find((fact) => fact.key === PARTNERSHIP_KEY)!;
const baseValue = template.value as ForeignPartnershipFactValue;
const withoutPartnership = base.facts.filter((fact) => fact.key !== PARTNERSHIP_KEY);
const withoutK1 = (facts: TaxFactRow[]) => facts.filter((fact) => fact.key !== K1_KEY);

const partnership = (value: Partial<ForeignPartnershipFactValue>): TaxFactRow => ({
  ...template,
  value: { ...baseValue, ...value },
});

function pending(facts: TaxFactRow[]): string[] {
  const result = evaluateScenario({
    filing: { id: "form-8865-own-k1-test", taxYear: base.taxYear },
    facts,
    decisions: base.decisions,
    authEmail: null,
  });
  return pendingInputs(result).pendingFacts;
}

/* A Category 2 filer: 20%, the partnership controlled by 10% U.S. persons, no contribution or event. */
const category2 = {
  interest: {
    ...baseValue.interest,
    largestPercent: 20,
    controlledByTenPercentUsPersons: true,
    section721cTransferor: false,
  },
  contribution: undefined,
  section6046AEvent: undefined,
};

describe("Form 8865 waits for the filer's own Schedule K-1 (schedule-k-1::b01)", () => {
  it("with the K-1 named and recorded, nothing waits", () => {
    expect(baseValue.k1Key).toBe(K1_KEY);
    const waiting = pending(base.facts);
    expect(waiting).not.toContain(PARTNERSHIP_KEY);
    expect(waiting).not.toContain(K1_KEY);
  });

  it("a Category 1 filer whose partnership fact names no K-1 waits on the partnership fact", () => {
    const unnamed = partnership({ k1Key: undefined });
    expect(pending([...withoutPartnership, unnamed])).toContain(PARTNERSHIP_KEY);
  });

  it("a named K-1 that is not on the return is the missing input", () => {
    const waiting = pending(withoutK1(base.facts));
    expect(waiting).toContain(K1_KEY);
    expect(waiting).not.toContain(PARTNERSHIP_KEY);
  });

  it("a named key that is not a Form 1065 K-1 counts as no K-1 named", () => {
    const sCorporation = partnership({ k1Key: makeSCorporationK1FactKey("montebrisa") });
    expect(pending([...withoutPartnership, sCorporation])).toContain(PARTNERSHIP_KEY);
  });

  it("a partnership that files no Form 1065 takes Schedule K-1 (Form 8865), not a Form 1065 K-1", () => {
    const noForm1065 = { ...baseValue.partnershipFiles, form1065: false };
    const named1065 = partnership({ partnershipFiles: noForm1065 });
    expect(pending([...withoutPartnership, named1065])).toContain(PARTNERSHIP_KEY);

    const foreignKey = makeForeignPartnershipK1FactKey("montebrisa");
    const k1Row = base.facts.find((fact) => fact.key === K1_KEY)!;
    const foreignK1: TaxFactRow = {
      ...k1Row,
      key: foreignKey,
      value: { form: "8865", entityName: "Montebrisa Vineyards S.a.s.", entityEin: "", boxes: [] },
    };
    const named8865 = partnership({ partnershipFiles: noForm1065, k1Key: foreignKey });
    const withNamed = [...withoutK1(withoutPartnership), named8865];
    expect(pending(withNamed)).toContain(foreignKey);
    const waiting = pending([...withNamed, foreignK1]);
    expect(waiting).not.toContain(foreignKey);
    expect(waiting).not.toContain(PARTNERSHIP_KEY);
  });

  it("a Category 2 filer with a direct interest waits too", () => {
    const unnamed = partnership({ ...category2, k1Key: undefined });
    expect(pending([...withoutPartnership, unnamed])).toContain(PARTNERSHIP_KEY);
  });

  it("a named K-1 that lacks foreignPartnership: true or is malformed keeps Form 8865 waiting (8865-F27)", () => {
    const k1Row = base.facts.find((fact) => fact.key === K1_KEY)!;
    const domesticK1: TaxFactRow = {
      ...k1Row,
      value: { ...(k1Row.value as Record<string, unknown>), foreignPartnership: false },
    };
    expect(pending([...withoutK1(base.facts), domesticK1])).toContain(K1_KEY);

    const malformedK1: TaxFactRow = {
      ...k1Row,
      value: { form: "1065", foreignPartnership: true },
    };
    expect(pending([...withoutK1(base.facts), malformedK1])).toContain(K1_KEY);
  });
});

describe("the filers the instructions do not ask for a Schedule K-1", () => {
  it("a Category 1 filer that doesn't own a direct interest (schedule-k-1::b01)", () => {
    const indirect = partnership({
      interest: { ...baseValue.interest, ownsDirectInterest: false },
      k1Key: undefined,
    });
    const waiting = pending(withoutK1([...withoutPartnership, indirect]));
    expect(waiting).not.toContain(PARTNERSHIP_KEY);
    expect(waiting).not.toContain(K1_KEY);
  });

  it("a Category 3 and 4 filer only: the sentence names Category 1 and 2 filers", () => {
    const category3 = partnership({
      interest: { ...category2.interest, controlledByTenPercentUsPersons: false },
      k1Key: undefined,
    });
    expect(pending(withoutK1([...withoutPartnership, category3]))).not.toContain(PARTNERSHIP_KEY);
  });

  it("a Category 1 filer excepted because another Category 1 filer files (exceptions-to-filing::b01)", () => {
    const excepted = partnership({
      interest: { ...baseValue.interest, section721cTransferor: false },
      filingException: "multiple_category_1_filers",
      k1Key: undefined,
    });
    expect(pending(withoutK1([...withoutPartnership, excepted]))).not.toContain(PARTNERSHIP_KEY);
  });
});
