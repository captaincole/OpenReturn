/*
 * The current-year credits of Part III as the form enters them: the sources of
 * the resolver (sources.ts) with the lines the engine figures from its own
 * forms (Form 8911 line 1, Form 8936 lines 6 and 19: the K-1 credits of their
 * other lines are sources of their own), the research credit limitation and
 * the caps of lines 1e and 1k applied.
 */

import { CLEAN_VEHICLE_KEYS, type PassiveCreditActivity } from "../../facts/index.js";
import { numberOrBlank, prorateDollars, roundDollars, sum } from "../../money.js";
import {
  isThirdPartyOwned,
  REGISTRATION_ELECTION_GAP,
  SELLER_EXCEPTION_GAP,
} from "../8911-schedule-a/properties.js";
import { partIOf } from "../8911/credit.js";
import type { VehicleOutcome } from "../8936-schedule-a/lines.js";
import { outcomesOf } from "../8936/credit.js";
import { gap, isGap, type Cell } from "./cells.js";
import type { CurrentCredit } from "./credits.js";
import type { CreditSource } from "./filingInfo.js";
import { RESEARCH_LINES } from "./rows.js";
import type { Accessor, Form3800Info } from "./tax.js";

/* "don't enter more than $5,000" (line-1e::b01); "don't enter more than $150,000" (line-1k::b01). */
export const DISABLED_ACCESS_CAP = 5_000;
export const CHILDCARE_CAP = 150_000;
const CAPS: ReadonlyArray<[line: string, cap: number]> = [
  ["1e", DISABLED_ACCESS_CAP],
  ["1k", CHILDCARE_CAP],
];

/*
 * The lines Form 8936 figures for the taxpayer's own vehicles: line 6 (line
 * 1y) and line 19 (line 1aa). Lines 8 and 21 add the K-1 credits of lines 7
 * and 20, which Form 3800 takes from the K-1s themselves.
 */
const FORM_8936_LINES = {
  new_clean_vehicle: {
    line: "1y",
    total: "form-8936.0.line.8_business_investment_use_credit",
    own: "form-8936.0.line.6_business_use_credit_schedule_a",
    k1: "newVehicleCodeAY",
  },
  commercial_clean_vehicle: {
    line: "1aa",
    total: "form-8936.0.line.21_commercial_vehicle_credit_total",
    own: "form-8936.0.line.19_commercial_vehicle_credit_schedule_a",
    k1: "commercialCodeAZ",
  },
} as const;
const MAGI_GAP =
  "A new clean vehicle credit from a K-1 is limited by the modified AGI test of Form 8936 Part I (irs-3800-inst-2025::sec::line-1k::b01, lines 1y and 1aa), and Form 8936 does not file.";
const MISMATCH_GAP =
  "The K-1 clean vehicle credits differ from the amount Form 8936 takes from partnerships and S corporations (clean_vehicle_credit.k1_credits).";

const files = (info: Form3800Info, formId: string) => info.mustFile?.[formId]?.value === true;
const fromDetail = (source: CreditSource, detail: string) => source.fromK1?.detail === detail;

/* The taxpayer's own part of a line as one source, when it holds a credit. */
const ownSource = (line: string, key: string, amount: number | undefined): CreditSource[] =>
  amount !== undefined && amount > 0 ? [{ credit: { line, key, amount, passive: false } }] : [];

/* One vehicle's or charger's part of a line, with its passive answer (ownBusinessUse.ts). */
interface OwnItem {
  key: string;
  amount: number | undefined;
  passive?: boolean;
  activity?: PassiveCreditActivity;
}

/*
 * The own part of a line: each vehicle or charger whose business use is in a
 * passive activity is a passive source of its own (column (d), Form
 * 8582-CR); the rest stays one nonpassive source.
 */
function ownSources(line: string, key: string, total: number | undefined, items: OwnItem[]) {
  if (total === undefined || total <= 0) return [];
  const passive = items.filter((item) => item.passive === true && (item.amount ?? 0) > 0);
  const passiveSources: CreditSource[] = passive.map((item) => ({
    credit: {
      line,
      key: item.key,
      amount: item.amount ?? 0,
      passive: true,
      activity: item.activity,
    },
  }));
  const rest = total - sum(...passive.map((item) => item.amount));
  return [...ownSource(line, key, rest), ...passiveSources];
}

/*
 * Line 1s: Form 8911 line 3 is line 1 (the taxpayer's own properties) plus
 * line 2 (the K-1 code AO credits). The K-1 credits stay sources of their own,
 * with each entity's EIN and passive answer (sources.ts), so a passive one
 * goes in column (d) and through Form 8582-CR ("Credits subject to the passive
 * activity limit", irs-3800-face-2025::sec::face-part-i::b01); this adds line
 * 1. Undefined while a Schedule A waits.
 */
function refuelingLine(info: Form3800Info, sources: CreditSource[]): CreditSource[] | undefined {
  if (!files(info, "form-8911")) return sources;
  const sheets = info.refuelingSchedulesA ?? [];
  const seller = sheets.find(
    (sheet) => sheet.property !== undefined && isThirdPartyOwned(sheet.property),
  );
  if (seller !== undefined) {
    return [
      ...sources,
      {
        credit: {
          line: "1s",
          key: seller.factKey,
          amount: gap(SELLER_EXCEPTION_GAP(seller.factKey)),
          passive: false,
        },
      },
    ];
  }
  const partI = partIOf(info);
  if (partI === undefined) return undefined;
  if ("unsupported" in partI) {
    const key = sheets.find((sheet) => sheet.section179Gap !== undefined)?.factKey ?? "form-8911";
    return [...sources, { credit: { line: "1s", key, amount: partI, passive: false } }];
  }
  const registered = sheets.find(
    (sheet) => sheet.property?.registrationNumber !== undefined && (sheet.lines.line16 ?? 0) > 0,
  );
  if (registered !== undefined) {
    return [
      ...sources,
      {
        credit: {
          line: "1s",
          key: registered.factKey,
          amount: gap(REGISTRATION_ELECTION_GAP(registered.factKey)),
          passive: false,
        },
      },
    ];
  }
  const chargers = sheets.map((sheet) => ({
    key: sheet.factKey,
    amount: sheet.lines.line16,
    passive: sheet.property.passive,
    activity: sheet.property.passiveActivity,
  }));
  return [...sources, ...ownSources("1s", "form-8911", partI.line1, chargers)];
}

/*
 * Lines 1y and 1aa: Form 8936 lines 8 and 21. Line 6 (19) is the taxpayer's
 * own vehicles; the K-1 credits of line 7 (20) stay sources of their own, as
 * on line 1s, and must equal the amount Form 8936 states for them.
 */
function cleanVehicleLine(
  form: Accessor,
  info: Form3800Info,
  sources: CreditSource[],
  detail: keyof typeof FORM_8936_LINES,
): CreditSource[] {
  const { line, total, own, k1 } = FORM_8936_LINES[detail];
  const fromK1 = sources.filter((source) => fromDetail(source, detail));
  const stated = roundDollars(info.cleanVehicleAnswers?.k1Credits?.[k1] ?? 0);
  const value = files(info, "form-8936") ? numberOrBlank(form[total]) : undefined;
  const unbackedStated: CreditSource[] =
    stated > 0 && fromK1.length === 0
      ? [
          {
            credit: {
              line,
              key: CLEAN_VEHICLE_KEYS.k1Credits,
              amount: gap(MISMATCH_GAP),
              passive: false,
            },
          },
        ]
      : [];
  const onK1s = sum(...fromK1.map((source) => source.credit.amount));
  if (value === undefined || value <= 0) {
    if (detail === "commercial_clean_vehicle") {
      const commercialMismatch = fromK1.length > 0 && stated > 0 && stated !== onK1s;
      const checked = sources.map((source) =>
        commercialMismatch && fromDetail(source, detail)
          ? { ...source, credit: { ...source.credit, amount: gap(MISMATCH_GAP) } }
          : source,
      );
      return [...checked, ...unbackedStated];
    }
    const checked = sources.map((source) =>
      fromDetail(source, detail) ? { credit: { ...source.credit, amount: gap(MAGI_GAP) } } : source,
    );
    return [...checked, ...unbackedStated];
  }
  const mismatch = fromK1.length > 0 && stated !== onK1s;
  const checked = sources.map((source) =>
    mismatch && fromDetail(source, detail)
      ? { ...source, credit: { ...source.credit, amount: gap(MISMATCH_GAP) } }
      : source,
  );
  const outcomes = outcomesOf(form, info);
  const vehicles = Array.isArray(outcomes)
    ? (info.cleanVehicles ?? []).map((vehicle, index) => ({
        key: vehicle.key,
        amount: vehicleCredit(outcomes[index], detail),
        passive: vehicle.value.passive,
        activity: vehicle.value.passiveActivity,
      }))
    : [];
  return [
    ...checked,
    ...unbackedStated,
    ...ownSources(line, "form-8936", numberOrBlank(form[own]), vehicles),
  ];
}

/* A vehicle's part of line 6 (Schedule A line 11) or line 19 (Schedule A line 26). */
function vehicleCredit(outcome: VehicleOutcome | undefined, detail: keyof typeof FORM_8936_LINES) {
  if (detail === "new_clean_vehicle") return outcome?.kind === "new" ? outcome.line11 : undefined;
  return outcome?.kind === "commercial" ? outcome.line26 : undefined;
}

/*
 * The research credit limitation for an individual: Part II line 11 times the
 * taxable income attributable to the source over the taxable income, figured
 * for each source; "The sum of the fractions used for determining the limits
 * can't exceed 1" (irs-3800-inst-2025::sec::lines-1c-and-4i::b01, ::b02).
 */
export function researchLimits(
  line11: number,
  taxableIncome: number,
  attributable: number[],
): number[] {
  if (taxableIncome <= 0) return attributable.map(() => 0);
  const fractions = attributable.map((income) => Math.max(0, income) / taxableIncome);
  const total = sum(...fractions);
  const scale = total > 1 ? 1 / total : 1;
  return fractions.map((fraction) => roundDollars(line11 * fraction * scale));
}
const isResearch = (source: CreditSource) =>
  RESEARCH_LINES.includes(source.credit.line) && typeof source.credit.amount === "number";

function withResearchLimit(
  sources: CreditSource[],
  line11: Cell,
  taxableIncome: number,
): CreditSource[] {
  const research = sources.filter(isResearch);
  if (research.length === 0) return sources;
  if (isGap(line11))
    return sources.map((source) =>
      isResearch(source) ? { credit: { ...source.credit, amount: line11 } } : source,
    );
  const limits = researchLimits(
    line11 ?? 0,
    taxableIncome,
    research.map((source) => source.attributableTaxableIncome ?? 0),
  );
  return sources.map((source) => {
    const index = research.indexOf(source);
    if (index < 0) return source;
    const amount = Math.min(source.credit.amount as number, limits[index]);
    return { ...source, credit: { ...source.credit, amount } };
  });
}

/* Lines 1e and 1k: above the cap, "the limited amount allowed is allocated pro rata" (limitation-on-certain-credits-reported-in-part-iii::b01). */
export function capped(credits: CurrentCredit[]): CurrentCredit[] {
  return CAPS.reduce((all, [line, cap]) => {
    const onLine = all.filter((credit) => credit.line === line);
    const amounts = onLine.map((credit) => credit.amount);
    if (amounts.some(isGap) || sum(...amounts) <= cap) return all;
    const shares = prorateDollars(cap, amounts as number[]);
    return all.map((credit) => {
      const index = onLine.indexOf(credit);
      return index < 0 ? credit : { ...credit, amount: shares[index] };
    });
  }, credits);
}

/* The Part III credits, or undefined while Form 8911 waits. Line 11 and the taxable income serve the research limitation. */
export function currentCreditsOf(
  form: Accessor,
  info: Form3800Info,
  line11: Cell,
): CurrentCredit[] | undefined {
  const sources = info.form3800Sources?.current ?? [];
  const refueling = refuelingLine(info, sources);
  if (refueling === undefined) return undefined;
  const vehicles = cleanVehicleLine(
    form,
    info,
    cleanVehicleLine(form, info, refueling, "new_clean_vehicle"),
    "commercial_clean_vehicle",
  );
  const taxableIncome = numberOrBlank(form["form-1040.line.15"]);
  if (vehicles.some(isResearch) && (taxableIncome === undefined || line11 === undefined))
    return undefined;
  return capped(
    withResearchLimit(vehicles, line11, taxableIncome ?? 0).map((source) => source.credit),
  );
}
