import {
  getCreditRecaptureFacts,
  hasCreditRecaptureFacts,
  makeCreditRecaptureLineFactKey,
  type CreditRecaptureFacts,
  type Form4255Line,
} from "../../facts/index.js";
import { roundDollars } from "../../money.js";
import { resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import { form7220Penalties, type Form7220Penalties } from "../7220/penalties.js";
import { LINE_COLUMNS } from "./columns.js";
import type { Form4255FilingInfo, Form4255Result } from "./filingInfo.js";
import {
  partThreeLines,
  prevailingWageRecapture,
  propertyIncreaseInTax,
  propertyLines,
  type PartThreeLines,
  type PropertyLines,
} from "./lines.js";
import {
  partOneRow,
  partOneTotals,
  rowHasAmount,
  type PartOneRow,
  type RecaptureEvent,
} from "./partOne.js";

/* More than four Part II properties print on more copies (copies.ts); Part III has room for one facility. */
const MORE_THAN_ONE_FACILITY =
  "More than one hydrogen facility: Part III has one column, and the engine prints one Part III.";
const NO_WORKSHEET_1 =
  "A Part II property has credit subject to recapture on line 7 but states no Section C amounts (line 3 and the Worksheet 1 amount for line 8, irs-4255-inst-2025::sec::line-8::b01).";
const BY_DECISION_ONLY =
  "Form 4255 files by decision, but no fact states a recapture, an excessive payment or a penalty.";
const EMISSIONS_TIER_LINE: Form4255Line = "1j";

type Figured =
  | { kind: "gap"; reason: string }
  | { kind: "waits"; missing: string[] }
  | { kind: "figured"; result: Form4255Result };

/* Each line's recapture events: Part II properties, Part III, Worksheet 3 and amounts figured elsewhere. */
function eventsByLine(
  found: CreditRecaptureFacts,
  properties: ReadonlyArray<{ line: Form4255Line; lines: PropertyLines }>,
  partThree: PartThreeLines | undefined,
): Map<Form4255Line, RecaptureEvent[]> {
  const events = new Map<Form4255Line, RecaptureEvent[]>();
  const add = (line: Form4255Line, event: RecaptureEvent) =>
    events.set(line, [...(events.get(line) ?? []), event]);
  for (const { line, lines } of properties)
    add(line, {
      increaseInTax: propertyIncreaseInTax(lines),
      carryoverReduction: lines.sectionD?.carryoverReduction ?? 0,
      percent: lines.sectionD?.line15,
    });
  if (partThree !== undefined)
    add(EMISSIONS_TIER_LINE, {
      increaseInTax: partThree.line9,
      carryoverReduction: 0,
      unadjustedForCarryover: partThree.line9 > 0,
    });
  for (const { line, value } of found.lines) {
    for (const entry of value.prevailingWageRecaptures ?? []) {
      const { percent, increaseInTax } = prevailingWageRecapture(entry);
      add(line, {
        increaseInTax,
        carryoverReduction: 0,
        percent,
        unadjustedForCarryover: increaseInTax > 0,
      });
    }
    const other = value.otherRecapture;
    if (other !== undefined)
      add(line, {
        increaseInTax: other.increaseInTax,
        carryoverReduction: other.carryoverReduction ?? 0,
        percent: other.percentage === undefined ? undefined : other.percentage * 100,
      });
  }
  return events;
}

/* The fact-level checks that stop the whole form. */
function factGap(found: CreditRecaptureFacts): string | undefined {
  if (found.unknownLineKeys.length > 0)
    return `Form 4255 has no line for the fact ${found.unknownLineKeys[0]}.`;
  if (found.facilities.length > 1) return MORE_THAN_ONE_FACILITY;
  const offLine = found.properties.find(({ value }) => !LINE_COLUMNS[value.line]?.includes("h"));
  if (offLine !== undefined)
    return `Form 4255 line ${offLine.value.line} has no recapture column (h) for the property ${offLine.key}.`;
  const unnamed = found.lines.find(
    ({ line, value }) => (line === "1z" || line === "2z") && !value.otherForm,
  );
  if (unnamed !== undefined)
    return `Form 4255 line ${unnamed.line} needs the form the credit came from.`;
  return undefined;
}

/* Part I rows, or the first line's gap. */
function partOne(
  lines: CreditRecaptureFacts["lines"],
  events: Map<Form4255Line, RecaptureEvent[]>,
): Partial<Record<Form4255Line, PartOneRow>> | string {
  const rows: Partial<Record<Form4255Line, PartOneRow>> = {};
  for (const { line, value } of lines) {
    const row = partOneRow(line, value, events.get(line) ?? []);
    if (typeof row === "string") return row;
    rows[line] = row;
  }
  return rows;
}

/* The lines where a filed Form 7220 owes a penalty above 0. */
const owedLines = (pwa: Form7220Penalties): Form4255Line[] =>
  [...pwa.byLine.entries()]
    .filter(([, each]) => each.prevailingWage + each.apprenticeship > 0)
    .map(([line]) => line);

const differs = (stated: number | undefined, figured: number) =>
  stated !== undefined && roundDollars(stated) !== figured;

/*
 * Each line fact with the penalties of its Forms 7220 (7220/penalties.ts),
 * which replace the stated columns (o) and (p) amounts on every line a filed
 * Form 7220 reaches, a total of 0 included. A stated amount that differs is a
 * gap: both name the same penalty.
 */
function withForm7220Penalties(
  lines: CreditRecaptureFacts["lines"],
  pwa: Form7220Penalties,
): CreditRecaptureFacts["lines"] | string {
  const joined: CreditRecaptureFacts["lines"] = [];
  for (const each of lines) {
    const found = pwa.byLine.get(each.line);
    if (found === undefined) {
      joined.push(each);
      continue;
    }
    const { prevailingWagePenalty, apprenticeshipPenalty } = each.value;
    if (
      differs(prevailingWagePenalty, found.prevailingWage) ||
      differs(apprenticeshipPenalty, found.apprenticeship)
    )
      return `Form 4255 line ${each.line}: the stated penalty is not the Form 7220 total of ${found.factKeys.join(", ")}; state each facility's penalty on its Form 7220 only.`;
    const value = {
      ...each.value,
      prevailingWagePenalty: found.prevailingWage,
      apprenticeshipPenalty: found.apprenticeship,
    };
    joined.push({ ...each, value });
  }
  return joined;
}

/*
 * A Form 7220 penalty on a line with no column (a), lines 1n (Form 8908) and 1o
 * (Form 7205) (columns.ts): the line has no earlier-year amounts to state, so
 * it needs no line fact. Every other line waits for its line fact.
 */
function withPenaltyOnlyLines(
  found: CreditRecaptureFacts,
  pwa: Form7220Penalties,
): CreditRecaptureFacts["lines"] {
  const stated = new Set(found.lines.map((each) => each.line));
  const implied = owedLines(pwa)
    .filter((line) => !stated.has(line) && !LINE_COLUMNS[line].includes("a"))
    .map((line) => ({
      key: makeCreditRecaptureLineFactKey(line),
      line,
      value: { creditClaimed: 0, nonElectiveCreditAppliedToTax: 0 },
    }));
  return [...found.lines, ...implied];
}

const otherFormOf = (found: CreditRecaptureFacts, line: "1z" | "2z") =>
  found.lines.find((each) => each.line === line)?.value.otherForm;

function figure(found: CreditRecaptureFacts, pwa: Form7220Penalties): Figured {
  const gap = factGap(found) ?? pwa.gaps[0]?.reason;
  if (gap !== undefined) return { kind: "gap", reason: gap };
  const properties = found.properties.map(({ value }) => ({
    line: value.line,
    lines: propertyLines(value),
  }));
  if (properties.some((each) => each.lines === undefined))
    return { kind: "gap", reason: NO_WORKSHEET_1 };
  const figuredProperties = properties as Array<{ line: Form4255Line; lines: PropertyLines }>;
  const facility = found.facilities[0];
  const partThree = facility === undefined ? undefined : partThreeLines(facility.value);
  const events = eventsByLine(found, figuredProperties, partThree);
  const lineFacts = withPenaltyOnlyLines(found, pwa);
  const stated = new Set(lineFacts.map((each) => each.line));
  const missing = [...new Set([...events.keys(), ...owedLines(pwa)])]
    .filter((line) => !stated.has(line))
    .map(makeCreditRecaptureLineFactKey);
  if (missing.length + pwa.waiting.length > 0)
    return { kind: "waits", missing: [...missing, ...pwa.waiting] };
  const lines = withForm7220Penalties(lineFacts, pwa);
  if (typeof lines === "string") return { kind: "gap", reason: lines };
  const rows = partOne(lines, events);
  if (typeof rows === "string") return { kind: "gap", reason: rows };
  return {
    kind: "figured",
    result: {
      rows,
      total: partOneTotals(Object.values(rows)),
      otherForms: { "1z": otherFormOf(found, "1z"), "2z": otherFormOf(found, "2z") },
      properties: figuredProperties.map((each) => each.lines),
      partThree,
    },
  };
}

/* The form files with a recapture, an excessive amount or a penalty, and with a gap or a wait (so it shows). */
const filesByFacts = (figured: Figured | undefined): boolean => {
  if (figured === undefined) return false;
  if (figured.kind !== "figured") return true;
  return Object.values(figured.result.rows).some(rowHasAmount);
};

/*
 * Who files: "Use Form 4255 to figure the increase in the amount due for
 * certain credit recaptures, excessive payments, excessive credit transfers,
 * and penalty amounts" (irs-4255-inst-2025::sec::general-instructions::b01).
 * Any of those amounts on a Form 4255 fact files it, and so does a Form 7220
 * penalty or a Form 7220 penalty that cannot be placed (a gap); a Form 7220
 * whose penalties wait for an answer makes a filed form wait. The explicit
 * decision wins.
 */
export function resolve4255Info(inputs: ResolverInputs): Form4255FilingInfo {
  const found = getCreditRecaptureFacts(inputs.facts);
  const pwa = form7220Penalties(inputs);
  const files = hasCreditRecaptureFacts(found) || owedLines(pwa).length + pwa.gaps.length > 0;
  const figured = files ? figure(found, pwa) : undefined;
  const factKeys = [
    ...[...found.lines, ...found.properties, ...found.facilities].map((each) => each.key),
    ...owedLines(pwa).flatMap((line) => pwa.byLine.get(line)?.factKeys ?? []),
    ...pwa.gaps.map((each) => each.key),
  ];
  const mustFile = resolveMustFile(inputs.decisionByKey, {
    explicitKey: "decisions.scope.must_file_4255",
    fallbacks: [
      {
        rule: `fallback: ${factKeys.length} Form 4255 fact(s) with a recapture, an excessive amount or a penalty`,
        value: filesByFacts(figured),
        triggeredByFactKeys: factKeys,
      },
    ],
  });
  const filed = { mustFile: { "form-4255": mustFile } };
  if (mustFile.value !== true) return filed;
  if (figured === undefined) return { ...filed, form4255Gap: BY_DECISION_ONLY };
  if (figured.kind === "gap") return { ...filed, form4255Gap: figured.reason };
  if (figured.kind === "waits")
    return { ...filed, missingInputs: { "form-4255": figured.missing } };
  return { ...filed, form4255: figured.result };
}
