/*
 * The taxpayer's self-employment earnings outside the limit, for the
 * self-employment tax deduction line 22 takes (ati.ts selfEmploymentPart):
 * Schedule SE line 3 adds the excepted Schedule C businesses (line 2), the
 * farms (line 1a) and takes off the CRP payments (line 1b) with the
 * businesses under the limit. A farm reaches here only when the answers put
 * it outside the limit: one under it is a gap before this (figures.ts).
 * The spouse's activities are on the spouse's Schedule SE, so they never count.
 */

import type { BusinessFactValue } from "../../facts/kinds/business.js";
import { farmOwnerOf, statedFarmsOnReturn } from "../../facts/kinds/farm.js";
import { roundDollars } from "../../money.js";
import { profitBeforeLossRules } from "../schedule-c/lines.js";
import { farmsTotal } from "../schedule-f/totals.js";
import type { Figure } from "./ati.js";

type FactRow = { key: string; value: unknown; category: string };
type Business = { key: string; value: BusinessFactValue };

/* Each excepted business's line 31, each farm's line 34 together, less the CRP payments; waits while one does. */
export function outsideEarnings(
  excepted: readonly Business[],
  all: readonly Business[],
  facts: ReadonlyArray<FactRow>,
  joint: boolean,
): Figure<number[]> {
  const onReturn = all.map((business) => business.value);
  const own = excepted.filter(({ value }) => (value.owner ?? "taxpayer") === "taxpayer");
  const profits = own.map(({ value }) => profitBeforeLossRules(value, onReturn));
  if (profits.some((profit) => profit === undefined)) return { kind: "waits" };
  const farms = statedFarmsOnReturn(facts, joint).farms.filter(
    ({ value }) => farmOwnerOf(value) === "taxpayer",
  );
  const farm = farmsTotal(farms);
  if (farm?.kind === "gap") return farm;
  if (farm?.kind === "waits") return { kind: "waits" };
  const crp = farms.map(
    ({ value }) => -roundDollars(value.crpPaymentsWhileReceivingSocialSecurity ?? 0),
  );
  return {
    kind: "known",
    value: [...(profits as number[]), ...(farm === undefined ? [] : [farm.amount]), ...crp],
  };
}
