import {
  CA_RESEARCH_CREDIT_KEYS,
  getCaPassiveCreditFacts,
  getCaResearchPassThroughFacts,
  readCaResearchCreditFact,
  type CaResearchPassThroughFact,
} from "../../../facts/index.js";
import { num, resolveMustFile, type ResolverInputs } from "../../../resolverInputs.js";
import { caPassiveSourceOf, hasCredit } from "../3801-cr/sources.js";
import { ownResearchCreditOf } from "./figures.js";
import type {
  CaResearchInputs,
  CaResearchPassiveRow,
  CaResearchPassThroughRow,
  Form3523FilingInfo,
} from "./filingInfo.js";
import { RESEARCH_CREDIT_CODE } from "./lines.js";
import { separateReturnShareOf } from "./separateReturn.js";

const MUST_FILE_KEY = "decisions.scope.must_file_3523";
const MUST_FILE_540_KEY = "decisions.scope.must_file_ca_540";
const MUST_FILE_540NR_KEY = "decisions.scope.must_file_540nr";

const finite = (value: unknown) =>
  typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : undefined;
const anyNumber = (value: unknown) =>
  typeof value === "number" && Number.isFinite(value) ? value : undefined;
const filled = (value: unknown) =>
  typeof value === "string" && value.trim() !== "" ? value.trim() : undefined;

function rowOf(fact: CaResearchPassThroughFact): CaResearchPassThroughRow {
  const value = fact.value ?? ({} as Partial<CaResearchPassThroughFact["value"]>);
  return {
    factKey: fact.key,
    entityName: filled(value.entityName),
    entityId: filled(value.entityId),
    credit: finite(value.credit),
    k1NotesReduction: value.k1NotesReduction === true,
    attributableTaxableIncome: anyNumber(value.attributableTaxableIncome),
    carryover: value.carryover === undefined ? 0 : finite(value.carryover),
    throughDisregardedSmllc: value.throughDisregardedSmllc === true,
  };
}

const rowComplete = (row: CaResearchPassThroughRow) =>
  row.entityName !== undefined &&
  row.entityId !== undefined &&
  row.credit !== undefined &&
  row.attributableTaxableIncome !== undefined &&
  row.carryover !== undefined;

/* The pass-through entities with a credit or a carryover above 0, or not stated yet. */
const passThroughRowsOf = (inputs: ResolverInputs) =>
  getCaResearchPassThroughFacts(inputs.facts)
    .map(rowOf)
    .filter(
      (row) =>
        row.credit === undefined || row.carryover === undefined || row.credit + row.carryover > 0,
    );

/* The stated passive research credits (code 183) above 0: column (a) and column (b) of FTB 3801-CR. */
function passiveResearchOf(inputs: ResolverInputs): CaResearchPassiveRow[] {
  return getCaPassiveCreditFacts(inputs.facts).flatMap((fact) => {
    const source = caPassiveSourceOf(fact);
    return source !== undefined && source.code === RESEARCH_CREDIT_CODE && hasCredit(source)
      ? [
          {
            factKey: fact.key,
            activityName: (source.activity?.name ?? "").trim(),
            amount: source.amount as number,
            current: !("originYear" in source),
            attributableTaxableIncome: anyNumber(fact.value?.attributableTaxableIncome),
          },
        ]
      : [];
  });
}

/*
 * The fact keys of a research credit that is not passive: the own research
 * fact, a pass-through entity, or a carryover above 0. Schedule P (540)
 * counts code 183 once with the passive research credits (creditCount.ts).
 */
export function nonPassiveResearchFactKeys(inputs: ResolverInputs): string[] {
  const { fact, malformed } = readCaResearchCreditFact(inputs.facts);
  const carryover = (num(inputs, CA_RESEARCH_CREDIT_KEYS.carryover) ?? 0) > 0;
  return [
    ...(fact !== undefined || malformed ? [CA_RESEARCH_CREDIT_KEYS.ownResearch] : []),
    ...passThroughRowsOf(inputs).map((row) => row.factKey),
    ...(carryover ? [CA_RESEARCH_CREDIT_KEYS.carryover] : []),
  ];
}

/* Every fact key that puts a research credit on the return, passive ones too. */
export function researchCreditFactKeys(inputs: ResolverInputs): string[] {
  return [
    ...nonPassiveResearchFactKeys(inputs),
    ...passiveResearchOf(inputs).map((each) => each.factKey),
  ];
}

/* The answers the form reads that are missing or not complete. */
function missingOf(research: CaResearchInputs): string[] {
  return [
    ...(research.own === "waits" ? [CA_RESEARCH_CREDIT_KEYS.ownResearch] : []),
    ...research.passThroughRows.filter((row) => !rowComplete(row)).map((row) => row.factKey),
    ...research.passiveRows
      .filter((row) => row.attributableTaxableIncome === undefined)
      .map((row) => row.factKey),
    ...(research.carryover === undefined ? [CA_RESEARCH_CREDIT_KEYS.carryover] : []),
    ...(research.separateShare === undefined && hasYearCredit(research)
      ? [CA_RESEARCH_CREDIT_KEYS.separateReturnShare]
      : []),
  ];
}

/* A credit of the year: own research, a K-1 credit or a current passive credit (not only a carryover). */
const hasYearCredit = (research: CaResearchInputs) =>
  research.own !== undefined ||
  research.passThroughRows.length > 0 ||
  research.passiveRows.some((row) => row.current);

/*
 * Who files: "Use form FTB 3523 to compute and claim the research credit for
 * increasing the research activities of a trade or business. Also, use this
 * form to claim pass-through research credits"
 * (ca-3523-inst-2025::sec::a-purpose::b01), attached to the California
 * return (the form's heading). The form files with a California return that
 * has the taxpayer's own California research, a pass-through credit, a
 * passive research credit (FTB 3801-CR "before completing the rest of this
 * form", ::line-36::b01) or a carryover above 0. The explicit decision still
 * wins: false is a taxpayer who does not claim the California credit.
 */
export function resolve3523Info(inputs: ResolverInputs): Form3523FilingInfo {
  const filesCalifornia =
    inputs.decisionByKey.get(MUST_FILE_540_KEY) === true ||
    inputs.decisionByKey.get(MUST_FILE_540NR_KEY) === true;
  const keys = researchCreditFactKeys(inputs);
  const resolution = resolveMustFile(inputs.decisionByKey, {
    explicitKey: MUST_FILE_KEY,
    fallbacks: [
      {
        rule: `fallback: a California return (${filesCalifornia}) with ${keys.length} research credit input(s)`,
        value: filesCalifornia && keys.length > 0,
        triggeredByFactKeys: keys,
        triggeredByDecisionKeys: [MUST_FILE_540_KEY, MUST_FILE_540NR_KEY],
      },
    ],
  });
  if (resolution.value !== true) {
    return { mustFile: { "form-3523": resolution }, missingInputs: { "form-3523": [] } };
  }
  const passive = passiveResearchOf(inputs);
  const caResearch: CaResearchInputs = {
    own: ownResearchCreditOf(inputs),
    passThroughRows: passThroughRowsOf(inputs),
    passiveRows: passive,
    carryover: finite(num(inputs, CA_RESEARCH_CREDIT_KEYS.carryover)),
    separateShare: separateReturnShareOf(inputs),
  };
  return {
    mustFile: { "form-3523": resolution },
    missingInputs: { "form-3523": missingOf(caResearch) },
    caResearch,
  };
}
