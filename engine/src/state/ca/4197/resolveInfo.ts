import {
  CA_CANNABIS_CODE,
  getCaCannabisActivityFacts,
  getCaCannabisPassThroughFacts,
  getCaTaxExpenditureExclusionFacts,
  isCaTaxExpenditureExclusionCode,
  type CaCannabisActivityFactValue,
  type CaCannabisPassThroughFactValue,
  type CaTaxExpenditureFact,
} from "../../../facts/index.js";
import { spousePropertiesOnReturn } from "../../../federal/rentals/passive.js";
import { sum } from "../../../money.js";
import { filingStatusOf, resolveMustFile, type ResolverInputs } from "../../../resolverInputs.js";
import { cannabisEquityGenerated, cannabisEquityOwnFormFiles } from "../3821/resolveInfo.js";
import { cannabisActivityDeductions } from "./cannabisActivities.js";
import type { Form4197FilingInfo, PartIIRow, PartIRow } from "./filingInfo.js";
import { deductionsLessHighRoad, highRoadGenerated, withHighRoad } from "./highRoadCredit.js";
import {
  cannabisDeductionsTotal,
  creditsClaimedUsed,
  exclusionRows,
  partIIDeductionsClaimed,
  partIRows,
  statedDollars,
} from "./lines.js";

const MUST_FILE_KEY = "decisions.scope.must_file_4197";
const MUST_FILE_540_KEY = "decisions.scope.must_file_ca_540";
const MUST_FILE_540NR_KEY = "decisions.scope.must_file_540nr";

const isAmount = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value);

/* The exclusion facts with a known code and an amount; the others wait. */
function readExclusions(inputs: ResolverInputs) {
  const facts = getCaTaxExpenditureExclusionFacts(inputs.facts);
  const valid = facts.filter(
    (fact) => isCaTaxExpenditureExclusionCode(fact.value?.code) && isAmount(fact.value?.amount),
  );
  return {
    items: valid.map((fact) => fact.value),
    malformedKeys: facts.filter((fact) => !valid.includes(fact)).map((fact) => fact.key),
  };
}

/*
 * The CBIS row: column (b) from the schedules, columns (c) and (d) as stated,
 * plus FTB 3821's credit for the taxpayer's own equity license: its line 1 in
 * column (c), its line 5a in column (d) (one source; the activity fact states
 * the other credits only), and FTB 3820's own credit (highRoadCredit.ts).
 */
function cannabisRow(
  inputs: ResolverInputs,
  joint: boolean,
  activities: Array<CaTaxExpenditureFact<CaCannabisActivityFactValue>>,
) {
  if (activities.length === 0) return { row: undefined, unlinkedKeys: [] };
  const figures = cannabisActivityDeductions(inputs, joint, activities);
  const generated = statedDollars(sum(...activities.map((each) => each.value.creditsGenerated)));
  const used = statedDollars(sum(...activities.map((each) => each.value.creditsClaimedUsed)));
  const equity = cannabisEquityGenerated(inputs);
  /*
   * FTB 3820's own credit is this activity's too (highRoadCredit.ts); the binding adds
   * its line 10a, and FTB 3821's line 5a when the own FTB 3821 files.
   */
  const row: Omit<PartIRow, "code"> = {
    deductions: deductionsLessHighRoad(cannabisDeductionsTotal(figures.deductions), inputs),
    creditsGenerated: withHighRoad(generated + equity, highRoadGenerated(inputs)),
    creditsClaimedUsed: creditsClaimedUsed(generated, used),
    ...(cannabisEquityOwnFormFiles(inputs) ? { claimedIsCannabisEquity: true } : {}),
  };
  return { row, unlinkedKeys: figures.unlinkedKeys };
}

/* One Part II row for each pass-through entity, in the order recorded. */
function passThroughRows(entities: Array<CaTaxExpenditureFact<CaCannabisPassThroughFactValue>>): {
  rows: PartIIRow[];
  malformedKeys: string[];
} {
  const valid = entities.filter((entity) => isAmount(entity.value?.deductionsFromPte));
  const rows = valid.map(({ value }) => {
    const deductions = statedDollars(value.deductionsFromPte);
    const credits = statedDollars(value.creditsFromPte);
    return {
      code: CA_CANNABIS_CODE,
      deductionsFromPte: deductions,
      deductionsClaimed: partIIDeductionsClaimed(deductions, value.lossSuspension),
      creditsFromPte: credits,
      creditsClaimedUsed: creditsClaimedUsed(credits, statedDollars(value.creditsClaimedUsed)),
    };
  });
  const malformedKeys = entities
    .filter((entity) => !valid.includes(entity))
    .map((entity) => entity.key);
  return { rows, malformedKeys };
}

/*
 * Who files: "Taxpayers that have a reporting requirement for any of the
 * following should file form FTB 4197" (ca-4197-inst-2025::sec::general-information::b01),
 * attached to Form 540 or 540NR for an individual
 * (::taxpayers-operating-a-commercial-cannabis-activity::b02). An individual
 * files for a commercial cannabis activity run alone or through an SMLLC, a
 * Schedule K-1 from an entity that runs one (::who-should-file::b01), or a
 * benefit from an exclusion of the chart (::who-should-file::b02, ::b03). The
 * deployed military exemption is for a corporation or an LLC only. The form
 * files with a California return that has one of these facts, an exclusion
 * above 0. The explicit decision still wins.
 */
export function resolve4197Info(inputs: ResolverInputs): Form4197FilingInfo {
  const filesCalifornia =
    inputs.decisionByKey.get(MUST_FILE_540_KEY) === true ||
    inputs.decisionByKey.get(MUST_FILE_540NR_KEY) === true;
  const joint = spousePropertiesOnReturn(filingStatusOf(inputs));
  const exclusions = readExclusions(inputs);
  const exclusionPart = exclusionRows(exclusions.items);
  const activities = getCaCannabisActivityFacts(inputs.facts);
  const entities = getCaCannabisPassThroughFacts(inputs.facts);
  const triggers = [
    ...getCaTaxExpenditureExclusionFacts(inputs.facts)
      .filter((fact) => isAmount(fact.value?.amount) && fact.value.amount > 0)
      .map((fact) => fact.key),
    ...activities.map((fact) => fact.key),
    ...entities.map((fact) => fact.key),
  ];
  const resolution = resolveMustFile(inputs.decisionByKey, {
    explicitKey: MUST_FILE_KEY,
    fallbacks: [
      {
        rule: `fallback: a California return (${filesCalifornia}) with ${triggers.length} tax expenditure item(s)`,
        value: filesCalifornia && triggers.length > 0,
        triggeredByFactKeys: triggers,
        triggeredByDecisionKeys: [MUST_FILE_540_KEY, MUST_FILE_540NR_KEY],
      },
    ],
  });
  if (resolution.value !== true) {
    return { mustFile: { "form-4197": resolution }, missingInputs: { "form-4197": [] } };
  }
  const cannabis = cannabisRow(inputs, joint, activities);
  const passThrough = passThroughRows(entities);
  return {
    mustFile: { "form-4197": resolution },
    /* A fact that cannot be read, or a cannabis activity that names no business or farm on the return. */
    missingInputs: {
      "form-4197": [
        ...exclusions.malformedKeys,
        ...cannabis.unlinkedKeys,
        ...passThrough.malformedKeys,
      ],
    },
    taxExpenditurePartI: partIRows(cannabis.row, exclusionPart),
    taxExpenditurePartII: passThrough.rows,
  };
}
