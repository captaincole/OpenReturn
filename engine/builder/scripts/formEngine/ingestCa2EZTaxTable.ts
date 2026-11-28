/*
 * The 2025 California 2EZ Tables (Form 540 2EZ line 17) →
 * engine/src/data/ca-2ez-tax-table-<year>.json. FTB publishes one PDF for
 * each table; the cached copies sit next to the blank form in
 * sources/<year>/forms/state/ca/540-2ez/ (tax-table-<name>.source.pdf), and
 * --refresh downloads them again.
 *
 * Spot checks are keyed from the printed pages: single pages 1, 2 and 5,
 * joint pages 1, 4 and 10, head of household pages 1 and 3. Any change to
 * the extraction logic must keep them passing.
 */

import { engineSrcDir } from "@openreturn/engine/paths";
import { formDir } from "@openreturn/sources";
import { createHash } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import {
  parseCa2EZTaxTable,
  validateCa2EZCoverage,
  type Ca2EZTaxTableRow,
} from "../../src/tables/parseCa2EZTaxTable.js";
import type { Command } from "../lib/cli";

type TableName = "single" | "mfj_or_qss" | "hoh";

/* [income, tax with 0, 1, 2, 3 dependents], from the printed rows. */
type PrintedRow = [number, number, number, number, number];

interface TableSource {
  url: string;
  cacheFile: string;
  printedRows: PrintedRow[];
}

const SOURCES: Record<number, Record<TableName, TableSource>> = {
  2025: {
    single: {
      url: "https://www.ftb.ca.gov/forms/2025/2025-540-2ez-taxtable-single.pdf",
      cacheFile: "tax-table-single.source.pdf",
      printedRows: [
        [0, 0, 0, 0, 0], // page 1, 0–18,956
        [18956, 0, 0, 0, 0],
        [18957, 2, 0, 0, 0], // page 1, 18,957–19,056
        [24400, 110, 0, 0, 0], // page 1, 24,357–24,456
        [35300, 395, 0, 0, 0], // page 1, 35,257–35,356
        [37500, 483, 8, 0, 0], // page 2, 37,457–37,556
        [48600, 956, 481, 6, 0], // page 2, 48,557–48,656
        [51800, 1148, 673, 198, 0], // page 2, 51,757–51,856
        [100000, 5056, 4581, 4106, 3631], // page 5, 99,957–100,000
      ],
    },
    mfj_or_qss: {
      url: "https://www.ftb.ca.gov/forms/2025/2025-540-2ez-taxtable-married.pdf",
      cacheFile: "tax-table-married.source.pdf",
      printedRows: [
        [37862, 0, 0, 0, 0], // page 1, 0–37,862
        [37900, 2, 0, 0, 0], // page 1, 37,863–37,962
        [87300, 1458, 983, 508, 33], // page 4, 87,263–87,362
        [103700, 2302, 1827, 1352, 877], // page 4, 103,663–103,762
        [200000, 10111, 9636, 9161, 8686], // page 10, 199,963–200,000
      ],
    },
    hoh: {
      url: "https://www.ftb.ca.gov/forms/2025/2025-540-2ez-taxtable-household.pdf",
      cacheFile: "tax-table-household.source.pdf",
      printedRows: [
        [26762, 0, 0, 0, 0], // page 1, 0–26,762
        [26800, 1, 0, 0, 0], // page 1, 26,763–26,862
        [59700, 591, 116, 0, 0], // page 3, 59,663–59,762
        [72100, 1003, 528, 53, 0], // page 3, 72,063–72,162
      ],
    },
  },
};

const COLUMNS = ["dependents0", "dependents1", "dependents2", "dependents3"] as const;
const LOG = "[ingest-ca-2ez-tax-table]";

interface LoadedTable {
  name: TableName;
  source: TableSource;
  sha256: string;
  rows: Ca2EZTaxTableRow[];
}

async function loadPdf(source: TableSource, pdfPath: string, refresh: boolean): Promise<Buffer> {
  if (!refresh) return fs.readFile(pdfPath);
  console.log(`${LOG} --refresh: fetching ${source.url}`);
  const response = await fetch(source.url);
  if (!response.ok) throw new Error(`FTB fetch failed: ${response.status} ${response.statusText}`);
  const bytes = Buffer.from(await response.arrayBuffer());
  await fs.writeFile(pdfPath, bytes);
  return bytes;
}

function checkPrintedRows(name: TableName, source: TableSource, rows: Ca2EZTaxTableRow[]): void {
  const failures = source.printedRows.flatMap(([income, ...taxes]) => {
    const row = rows.find((candidate) => income >= candidate.low && income <= candidate.high);
    return taxes.flatMap((expected, index) => {
      const got = row ? row[COLUMNS[index]!] : null;
      return got === expected
        ? []
        : [`${name} income=${income} column=${index} expected=${expected} got=${got}`];
    });
  });
  for (const failure of failures) console.error(`  ✗ ${failure}`);
  if (failures.length > 0) throw new Error("Spot-check failures; refusing to write JSON.");
}

async function loadTable(
  year: number,
  name: TableName,
  source: TableSource,
  refresh: boolean,
): Promise<LoadedTable> {
  const pdfPath = path.join(formDir(year, "state/ca/540-2ez"), source.cacheFile);
  const bytes = await loadPdf(source, pdfPath, refresh);
  const sha256 = createHash("sha256").update(bytes).digest("hex");
  const { rows, diagnostics } = await parseCa2EZTaxTable(new Uint8Array(bytes));
  const coverage = validateCa2EZCoverage(rows);
  console.log(
    `${LOG} ${name}: ${rows.length} rows from ${diagnostics.pagesInspected} pages, ` +
      `[${coverage.minIncome}, ${coverage.maxIncome}], gaps=${coverage.gaps.length}, overlaps=${coverage.overlaps.length}`,
  );
  if (!coverage.ok)
    throw new Error(`Coverage validation failed for ${name}; refusing to write JSON.`);
  checkPrintedRows(name, source, rows);
  return { name, source, sha256, rows };
}

function serialize(year: number, tables: LoadedTable[]): string {
  const header = {
    tableId: `ca-2ez-${year}`,
    taxYear: year,
    jurisdiction: "state-ca",
    boundaryConvention: "inclusive",
    filingStatusTables: {
      single: "single",
      married_filing_jointly: "mfj_or_qss",
      qualifying_surviving_spouse: "mfj_or_qss",
      head_of_household: "hoh",
    },
    sources: Object.fromEntries(
      tables.map((table) => [
        table.name,
        { url: table.source.url, sha256: table.sha256, cacheFile: table.source.cacheFile },
      ]),
    ),
  };
  const headerJson = JSON.stringify(header, null, 2);
  const open = headerJson.slice(0, headerJson.lastIndexOf("}")).trimEnd();
  const tableJson = tables
    .map((table) => {
      const rows = table.rows
        .map(
          (row) =>
            `      [${row.low},${row.high},${COLUMNS.map((column) => row[column]).join(",")}]`,
        )
        .join(",\n");
      return `    "${table.name}": [\n${rows}\n    ]`;
    })
    .join(",\n");
  return `${open},\n  "rowShape": ["low", "high", "dependents0", "dependents1", "dependents2", "dependents3"],\n  "tables": {\n${tableJson}\n  }\n}\n`;
}

async function run(argv: string[]): Promise<void> {
  const { year, refresh } = parseCmdArgs(argv);
  const sources = SOURCES[year];
  if (!sources) throw new Error(`No 2EZ table sources for tax year ${year}. Add them to SOURCES.`);
  const tables: LoadedTable[] = [];
  for (const name of Object.keys(sources) as TableName[]) {
    tables.push(await loadTable(year, name, sources[name], refresh));
  }
  const jsonPath = path.join(engineSrcDir, "data", `ca-2ez-tax-table-${year}.json`);
  await fs.writeFile(jsonPath, serialize(year, tables), "utf8");
  console.log(`${LOG} wrote ${path.relative(process.cwd(), jsonPath)}`);
}

function parseCmdArgs(argv: string[]): { year: number; refresh: boolean } {
  let year = 2025;
  let refresh = false;
  for (let index = 0; index < argv.length; index++) {
    const arg = argv[index];
    if (arg === "--year") {
      const value = argv[++index];
      if (!value || Number.isNaN(Number(value))) throw new Error("--year requires a number");
      year = Number(value);
    } else if (arg === "--refresh") {
      refresh = true;
    } else {
      throw new Error(`Unknown arg: ${arg}`);
    }
  }
  return { year, refresh };
}

export const ingestCa2EZTaxTableCommand: Command = {
  name: "ingest-ca-2ez-tax-table",
  summary: "CA FTB 540 2EZ tax tables (three PDFs) → checked-in JSON, with spot-checks",
  options: [
    { flag: "--year <year>", desc: "tax year with a SOURCES entry (default: 2025)" },
    { flag: "--refresh", desc: "re-download the three PDFs from ftb.ca.gov" },
  ],
  run,
};
