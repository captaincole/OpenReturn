import {
  GUAM_CNMI_ALLOCATION_KEY,
  GUAM_CNMI_TERRITORIES,
  getGuamCnmiAllocationFact,
  readTraditionalIraFact,
  type GuamCnmiAllocationFactValue,
  type TerritorySourceAmounts,
} from "../../facts/index.js";
import {
  filingStatusOf,
  missingInputs,
  resolveMustFile,
  type ResolverInputs,
} from "../../resolverInputs.js";
import type { Form5074Column, Form5074FilingInfo } from "./filingInfo.js";
import {
  hasOmittedGrossIncome,
  hasSelfEmploymentLines,
  meetsGrossIncomeTest,
  partIIILines,
  partILines,
  territoryGrossIncome,
} from "./lines.js";

const EXPLICIT_KEY = "decisions.scope.must_file_5074";

function columnOf(amounts: TerritorySourceAmounts | undefined): Form5074Column | undefined {
  if (amounts === undefined) return undefined;
  return {
    amounts,
    partI: partILines(amounts),
    partIII: partIIILines(amounts),
    waitsForSelfEmploymentIncome:
      hasSelfEmploymentLines(amounts) && amounts.selfEmploymentIncome === undefined,
  };
}

/*
 * The facts file the form: a U.S. citizen or resident alien who is not a bona
 * fide resident of Guam or the CNMI, with $5,000 or more of gross income from
 * Guam sources or from CNMI sources (the AGI test waits for Form 1040 line
 * 11a, so the bindings make it: filesOnlyWithAmountOn).
 *
 * DECISION (2026-11-28, by the author, 5074-1): the $5,000 test is made for
 * each territory on its own. Text A, the form's instructions: "At least $5,000
 * of the gross income on your return is from either Guam or CNMI sources"
 * (irs-5074-form-2025::sec::future-developments::b01), which can be read as the
 * two together. Text B, Pub. 570 (not in the corpus; irs.gov/publications/p570),
 * Guam: "gross income of $5,000 or more from Guam sources", and the CNMI's own
 * section says the same of CNMI sources. The engine follows Text B: it reads
 * "either" as one of the two, and 26 CFR 301.7654-1(a)(2)(ii)
 * (cfr-26-2025::sec::s301.7654-1::a-2) sets the test for one jurisdiction.
 */
function factsFile(value: GuamCnmiAllocationFactValue): boolean {
  if (!value.usCitizenOrResident || value.bonaFideResidentAllYear) return false;
  return GUAM_CNMI_TERRITORIES.some((territory) => {
    const amounts = value[territory];
    return amounts !== undefined && meetsGrossIncomeTest(territoryGrossIncome(amounts));
  });
}

/*
 * True when residency criteria hold, neither territory already meets $5,000,
 * and a net-income entry omits grossIncome: net income under $5,000 cannot
 * settle that gross income is under $5,000.
 */
function waitsForGrossIncome(value: GuamCnmiAllocationFactValue): boolean {
  if (!value.usCitizenOrResident || value.bonaFideResidentAllYear) return false;
  if (factsFile(value)) return false;
  return GUAM_CNMI_TERRITORIES.some((territory) => {
    const amounts = value[territory];
    return amounts !== undefined && hasOmittedGrossIncome(amounts);
  });
}

function hasSpouseIraContributions(inputs: ResolverInputs): boolean {
  if (filingStatusOf(inputs) !== "married_filing_jointly") return false;
  return (readTraditionalIraFact(inputs.factByKey, "spouse")?.contributions ?? 0) > 0;
}

/*
 * Who files (irs-5074-form-2025::sec::future-developments::b01): see
 * factsFile. A fact that lacks the residence answers, or omits grossIncome on
 * a net-income entry when neither territory already meets $5,000, waits as
 * incomplete; a column with a business or farm amount and no stated
 * self-employment income lists the fact too. The explicit decision still wins.
 */
export function resolve5074Info(inputs: ResolverInputs): Form5074FilingInfo {
  const fact = getGuamCnmiAllocationFact(inputs.facts);
  const value = fact.value;
  const waitingGross = value !== undefined && waitsForGrossIncome(value);
  const fromFacts = fact.incomplete || waitingGross || (value !== undefined && factsFile(value));
  const mustFile = resolveMustFile(inputs.decisionByKey, {
    explicitKey: EXPLICIT_KEY,
    fallbacks: [
      {
        rule: "fallback: income from Guam or CNMI sources of $5,000 or more, not a bona fide resident",
        value: fromFacts,
        triggeredByFactKeys: fromFacts ? [GUAM_CNMI_ALLOCATION_KEY] : [],
      },
    ],
  });
  const files = mustFile.value === true;
  const explicit = typeof inputs.decisionByKey.get(EXPLICIT_KEY) === "boolean";
  const guam = columnOf(value?.guam);
  const cnmi = columnOf(value?.cnmi);
  const waits =
    value === undefined ||
    (!explicit && waitingGross) ||
    guam?.waitsForSelfEmploymentIncome === true ||
    cnmi?.waitsForSelfEmploymentIncome === true;
  const missing = files && waits ? { [GUAM_CNMI_ALLOCATION_KEY]: undefined } : {};
  return {
    mustFile: { "form-5074": mustFile },
    missingInputs: { "form-5074": missingInputs(missing) },
    form5074:
      files && value !== undefined && (explicit || !waitingGross)
        ? {
            guam,
            cnmi,
            checksAgi: !explicit,
            hasSpouseIraContributions: hasSpouseIraContributions(inputs),
          }
        : undefined,
  };
}
