/*
 * Schedule A, the corporation's stock, and Schedule B, its shareholders
 * (irs-5471-inst-2025::sec::part-i::b01, ::part-ii::b01). Each prints only when
 * the filer's categories complete it (lines.ts SCHEDULE_CATEGORIES).
 */

import type {
  ForeignCorporationFactValue,
  ForeignCorporationShareholder,
  ForeignCorporationShareholding,
  ForeignCorporationStockClass,
} from "../../facts/index.js";
import { completedCopy, overflowGap, percentText, type Bindings, type Fn } from "./copy.js";
import type { Form5471Need } from "./corporations.js";
import type { InsideSchedule } from "./lines.js";

/* Schedule A prints four classes; each Schedule B part prints five shareholders of four classes each. */
const STOCK_CLASS_ROWS = 4;
const SHAREHOLDER_ROWS = 5;
const HOLDING_ROWS = 4;

/* One Schedule A row, or the gap on the last row. */
function stockClassField(
  row: number,
  pick: (stockClass: ForeignCorporationStockClass) => unknown,
): Fn {
  return (_, info) => {
    const copy = completedCopy(info, "scheduleA", ["schedule_a"]);
    const classes = copy?.fact.stockClasses ?? [];
    if (row === STOCK_CLASS_ROWS && classes.length > STOCK_CLASS_ROWS) {
      return overflowGap("classes of stock", classes.length, STOCK_CLASS_ROWS);
    }
    const stockClass = classes[row - 1];
    return stockClass === undefined ? undefined : (pick(stockClass) as never);
  };
}

function scheduleABindings(): Bindings {
  const out: Record<string, Fn> = {};
  for (let row = 1; row <= STOCK_CLASS_ROWS; row++) {
    const prefix = `0.schedule_a.row${row}`;
    out[`${prefix}_stock_class_col_a`] = stockClassField(row, (each) => each.description);
    out[`${prefix}_shares_beginning_col_b_i`] = stockClassField(
      row,
      (each) => each.sharesBeginning,
    );
    out[`${prefix}_shares_end_col_b_ii`] = stockClassField(row, (each) => each.sharesEnd);
  }
  return out as Bindings;
}

interface ScheduleBPart {
  /* The field prefix: "1.sch_b_part1". */
  prefix: string;
  schedule: InsideSchedule;
  need: Form5471Need;
  rows: (fact: ForeignCorporationFactValue) => ForeignCorporationShareholder[] | undefined;
  /* Part I has column (e). */
  hasSubpartFColumn: boolean;
}

const PART_I: ScheduleBPart = {
  prefix: "1.sch_b_part1",
  schedule: "scheduleBPartI",
  need: "schedule_b_part_i",
  rows: (fact) => fact.usShareholders,
  hasSubpartFColumn: true,
};

const PART_II: ScheduleBPart = {
  prefix: "1.sch_b_part2",
  schedule: "scheduleBPartII",
  need: "schedule_b_part_ii",
  rows: (fact) => fact.directShareholders,
  hasSubpartFColumn: false,
};

/* One shareholder of a part, or the gap on the last row when more shareholders than rows are stated. */
function shareholderField(
  part: ScheduleBPart,
  row: number,
  pick: (shareholder: ForeignCorporationShareholder) => unknown,
): Fn {
  return (_, info) => {
    const copy = completedCopy(info, part.schedule, [part.need]);
    const shareholders = copy === undefined ? [] : (part.rows(copy.fact) ?? []);
    if (row === SHAREHOLDER_ROWS && shareholders.length > SHAREHOLDER_ROWS) {
      return overflowGap("shareholders", shareholders.length, SHAREHOLDER_ROWS);
    }
    const shareholder = shareholders[row - 1];
    return shareholder === undefined ? undefined : (pick(shareholder) as never);
  };
}

/* One class held by one shareholder (columns (b) to (d)), or the gap on the shareholder's last class row. */
function holdingField(
  part: ScheduleBPart,
  row: number,
  holding: number,
  pick: (each: ForeignCorporationShareholding) => unknown,
): Fn {
  return shareholderField(part, row, (shareholder) => {
    const holdings = shareholder.holdings;
    if (holding === HOLDING_ROWS && holdings.length > HOLDING_ROWS) {
      return overflowGap("classes held by one shareholder", holdings.length, HOLDING_ROWS);
    }
    const each = holdings[holding - 1];
    return each === undefined ? undefined : pick(each);
  });
}

function scheduleBBindings(part: ScheduleBPart): Bindings {
  const out: Record<string, Fn> = {};
  for (let row = 1; row <= SHAREHOLDER_ROWS; row++) {
    const shareholder = `${part.prefix}.row${row}_shareholder`;
    out[`${shareholder}_col_a`] = shareholderField(part, row, (each) => each.nameAddressAndId);
    if (part.hasSubpartFColumn) {
      // Column (e): "Enter each shareholder's allocable percentage of the foreign corporation's subpart F income" (::part-i::b01).
      out[`${shareholder}_col_e`] = shareholderField(part, row, (each) =>
        percentText(each.subpartFPercentage),
      );
    }
    for (let holding = 1; holding <= HOLDING_ROWS; holding++) {
      const prefix = `${shareholder}_class${holding}`;
      out[`${prefix}_col_b`] = holdingField(part, row, holding, (each) => each.description);
      out[`${prefix}_col_c`] = holdingField(part, row, holding, (each) => each.sharesBeginning);
      out[`${prefix}_col_d`] = holdingField(part, row, holding, (each) => each.sharesEnd);
    }
  }
  return out as Bindings;
}

export const holdingBindings: Bindings = {
  ...scheduleABindings(),
  ...scheduleBBindings(PART_I),
  ...scheduleBBindings(PART_II),
};
