import { getTipsFacts, isW2FactKey, type TipsFact, type W2FactValue } from "../../facts/index.js";
import { sum, sumOrBlank } from "../../money.js";
import {
  missingInputs,
  resolveMustFile,
  w2Owner,
  type ResolverInputs,
} from "../../resolverInputs.js";
import { isRailroadW2, railroadAmountsOf } from "../8959/railroad.js";
import type { Form4137FilingInfo, TipFiler } from "./filingInfo.js";
import {
  allocatedTipsRow,
  SOCIAL_SECURITY_WAGE_BASE,
  tipIncomeNotOnLine1a,
  tipRowFromRecord,
  tipsSubjectToMedicare,
  type TipRow,
} from "./lines.js";

type Owner = "taxpayer" | "spouse";
const OWNERS: Owner[] = ["taxpayer", "spouse"];

interface PlacedW2 {
  key: string;
  slug: string;
  w2: W2FactValue;
  owner: Owner | undefined;
}

/*
 * A line 1 row with the fact it came from and whose tips they are (undefined:
 * not placed). railroad: the employer's W-2 shows RRTA amounts in box 14.
 */
interface TipSource {
  key: string;
  owner: Owner | undefined;
  row: TipRow;
  railroad: boolean;
}

function w2sOf(inputs: ResolverInputs): PlacedW2[] {
  return inputs.facts
    .filter((fact) => fact.category === "wages" && isW2FactKey(fact.key))
    .map((fact) => {
      const w2 = fact.value as W2FactValue;
      return { key: fact.key, slug: fact.key.split(".")[1], w2, owner: w2Owner(inputs, w2) };
    });
}

/*
 * Whose tip record: everyone's on a return that is not joint; on a joint return
 * the record's owner, else the owner of the employer's W-2 (same slug).
 */
function recordOwner(inputs: ResolverInputs, record: TipsFact, w2s: PlacedW2[]): Owner | undefined {
  const joint =
    inputs.decisionByKey.get("decisions.scope.filing_status") === "married_filing_jointly";
  if (!joint) return "taxpayer";
  if (record.value.owner !== undefined) return record.value.owner;
  return w2s.find((w2) => w2.slug === record.employerSlug)?.owner;
}

/*
 * Line 1 rows: each tip record, then each W-2 with allocated tips (box 8) whose
 * employer has no tip record (irs-4137-form-2025::sec::line-1::b02). A row
 * from a railroad employer is marked: "Don't use Form 4137 to report tips
 * received for work covered by the Railroad Retirement Tax Act"
 * (irs-4137-form-2025::sec::what-s-new::b04). Its tips stay on Form 1040 line
 * 1c, and "If you owe RRTA tax, contact your employer"
 * (irs-1040-inst-2025::sec::line-5-2::b01).
 */
function tipSources(inputs: ResolverInputs, w2s: PlacedW2[]): TipSource[] {
  const records = getTipsFacts(inputs.facts);
  const recorded = new Set(records.map((record) => record.employerSlug));
  const railroadSlugs = new Set(w2s.filter(({ w2 }) => isRailroadW2(w2)).map(({ slug }) => slug));
  return [
    ...records.map((record) => ({
      key: record.key,
      owner: recordOwner(inputs, record, w2s),
      row: tipRowFromRecord(record.value),
      railroad: railroadSlugs.has(record.employerSlug),
    })),
    ...w2s
      .filter(({ w2, slug }) => sum(w2.box8) > 0 && !recorded.has(slug))
      .map(({ key, owner, w2, slug }) => ({
        key,
        owner,
        row: allocatedTipsRow(w2),
        railroad: railroadSlugs.has(slug),
      })),
  ];
}

/* The rows of one person (every person's when owner is undefined). */
function rowsOf(sources: TipSource[], owner?: Owner): TipRow[] {
  return sources
    .filter((source) => owner === undefined || source.owner === owner)
    .map((source) => source.row);
}

/* A railroad W-2 with no box 14 entry read as "RRTA compensation". */
function lacksCompensation(placed: PlacedW2): boolean {
  if (!isRailroadW2(placed.w2)) return false;
  const amounts = railroadAmountsOf(placed.w2);
  return "gap" in amounts && amounts.compensation === undefined;
}

/* Box 14 "RRTA compensation" of a railroad W-2; 0 for any other W-2. */
function compensationOf(w2: W2FactValue): number {
  return isRailroadW2(w2) ? sum(railroadAmountsOf(w2).compensation) : 0;
}

/*
 * Line 8: the person's W-2 boxes 3 and 7, and railroad retirement (RRTA)
 * compensation "subject to 6.2% rate" (face-page-1::b02): box 14's "RRTA
 * compensation" of the person's railroad W-2s
 * (irs-w2w3-inst-2025::sec::the-tax-cuts-and-jobs-act-of-2017-public-law::b13),
 * not more than $176,100 (line-8::b01). Undefined while a W-2 cannot be placed
 * or a railroad W-2 has no RRTA compensation entry (the W-2 is asked).
 */
function socialSecurityWagesAndTips(w2s: PlacedW2[], owner: Owner): number | undefined {
  if (w2s.some((w2) => w2.owner === undefined)) return undefined;
  const own = w2s.filter((w2) => w2.owner === owner);
  if (own.some(lacksCompensation)) return undefined;
  const compensation = sum(...own.map(({ w2 }) => compensationOf(w2)));
  return sum(
    ...own.flatMap(({ w2 }) => [w2.box3, w2.box7]),
    Math.min(compensation, SOCIAL_SECURITY_WAGE_BASE),
  );
}

/* One copy per person whose line 6 is more than 0, the taxpayer first. */
function filersOf(sources: TipSource[], w2s: PlacedW2[]): TipFiler[] | undefined {
  if (sources.some((source) => source.owner === undefined)) return undefined;
  return OWNERS.map((owner) => ({
    owner,
    rows: rowsOf(sources, owner),
    socialSecurityWagesAndTips: socialSecurityWagesAndTips(w2s, owner),
  })).filter((filer) => tipsSubjectToMedicare(filer.rows) > 0);
}

/*
 * A total of each person's own result: "complete a separate Form 4137 for each
 * spouse" (face-page-1::b01), so one spouse's rows never net against the
 * other's, and each person's lines round on their own. While a row is not
 * placed, every row together (the form waits and asks).
 */
function perPerson<T>(
  sources: TipSource[],
  each: (rows: TipRow[]) => T,
  add: (...parts: T[]) => T,
): T {
  if (sources.some((source) => source.owner === undefined)) return each(rowsOf(sources));
  return add(...OWNERS.map((owner) => each(rowsOf(sources, owner))));
}

/* The keys Cade is asked about: rows and W-2s not placed, and railroad W-2s of a filer with no compensation entry. */
function unplacedKeys(
  sources: TipSource[],
  w2s: PlacedW2[],
  filers: TipFiler[] | undefined,
): string[] {
  const filerOwners = new Set((filers ?? []).map((filer) => filer.owner));
  return [
    ...sources.filter((source) => source.owner === undefined).map((source) => source.key),
    ...w2s.filter((w2) => w2.owner === undefined).map((w2) => w2.key),
    ...w2s
      .filter((w2) => w2.owner !== undefined && filerOwners.has(w2.owner) && lacksCompensation(w2))
      .map((w2) => w2.key),
  ];
}

/*
 * Who files (irs-4137-form-2025::sec::what-s-new::b02): tips of $20 or more in a
 * month not all reported, or W-2 box 8 allocated tips that must be reported.
 * Both leave line 6 above 0 (line 5 holds only the months under $20), so the
 * form files when any person's line 6 is more than 0. Tips only in months under
 * $20 still reach Form 1040 line 1c with no Form 4137 (Pub. 531, Blue Ocean
 * Restaurant, irs-pub-531-2025::sec::reporting-tips-on-your::b03, b04).
 * Tips from railroad (RRTA) work never file it. The explicit decision still wins.
 */
export function resolve4137Info(inputs: ResolverInputs): Form4137FilingInfo {
  const w2s = w2sOf(inputs);
  const sources = tipSources(inputs, w2s);
  const formSources = sources.filter((source) => !source.railroad);
  const medicareTips = perPerson(formSources, tipsSubjectToMedicare, sum);
  const resolution = resolveMustFile(inputs.decisionByKey, {
    explicitKey: "decisions.scope.must_file_4137",
    fallbacks: [
      {
        rule: `fallback: $${medicareTips} of unreported tips owe Medicare tax (Form 4137 line 6)`,
        value: medicareTips > 0,
        triggeredByFactKeys: formSources.map((source) => source.key),
      },
    ],
  });
  const filers = filersOf(formSources, w2s);
  const asked = [...new Set(unplacedKeys(formSources, w2s, filers))];
  return {
    mustFile: { "form-4137": resolution },
    missingInputs: {
      "form-4137":
        resolution.value === true
          ? missingInputs(Object.fromEntries(asked.map((key) => [key, undefined])))
          : [],
    },
    form4137Filers: filers,
    tipIncomeNotOnLine1a: perPerson(sources, tipIncomeNotOnLine1a, sumOrBlank),
    employeeCashTips:
      w2s.some(({ w2 }) => sum(w2.box7, w2.box8) > 0) ||
      sources.some(({ row }) => row.received > 0),
    tipsSubjectToMedicareTotal: formSources.length === 0 ? undefined : medicareTips,
  };
}
