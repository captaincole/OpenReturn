/*
 * The taxpayer supplies each loss year's Form 172. These copies belong to
 * Schedule 1 line 8a even when no current-year loss files a new Form 172.
 */
import { roundDollars } from "../../money.js";
import type { DeclaredAttachment } from "../../requiredAttachments.js";
import type { Schedule1FilingInfo } from "../schedule-1/filingInfo.js";
import {
  carryoverTotals,
  FIRST_LIMITED_LOSS_YEAR,
  FIRST_UNEXPIRED_LOSS_YEAR,
} from "./carryforward.js";

function yearsOfLoss(info: Schedule1FilingInfo): number[] {
  const rows = info.nolCarryovers;
  if (!rows || typeof carryoverTotals(rows) === "string") return [];
  const years = rows
    .filter(
      (row) => row.yearOfLoss >= FIRST_UNEXPIRED_LOSS_YEAR && roundDollars(row.carryoverTo2025) > 0,
    )
    .map((row) => row.yearOfLoss);
  return [...new Set(years)].sort((left, right) => left - right);
}

export const nolAttachments: ReadonlyArray<DeclaredAttachment<Schedule1FilingInfo>> = [
  {
    id: "schedule-1.nol-form-172",
    title: "Form 172 for the net operating loss carried to 2025",
    kind: "taxpayer_statement",
    source: "irs-172-inst-2025::sec::deducting-a-carryforward::b01",
    requiredFor: (info) =>
      yearsOfLoss(info).map((year) => ({
        instance: String(year),
        about: `${year} loss`,
      })),
  },
  {
    id: "schedule-1.nol-limit",
    title: "Statement showing the 80% limit and the net operating loss carried to 2026",
    kind: "taxpayer_statement",
    source: "irs-172-inst-2025::sec::line-10-nol-carryover-to-the-subsequent-year::b01",
    requiredFor: (info) =>
      yearsOfLoss(info).some((year) => year >= FIRST_LIMITED_LOSS_YEAR) ? [{}] : [],
  },
];
