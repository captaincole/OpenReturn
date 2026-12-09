import {
  getRailroadEmployeeRepresentativeFact,
  isW2FactKey,
  RAILROAD_EMPLOYEE_REPRESENTATIVE_KEY,
  type W2FactValue,
} from "../../facts/index.js";
import { sum } from "../../money.js";
import {
  factsInCategory,
  filingStatusOf,
  resolveMustFile,
  sumW2Box,
  type MustFileFallback,
  type ResolverInputs,
} from "../../resolverInputs.js";
import { resolve4137Info } from "../4137/resolveInfo.js";
import { resolve8919Info } from "../8919/resolveInfo.js";
import { selfEmploymentIncome } from "../schedule-se/copies.js";
import { resolveScheduleSEInfo } from "../schedule-se/resolveInfo.js";
import type { Form8959FilingInfo } from "./filingInfo.js";
import { ADDITIONAL_MEDICARE_THRESHOLDS, SINGLE_W2_MEDICARE_WAGES_LIMIT } from "./lines.js";
import { isRailroadW2, railroadTotals, type RailroadTotals } from "./railroad.js";

type Money = Form8959FilingInfo["w2MedicareWagesTotal"];

/*
 * irs-8959-inst-2025::sec::who-must-file::b01: Medicare wages on any single W-2
 * over $200,000; RRTA compensation on any single W-2 (box 14) over $200,000;
 * Medicare wages plus self-employment income (Schedule SE line 6) over the
 * filing-status threshold; or RRTA compensation over the same threshold, both
 * spouses' on a joint return. Medicare wages include the tips on Form 4137 line
 * 6 and the wages on Form 8919 line 6 (::who-must-file::b01). RRTA compensation
 * is tested on its own: "George and Helen don't combine their wages and RRTA
 * compensation" (::amounts-subject-to-additional::b05). A spouse's Schedule SE
 * has no facts. With no filing status or an open Schedule SE the question stays open.
 */
export function resolve8959Info(inputs: ResolverInputs): Form8959FilingInfo {
  const w2MedicareWages = sumW2Box(inputs, "box5");
  const w2s = factsInCategory(inputs, "wages").filter((row) => isW2FactKey(row.key));
  const representative = getRailroadEmployeeRepresentativeFact(inputs.facts);
  const railroad = railroadTotals(
    w2s.map((row) => row.value as W2FactValue),
    representative,
  );
  const resolution = resolveMustFile(inputs.decisionByKey, {
    explicitKey: "decisions.scope.must_file_8959",
    fallbacks: mustFileFallbacks(inputs, {
      medicareWages: sum(
        w2MedicareWages,
        resolve4137Info(inputs).tipsSubjectToMedicareTotal,
        resolve8919Info(inputs).uncollectedWagesTotal,
      ),
      w2s,
      railroad,
      factKeys: [
        ...w2s.map((row) => row.key),
        ...(representative ? [RAILROAD_EMPLOYEE_REPRESENTATIVE_KEY] : []),
      ],
    }),
  });
  return {
    mustFile: { "form-8959": resolution },
    w2MedicareWagesTotal: w2MedicareWages as Money,
    w2MedicareTaxWithheld: sum(
      sumW2Box(inputs, "box6"),
      uncollectedMedicareTax(w2s.map((row) => row.value as W2FactValue)),
    ) as Money,
    railroadCompensationTotal: railroad.compensation as Money,
    railroadAdditionalMedicareWithheld: railroad.additionalMedicareTax as Money,
    railroadCompensationGap: railroad.compensationGap,
    railroadWithholdingGap: railroad.withholdingGap,
  };
}

/*
 * Line 19 adds "any uncollected Medicare tax on tips from Form W-2, box 12,
 * code B, and any uncollected Medicare tax on the taxable cost of group-term
 * life insurance over $50,000 (for former employees) from Form W-2, box 12,
 * code N ... However, don't include any amounts reported on Form W-2, box 12,
 * codes B and N, for uncollected RRTA Medicare tax"
 * (irs-8959-inst-2025::sec::line-19::b01): codes B and N of every W-2 but a
 * railroad employer's, both spouses' on a joint return.
 */
const UNCOLLECTED_MEDICARE_CODES = new Set(["B", "N"]);

function uncollectedMedicareTax(w2s: readonly W2FactValue[]): number {
  const entries = w2s
    .filter((w2) => !isRailroadW2(w2))
    .flatMap((w2) => w2.box12 ?? [])
    .filter((entry) => UNCOLLECTED_MEDICARE_CODES.has(String(entry.code ?? "").toUpperCase()));
  return sum(...entries.map((entry) => entry.amount));
}

interface MustFileAmounts {
  medicareWages: number;
  w2s: ReadonlyArray<{ key: string; value: unknown }>;
  railroad: RailroadTotals;
  factKeys: string[];
}

/* The Who Must File tests; none when the facts so far do not decide. */
function mustFileFallbacks(inputs: ResolverInputs, amounts: MustFileAmounts): MustFileFallback[] {
  const { medicareWages, railroad } = amounts;
  const overOneW2 = amounts.w2s.some(
    (row) => sum((row.value as W2FactValue).box5) > SINGLE_W2_MEDICARE_WAGES_LIMIT,
  );
  const seIncome = selfEmploymentIncome(resolveScheduleSEInfo(inputs));
  const status = filingStatusOf(inputs);
  // With no filing status yet, a total under every threshold (or over all of them) still decides.
  const thresholds = Object.values(ADDITIONAL_MEDICARE_THRESHOLDS);
  const total = medicareWages + (seIncome ?? 0);
  const railroadTotal = railroad.compensation ?? 0;
  const lowest = status ? ADDITIONAL_MEDICARE_THRESHOLDS[status] : Math.min(...thresholds);
  const highest = status ? ADDITIONAL_MEDICARE_THRESHOLDS[status] : Math.max(...thresholds);
  const threshold = status ? ADDITIONAL_MEDICARE_THRESHOLDS[status] : undefined;
  const overThreshold = total > highest;
  const railroadOver = railroad.overOneW2 || railroadTotal > highest;
  // A railroad W-2 whose RRTA compensation the engine cannot read never decides "does not file".
  const railroadKnown = railroad.compensationGap === undefined;
  const decided =
    overOneW2 ||
    overThreshold ||
    railroadOver ||
    (seIncome !== undefined && railroadKnown && total <= lowest && railroadTotal <= lowest);
  if (!decided) return [];
  const railroadRule =
    railroad.compensation === undefined
      ? ""
      : `; or a W-2 box 14 RRTA compensation over $200,000 (${railroad.overOneW2}), or RRTA compensation $${railroadTotal} > $${threshold ?? "?"}`;
  return [
    {
      rule: `fallback: a W-2 box 5 over $200,000 (${overOneW2}), or Medicare wages $${medicareWages} + self-employment income $${seIncome ?? 0} > $${threshold ?? "?"}${railroadRule}`,
      value: overOneW2 || overThreshold || railroadOver,
      triggeredByFactKeys: amounts.factKeys,
    },
  ];
}
