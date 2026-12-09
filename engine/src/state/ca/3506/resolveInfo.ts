import {
  CA_DEPENDENT_CARE_KEYS,
  CA_MILITARY_PAY_KEY,
  DEPENDENT_CARE_KEYS,
  getDependentCareProviderFacts,
  isServicememberDomiciledOutsideCa,
  makeDependentFactKey,
  readCaResidencyFact,
  type CaHouseholdFundsEntry,
  type CaPriorYearDependentCareFactValue,
  type DependentCareProviderFact,
  type DependentCareQualifyingPersonFactValue,
  type DependentFactValue,
} from "../../../facts/index.js";
import { barredProviders } from "../../../federal/2441/household.js";
import { hasBenefits } from "../../../federal/2441/lines.js";
import { qualifyingPersonRows, resolve2441Info } from "../../../federal/2441/resolveInfo.js";
import { resolve2555Info } from "../../../federal/2555/resolveInfo.js";
import { resolve8889Info } from "../../../federal/8889/resolveInfo.js";
import { agiFloor } from "../../../federal/schedule-eic/possible.js";
import { atLeast, sum } from "../../../money.js";
import {
  filingStatusOf,
  missingInputs,
  num,
  resolveMustFile,
  text,
  type ResolverInputs,
} from "../../../resolverInputs.js";
import { phone, ssnOf } from "../../../values.js";
import { resolve3504Info } from "../3504/resolveInfo.js";
import type { CaCarePersonRow, CaCareProviderRow, Form3506FilingInfo } from "./filingInfo.js";
import { FEDERAL_AGI_LIMIT } from "./lines.js";

type Address = { line1: string; city: string; state: string; zip: string };

const CALIFORNIA = "CA";
/* Column (d): "50% or less physical custody ... you do not qualify" (ca-3506-inst-2025::sec::column-d::b01). */
const CUSTODY_PERCENT_LIMIT = 50;
/* Line 1e: a tax-exempt organization enters "Tax-exempt" (ca-3506-inst-2025::sec::line-1e::b01). */
const TAX_EXEMPT = "Tax-exempt";
/* Line 1f: "A post office box is not acceptable" (ca-3506-inst-2025::sec::line-1f::b01). */
const PO_BOX_PATTERN =
  /(?:^|\W)(?:p\.?\s*o\.?\s*box|post\s+office\s+box|p\.?\s*o\.?\s*b)(?=\W|\d|$)/i;

/* Line 1c: the ten digits, or undefined (asked again) when the stated number has fewer or more. */
function phoneOf(raw: string | undefined) {
  if (raw === undefined) return undefined;
  try {
    return phone(raw);
  } catch {
    return undefined;
  }
}

const oneLine = (address: Address) =>
  `${address.line1}, ${address.city}, ${address.state} ${address.zip}`;

function homeAddress(inputs: ResolverInputs): Address | undefined {
  const parts = ["street", "city", "state", "zip"].map((part) =>
    text(inputs, `identity.address.${part}`),
  );
  if (parts.includes(undefined)) return undefined;
  const [line1, city, state, zip] = parts as string[];
  return { line1, city, state, zip };
}

/*
 * Line 1f: where the care was given. A stated place first; else a household
 * employee works in the taxpayer's home, and anyone else gives care at their
 * own address (QUESTIONS.md). Undefined while the home address is missing.
 */
function placeOfCare(fact: DependentCareProviderFact, home: Address | undefined) {
  const { provider } = fact;
  return provider.careAddress ?? (provider.householdEmployee ? home : provider.address);
}

/* Line 1d: stated, or known from the provider's kind. */
function providerTypeOf(fact: DependentCareProviderFact): CaCareProviderRow["providerType"] {
  const { provider } = fact;
  if (provider.providerType !== undefined) return provider.providerType;
  if (provider.householdEmployee) return "person";
  return provider.taxExempt === true ? "organization" : undefined;
}

/*
 * Line 1: eligible providers whose care was in California (or whose place of
 * care is not known), excluding barred relatives (spouse, dependents, or
 * barredRelative: true; ca-3506-inst-2025::sec::c-qualifications::b01).
 * Line 1f rejects P.O. boxes so missingKeys requests a physical careAddress.
 */
function providerRows(inputs: ResolverInputs) {
  const home = homeAddress(inputs);
  const allFacts = getDependentCareProviderFacts(inputs.facts);
  const barred = new Set(barredProviders(inputs, allFacts));
  const placed = allFacts.map((fact) => ({
    fact,
    place: placeOfCare(fact, home),
    barred: barred.has(fact),
  }));
  const inCalifornia = ({ place }: { place: Address | undefined }) =>
    place === undefined || place.state === CALIFORNIA;
  const rows: CaCareProviderRow[] = placed
    .filter((entry) => !entry.barred && inCalifornia(entry))
    .map(({ fact, place }) => ({
      factKey: fact.factKey,
      name: fact.provider.name,
      address: oneLine(fact.provider.address),
      phone: phoneOf(fact.provider.phone),
      providerType: providerTypeOf(fact),
      tin: fact.provider.taxExempt === true ? TAX_EXEMPT : ssnOf(fact.provider.tin),
      taxExempt: fact.provider.taxExempt === true,
      careAddress:
        place === undefined || PO_BOX_PATTERN.test(place.line1) ? undefined : oneLine(place),
      amountPaid: fact.provider.amountPaid,
      employerProvided: fact.provider.employerProvided === true,
    }));
  const barredCaliforniaPaid = sum(
    ...placed
      .filter((entry) => entry.barred && inCalifornia(entry))
      .map(({ fact }) => fact.provider.amountPaid),
  );
  const allInCalifornia = placed.every(({ place }) => place?.state === CALIFORNIA);
  return { rows, total: placed.length, allInCalifornia, barredCaliforniaPaid };
}

/*
 * Line 2 column (e): the stated California part; all of it when every
 * provider gave care in California; undefined (asked) when only some did.
 */
function californiaExpenses(
  person: DependentCareQualifyingPersonFactValue,
  providers: ReturnType<typeof providerRows>,
): number | undefined {
  if (person.californiaExpensesPaid !== undefined) return person.californiaExpensesPaid;
  if (providers.total === 0) return 0;
  return providers.allInCalifornia ? person.expensesPaid : undefined;
}

/*
 * Line 2: Form 2441's qualifying persons, when some eligible care was given in
 * California, less a person in the taxpayer's custody 50% of the year or less.
 * Payments to a barred California provider come off the sole person's column
 * (e), or leave a split gap with two or more qualifying persons.
 */
function personRows(inputs: ResolverInputs, providers: ReturnType<typeof providerRows>) {
  if (providers.rows.length === 0) {
    return {
      rows: [] as Array<{ row: CaCarePersonRow; complete: boolean; expensesPaid: number }>,
      splitGap: false,
    };
  }
  const listed = qualifyingPersonRows(inputs).flatMap(({ row, complete }) => {
    const person = inputs.factByKey.get(row.factKey) as DependentCareQualifyingPersonFactValue;
    const custody = person.physicalCustodyPercent;
    if (custody !== undefined && custody <= CUSTODY_PERCENT_LIMIT) return [];
    const dependent =
      person.dependentSlug === undefined
        ? undefined
        : (inputs.factByKey.get(makeDependentFactKey(person.dependentSlug)) as
            DependentFactValue | undefined);
    const caRow: CaCarePersonRow = {
      factKey: row.factKey,
      firstName: row.firstName,
      lastName: row.lastName,
      ssn: ssnOf(row.ssn),
      dob: person.dob ?? dependent?.dob,
      disabled: person.unableToCareForSelf === true,
      custodyPercent: custody,
      californiaExpenses: californiaExpenses(person, providers),
    };
    return [{ row: caRow, complete, expensesPaid: row.expensesPaid }];
  });
  if (providers.barredCaliforniaPaid <= 0) return { rows: listed, splitGap: false };
  if (listed.length !== 1) return { rows: listed, splitGap: listed.length > 1 };
  const [only] = listed as [(typeof listed)[number]];
  const reduced =
    only.row.californiaExpenses === undefined
      ? undefined
      : atLeast(0, only.row.californiaExpenses - providers.barredCaliforniaPaid);
  return {
    rows: [
      {
        ...only,
        row: { ...only.row, californiaExpenses: reduced },
        expensesPaid: atLeast(0, only.expensesPaid - providers.barredCaliforniaPaid),
      },
    ],
    splitGap: false,
  };
}

/*
 * Military pay subtracted from federal AGI for the $100,000 limit: nonresident
 * servicemember military pay (R&TC § 17140.5(d), ca_540nr.military_pay) and
 * FTB 3504 exempt tribal military pay (FTB Pub. 1001). Undefined while either
 * waits, so claimsCaliforniaCredit errs toward filing.
 */
function militaryPayReduction(
  inputs: ResolverInputs,
  joint: boolean,
  form3504: ReturnType<typeof resolve3504Info>,
): number | undefined {
  const nonresidentMilitary = num(inputs, CA_MILITARY_PAY_KEY);
  const people = joint
    ? [readCaResidencyFact(inputs.facts, "taxpayer"), readCaResidencyFact(inputs.facts, "spouse")]
    : [readCaResidencyFact(inputs.facts, "taxpayer")];
  if (
    nonresidentMilitary === undefined &&
    people.some((person) => isServicememberDomiciledOutsideCa(person))
  ) {
    return undefined;
  }
  let tribalMilitary = 0;
  if (form3504.mustFile?.["form-3504"]?.value === true) {
    if (form3504.tribalExemptIncome?.kind === "waits") return undefined;
    tribalMilitary = form3504.tribalExemptIncome?.amounts.military ?? 0;
  }
  return (nonresidentMilitary ?? 0) + tribalMilitary;
}

/*
 * Who files for the credit (ca-3506-inst-2025::sec::a-purpose::b01, ::c-qualifications::b01-b02):
 * 2025 care in California (MFS meets Section E, adjusted federal AGI <= $100,000),
 * OR 2024 California care expenses paid in 2025 (or unanswered CA split when federal prior-year > 0).
 */
function claimsCaliforniaCredit(
  inputs: ResolverInputs,
  persons: ReturnType<typeof personRows>["rows"],
  form3504: ReturnType<typeof resolve3504Info>,
  prior: number | undefined,
): boolean {
  const federalPrior = num(inputs, DEPENDENT_CARE_KEYS.priorYearExpensesPaid);
  const priorYearMayApply =
    (prior !== undefined && prior > 0) ||
    (prior === undefined && federalPrior !== undefined && federalPrior > 0);
  if (priorYearMayApply) return true;
  const status = filingStatusOf(inputs);
  const joint = status === "married_filing_jointly";
  const expenses = persons.some(
    ({ row, expensesPaid }) => (row.californiaExpenses ?? expensesPaid) > 0,
  );
  const separateBlocked =
    status === "married_filing_separately" &&
    inputs.factByKey.get(DEPENDENT_CARE_KEYS.marriedSeparatelyTreatedAsUnmarried) === false;
  const floor = agiFloor(inputs, joint);
  const military = militaryPayReduction(inputs, joint, form3504);
  const agi = floor === undefined || military === undefined ? undefined : floor - military;
  return expenses && !separateBlocked && !(agi !== undefined && agi > FEDERAL_AGI_LIMIT);
}

/*
 * Part IV taxable dependent care benefits (line 27) can differ from federal
 * Form 2441 line 26 (Form 1040 line 1e) whenever dependent care benefits exist
 * alongside a federal-vs-California earned-income difference (Form 2555,
 * W-2 box 12 code W employer HSA, FTB 3504 exempt wages, or code Q combat pay).
 */
function benefitsTaxableDifferenceMayApply(
  inputs: ResolverInputs,
  form3504: ReturnType<typeof resolve3504Info>,
): boolean {
  const form2441 = resolve2441Info(inputs);
  if (!hasBenefits(form2441)) return false;
  const files2555 = resolve2555Info(inputs).mustFile?.["form-2555"]?.value === true;
  const hasEmployerHsa = (resolve8889Info(inputs).hsaEmployerContributions ?? 0) > 0;
  const tribal =
    form3504.mustFile?.["form-3504"]?.value === true &&
    (form3504.tribalExemptIncome?.kind === "waits" ||
      (form3504.tribalExemptIncome?.kind === "figured" &&
        form3504.tribalExemptIncome.amounts.line1a > 0));
  const hasCombatPay = form2441.dependentCareCombatPay !== undefined;
  return files2555 || hasEmployerHsa || tribal || hasCombatPay;
}

/* Worksheet line 2: the California answer; 0 with no 2024 expenses paid in 2025 at all. */
function priorYearExpensesPaid(inputs: ResolverInputs): number | undefined {
  const stated = num(inputs, CA_DEPENDENT_CARE_KEYS.priorYearExpensesPaid);
  if (stated !== undefined) return stated;
  return num(inputs, DEPENDENT_CARE_KEYS.priorYearExpensesPaid) === 0 ? 0 : undefined;
}

/*
 * The worksheet answers: line 7 depends on 2024 marital status (marriedIn2024,
 * IRC § 21(d)(1)(B), 26 CFR § 1.21-1(a)(4)), not 2025 filing status.
 */
function worksheetAnswers(inputs: ResolverInputs): CaPriorYearDependentCareFactValue | undefined {
  const answers = inputs.factByKey.get(CA_DEPENDENT_CARE_KEYS.priorYearWorksheet) as
    CaPriorYearDependentCareFactValue | undefined;
  if (answers === undefined || typeof answers.marriedIn2024 !== "boolean") return undefined;
  return answers.marriedIn2024 && answers.spouseEarnedIncome === undefined ? undefined : answers;
}

function missingKeys(
  inputs: ResolverInputs,
  providers: ReturnType<typeof providerRows>,
  persons: ReturnType<typeof personRows>["rows"],
  claims: boolean,
): string[] {
  const federalPrior = num(inputs, DEPENDENT_CARE_KEYS.priorYearExpensesPaid);
  const prior = priorYearExpensesPaid(inputs);
  const incompleteProviders = providers.rows.filter(
    (row) =>
      row.careAddress === undefined || row.phone === undefined || row.providerType === undefined,
  );
  const incompletePersons = persons.filter(
    ({ row, complete }) => !complete || row.californiaExpenses === undefined,
  );
  return [
    ...incompleteProviders.map((row) => row.factKey),
    ...incompletePersons.map(({ row }) => row.factKey),
    ...missingInputs({
      ...(claims
        ? {
            [CA_DEPENDENT_CARE_KEYS.householdFunds]: inputs.factByKey.get(
              CA_DEPENDENT_CARE_KEYS.householdFunds,
            ),
          }
        : {}),
      ...(federalPrior !== undefined && federalPrior > 0
        ? { [CA_DEPENDENT_CARE_KEYS.priorYearExpensesPaid]: prior }
        : {}),
      ...(prior !== undefined && prior > 0
        ? { [CA_DEPENDENT_CARE_KEYS.priorYearWorksheet]: worksheetAnswers(inputs) }
        : {}),
    }),
  ];
}

export function resolve3506Info(inputs: ResolverInputs): Form3506FilingInfo {
  const providers = providerRows(inputs);
  const { rows: persons, splitGap } = personRows(inputs, providers);
  const form3504 = resolve3504Info(inputs);
  const prior = priorYearExpensesPaid(inputs);
  const files540 = inputs.decisionByKey.get("decisions.scope.must_file_ca_540") === true;
  const claims = claimsCaliforniaCredit(inputs, persons, form3504, prior);
  const benefitsDiffer = benefitsTaxableDifferenceMayApply(inputs, form3504);
  const resolution = resolveMustFile(inputs.decisionByKey, {
    explicitKey: "decisions.scope.must_file_3506",
    fallbacks: [
      {
        rule: `fallback: Form 540 files (${files540}) and either the California credit may apply (${claims}) or dependent care benefits may differ from federal taxable benefits (${benefitsDiffer})`,
        value: files540 && (claims || benefitsDiffer),
        triggeredByFactKeys: [
          ...providers.rows.map((row) => row.factKey),
          ...persons.map(({ row }) => row.factKey),
          ...(prior !== undefined && prior > 0
            ? [CA_DEPENDENT_CARE_KEYS.priorYearExpensesPaid]
            : []),
        ],
        triggeredByDecisionKeys: ["decisions.scope.must_file_ca_540"],
      },
    ],
  });
  return {
    mustFile: { "form-3506": resolution },
    missingInputs: {
      "form-3506": resolution.value === true ? missingKeys(inputs, providers, persons, claims) : [],
    },
    caCareProviders: providers.rows,
    caCarePersons: persons.map(({ row }) => row),
    caBarredSplitGap: splitGap,
    caPriorYearExpensesPaid: prior,
    caPriorYearWorksheet: inputs.factByKey.get(CA_DEPENDENT_CARE_KEYS.priorYearWorksheet) as
      CaPriorYearDependentCareFactValue | undefined,
    caHouseholdFunds: inputs.factByKey.get(CA_DEPENDENT_CARE_KEYS.householdFunds) as
      CaHouseholdFundsEntry[] | undefined,
  };
}
