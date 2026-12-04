/*
 * Form 970: one election to use the last-in, first-out (LIFO) inventory method
 * of section 472. "Form 970 is filed with your income tax return to elect to
 * use the last-in, first-out (LIFO) inventory method"
 * (irs-970-form-2025::sec::purpose-of-form::b01), "with your tax return for the
 * first tax year you intend to use the LIFO method" (when-to-file::b01). One
 * fact per Form 970: the election of one business (its Schedule C inventory).
 *
 * Every answer is stated: which goods, how they were valued before, and which
 * LIFO methods the taxpayer adopts. The engine does not judge whether a method
 * is allowed, and the form computes nothing. No document holds these answers.
 * The statements the form asks to attach (lines 2, 3b, 4b, 11, 13, 15, 22 and
 * the explanations) are not facts here: the engine writes no attached statement.
 */

type FactRow = { key: string; value: unknown; category: string };

export type LifoOwner = "taxpayer" | "spouse";

/*
 * Lines 12 and 17: how the cost of the goods in closing inventory above the
 * opening inventory is figured (face-part-iii-2::b01, face-part-iv::b02).
 */
export type LifoIncrementCost = "most_recent" | "average" | "order_of_acquisition" | "other";

/*
 * Line 16: the method that figures the LIFO value of each dollar-value pool
 * (face-part-iv::b02, line-16::b01). "ipic" is the inventory price index
 * computation method of Part V; "other" needs `poolValueMethodDescription`.
 */
export type LifoPoolValueMethod = "double_extension" | "link_chain" | "index" | "ipic" | "other";

/* Line 18: the IPIC method (face-part-v::b01). */
export type LifoIpicMethod = "double_extension" | "link_chain";

/* Line 19: the table of Bureau of Labor Statistics price indexes (face-part-v::b01, line-19::b01). */
export type LifoBlsTable = "cpi_table_3" | "ppi_table_6" | "ppi_other";

/* Part III: the specific goods (unit) method. */
export interface LifoSpecificGoods {
  /* Line 12. */
  incrementCost: LifoIncrementCost;
}

/* Part IV: the dollar-value method. */
export interface LifoDollarValue {
  /* Line 14a: some of the goods were acquired at below-market prices. */
  belowMarketGoods: boolean;
  /* Line 16. */
  poolValueMethod: LifoPoolValueMethod;
  /* Line 16 when the method is "other": its name as it prints, "Simplified dollar-value method". */
  poolValueMethodDescription?: string;
  /* Line 17. */
  currentYearCost: LifoIncrementCost;
}

/* Part V: the IPIC method, for a dollar-value election whose line 16 is "ipic". */
export interface LifoIpic {
  /* Line 18. */
  method: LifoIpicMethod;
  /* Line 19. */
  blsTable: LifoBlsTable;
  /* Line 20: the 10 percent method of Regulations section 1.472-8(e)(3)(iii)(C)(2) (line-20::b01). */
  tenPercentMethod: boolean;
  /* Line 21: only when the taxpayer elects a representative month, "December" (line-21::b01). Absent: blank. */
  representativeMonth?: string;
  /*
   * Asked only with CPI Table 3 on line 19: the applicant is a retailer.
   * "Manufacturers, processors, wholesalers, jobbers, and distributors must
   * select BLS price indexes from Table 6 of the PPI Detailed Report ...
   * Retailers can select ... from either Table 3 of the CPI Report or from
   * Table 6" (irs-970-form-2025::sec::line-19::b01; 26 CFR 1.472-8(e)(3)(iii)(B)(2)).
   */
  retailer?: boolean;
  /*
   * Asked only with a representative month on line 21: the applicant is a
   * retailer using the retail method, whose appropriate month "is the last
   * month of the retailer's taxable year"; only "A taxpayer not using the retail
   * method may ... make an election on Form 970 ... to use a representative
   * appropriate month" (26 CFR 1.472-8(e)(3)(iii)(B)(3); line-21::b01).
   */
  retailMethod?: boolean;
}

export interface LifoElectionFactValue {
  /* Whose business it is: the header's name and number. Absent: the taxpayer. */
  owner?: LifoOwner;
  /* Line 1: the goods the election covers, as they print, "Hardware and fasteners". */
  goods: string;
  /* Line 3a: the taxpayer already uses LIFO for other goods. */
  alreadyUsingLifo: boolean;
  /* Line 4a: the taxpayer used LIFO for these goods before. */
  everUsedLifo: boolean;
  /* Line 5: the goods that stay off LIFO, as they print; "None" when every good is covered. */
  excludedGoods: string;
  /* Line 6a: last year's closing inventory of these goods was valued at cost. */
  priorClosingAtCost: boolean;
  /* Line 6b, only when line 6a is No: this year's beginning inventory is valued at cost (section 472(d)). */
  beginningAtCost?: boolean;
  /* Line 6c, only when line 6b is Yes: the section 472(d) adjustment is spread over 3 years. */
  adjustmentOverThreeYears?: boolean;
  /* Line 7a: the beginning inventory is at an average unit cost (total cost over units on hand). */
  averageUnitCost: boolean;
  /* Line 8a: credit statements or reports to owners cover the year of line 1. */
  creditStatementsIssued: boolean;
  /* Line 9a: inventories are at cost regardless of market value. */
  inventoriesAtCost: boolean;
  /*
   * Line 10a: the taxpayer agrees to the adjustments of Regulations section
   * 1.472-4. "If 'No' to line 10a, the applicant is not eligible to use the
   * LIFO inventory method and does not need to file Form 970"
   * (face-part-ii::b02): false files no Form 970.
   */
  agreesToAdjustments: boolean;
  /* Part III, for goods under the specific goods method. Absent: Part III is blank. */
  specificGoods?: LifoSpecificGoods;
  /* Part IV, for goods under the dollar-value method. Absent: Part IV is blank. */
  dollarValue?: LifoDollarValue;
  /* Part V, when line 16 is "ipic". Absent: Part V is blank. */
  ipic?: LifoIpic;
  /* Line 23: the IRS consented (Form 3115) to a change of the method of valuing inventories this year. */
  irsConsent: boolean;
}

/* The answers as recorded; an answer of the wrong type is left out. */
export interface ParsedLifoElection {
  owner?: LifoOwner;
  goods?: string;
  alreadyUsingLifo?: boolean;
  everUsedLifo?: boolean;
  excludedGoods?: string;
  priorClosingAtCost?: boolean;
  beginningAtCost?: boolean;
  adjustmentOverThreeYears?: boolean;
  averageUnitCost?: boolean;
  creditStatementsIssued?: boolean;
  inventoriesAtCost?: boolean;
  agreesToAdjustments?: boolean;
  specificGoods?: Partial<LifoSpecificGoods>;
  dollarValue?: Partial<LifoDollarValue>;
  ipic?: Partial<LifoIpic>;
  irsConsent?: boolean;
}

export interface LifoElectionFact {
  key: string;
  owner: LifoOwner;
  value: ParsedLifoElection;
  /* The answers the form needs that the fact does not hold (missingLifoElectionAnswers). */
  missing: string[];
}

const LIFO_ELECTION_CATEGORY = "self_employment";
const LIFO_ELECTION_PREFIX = "lifo_election.";

export function makeLifoElectionFactKey(electionSlug: string): string {
  return `${LIFO_ELECTION_PREFIX}${electionSlug}`;
}

export function isLifoElectionFactKey(key: string): boolean {
  const parts = key.split(".");
  return parts.length === 2 && `${parts[0]}.` === LIFO_ELECTION_PREFIX && parts[1] !== "";
}

const INCREMENT_COSTS: readonly LifoIncrementCost[] = [
  "most_recent",
  "average",
  "order_of_acquisition",
  "other",
];
const POOL_VALUE_METHODS: readonly LifoPoolValueMethod[] = [
  "double_extension",
  "link_chain",
  "index",
  "ipic",
  "other",
];
const IPIC_METHODS: readonly LifoIpicMethod[] = ["double_extension", "link_chain"];
const BLS_TABLES: readonly LifoBlsTable[] = ["cpi_table_3", "ppi_table_6", "ppi_other"];

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const textOf = (value: unknown): string | undefined =>
  typeof value === "string" && value.trim() !== "" ? value.trim() : undefined;

const flagOf = (value: unknown): boolean | undefined =>
  typeof value === "boolean" ? value : undefined;

/* One of the listed choices, or undefined. */
function choiceOf<T extends string>(value: unknown, choices: readonly T[]): T | undefined {
  return choices.find((choice) => choice === value);
}

function specificGoodsOf(row: unknown): Partial<LifoSpecificGoods> | undefined {
  if (!isRecord(row)) return undefined;
  return { incrementCost: choiceOf(row.incrementCost, INCREMENT_COSTS) };
}

function dollarValueOf(row: unknown): Partial<LifoDollarValue> | undefined {
  if (!isRecord(row)) return undefined;
  return {
    belowMarketGoods: flagOf(row.belowMarketGoods),
    poolValueMethod: choiceOf(row.poolValueMethod, POOL_VALUE_METHODS),
    poolValueMethodDescription: textOf(row.poolValueMethodDescription),
    currentYearCost: choiceOf(row.currentYearCost, INCREMENT_COSTS),
  };
}

function ipicOf(row: unknown): Partial<LifoIpic> | undefined {
  if (!isRecord(row)) return undefined;
  return {
    method: choiceOf(row.method, IPIC_METHODS),
    blsTable: choiceOf(row.blsTable, BLS_TABLES),
    tenPercentMethod: flagOf(row.tenPercentMethod),
    representativeMonth: textOf(row.representativeMonth),
    retailer: flagOf(row.retailer),
    retailMethod: flagOf(row.retailMethod),
  };
}

/* The recorded answers, each kept only when it has the right type. */
function answersOf(row: Record<string, unknown>): ParsedLifoElection {
  return {
    owner: choiceOf(row.owner, ["taxpayer", "spouse"] as const),
    goods: textOf(row.goods),
    alreadyUsingLifo: flagOf(row.alreadyUsingLifo),
    everUsedLifo: flagOf(row.everUsedLifo),
    excludedGoods: textOf(row.excludedGoods),
    priorClosingAtCost: flagOf(row.priorClosingAtCost),
    beginningAtCost: flagOf(row.beginningAtCost),
    adjustmentOverThreeYears: flagOf(row.adjustmentOverThreeYears),
    averageUnitCost: flagOf(row.averageUnitCost),
    creditStatementsIssued: flagOf(row.creditStatementsIssued),
    inventoriesAtCost: flagOf(row.inventoriesAtCost),
    agreesToAdjustments: flagOf(row.agreesToAdjustments),
    specificGoods: specificGoodsOf(row.specificGoods),
    dollarValue: dollarValueOf(row.dollarValue),
    ipic: ipicOf(row.ipic),
    irsConsent: flagOf(row.irsConsent),
  };
}

/* Names of the answers in `needed` that are not stated. */
const unstated = (needed: Array<[string, unknown]>): string[] =>
  needed.filter(([, answer]) => answer === undefined).map(([name]) => name);

/* Parts I, II and VI: "You must complete Parts I, II, and VI" (how-to-use-form-970::b01). */
function missingRequiredParts(value: ParsedLifoElection): string[] {
  const beginningNeeded = value.priorClosingAtCost === false;
  const spreadNeeded = beginningNeeded && value.beginningAtCost === true;
  return unstated([
    ["goods", value.goods],
    ["alreadyUsingLifo", value.alreadyUsingLifo],
    ["everUsedLifo", value.everUsedLifo],
    ["excludedGoods", value.excludedGoods],
    ["priorClosingAtCost", value.priorClosingAtCost],
    ["beginningAtCost", beginningNeeded ? value.beginningAtCost : "not asked"],
    ["adjustmentOverThreeYears", spreadNeeded ? value.adjustmentOverThreeYears : "not asked"],
    ["averageUnitCost", value.averageUnitCost],
    ["creditStatementsIssued", value.creditStatementsIssued],
    ["inventoriesAtCost", value.inventoriesAtCost],
    ["agreesToAdjustments", value.agreesToAdjustments],
    ["irsConsent", value.irsConsent],
  ]);
}

/*
 * Line 19's CPI Table 3 is a retailer's choice only, and line 21's
 * representative month is not for a retailer using the retail method
 * (LifoIpic.retailer, retailMethod; 26 CFR 1.472-8(e)(3)(iii)(B)(2), (3)). The
 * question waits while unanswered; a choice the regulation does not allow is
 * listed again, so it is asked once more rather than printed.
 */
function ipicChoiceAnswers(ipic: Partial<LifoIpic>): string[] {
  const cpi = ipic.blsTable === "cpi_table_3";
  const month = ipic.representativeMonth !== undefined;
  return [
    ...(cpi && ipic.retailer === undefined ? ["ipic.retailer"] : []),
    ...(cpi && ipic.retailer === false ? ["ipic.blsTable"] : []),
    ...(month && ipic.retailMethod === undefined ? ["ipic.retailMethod"] : []),
    ...(month && ipic.retailMethod === true ? ["ipic.representativeMonth"] : []),
  ];
}

/* Parts III, IV and V, "as applicable" (how-to-use-form-970::b01): at least one method, each one whole. */
function missingMethodParts(value: ParsedLifoElection): string[] {
  const { specificGoods, dollarValue, ipic } = value;
  const noMethod = specificGoods === undefined && dollarValue === undefined;
  const specific = specificGoods
    ? unstated([["specificGoods.incrementCost", specificGoods.incrementCost]])
    : [];
  const describe = dollarValue?.poolValueMethod === "other";
  const dollar = dollarValue
    ? unstated([
        ["dollarValue.belowMarketGoods", dollarValue.belowMarketGoods],
        ["dollarValue.poolValueMethod", dollarValue.poolValueMethod],
        [
          "dollarValue.poolValueMethodDescription",
          describe ? dollarValue.poolValueMethodDescription : "not asked",
        ],
        ["dollarValue.currentYearCost", dollarValue.currentYearCost],
      ])
    : [];
  // Part V belongs to a pool valued by IPIC: an IPIC answer with another line 16 method conflicts.
  const usesIpic = dollarValue?.poolValueMethod === "ipic";
  const ipicConflict = (usesIpic && ipic === undefined) || (!usesIpic && ipic !== undefined);
  const ipicAnswers =
    usesIpic && ipic
      ? unstated([
          ["ipic.method", ipic.method],
          ["ipic.blsTable", ipic.blsTable],
          ["ipic.tenPercentMethod", ipic.tenPercentMethod],
        ]).concat(ipicChoiceAnswers(ipic))
      : [];
  return [
    ...(noMethod ? ["specificGoods or dollarValue"] : []),
    ...specific,
    ...dollar,
    ...(ipicConflict ? ["ipic"] : []),
    ...ipicAnswers,
  ];
}

/* The answers a filed Form 970 needs and the fact lacks. */
export function missingLifoElectionAnswers(value: ParsedLifoElection): string[] {
  return [...missingRequiredParts(value), ...missingMethodParts(value)];
}

/* Every LIFO election fact, in the order recorded: the order of the Forms 970. */
export function getLifoElectionFacts(facts: ReadonlyArray<FactRow>): LifoElectionFact[] {
  return facts
    .filter((row) => row.category === LIFO_ELECTION_CATEGORY && isLifoElectionFactKey(row.key))
    .map((row) => {
      const value = isRecord(row.value) ? answersOf(row.value) : {};
      return {
        key: row.key,
        owner: value.owner ?? "taxpayer",
        value,
        missing: missingLifoElectionAnswers(value),
      };
    });
}
