/*
 * Form 540 2EZ: the AMENDED box, the stated header answers, the date signed
 * and the paid preparer block, on a whole return. The synthetic adelorna
 * scenario (a joint return with two children and a $1,346 refund) is the base;
 * mezar locks the same lines on a scenario of its own.
 */

import { describe, expect, it } from "vitest";
import {
  CA_AMENDED_RETURN_KEY,
  RETURN_HEADER_KEYS,
  RETURN_PREPARER_KEY,
  SPOUSE_KEYS,
  makeDependentFactKey,
  type CaAmendedReturnFactValue,
  type ReturnPreparerFactValue,
} from "../../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../../src/facts/rows.js";
import { evaluateScenario, pendingInputs } from "../../../../../src/index.js";
import { decisionRow } from "../../../../helpers/fixtureBuilders.js";
import { adelornaScenario as base } from "../../../../scenarios/synthetic/adelorna/index.js";

const NEW_FIELDS = [
  "0.header.is_amended_return",
  "0.header.suffix",
  "0.header.spouse_suffix",
  "0.header.additional_information",
  "0.header.private_mailbox",
  "0.header.foreign_country_name",
  "0.header.foreign_province_state_county",
  "0.header.foreign_postal_code",
  "0.header.prior_name",
  "0.header.spouse_prior_name",
  "4.signing.date_signed",
  "4.signing.preparer_name",
  "4.signing.preparer_phone",
  "4.signing.preparer_firm_name",
  "4.signing.preparer_ptin",
  "4.signing.preparer_firm_address",
  "4.signing.preparer_firm_ein",
];

const decision = (key: string, value: unknown): AIDecisionRow =>
  decisionRow({ userId: base.userId, taxYear: base.taxYear, key, decision: value, rationale: "t" });

const stated = (key: string, value: unknown): TaxFactRow => ({
  ...base.facts[0]!,
  id: `f-${key}`,
  category: "other",
  key,
  value,
});

const CHILDREN = [makeDependentFactKey("mira-tolvane"), makeDependentFactKey("oren-tolvane")];

function evaluate(add: TaxFactRow[] = [], extra: AIDecisionRow[] = [], drop: string[] = []) {
  const decisions = [
    ...base.decisions.filter((each) => !extra.some((one) => one.decisionKey === each.decisionKey)),
    ...extra,
  ];
  const result = evaluateScenario({
    filing: { id: "form-540-2ez-header-test", taxYear: base.taxYear },
    facts: [...base.facts.filter((fact) => !drop.includes(fact.key)), ...add],
    decisions,
    authEmail: null,
  });
  const field = (id: string, formId = "form-540-2ez") =>
    result.forms.get(formId)?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
  const value = (id: string, formId?: string) => {
    const found = field(id, formId);
    return found?.ok ? found.value : undefined;
  };
  // A blank line is a blocked result too; an engine gap carries `unsupported`.
  const isGap = (id: string) => (field(id) as { unsupported?: boolean })?.unsupported === true;
  return { value, isGap, pending: pendingInputs(result) };
}

describe("no stated answers: nothing changes", () => {
  it("every newly ruled field is blank, none is a gap, and the refund stays $1,346", () => {
    const { value, isGap } = evaluate();
    for (const id of NEW_FIELDS) {
      expect(value(id), id).toBeUndefined();
      expect(isGap(id), id).toBe(false);
    }
    expect(value("3.line.36_refund_or_no_amount_due")).toBe(1346);
    expect(value("3.line.37_direct_deposit_amount")).toBe(500);
    expect(value("3.line.38_secondary_direct_deposit_amount")).toBe(846);
  });
});

describe("the header answers (suffix::b01, additional-information::b01, foreign-address::b01, prior-name::b01)", () => {
  const answers = [
    stated(RETURN_HEADER_KEYS.suffix, "JR"),
    stated(RETURN_HEADER_KEYS.spouseSuffix, "III"),
    stated(RETURN_HEADER_KEYS.additionalAddressInformation, "C/O Siuan Marwin"),
    stated(RETURN_HEADER_KEYS.privateMailbox, "214"),
    stated(RETURN_HEADER_KEYS.priorLastName, "Dravane"),
    stated(RETURN_HEADER_KEYS.spousePriorLastName, "Holt"),
    stated(RETURN_HEADER_KEYS.foreignAddress, {
      country: "Canada",
      provinceStateCounty: "British Columbia",
      postalCode: "V6B 1A1",
    }),
  ];

  it("a joint return prints each stated answer in its box", () => {
    const { value } = evaluate(answers);
    expect(value("0.header.suffix")).toBe("JR");
    expect(value("0.header.spouse_suffix")).toBe("III");
    expect(value("0.header.additional_information")).toBe("C/O Siuan Marwin");
    expect(value("0.header.private_mailbox")).toBe("214");
    expect(value("0.header.prior_name")).toBe("Dravane");
    expect(value("0.header.spouse_prior_name")).toBe("Holt");
    expect(value("0.header.foreign_country_name")).toBe("Canada");
    expect(value("0.header.foreign_province_state_county")).toBe("British Columbia");
    expect(value("0.header.foreign_postal_code")).toBe("V6B 1A1");
  });

  it("a single return leaves the spouse's suffix and prior name blank", () => {
    const { value } = evaluate(answers, [decision("decisions.scope.filing_status", "single")]);
    expect(value("0.header.suffix")).toBe("JR");
    expect(value("0.header.spouse_suffix")).toBeUndefined();
    expect(value("0.header.prior_name")).toBe("Dravane");
    expect(value("0.header.spouse_prior_name")).toBeUndefined();
  });

  it("the answers change no amount", () => {
    expect(evaluate(answers).value("3.line.36_refund_or_no_amount_due")).toBe(1346);
  });
});

describe("the principal residence block (principal-residence::b01)", () => {
  const notSame = decision("decisions.scope.mailing_same_as_principal_residence", false);
  const home = {
    street: "88 Rivermoor Ln",
    apt: "2",
    city: "Elk Grove",
    state: "CA",
    zip: "95624",
  };

  it("with the box unchecked, the stated residence prints", () => {
    const { value } = evaluate([stated(RETURN_HEADER_KEYS.principalResidence, home)], [notSame]);
    expect(value("0.header.mailing_same_as_residence")).toBe(false);
    expect(value("0.header.residence_street_address")).toBe("88 Rivermoor Ln");
    expect(value("0.header.residence_apartment")).toBe("2");
    expect(value("0.header.residence_city")).toBe("Elk Grove");
    expect(value("0.header.residence_state")).toBe("CA");
    expect(value("0.header.residence_zip")).toBe("95624");
  });

  it("with the box unchecked and no residence, the residence is asked and the block waits", () => {
    const { value, isGap, pending } = evaluate([], [notSame]);
    expect(pending.pendingFacts).toContain(RETURN_HEADER_KEYS.principalResidence);
    expect(value("0.header.residence_street_address")).toBeUndefined();
    expect(isGap("0.header.residence_street_address")).toBe(false);
  });

  it("with the box checked, the block stays blank and nothing is asked", () => {
    const { value, pending } = evaluate([stated(RETURN_HEADER_KEYS.principalResidence, home)]);
    expect(value("0.header.residence_street_address")).toBeUndefined();
    expect(pending.pendingFacts).not.toContain(RETURN_HEADER_KEYS.principalResidence);
  });
});

describe("the line 5 entry space (qualifying-surviving-spouse-rdp::b01)", () => {
  const qss = [decision("decisions.scope.filing_status", "qualifying_surviving_spouse")];
  const died = stated(SPOUSE_KEYS.yearOfDeath, "2024");
  const name = stated(RETURN_HEADER_KEYS.qualifyingSurvivingSpouseChildName, "Mira Tolvane");

  it("a qualifying surviving spouse with no dependent: the child's name prints", () => {
    const { value } = evaluate([died, name], qss, CHILDREN);
    expect(value("0.header.qualifying_surviving_spouse_instructions_ref")).toBe("Mira Tolvane");
  });

  it("with no name stated, it is asked and the space waits", () => {
    const { value, isGap, pending } = evaluate([died], qss, CHILDREN);
    expect(pending.pendingFacts).toContain(RETURN_HEADER_KEYS.qualifyingSurvivingSpouseChildName);
    expect(value("0.header.qualifying_surviving_spouse_instructions_ref")).toBeUndefined();
    expect(isGap("0.header.qualifying_surviving_spouse_instructions_ref")).toBe(false);
  });

  it("with a dependent the child is claimed: blank, and nothing is asked", () => {
    const { value, pending } = evaluate([died, name], qss);
    expect(value("0.header.qualifying_surviving_spouse_instructions_ref")).toBeUndefined();
    expect(pending.pendingFacts).not.toContain(
      RETURN_HEADER_KEYS.qualifyingSurvivingSpouseChildName,
    );
  });
});

describe("the AMENDED box (purpose::b01) and lines 37 and 38 (important-information::b02)", () => {
  const original: CaAmendedReturnFactValue = {
    originalRefund: 1000,
    paidWithOriginalReturn: 0,
    reasons: ["error_on_original_return"],
    explanation: "Left out the fund's capital gain distributions; corrected line 13.",
  };
  const amended = [decision("decisions.scope.must_file_schedule_x", true)];

  it("an original return leaves the box blank", () => {
    expect(evaluate().value("0.header.is_amended_return")).toBeUndefined();
  });

  it("Schedule X files: the box is checked and lines 37 and 38 split Schedule X line 11", () => {
    const { value } = evaluate([stated(CA_AMENDED_RETURN_KEY, original)], amended);
    expect(value("0.header.is_amended_return")).toBe(true);
    // Line 36 is the corrected refund, $1,346; Schedule X line 11 is the additional $346.
    expect(value("3.line.36_refund_or_no_amount_due")).toBe(1346);
    expect(value("0.part1.11_refund", "schedule-x")).toBe(346);
    // The first account's $500, capped at $346; nothing is left for the second.
    expect(value("3.line.37_direct_deposit_amount")).toBe(346);
    expect(value("3.line.38_secondary_direct_deposit_amount")).toBeUndefined();
  });

  it("an amended return with no additional refund deposits nothing", () => {
    const { value } = evaluate(
      [stated(CA_AMENDED_RETURN_KEY, { ...original, originalRefund: 1346 })],
      amended,
    );
    expect(value("0.header.is_amended_return")).toBe(true);
    expect(value("3.line.37_direct_deposit_amount")).toBeUndefined();
  });
});

describe("the signing date and the paid preparer (sign-your-tax-return::b01, paid-preparer-s-information::b01)", () => {
  const preparer: ReturnPreparerFactValue = {
    name: "Gareth Holloway",
    ptin: "P01234567",
    phone: "(916) 555-0177",
    firmName: "Holloway Tax Practice",
    firmAddress: "1200 J St, Sacramento, CA 95814",
    firmEin: "12-3456793",
  };

  it("the date signed is blank by rule", () => {
    expect(evaluate([stated(RETURN_PREPARER_KEY, preparer)]).value("4.signing.date_signed")).toBe(
      undefined,
    );
  });

  it("a paid preparer prints in the block; the phone and FEIN as digits", () => {
    const { value } = evaluate([stated(RETURN_PREPARER_KEY, preparer)]);
    expect(value("4.signing.preparer_name")).toBe("Gareth Holloway");
    expect(value("4.signing.preparer_phone")).toBe("9165550177");
    expect(value("4.signing.preparer_firm_name")).toBe("Holloway Tax Practice");
    expect(value("4.signing.preparer_ptin")).toBe("P01234567");
    expect(value("4.signing.preparer_firm_address")).toBe("1200 J St, Sacramento, CA 95814");
    expect(value("4.signing.preparer_firm_ein")).toBe("123456793");
  });

  it("a self-employed preparer with no firm: the firm line takes the preparer's name", () => {
    const own = { name: "Gareth Holloway", ptin: "P01234567" };
    const { value } = evaluate([stated(RETURN_PREPARER_KEY, own)]);
    expect(value("4.signing.preparer_firm_name")).toBe("Gareth Holloway");
    expect(value("4.signing.preparer_firm_ein")).toBeUndefined();
  });
});
