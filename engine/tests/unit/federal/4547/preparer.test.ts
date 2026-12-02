/*
 * Form 4547's paid preparer section: "If Form 4547 is filed by a paid
 * preparer, the paid preparer may complete this section"
 * (irs-4547-inst-2025::sec::paid-preparer-section::b01). The synthetic chesa
 * scenario states a preparer; taim states none.
 */

import { describe, expect, it } from "vitest";
import {
  TRUMP_ACCOUNT_PAID_PREPARER_KEY,
  makeTrumpAccountElectionFactKey,
  type TrumpAccountPaidPreparerFactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import type { Form4547FilingInfo } from "../../../../src/federal/4547/filingInfo.js";
import { isPtin, preparerFrom } from "../../../../src/federal/4547/preparer.js";
import { evaluateScenario } from "../../../../src/index.js";
import { chesaDecisions } from "../../../scenarios/synthetic/chesa/decisions.js";
import {
  CHESA_TAX_YEAR,
  CHESA_USER_ID,
  MARLOW,
  TOBIN_ELECTION,
  TOBIN_SLUG,
  chesaFacts,
} from "../../../scenarios/synthetic/chesa/facts.js";
import { taimDecisions } from "../../../scenarios/synthetic/taim/decisions.js";
import { taimFacts } from "../../../scenarios/synthetic/taim/facts.js";

const SECTION = [
  "0.signing.preparer_self_employed",
  "0.signing.preparer_name",
  "0.signing.preparer_ptin",
  "0.signing.firm_name",
  "0.signing.firm_ein",
  "0.signing.firm_address",
  "0.signing.firm_phone",
];

const row = (category: string, key: string, value: unknown): TaxFactRow => ({
  id: `f-test-${key}`,
  userId: CHESA_USER_ID,
  taxYear: CHESA_TAX_YEAR,
  category,
  key,
  value,
  sourceNote: "test",
  createdAt: "2026-12-01T00:00:00Z",
});

const without = (facts: TaxFactRow[], key: string) => facts.filter((fact) => fact.key !== key);
const withPreparer = (value: unknown) => [
  ...without(chesaFacts, TRUMP_ACCOUNT_PAID_PREPARER_KEY),
  row("other", TRUMP_ACCOUNT_PAID_PREPARER_KEY, value),
];

function evaluate(facts: TaxFactRow[], decisions = chesaDecisions, copy = 0) {
  const result = evaluateScenario({
    filing: { id: "form-4547-preparer-test", taxYear: CHESA_TAX_YEAR },
    facts,
    decisions,
    authEmail: null,
  });
  const info = result.filingInfo as Form4547FilingInfo;
  const fields = (formId: string) => result.forms.get(formId)?.fields ?? [];
  const field = (id: string) =>
    fields("form-4547").find((each) => each.fieldId === `form-4547.${id}`)?.result;
  const values = (formId: string) => fields(formId).map((each) => [each.fieldId, each.result]);
  return { info, field, values, copies: info.form4547Copies?.length ?? 0, copy };
}

describe("preparerFrom", () => {
  it("reads every stated answer", () => {
    expect(preparerFrom(MARLOW)).toEqual({
      name: "Odessa Marlow",
      ptin: "P01234560",
      selfEmployed: true,
      firmName: "Marlow Tax Service",
      firmEin: "000004562",
      firmAddress: "210 West Gaines Street, Tallahassee, FL 32301",
      firmPhone: "8505550142",
      unreadable: [],
    });
  });

  it("a preparer at a firm leaves the self-employed box unchecked", () => {
    const { selfEmployed, ...firm }: TrumpAccountPaidPreparerFactValue = MARLOW;
    expect(selfEmployed).toBe(true);
    expect(preparerFrom(firm).selfEmployed).toBe(false);
    expect(preparerFrom({ ...MARLOW, selfEmployed: false }).selfEmployed).toBe(false);
  });

  it("the firm's lines print only as stated", () => {
    const preparer = preparerFrom({ name: "Odessa Marlow", ptin: "P01234560" });
    expect(preparer.firmName).toBeUndefined();
    expect(preparer.firmEin).toBeUndefined();
    expect(preparer.firmPhone).toBeUndefined();
    expect(preparer.unreadable).toEqual([]);
  });

  it("a missing name or PTIN, or an unreadable EIN or phone, is asked again", () => {
    expect(preparerFrom({}).unreadable).toEqual(["name", "ptin"]);
    expect(preparerFrom({ ...MARLOW, name: "  " }).unreadable).toEqual(["name"]);
    expect(preparerFrom({ ...MARLOW, firmEin: "12-345" }).unreadable).toEqual(["firmEin"]);
    expect(preparerFrom({ ...MARLOW, firmPhone: "555-0142" }).unreadable).toEqual(["firmPhone"]);
  });

  it("a lower-case PTIN prints in capitals", () => {
    expect(preparerFrom({ ...MARLOW, ptin: "p01234560" }).ptin).toBe("P01234560");
  });
});

describe("isPtin", () => {
  it("is P and 8 digits", () => {
    expect(isPtin("P01234560")).toBe(true);
    expect(isPtin("P0123456")).toBe(false);
    expect(isPtin("P012345600")).toBe(false);
    expect(isPtin("012345600")).toBe(false);
    expect(isPtin("P0123456X")).toBe(false);
  });
});

describe("the section on the return", () => {
  it("chesa: every field of the section is filled", () => {
    const run = evaluate(chesaFacts);
    expect(run.info.missingInputs?.["form-4547"]).toEqual([]);
    expect(SECTION.map((id) => run.field(id))).toMatchObject([
      { ok: true, value: true },
      { ok: true, value: "Odessa Marlow" },
      { ok: true, value: "P01234560" },
      { ok: true, value: "Marlow Tax Service" },
      { ok: true, value: "000004562" },
      { ok: true, value: "210 West Gaines Street, Tallahassee, FL 32301" },
      { ok: true, value: "8505550142" },
    ]);
  });

  it("no preparer fact: the filer prepares the form, and the section is blank by rule", () => {
    for (const facts of [without(chesaFacts, TRUMP_ACCOUNT_PAID_PREPARER_KEY), taimFacts]) {
      const decisions = facts === taimFacts ? taimDecisions : chesaDecisions;
      const run = evaluate(facts, decisions);
      for (const id of SECTION) {
        expect(run.field(id)).toMatchObject({ ok: false });
        expect(run.field(id)).not.toMatchObject({ unsupported: true });
      }
    }
  });

  it("a stated preparer with no PTIN waits for the fact; the name still prints", () => {
    const run = evaluate(withPreparer({ ...MARLOW, ptin: undefined }));
    expect(run.info.missingInputs?.["form-4547"]).toEqual([TRUMP_ACCOUNT_PAID_PREPARER_KEY]);
    expect(run.field("0.signing.preparer_name")).toMatchObject({
      ok: true,
      value: "Odessa Marlow",
    });
    expect(run.field("0.signing.preparer_ptin")).toMatchObject({ ok: false });
  });

  it("a preparer fact without a Form 4547 asks for nothing", () => {
    const facts = without(chesaFacts, makeTrumpAccountElectionFactKey(TOBIN_SLUG));
    const run = evaluate(facts);
    expect(run.info.missingInputs?.["form-4547"]).toEqual([]);
    expect(run.info.form4547Preparer).toBeUndefined();
  });

  it("every copy prints the same preparer", () => {
    const second = makeTrumpAccountElectionFactKey("ivo-varrow");
    const third = makeTrumpAccountElectionFactKey("pell-varrow");
    const child = (firstName: string, ssn: string) => ({
      ...TOBIN_ELECTION,
      child: { firstName, lastName: "Varrow", ssn, dob: "06/03/2025", relationship: "Son" },
    });
    const facts = [
      ...chesaFacts,
      row("dependents", second, child("Ivo", "400-00-4563")),
      row("dependents", third, child("Pell", "400-00-4564")),
    ];
    const run = evaluate(facts);
    expect(run.copies).toBe(2);
    expect(run.info.form4547Preparer?.name).toBe("Odessa Marlow");
  });

  it("the preparer fact changes no line of Form 1040 or Schedule 8812", () => {
    const withFact = evaluate(chesaFacts);
    const plain = evaluate(without(chesaFacts, TRUMP_ACCOUNT_PAID_PREPARER_KEY));
    for (const formId of ["form-1040", "schedule-8812"]) {
      expect(plain.values(formId)).toEqual(withFact.values(formId));
    }
  });
});
