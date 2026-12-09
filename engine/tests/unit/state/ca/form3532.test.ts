/*
 * Sources: ca-3532-inst-2025::sec::general-information::b02 (who files),
 * ::sec::line-2::b01 (the relationship boxes) and ::sec::line-5::b02, b04 (days).
 */

import { describe, expect, it } from "vitest";
import {
  CA_DEPENDENT_OF_ANOTHER_KEYS,
  HEAD_OF_HOUSEHOLD_KEYS,
  makeDependentFactKey,
  QUALIFYING_CHILD_RELATIONSHIPS,
  type DependentFactValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../src/index.js";
import { makeResolverInputs } from "../../../../src/resolverInputs.js";
import {
  daysLivedWithTaxpayer,
  findQualifyingPerson,
  fullTimeStudentUnder24,
  relationshipBox,
} from "../../../../src/state/ca/3532/qualifyingPerson.js";
import { resolve3532Info } from "../../../../src/state/ca/3532/resolveInfo.js";
import { decisionRow, identityFact } from "../../../helpers/fixtureBuilders.js";

const child = (overrides: Partial<DependentFactValue> = {}): DependentFactValue => ({
  firstName: "Kid",
  lastName: "One",
  ssn: "400-00-0001",
  relationship: "Son",
  dob: "06/01/2015",
  monthsLivedWithYou: 12,
  usCitizenOrResident: true,
  grossIncome: 0,
  ...overrides,
});

const dependentFact = (slug: string, value: DependentFactValue) => ({
  key: makeDependentFactKey(slug),
  category: "dependents",
  value,
});

const headOfHousehold = [
  { decisionKey: "decisions.scope.filing_status", decision: "head_of_household" },
  { decisionKey: "decisions.scope.must_file_ca_540", decision: true },
];

describe("resolve3532Info", () => {
  it("files with a head of household 540 and asks the marital status", () => {
    const info = resolve3532Info(
      makeResolverInputs({ facts: [dependentFact("kid", child())], decisions: headOfHousehold }),
    );
    expect(info.mustFile?.["form-3532"]?.value).toBe(true);
    expect(info.missingInputs?.["form-3532"]).toEqual([HEAD_OF_HOUSEHOLD_KEYS.caMaritalStatus]);
  });

  /*
   * Law audit 540nr-F23: "Attach the completed form FTB 3532 to your ... Form
   * 540NR" (::b02), and its qualifying person checks run there too.
   */
  it("files with a head of household Form 540NR and asks the marital status", () => {
    const info = resolve3532Info(
      makeResolverInputs({
        facts: [dependentFact("kid", child())],
        decisions: [
          { decisionKey: "decisions.scope.filing_status", decision: "head_of_household" },
          { decisionKey: "decisions.scope.ca_residency", decision: "part_year" },
          { decisionKey: "decisions.scope.must_file_540nr", decision: true },
        ],
      }),
    );
    expect(info.mustFile?.["form-3532"]?.value).toBe(true);
    expect(info.missingInputs?.["form-3532"]).toEqual([HEAD_OF_HOUSEHOLD_KEYS.caMaritalStatus]);
  });

  it("names the gap of a Form 540NR head of household with no qualifying person", () => {
    const info = resolve3532Info(
      makeResolverInputs({
        facts: [],
        decisions: [
          { decisionKey: "decisions.scope.filing_status", decision: "head_of_household" },
          { decisionKey: "decisions.scope.must_file_540nr", decision: true },
        ],
      }),
    );
    expect(info.mustFile?.["form-3532"]?.value).toBe(true);
    expect(info.hohQualifyingPerson).toBeUndefined();
    expect(info.hohQualifyingPersonGap).toContain("No dependent is recorded");
  });

  it("does not file for a single filer", () => {
    const info = resolve3532Info(
      makeResolverInputs({
        facts: [],
        decisions: [
          { decisionKey: "decisions.scope.filing_status", decision: "single" },
          { decisionKey: "decisions.scope.must_file_ca_540", decision: true },
        ],
      }),
    );
    expect(info.mustFile?.["form-3532"]?.value).toBe(false);
  });

  it("asks which dependent qualifies when there are several", () => {
    const inputs = makeResolverInputs({
      facts: [
        dependentFact("a", child()),
        dependentFact("b", child({ firstName: "Kid", lastName: "Two" })),
        {
          key: HEAD_OF_HOUSEHOLD_KEYS.caMaritalStatus,
          category: "filing_status",
          value: "not_married",
        },
      ],
      decisions: headOfHousehold,
    });
    expect(resolve3532Info(inputs).missingInputs?.["form-3532"]).toEqual([
      HEAD_OF_HOUSEHOLD_KEYS.qualifyingPerson,
    ]);
  });

  it("takes the named dependent", () => {
    const inputs = makeResolverInputs({
      facts: [
        dependentFact("a", child()),
        dependentFact("b", child({ lastName: "Two" })),
        { key: HEAD_OF_HOUSEHOLD_KEYS.qualifyingPerson, category: "filing_status", value: "b" },
      ],
      decisions: [],
    });
    expect(findQualifyingPerson(inputs).person?.dependent.lastName).toBe("Two");
  });

  it("asks a married filer who lived with the spouse for the periods", () => {
    const inputs = makeResolverInputs({
      facts: [
        dependentFact("kid", child()),
        {
          key: HEAD_OF_HOUSEHOLD_KEYS.caMaritalStatus,
          category: "filing_status",
          value: "married_lived_together",
        },
      ],
      decisions: headOfHousehold,
    });
    expect(resolve3532Info(inputs).missingInputs?.["form-3532"]).toEqual([
      HEAD_OF_HOUSEHOLD_KEYS.livedWithSpousePeriods,
      makeDependentFactKey("kid"),
    ]);
  });
});

describe("relationshipBox", () => {
  it.each([
    ["Stepson", "child_or_stepchild"],
    ["Niece", "grandchild_sibling_niece_nephew"],
    ["Half-brother", "grandchild_sibling_niece_nephew"],
    ["Foster child", "foster_child"],
    ["Mother", "parent_or_stepparent"],
    ["Mother-in-law", "other_relative"],
    ["Cousin", undefined],
    ["Great-grandchild", undefined],
  ])("%s → %s", (relationship, box) => {
    expect(relationshipBox(relationship).box).toBe(box);
  });

  it("gives every qualifying-child relationship a box, except the descendants line 2 does not name", () => {
    const noBox = [...QUALIFYING_CHILD_RELATIONSHIPS].filter(
      (relationship) => relationshipBox(relationship).box === undefined,
    );
    expect(noBox).toEqual([
      "great grandson",
      "great granddaughter",
      "great grandchild",
      "grandniece",
      "grandnephew",
      "great niece",
      "great nephew",
    ]);
  });
});

describe("daysLivedWithTaxpayer", () => {
  it("counts twelve months as 365 days for an unmarried filer", () => {
    expect(daysLivedWithTaxpayer(child(), "not_married")).toBe(365);
  });
  it("enters 365 for a child born during the year, whatever days are stated", () => {
    expect(
      daysLivedWithTaxpayer(child({ dob: "11/01/2025", daysLivedWithYou: 61 }), "not_married"),
    ).toBe(365);
    expect(
      daysLivedWithTaxpayer(child({ dob: "09/01/2025", monthsLivedWithYou: 4 }), "not_married"),
    ).toBe(365);
  });
  it("waits for the days of a filer divorced during the year", () => {
    expect(daysLivedWithTaxpayer(child(), "divorced_or_separated")).toBeUndefined();
    expect(daysLivedWithTaxpayer(child({ daysLivedWithYou: 300 }), "divorced_or_separated")).toBe(
      300,
    );
  });
  it("waits for the days when the person lived in the home part of the year", () => {
    expect(daysLivedWithTaxpayer(child({ monthsLivedWithYou: 8 }), "not_married")).toBeUndefined();
  });
});

describe("fullTimeStudentUnder24", () => {
  it("answers no at 24 or older, and waits for a younger person's answer", () => {
    expect(fullTimeStudentUnder24(child({ dob: "01/01/2000" }))).toBe(false);
    expect(fullTimeStudentUnder24(child({ dob: "01/01/2004" }))).toBeUndefined();
    expect(fullTimeStudentUnder24(child({ dob: "01/01/2004", fullTimeStudent: true }))).toBe(true);
  });
});

const USER_ID = "form-3532-unit";
const TAX_YEAR = 2025;
const CREATED_AT = "2026-12-07T00:00:00Z";

const factRow = (category: string, key: string, value: unknown): TaxFactRow => ({
  id: `f-${key}`,
  userId: USER_ID,
  taxYear: TAX_YEAR,
  category,
  key,
  value,
  sourceNote: "unit test",
  createdAt: CREATED_AT,
});

const hohDecisions: AIDecisionRow[] = [
  decisionRow({
    userId: USER_ID,
    taxYear: TAX_YEAR,
    key: "decisions.scope.filing_status",
    decision: "head_of_household",
    rationale: "test",
  }),
  decisionRow({
    userId: USER_ID,
    taxYear: TAX_YEAR,
    key: "decisions.scope.must_file_ca_540",
    decision: true,
    rationale: "test",
  }),
];

function evaluateForm3532(options: {
  dependent?: DependentFactValue;
  maritalStatus?: string;
  extraFacts?: TaxFactRow[];
}) {
  const facts: TaxFactRow[] = [
    identityFact({ userId: USER_ID, taxYear: TAX_YEAR, suffix: "name.first", value: "Alex" }),
    identityFact({ userId: USER_ID, taxYear: TAX_YEAR, suffix: "name.last", value: "Morgan" }),
    identityFact({ userId: USER_ID, taxYear: TAX_YEAR, suffix: "ssn", value: "400-00-0010" }),
    identityFact({ userId: USER_ID, taxYear: TAX_YEAR, suffix: "dob", value: "05/15/1985" }),
    ...(options.dependent
      ? [factRow("dependents", makeDependentFactKey("qp"), options.dependent)]
      : []),
    ...(options.maritalStatus !== undefined
      ? [factRow("filing_status", HEAD_OF_HOUSEHOLD_KEYS.caMaritalStatus, options.maritalStatus)]
      : []),
    ...(options.extraFacts ?? []),
  ];
  const result = evaluateScenario({
    filing: { id: "form-3532-unit-test", taxYear: TAX_YEAR },
    facts,
    decisions: hohDecisions,
    authEmail: null,
  });
  const form = result.forms.get("form-3532");
  const field = (id: string) =>
    form?.fields.find((each) => each.fieldId === `form-3532.${id}`)?.result;
  const value = (id: string) => {
    const res = field(id);
    return res?.ok ? res.value : undefined;
  };
  const gap = (id: string) => {
    const res = field(id);
    return res && !res.ok && res.unsupported ? res.reason : undefined;
  };
  return { result, form, field, value, gap };
}

const parentRelative = (overrides: Partial<DependentFactValue> = {}): DependentFactValue => ({
  firstName: "Pat",
  lastName: "Morgan",
  ssn: "400-00-0002",
  relationship: "Mother",
  dob: "04/10/1955",
  monthsLivedWithYou: 0,
  daysLivedWithYou: 0,
  usCitizenOrResident: true,
  permanentlyDisabled: false,
  grossIncome: 3000,
  ...overrides,
});

describe("3532-F1: qualifying person who died during 2025", () => {
  it("returns 365 days when dateOfDeath is in 2025, overriding stated days or omitted days", () => {
    expect(
      daysLivedWithTaxpayer(
        child({ dateOfDeath: "03/15/2025", daysLivedWithYou: 74 }),
        "not_married",
      ),
    ).toBe(365);
    expect(
      daysLivedWithTaxpayer(
        child({ dateOfDeath: "03/15/2025", monthsLivedWithYou: 3 }),
        "not_married",
      ),
    ).toBe(365);
    expect(
      daysLivedWithTaxpayer(
        child({ dateOfDeath: "2025-03-15", monthsLivedWithYou: 3 }),
        "divorced_or_separated",
      ),
    ).toBe(365);
  });

  it("outputs 365 on line 5 and does not wait for daysLivedWithYou when the person died in 2025", () => {
    const { value, form } = evaluateForm3532({
      dependent: child({ dateOfDeath: "03/15/2025", monthsLivedWithYou: 3 }),
      maritalStatus: "not_married",
    });
    expect(value("0.line.5_days_lived_with_you")).toBe(365);
    expect(form?.missingInputs).toEqual([]);
  });
});

describe("3532-F2: line 3 SSN enters 'Died' when born and died in 2025 without SSN or ITIN", () => {
  it("enters 'Died' on line 3 when born and died in 2025 with no SSN or ITIN", () => {
    const { value } = evaluateForm3532({
      dependent: child({
        ssn: undefined,
        tin: undefined,
        dob: "01/10/2025",
        dateOfDeath: "02/05/2025",
        monthsLivedWithYou: 2,
      }),
      maritalStatus: "not_married",
    });
    expect(value("0.line.3_ssn")).toBe("Died");
    expect(value("0.line.5_days_lived_with_you")).toBe(365);
  });

  it("keeps the SSN when a child born and died in 2025 has one", () => {
    const { value } = evaluateForm3532({
      dependent: child({
        ssn: "400-00-0099",
        dob: "01/10/2025",
        dateOfDeath: "02/05/2025",
        monthsLivedWithYou: 2,
      }),
      maritalStatus: "not_married",
    });
    expect(value("0.line.3_ssn")).toBe("400000099");
  });

  it("leaves line 3 blank when born in an earlier year and died in 2025 without an SSN", () => {
    const { value } = evaluateForm3532({
      dependent: child({
        ssn: undefined,
        tin: undefined,
        dob: "06/01/2024",
        dateOfDeath: "02/05/2025",
        monthsLivedWithYou: 2,
      }),
      maritalStatus: "not_married",
    });
    expect(value("0.line.3_ssn")).toBeUndefined();
  });
});

describe("3532-F3: line 4 subtracts sheltered workshop income for permanently disabled person", () => {
  it("subtracts shelteredWorkshopIncome for a permanently disabled qualifying relative", () => {
    const { value, gap } = evaluateForm3532({
      dependent: parentRelative({
        permanentlyDisabled: true,
        grossIncome: 6000,
        shelteredWorkshopIncome: 6000,
      }),
      maritalStatus: "not_married",
    });
    expect(gap("0.line.4_gross_income")).toBeUndefined();
    expect(value("0.line.4_gross_income")).toBe(0);
  });

  it("floors line 4 at 0 when shelteredWorkshopIncome exceeds grossIncome", () => {
    const { value } = evaluateForm3532({
      dependent: parentRelative({
        permanentlyDisabled: true,
        grossIncome: 3000,
        shelteredWorkshopIncome: 4000,
      }),
      maritalStatus: "not_married",
    });
    expect(value("0.line.4_gross_income")).toBe(0);
  });

  it("does not subtract shelteredWorkshopIncome when permanentlyDisabled is false", () => {
    const { value } = evaluateForm3532({
      dependent: child({
        permanentlyDisabled: false,
        grossIncome: 4000,
        shelteredWorkshopIncome: 1500,
      }),
      maritalStatus: "not_married",
    });
    expect(value("0.line.4_gross_income")).toBe(4000);
  });

  it("waits on the dependent fact when shelteredWorkshopIncome is missing for a disabled qualifying relative with grossIncome >= 5200", () => {
    const { value, gap, form } = evaluateForm3532({
      dependent: parentRelative({
        permanentlyDisabled: true,
        grossIncome: 6000,
        shelteredWorkshopIncome: undefined,
      }),
      maritalStatus: "not_married",
    });
    expect(gap("0.line.4_gross_income")).toBeUndefined();
    expect(value("0.line.4_gross_income")).toBeUndefined();
    expect(form?.missingInputs).toContain(makeDependentFactKey("qp"));
  });

  it("does not wait for shelteredWorkshopIncome for a disabled qualifying child", () => {
    const { value, form } = evaluateForm3532({
      dependent: child({
        dob: "06/01/2000",
        permanentlyDisabled: true,
        grossIncome: 6000,
        shelteredWorkshopIncome: undefined,
      }),
      maritalStatus: "not_married",
    });
    expect(value("0.line.4_gross_income")).toBe(6000);
    expect(form?.missingInputs).toEqual([]);
  });
});

describe("3532-F4: line 1f empty period list and date validation", () => {
  it("treats an empty livedWithSpousePeriods array as missing", () => {
    const inputs = makeResolverInputs({
      facts: [
        dependentFact("kid", child({ daysLivedWithYou: 250 })),
        {
          key: HEAD_OF_HOUSEHOLD_KEYS.caMaritalStatus,
          category: "filing_status",
          value: "married_lived_together",
        },
        {
          key: HEAD_OF_HOUSEHOLD_KEYS.livedWithSpousePeriods,
          category: "filing_status",
          value: [],
        },
      ],
      decisions: headOfHousehold,
    });
    expect(resolve3532Info(inputs).missingInputs?.["form-3532"]).toContain(
      HEAD_OF_HOUSEHOLD_KEYS.livedWithSpousePeriods,
    );
  });

  it("accepts valid Jan 1–Jun 30 cohabitation periods", () => {
    const { value, gap } = evaluateForm3532({
      dependent: child({ daysLivedWithYou: 250 }),
      maritalStatus: "married_lived_together",
      extraFacts: [
        factRow("filing_status", HEAD_OF_HOUSEHOLD_KEYS.livedWithSpousePeriods, [
          { from: "01/01/2025", to: "06/30/2025" },
        ]),
      ],
    });
    expect(gap("0.line.1f_from_1")).toBeUndefined();
    expect(value("0.line.1f_from_1")).toBe("01/01/2025");
    expect(value("0.line.1f_to_1")).toBe("06/30/2025");
  });

  it("returns unsupported when any cohabitation period overlaps July 1–December 31, 2025", () => {
    for (const periods of [
      [{ from: "01/01/2025", to: "08/15/2025" }],
      [{ from: "06/30/2025", to: "07/01/2025" }],
      [{ from: "07/01/2025", to: "07/15/2025" }],
      [
        { from: "01/01/2025", to: "03/01/2025" },
        { from: "05/01/2025", to: "01/10/2026" },
      ],
    ]) {
      const { gap } = evaluateForm3532({
        dependent: child({ daysLivedWithYou: 250 }),
        maritalStatus: "married_lived_together",
        extraFacts: [
          factRow("filing_status", HEAD_OF_HOUSEHOLD_KEYS.livedWithSpousePeriods, periods),
        ],
      });
      expect(gap("0.line.1f_from_1")).toBeDefined();
      expect(gap("0.line.1f_to_1")).toBeDefined();
    }
  });

  it("returns unsupported when from > to or any date is malformed", () => {
    for (const periods of [
      [{ from: "05/01/2025", to: "03/01/2025" }],
      [{ from: "02/30/2025", to: "03/15/2025" }],
      [{ from: "2025-01-01", to: "2025-06-30" }],
      [{ from: "", to: "06/30/2025" }],
    ]) {
      const { gap } = evaluateForm3532({
        dependent: child({ daysLivedWithYou: 250 }),
        maritalStatus: "married_lived_together",
        extraFacts: [
          factRow("filing_status", HEAD_OF_HOUSEHOLD_KEYS.livedWithSpousePeriods, periods),
        ],
      });
      expect(gap("0.line.1f_from_1")).toBeDefined();
      expect(gap("0.line.1f_to_1")).toBeDefined();
    }
  });
});

describe("3532-F5: considered-unmarried filers (boxes 1e/1f) restricted to child/foster child", () => {
  it("rejects boxes 2b, 2d, and 2e in relationshipBox for married_lived_apart and married_lived_together", () => {
    for (const status of ["married_lived_apart", "married_lived_together"] as const) {
      expect(relationshipBox("Grandchild", status).box).toBeUndefined();
      expect(relationshipBox("Grandchild", status).gap).toBeDefined();
      expect(relationshipBox("Mother", status).box).toBeUndefined();
      expect(relationshipBox("Mother", status).gap).toBeDefined();
      expect(relationshipBox("Mother-in-law", status).box).toBeUndefined();
      expect(relationshipBox("Mother-in-law", status).gap).toBeDefined();
      expect(relationshipBox("Son", status).box).toBe("child_or_stepchild");
      expect(relationshipBox("Foster child", status).box).toBe("foster_child");
    }
  });

  it("flags Parts II–III as unsupported when a considered-unmarried filer claims a non-child relative", () => {
    const { gap } = evaluateForm3532({
      dependent: parentRelative({ monthsLivedWithYou: 12, daysLivedWithYou: 365 }),
      maritalStatus: "married_lived_apart",
    });
    expect(gap("0.line.2_qualifying_person_relationship")).toBeDefined();
    expect(gap("0.line.3_first_name")).toBeDefined();
    expect(gap("0.line.4_gross_income")).toBeDefined();
    expect(gap("0.line.5_days_lived_with_you")).toBeDefined();
  });
});

describe("3532-F6: qualifying-person eligibility guards across Parts II–III", () => {
  it("flags a noncustodial parent's Form 8332 child as unsupported across Parts II–III", () => {
    const { gap } = evaluateForm3532({
      dependent: child({ form8332Release: true, monthsLivedWithYou: 2, daysLivedWithYou: 60 }),
      maritalStatus: "not_married",
    });
    expect(gap("0.line.2_qualifying_person_relationship")).toBeDefined();
    expect(gap("0.line.3_first_name")).toBeDefined();
    expect(gap("0.line.5_days_lived_with_you")).toBeDefined();
  });

  it("still allows a custodial parent's child released to the noncustodial parent", () => {
    const { value, gap } = evaluateForm3532({
      dependent: child({ releasedToNoncustodialParent: true }),
      maritalStatus: "not_married",
    });
    expect(gap("0.line.2_qualifying_person_relationship")).toBeUndefined();
    expect(value("0.line.2_qualifying_person_relationship")).toBe("child_or_stepchild");
    expect(value("0.line.5_days_lived_with_you")).toBe(365);
  });

  it("flags a dependent claimed under a multiple support agreement as unsupported", () => {
    const { gap } = evaluateForm3532({
      dependent: parentRelative({ multipleSupportAgreement: true }),
      maritalStatus: "not_married",
    });
    expect(gap("0.line.2_qualifying_person_relationship")).toBeDefined();
    expect(gap("0.line.4_gross_income")).toBeDefined();
  });

  it("flags a qualifying relative with gross income >= $5,200 (after sheltered workshop exclusion)", () => {
    const { gap: plainGap } = evaluateForm3532({
      dependent: parentRelative({ grossIncome: 8000 }),
      maritalStatus: "not_married",
    });
    expect(plainGap("0.line.2_qualifying_person_relationship")).toBeDefined();
    expect(plainGap("0.line.4_gross_income")).toBeDefined();

    const { gap: workshopGap } = evaluateForm3532({
      dependent: parentRelative({
        permanentlyDisabled: true,
        grossIncome: 6000,
        shelteredWorkshopIncome: 500,
      }),
      maritalStatus: "not_married",
    });
    expect(workshopGap("0.line.2_qualifying_person_relationship")).toBeDefined();
    expect(workshopGap("0.line.4_gross_income")).toBeDefined();
  });

  it("flags a person who is not_dependent (e.g., 25-year-old non-disabled son earning $8,000)", () => {
    const { gap } = evaluateForm3532({
      dependent: child({
        dob: "06/01/2000",
        permanentlyDisabled: false,
        grossIncome: 8000,
      }),
      maritalStatus: "not_married",
    });
    expect(gap("0.line.2_qualifying_person_relationship")).toBeDefined();
    expect(gap("0.line.5_days_lived_with_you")).toBeDefined();
  });

  it("flags a non-parent who lived with the taxpayer fewer than 183 days", () => {
    const { gap } = evaluateForm3532({
      dependent: child({ daysLivedWithYou: 182 }),
      maritalStatus: "not_married",
    });
    expect(gap("0.line.2_qualifying_person_relationship")).toBeDefined();
    expect(gap("0.line.5_days_lived_with_you")).toBeDefined();
  });

  it("allows an unmarried filer's parent living in a separate home (0 days)", () => {
    const { value, gap } = evaluateForm3532({
      dependent: parentRelative({ daysLivedWithYou: 0, monthsLivedWithYou: 0 }),
      maritalStatus: "not_married",
    });
    expect(gap("0.line.2_qualifying_person_relationship")).toBeUndefined();
    expect(value("0.line.2_qualifying_person_relationship")).toBe("parent_or_stepparent");
    expect(value("0.line.5_days_lived_with_you")).toBe(0);
  });

  it("enforces IRC § 152(b)(3) citizenship/residency for qualifying relatives only", () => {
    const { gap: barredRelative } = evaluateForm3532({
      dependent: parentRelative({
        usCitizenOrResident: false,
        residentOfCanadaOrMexico: false,
      }),
      maritalStatus: "not_married",
    });
    expect(barredRelative("0.line.2_qualifying_person_relationship")).toBeDefined();

    const { gap: canadaRelative } = evaluateForm3532({
      dependent: parentRelative({
        usCitizenOrResident: false,
        residentOfCanadaOrMexico: true,
      }),
      maritalStatus: "not_married",
    });
    expect(canadaRelative("0.line.2_qualifying_person_relationship")).toBeUndefined();

    const { gap: unknownResidencyRelative } = evaluateForm3532({
      dependent: parentRelative({
        usCitizenOrResident: false,
        residentOfCanadaOrMexico: undefined,
      }),
      maritalStatus: "not_married",
    });
    expect(unknownResidencyRelative("0.line.2_qualifying_person_relationship")).toBeUndefined();

    const { gap: adoptedRelative } = evaluateForm3532({
      dependent: child({
        dob: "06/01/2000",
        permanentlyDisabled: false,
        grossIncome: 0,
        usCitizenOrResident: false,
        adoptedByCitizen: true,
        residentOfCanadaOrMexico: false,
      }),
      maritalStatus: "not_married",
    });
    expect(adoptedRelative("0.line.2_qualifying_person_relationship")).toBeUndefined();

    const { gap: unmarriedChild } = evaluateForm3532({
      dependent: child({
        usCitizenOrResident: false,
        residentOfCanadaOrMexico: false,
      }),
      maritalStatus: "not_married",
    });
    expect(unmarriedChild("0.line.2_qualifying_person_relationship")).toBeUndefined();
  });

  it("bars claimable_as_dependent === true for considered-unmarried filers and qualifying relatives, but not unmarried filers with a qualifying child", () => {
    const claimableFact = factRow("other", CA_DEPENDENT_OF_ANOTHER_KEYS.taxpayer, true);

    const { gap: marriedGap } = evaluateForm3532({
      dependent: child(),
      maritalStatus: "married_lived_apart",
      extraFacts: [claimableFact],
    });
    expect(marriedGap("0.line.2_qualifying_person_relationship")).toBeDefined();
    expect(marriedGap("0.line.3_first_name")).toBeDefined();

    const { gap: relativeGap } = evaluateForm3532({
      dependent: parentRelative(),
      maritalStatus: "not_married",
      extraFacts: [claimableFact],
    });
    expect(relativeGap("0.line.2_qualifying_person_relationship")).toBeDefined();
    expect(relativeGap("0.line.4_gross_income")).toBeDefined();

    const { gap: unmarriedChildGap } = evaluateForm3532({
      dependent: child(),
      maritalStatus: "not_married",
      extraFacts: [claimableFact],
    });
    expect(unmarriedChildGap("0.line.2_qualifying_person_relationship")).toBeUndefined();
  });
});
