/*
 * The falion, laras and marillin scenarios with the boycott income they had
 * before their Form 1040 had to compute: a controlled foreign corporation with
 * subpart F income and IC-DISC stock. The tests of the rules that guard a line
 * against that income (Schedule 1 line 8n, Form 1040 line 3b, Form 5471
 * Schedule I line 1h, Form 5713 lines 6b and 6c) state it here.
 */

import {
  INTERNATIONAL_BOYCOTT_ATTRIBUTED_KEY,
  INTERNATIONAL_BOYCOTT_REPORT_KEY,
  INTERNATIONAL_BOYCOTT_TAX_EFFECT_KEY,
  type InternationalBoycottAttributedValue,
  type InternationalBoycottReportValue,
  type InternationalBoycottTaxEffectValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { falionScenario as falion } from "../../../scenarios/synthetic/falion/index.js";
import { larasScenario as laras } from "../../../scenarios/synthetic/laras/index.js";
import { marillinScenario as marillin } from "../../../scenarios/synthetic/marillin/index.js";
import type { Scenario } from "../../../types.js";

/* The facts with the value of one key changed. */
function changeFact<T>(facts: TaxFactRow[], key: string, change: (value: T) => T): TaxFactRow[] {
  return facts.map((fact) =>
    fact.key === key ? { ...fact, value: change(fact.value as T) } : fact,
  );
}

const withFacts = (base: Scenario, facts: TaxFactRow[]): Scenario => ({ ...base, facts });

/* falion: IC-DISC stock, and her CFC's earnings and income shares. */
const falionReport = (report: InternationalBoycottReportValue) => ({
  ...report,
  ownsIcDiscStock: true,
  icDiscDeferralShare: 3640.5,
  cfcEarningsShare: 22500,
});
const falionTaxEffect = (taxEffect: InternationalBoycottTaxEffectValue) => ({
  ...taxEffect,
  cfcTotalIncomeShare: 31800.4,
  cfcIncludedIncomeShare: 9300,
});
const falionReportFacts = changeFact(falion.facts, INTERNATIONAL_BOYCOTT_REPORT_KEY, falionReport);
const falionFacts = changeFact(
  falionReportFacts,
  INTERNATIONAL_BOYCOTT_TAX_EFFECT_KEY,
  falionTaxEffect,
);

export const falionWithBoycottIncome = withFacts(falion, falionFacts);

/* laras: IC-DISC stock, and Harborlight is her CFC. */
const larasReport = (report: InternationalBoycottReportValue) => ({
  ...report,
  ownsIcDiscStock: true,
  icDiscDeferralShare: 2750.4,
  cfcEarningsShare: 18412.6,
  entities: report.entities.map((entity) =>
    entity.id === "harborlight" ? { ...entity, controlledForeignCorporation: true } : entity,
  ),
});

const larasFacts = changeFact(laras.facts, INTERNATIONAL_BOYCOTT_REPORT_KEY, larasReport);

export const larasWithBoycottIncome = withFacts(laras, larasFacts);

/* marillin: IC-DISC stock, and Tigris's subpart F and IC-DISC income. */
const marillinReport = (report: InternationalBoycottReportValue) => ({
  ...report,
  ownsIcDiscStock: true,
  icDiscDeferralShare: 2210,
});
const marillinAttributed = (attributed: InternationalBoycottAttributedValue) => ({
  operations: attributed.operations.map((operation) =>
    operation.operationId === "tigris-iq-sales"
      ? {
          ...operation,
          subpartFIncome: 7400,
          icDisc: { taxableIncome: 5000, scheduleJLine7Portion: 397.6, proRataShare: 0.25 },
        }
      : operation,
  ),
});
const marillinReportFacts = changeFact(
  marillin.facts,
  INTERNATIONAL_BOYCOTT_REPORT_KEY,
  marillinReport,
);
const marillinFacts = changeFact(
  marillinReportFacts,
  INTERNATIONAL_BOYCOTT_ATTRIBUTED_KEY,
  marillinAttributed,
);

export const marillinWithBoycottIncome = withFacts(marillin, marillinFacts);
