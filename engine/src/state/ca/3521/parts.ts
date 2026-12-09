/*
 * FTB 3521's tables: the header BIN, the rows of line 3 and the building
 * columns of Part III. The engine writes no attached schedule or additional
 * sheet, so a value that belongs on one is a gap with the reason.
 */

import type { CaHousingEntityType } from "../../../facts/index.js";
import { sum } from "../../../money.js";
import { unsupported, type Unsupported } from "../../../types.js";
import type {
  Form3521FilingInfo,
  HousingBuildingRow,
  HousingPassThroughRow,
} from "./filingInfo.js";
import {
  columnDOf,
  monthYearText,
  PART_III_COLUMNS,
  percentText,
  type PartIIIColumn,
} from "./lines.js";
import { creditsOfType } from "./resolveInfo.js";

type Rule = (form: unknown, info: Form3521FilingInfo) => unknown;

const MORE_BINS_GAP = (count: number) =>
  unsupported(
    `The credit comes from ${count} buildings; the header holds one BIN, "If more than one building, attach a list of all BINs for this credit" (ca-3521-face-2025::sec::face-header::b01), and the engine writes no attached list.`,
  );

/*
 * The header BIN: the one building behind the credit, the taxpayer's own or a
 * K-1's. Blank with none (only a carryover); a gap with more than one.
 */
export function headerBuildingNumber(info: Form3521FilingInfo): string | Unsupported | undefined {
  const form = info.form3521;
  if (form === undefined) return undefined;
  const bins = [
    ...form.buildings.map((row) => row.buildingIdentificationNumber),
    ...form.passThroughRows.map((row) => row.buildingIdentificationNumber),
  ];
  if (bins.some((bin) => bin === undefined)) return undefined;
  const distinct = [...new Set(bins)];
  if (distinct.length > 1) return MORE_BINS_GAP(distinct.length);
  return distinct[0];
}

/*
 * Line 3's rows, one per kind of K-1 (the face, ca-3521-face-2025::sec::face-part-i::b01).
 * The Corporation row is "FTB 3521, line 10 of the affiliated corporation",
 * a credit only a corporation receives, so an individual leaves it blank.
 */
const LINE_3_ROWS: ReadonlyArray<[prefix: string, type: CaHousingEntityType]> = [
  ["s_corporation", "s_corporation"],
  ["beneficiary", "estate_or_trust"],
  ["partner", "partnership"],
];

const MORE_ENTITIES_GAP = (count: number) =>
  unsupported(
    `${count} entities passed this kind of credit through; column (d) holds their total and "Attach a schedule showing the names and identification numbers of the entities" (ca-3521-inst-2025::sec::part-i-available-credit::b01), which the engine does not write.`,
  );

const rowsOfType = (info: Form3521FilingInfo, type: CaHousingEntityType): HousingPassThroughRow[] =>
  (info.form3521?.passThroughRows ?? []).filter((row) => row.entityType === type);

/* Columns (a) to (c) of one row: the one entity's; a gap with more than one. */
const entityColumn =
  (type: CaHousingEntityType, pick: (row: HousingPassThroughRow) => string | undefined): Rule =>
  (_, info) => {
    const rows = rowsOfType(info, type);
    if (rows.length > 1) return MORE_ENTITIES_GAP(rows.length);
    return rows.length === 1 ? pick(rows[0]) : undefined;
  };

/* Column (d): "Total amount of affiliated corporation or pass-through credit(s)", each K-1 in whole dollars. */
const totalColumn =
  (type: CaHousingEntityType): Rule =>
  (_, info) => {
    const rows = rowsOfType(info, type);
    if (rows.some((row) => row.credit === undefined)) return undefined;
    return columnDOf(creditsOfType(rows, type));
  };

export const line3RowBindings: Record<string, Rule> = {
  "0.line.3_corporation_entity_name_col_a": () => undefined,
  "0.line.3_corporation_id_number_col_b": () => undefined,
  "0.line.3_corporation_bin_col_c": () => undefined,
  "0.line.3_corporation_credit_amount_col_d": () => undefined,
  ...Object.fromEntries(
    LINE_3_ROWS.flatMap(([prefix, type]) => [
      [`0.line.3_${prefix}_entity_name_col_a`, entityColumn(type, (row) => row.entityName)],
      [`0.line.3_${prefix}_id_number_col_b`, entityColumn(type, (row) => row.entityId)],
      [
        `0.line.3_${prefix}_bin_col_c`,
        entityColumn(type, (row) => row.buildingIdentificationNumber),
      ],
      [`0.line.3_${prefix}_credit_amount_col_d`, totalColumn(type)],
    ]),
  ),
};

/*
 * Part III: "Complete this part only if the basis in a project or building
 * has decreased. Use additional sheets if necessary"
 * (ca-3521-face-2025::sec::face-part-iii::b01). Column (a) is the first
 * building, in the order of the facts, whose eligible basis decreased; column
 * (b) the second.
 */
const decreasedBuildings = (info: Form3521FilingInfo): HousingBuildingRow[] =>
  (info.form3521?.buildings ?? []).filter((row) => row.eligibleBasisDecreased === true);

const MORE_COLUMNS_GAP = (count: number) =>
  unsupported(
    `${count} buildings had a decreased basis; Part III has two columns and the rest go on "additional sheets" (ca-3521-face-2025::sec::face-part-iii::b01), which the engine does not write, so the total is not on this page.`,
  );

const buildingColumn =
  (index: number, pick: (row: HousingBuildingRow, column: PartIIIColumn) => unknown): Rule =>
  (_, info) => {
    const row = decreasedBuildings(info)[index];
    return row?.partIII === undefined ? undefined : pick(row, row.partIII);
  };

/* Column (c), lines 16 and 20: the buildings' total; blank while one waits. */
const totalOfColumns =
  (pick: (column: PartIIIColumn) => number): Rule =>
  (_, info) => {
    const rows = decreasedBuildings(info);
    if (rows.length === 0 || rows.some((row) => row.partIII === undefined)) return undefined;
    if (rows.length > PART_III_COLUMNS) return MORE_COLUMNS_GAP(rows.length);
    return sum(...rows.map((row) => pick(row.partIII as PartIIIColumn)));
  };

const COLUMNS: ReadonlyArray<[suffix: string, index: number]> = [
  ["col_a", 0],
  ["col_b", 1],
];

export const partIIIBindings: Record<string, Rule> = {
  ...Object.fromEntries(
    COLUMNS.flatMap(([suffix, index]) => [
      [
        `1.line.14_date_placed_in_service_${suffix}`,
        buildingColumn(index, (row) =>
          row.placedInService === undefined ? undefined : monthYearText(row.placedInService),
        ),
      ],
      [
        `1.line.15_building_identification_number_${suffix}`,
        buildingColumn(index, (row) => row.buildingIdentificationNumber),
      ],
      [`1.line.16_eligible_basis_${suffix}`, buildingColumn(index, (_, column) => column.line16)],
      [
        `1.line.17_low_income_portion_${suffix}`,
        buildingColumn(index, (_, column) => percentText(column.line17)),
      ],
      [`1.line.18_qualified_basis_${suffix}`, buildingColumn(index, (_, column) => column.line18)],
      [
        `1.line.19_applicable_percentage_${suffix}`,
        buildingColumn(index, (_, column) => percentText(column.line19)),
      ],
      [
        `1.line.20_qualified_basis_times_percentage_${suffix}`,
        buildingColumn(index, (_, column) => column.line20),
      ],
    ]),
  ),
  "1.line.16_eligible_basis_col_c": totalOfColumns((column) => column.line16),
  "1.line.20_qualified_basis_times_percentage_col_c": totalOfColumns((column) => column.line20),
};
