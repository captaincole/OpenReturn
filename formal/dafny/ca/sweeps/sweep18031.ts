/*
 * California R&TC §§ 17551(a), 18031, 18031.5 and 18032: installment sales on form FTB 3805E and like-kind
 * exchanges on form FTB 3840. Checks every copy of the two forms on each 2025 scenario that has an installment
 * sale or an exchange, and what form FTB 3805E sends to Schedule D (540) line 1 and Schedule D-1 lines 4, 10
 * and 15.
 *
 *   npx tsx formal/dafny/ca/sweeps/sweep18031.ts
 *
 * Where each field of `Facts` comes from (gainPutOff.ts builds them):
 *   - A sale: all 14 fields, with the 8 of a related buyer and the resale, from the fact
 *     `installment_sale.<slug>` and its `california` amounts. Two are the taxpayer's own figures, and nothing
 *     checks them: homeGainExcluded (IRC § 121) and recaptureIncome (Schedule D-1 of the year of sale).
 *   - An exchange: `like_kind_exchange.<slug>` and `ca_like_kind_exchange.<slug>`. `property` is real property:
 *     the engine has no fact for an exchange of personal property.
 *   - Engine lines: form8824Line15 and form8824Line21, lines 15 and 21 of federal Form 8824, which the federal
 *     module IRC_1031_LikeKindExchange checks. californiaLine21 is line 21 again when the basis is the same.
 *
 * Four scenarios have such a form, and none reaches most of the rules. So the sweep also:
 *   - figures the sales of scenarios outside California as if the seller lived in California,
 *   - compares the engine's own functions with the module on thousands of made-up sales and exchanges, and
 *     prints how many of them each limit decides,
 *   - runs made-up taxpayers through the engine for each known difference.
 *
 * What it does not test:
 *   - FTB 3840 lines 10 and 16. They copy Form 8824 lines 15 and 21, and the engine figures both forms with one
 *     function, so the comparison is of an amount with itself. The federal sweep checks the function.
 *   - Where a made-up sale's gain goes. Its totals come from the module. Only the four scenarios and the dairy
 *     cows below test Schedule D (540) line 1 and Schedule D-1 lines 4 and 15, and nothing tests line 10.
 *   - The rule for a debt above the basis with recapture (CA3805E-DEBT-OVER-BASIS-RECAPTURE) in the year of sale.
 *     The engine reports a gap for a 2025 sale with depreciation. A later year tests it through line 19 only.
 *   - A sale reported in full (`ReportedInFull`). It would be on Schedule D (540) with no mark, and the sweep
 *     never reads one from a return. The module says only what the gain is, and that FTB 3805E is wrong.
 *   - Whether a sale that is paid in full in its year is an installment sale (IRC § 453(b)(1)). The engine
 *     takes that as given, because the fact says so. The module tests it.
 *   - The interest of IRC § 453A on Form 540 line 63, which the engine figures.
 */

import engineMod from "../../../../engine/src/engine.js";
import type {
  CaLikeKindExchangeFactValue,
  InstallmentSaleFactValue,
  LikeKindExchangeFactValue,
} from "../../../../engine/src/facts/index.js";
import saleMod from "../../../../engine/src/federal/6252/sale.js";
import datesMod from "../../../../engine/src/federal/8824/exchange.js";
import type { FormSpec } from "../../../../engine/src/formSpec.js";
import registryMod from "../../../../engine/src/registry.js";
import inputsMod from "../../../../engine/src/resolverInputs.js";
import californiaSaleMod from "../../../../engine/src/state/ca/3805e/sale.js";
import exchangeMod from "../../../../engine/src/state/ca/3840/exchange.js";
import exchangesMod from "../../../../engine/src/state/ca/3840/exchanges.js";
import linesMod from "../../../../engine/src/state/ca/3840/lines.js";
import { num, str, SweepTracker } from "../../scripts/sweepHelpers.js";
import {
  describeViolation,
  files,
  forEachReturn,
  linesOf,
  scenarioNamed,
  wholeReturn,
  type Evaluated,
  type Fields,
  type Scenario,
  type Violation,
} from "./californiaReturns.js";
import {
  blankLines3805E,
  blankLines3840,
  check,
  EXCHANGE_LINES,
  exchangeAsInstructed,
  exchangeOf,
  isPutOff,
  lawfulExchange,
  lawfulSale,
  lawfulTotals,
  NO_TOTALS,
  percentageOf,
  readForm3805E,
  readForm3840,
  rules,
  SALE_LINES,
  saleOf,
  saleToDafny,
  yearOf,
  type Checked,
  type Exchange,
  type ExchangeOnReturn,
  type Lines,
  type PersonalProperty,
  type Sale,
  type SaleOnReturn,
  type Totals,
} from "./gainPutOff.js";

const { evaluateForm } = engineMod as typeof import("../../../../engine/src/engine.js");
const { getFormSpec } = registryMod as typeof import("../../../../engine/src/registry.js");
const { makeResolverInputs } =
  inputsMod as typeof import("../../../../engine/src/resolverInputs.js");
const { moneyLine } = saleMod as typeof import("../../../../engine/src/federal/6252/sale.js");
const { partIII: form8824PartIII } =
  datesMod as typeof import("../../../../engine/src/federal/8824/exchange.js");
const { californiaSaleForm, filesThisYear } =
  californiaSaleMod as typeof import("../../../../engine/src/state/ca/3805e/sale.js");
const { filingTypeOf, line8Of, scheduleAOf, side1Of } =
  exchangeMod as typeof import("../../../../engine/src/state/ca/3840/exchange.js");
const { form3840Exchanges } =
  exchangesMod as typeof import("../../../../engine/src/state/ca/3840/exchanges.js");
const { percentBoxes } = linesMod as typeof import("../../../../engine/src/state/ca/3840/lines.js");

const F3805E = "form-3805e";
const F3840 = "form-3840";
const TAX_YEAR = 2025;

const tracker = new SweepTracker();
const leftOut: string[] = [];
const passing = new Map<string, Checked>();
const counts = { returns: 0, sales: 0, exchanges: 0 };

/* === Which rule decides, and how often === */

type Reached = Map<string, number>;
const count = (reached: Reached, rule: string, isReached: boolean) =>
  reached.set(rule, (reached.get(rule) ?? 0) + (isReached ? 1 : 0));

const ruleOf = (clause: string, sale: Sale): boolean => rules[clause](saleToDafny(sale));
const amountOf = (clause: string, sale: Sale): number =>
  rules[clause](saleToDafny(sale)).toNumber();

function countSale(reached: Reached, sale: Sale, form: SaleOnReturn | undefined): void {
  const { buyer } = sale;
  const resale = buyer?.resale;
  const later = yearOf(sale.dateSold) < TAX_YEAR;
  const income = form?.lines.line24 ?? 0;
  const payments = amountOf("Clause__3805E__Line22", sale);
  const [profit, contract] = [
    "Clause__3805E__Line16__GrossProfit",
    "Clause__3805E__Line18__ContractPrice",
  ].map((clause) => amountOf(clause, sale));
  const exact = contract > 0 ? Math.round((payments * profit) / contract) : 0;
  const withoutRecapture =
    sale.californiaBasis - sale.californiaDepreciation + sale.sellingExpenses;
  count(reached, "3805E: a sale of 2025", !later);
  count(reached, "3805E: a sale of an earlier year", later);
  count(
    reached,
    "3805E: a debt above the basis, line 17",
    amountOf("Clause__3805E__Line17__DebtOverBasis", sale) > 0,
  );
  count(
    reached,
    "3805E: a debt above the basis, with recapture income",
    sale.recaptureIncome > 0 && sale.debtsBuyerAssumed > withoutRecapture,
  );
  count(
    reached,
    "3805E: an excluded gain, line 15",
    amountOf("Clause__17152__ExcludedGain", sale) > 0,
  );
  count(
    reached,
    "3805E: the 4 places of line 19 change line 24",
    form !== undefined && income !== exact,
  );
  count(
    reached,
    "453(e)(5): a payment that was taxed before",
    sale.paymentsThisYear > 0 && sale.treatedAsReceivedNotYetPaid > 0,
  );
  count(reached, "453(e): a related buyer's resale counts, Part III", form?.partIII !== undefined);
  count(
    reached,
    "453(e)(2): the resale is too late",
    resale !== undefined &&
      resale.exception === "NoException" &&
      buyer?.marketableSecurities === false &&
      later &&
      form?.partIII === undefined &&
      ruleOf("Clause__3805E__PartIII__Years", sale),
  );
  count(
    reached,
    "453(e)(2): securities resold after more than 2 years",
    buyer?.marketableSecurities === true &&
      yearOf(sale.dateSold) < TAX_YEAR - 2 &&
      form?.partIII !== undefined,
  );
  count(
    reached,
    "453(e)(6) and (7): the resale is excepted",
    resale !== undefined && resale.exception !== "NoException",
  );
  count(
    reached,
    "453(e)(1)(B): all payments have come, so no Part III",
    ruleOf("Clause__453__e__1__B__AllPaymentsReceived", sale) && resale !== undefined,
  );
  count(
    reached,
    "3805E: the sale is before 1981, line 3",
    buyer !== undefined && yearOf(sale.dateSold) < 1981,
  );
  count(
    reached,
    "3805E: other recapture is more than line 24",
    sale.otherRecaptureLeft > income && form !== undefined && sale.otherRecaptureLeft > 0,
  );
  count(reached, "3805E: other recapture on line 36", (form?.partIII?.line36 ?? 0) > 0);
}

function countExchange(
  reached: Reached,
  exchange: Exchange,
  form: ExchangeOnReturn | undefined,
): void {
  const year = yearOf(exchange.dateGivenUp);
  const { lines } = lawfulExchange(exchange);
  count(reached, "3840: the form files", form !== undefined);
  count(
    reached,
    "18032(a): not both, given up in and received outside California",
    !exchange.givenUpInCalifornia || exchange.receivedInCalifornia,
  );
  count(reached, "18032(d): the exchange is before 2014", year < 2014);
  count(reached, "3840: Annual", form?.questionB === "Annual");
  count(reached, "3840: Final", form?.questionB === "Final");
  count(
    reached,
    "1031(f)(1): a related person's disposition ends the exchange",
    form !== undefined &&
      exchange.relatedPersonOrTaxpayerDisposed &&
      !exchange.dispositionDoesNotCount,
  );
  count(
    reached,
    "1031(f)(2): the disposition does not count",
    form !== undefined && exchange.dispositionDoesNotCount,
  );
  count(reached, "18032(a): a loss is put off", form !== undefined && lines.scheduleALine8 < 0);
  count(
    reached,
    "3840: the California basis is not the federal one",
    form !== undefined && exchange.californiaBasis !== exchange.federalBasis,
  );
  count(
    reached,
    "3840: the gain is less than the money received, line 15",
    form !== undefined && lines.line14 < lines.line10 && lines.line14 >= 0,
  );
  count(reached, "3840: recapture on line 16", form !== undefined && lines.line16 > 0);
  count(
    reached,
    "3840: an excluded gain on line 8",
    form !== undefined && exchange.homeGainExcluded > 0,
  );
  count(
    reached,
    "3840: the taxpayer added cash, debt or property, line 3",
    form !== undefined &&
      exchange.cashPaid + exchange.debtsTaxpayerAssumed + exchange.otherPropertyGivenValue > 0,
  );
}

function printReached(title: string, reached: Reached): void {
  console.log(title);
  for (const [rule, found] of reached) console.log(`  ${String(found).padStart(5)}  ${rule}`);
}

/* === The forms of a return === */

type EvaluatedForm = NonNullable<ReturnType<Evaluated["forms"]["get"]>>;

/* Every copy of a form. The first is on the return; the others are made as the renderer makes them. */
function copiesOf(result: Evaluated, formId: string): EvaluatedForm[] {
  const first = result.forms.get(formId);
  if (first === undefined || !files(result, formId)) return [];
  const { copies } = getFormSpec(formId) as FormSpec;
  const shared = {
    fieldResults: new Map(
      [...result.forms].flatMap(([id, form]) =>
        id === formId ? [] : form.fields.map((each) => [each.fieldId, each.result] as const),
      ),
    ),
    formMustFiles: new Map([...result.forms].map(([id, form]) => [id, form.mustFile])),
    settling: true,
  };
  return Array.from({ length: copies?.count(result.ctx.filingInfo) ?? 1 }, (_unused, index) => {
    if (index === 0) return first;
    const filingInfo = copies?.select(result.ctx.filingInfo, index);
    return evaluateForm(formId, { ...result.ctx, filingInfo }, result.catalog, shared);
  });
}

const fieldsOf = (form: EvaluatedForm): Fields =>
  Object.fromEntries(
    form.fields.flatMap((field) => (field.result?.ok ? [[field.fieldId, field.result.value]] : [])),
  );

/* The first money line that the engine reports as a gap; the signature lines of a form are not lines. */
function gapOf(form: EvaluatedForm): string | undefined {
  for (const { fieldId, result } of form.fields) {
    const found = result as
      { ok: boolean; unsupported?: boolean; behindGap?: unknown; reason?: string } | undefined;
    if (found === undefined || found.ok || !fieldId.includes(".line.")) continue;
    if (found.unsupported === true || found.behindGap !== undefined)
      return `${fieldId}: ${found.reason ?? "no reason"}`;
  }
  return undefined;
}

const LINE_1_DESCRIPTION = /^schedule-d-ca\.\d\.line\.1[a-v]\.description$/;
/* What the forms FTB 3805E sent on. Schedule D (540) marks its rows "(FTB 3805E)", Schedule D-1 "FTB 3805E". */
function totalsOf(result: Evaluated): Totals {
  const lines = (formId: string) => linesOf(result, formId);
  const scheduleD = lines("schedule-d-ca");
  const scheduleD1 = lines("schedule-d-1");
  const rowsOfLine1 = Object.keys(scheduleD)
    .filter((id) => LINE_1_DESCRIPTION.test(id) && str(scheduleD, id).endsWith("(FTB 3805E)"))
    .map((id) => num(scheduleD, id.replace("description", "gain")));
  const rowsOfLine10 = [1, 2, 3].map((row) => {
    const id = `schedule-d-1.0.line.10_row${row}_col`;
    return str(scheduleD1, `${id}_a`) === "FTB 3805E" ? num(scheduleD1, `${id}_g`) : 0;
  });
  const added = (amounts: number[]) => amounts.reduce((total, amount) => total + amount, 0);
  return {
    scheduleDLine1: added(rowsOfLine1),
    scheduleD1Line4: num(scheduleD1, "schedule-d-1.0.line.4_section_1231_installment_gain"),
    scheduleD1Line10: added(rowsOfLine10),
    scheduleD1Line15: num(scheduleD1, "schedule-d-1.0.line.15_ordinary_gain_installment_sales"),
  };
}

const factsWith = <T>(scenario: Pick<Scenario, "facts">, prefix: string): Map<string, T> =>
  new Map(
    scenario.facts
      .filter(({ key }) => key.startsWith(prefix))
      .map(({ key, value }) => [key.slice(prefix.length), value as T]),
  );

interface FilingInfo {
  form3805ETotals?: { forms: Array<{ key: string }> };
  form3840Copies?: Array<{ exchange?: { federalKey: string }; gap?: string }>;
  form8824Totals?: {
    exchanges: Array<{
      key: string;
      realized?: { line15: number };
      recognized?: { line21?: number };
    }>;
  };
}
const infoOf = (result: Evaluated): FilingInfo => result.ctx.filingInfo as unknown as FilingInfo;

type SalePair = Checked["sales"][number];
type ExchangePair = Checked["exchanges"][number];

/* Each sale with its copy of form FTB 3805E, or a reason why the return cannot be checked. */
function salesOn(scenario: Pick<Scenario, "facts">, result: Evaluated): SalePair[] | string {
  const sales = factsWith<InstallmentSaleFactValue>(scenario, "installment_sale.");
  if (sales.size === 0) return [];
  if (!files(result, F3805E)) {
    return [...sales.values()].some((sale) => sale.california !== undefined)
      ? [...sales.values()].map((sale) => ({ facts: saleOf(sale) }))
      : "the California amounts are the federal ones, and Schedule D (540) is for differences only";
  }
  const keys = infoOf(result).form3805ETotals?.forms.map(({ key }) => key) ?? [];
  const forms = copiesOf(result, F3805E);
  const gap = forms.map(gapOf).find((reason) => reason !== undefined);
  if (gap !== undefined) return `engine gap: ${gap}`;
  return [...sales].map(([slug, value]) => {
    const facts = saleOf(value);
    const form = forms[keys.indexOf(`installment_sale.${slug}`)];
    if (form === undefined) return { facts };
    const fields = fieldsOf(form);
    const blank = blankLines3805E(fields, yearOf(value.dateSold) === TAX_YEAR, false);
    if (blank.length > 0)
      tracker.recordFail(`${slug}: blank lines of FTB 3805E: ${blank.join(", ")}`);
    return { facts, onReturn: readForm3805E(fields) };
  });
}

/* The same for each exchange and its copy of form FTB 3840. */
function exchangesOn(
  scenario: Pick<Scenario, "facts">,
  result: Evaluated,
): ExchangePair[] | string {
  const california = factsWith<CaLikeKindExchangeFactValue>(scenario, "ca_like_kind_exchange.");
  const pairs: ExchangePair[] = [];
  const copies = copiesOf(result, F3840);
  const keys = infoOf(result).form3840Copies?.map(({ exchange }) => exchange?.federalKey) ?? [];
  for (const [slug, federal] of factsWith<LikeKindExchangeFactValue>(
    scenario,
    "like_kind_exchange.",
  )) {
    const own = california.get(slug);
    if (own === undefined) return `${slug}: the engine waits for the California answers`;
    const key = `like_kind_exchange.${slug}`;
    const filed = infoOf(result).form8824Totals?.exchanges.find((each) => each.key === key);
    if (filed?.realized === undefined) return `${slug}: no Form 8824 Part III on this return`;
    const line21 = filed.recognized?.line21 ?? 0;
    const facts = exchangeOf(federal, own, { line15: filed.realized.line15, line21 }, line21);
    const form = copies[keys.indexOf(key)];
    if (form === undefined) {
      pairs.push({ facts });
      continue;
    }
    const gap = gapOf(form);
    if (gap !== undefined) return `${slug}: engine gap: ${gap}`;
    const fields = fieldsOf(form);
    const blank = blankLines3840(fields);
    if (blank.length > 0)
      tracker.recordFail(`${slug}: blank lines of FTB 3840: ${blank.join(", ")}`);
    pairs.push({ facts, onReturn: readForm3840(fields) });
  }
  return pairs;
}

const reachedByScenarios: Reached = new Map();
const outsideCalifornia: Array<[string, InstallmentSaleFactValue]> = [];

function sweepReturn(scenario: Scenario, result: Evaluated): void {
  const sales = factsWith<InstallmentSaleFactValue>(scenario, "installment_sale.");
  const exchanges = factsWith(scenario, "like_kind_exchange.");
  if (sales.size + exchanges.size === 0) return;
  if (!files(result, "form-540") && !files(result, "form-540nr")) {
    leftOut.push(`${scenario.name}: no California return`);
    for (const [slug, sale] of sales) outsideCalifornia.push([`${scenario.name}, ${slug}`, sale]);
    return;
  }
  const [saleParts, exchangeParts] = [salesOn(scenario, result), exchangesOn(scenario, result)];
  for (const reason of [saleParts, exchangeParts])
    if (typeof reason === "string") leftOut.push(`${scenario.name}: ${reason}`);
  if (typeof saleParts === "string" || typeof exchangeParts === "string") return;
  const checked: Checked = { sales: saleParts, totals: totalsOf(result), exchanges: exchangeParts };
  for (const { facts, onReturn } of saleParts) countSale(reachedByScenarios, facts, onReturn);
  for (const { facts, onReturn } of exchangeParts)
    countExchange(reachedByScenarios, facts, onReturn);
  counts.returns += 1;
  counts.sales += saleParts.filter(({ onReturn }) => onReturn !== undefined).length;
  counts.exchanges += exchangeParts.filter(({ onReturn }) => onReturn !== undefined).length;
  const found = check(checked);
  if (found.length > 0)
    tracker.recordFail(`${scenario.name}: ${found.map(describeViolation).join("; ")}`);
  else {
    tracker.recordPass();
    passing.set(scenario.name, checked);
  }
}

/* === The engine's functions on amounts that no scenario has === */

type EngineSale = { onReturn?: SaleOnReturn } | { gap: string };

/* The engine's form FTB 3805E for one sale, as it prints it: Part I in the year of sale only. */
function engineSale(value: InstallmentSaleFactValue): EngineSale {
  const form = californiaSaleForm("made-up", value, false);
  if (!filesThisYear(form)) return {};
  if (form.waits !== undefined) return { gap: `waits from line ${form.waits.from}` };
  if (form.gap !== undefined) return { gap: `gap from line ${form.gap.from}` };
  const { partI, partII, partIIILines, line19 } = form;
  if (partI === undefined || partII === undefined || line19 === undefined)
    return { gap: "no lines" };
  const printed = { ...(form.yearOfSale ? partI : {}), ...partII } as Record<
    string,
    number | undefined
  >;
  const amount = (name: string) =>
    moneyLine(form, Number(name.slice(4)), printed[name] ?? 0) as number;
  const lines = Object.fromEntries(SALE_LINES.map((name) => [name, amount(name)]));
  return {
    onReturn: {
      lines,
      line19: { digits: Math.round(line19 * 10_000), places: 4 },
      partIII: partIIILines && ({ ...partIIILines } as unknown as Lines),
    },
  };
}

/* What one form sends on, added from its own lines, so that the check below looks at the form alone. */
const checkSale = (facts: Sale, onReturn: SaleOnReturn | undefined): Violation[] => {
  const sales = [{ facts, onReturn }];
  return check({ sales, totals: lawfulTotals(sales), exchanges: [] });
};

/* Numbers that look random and are the same on every run (the mulberry32 generator). */
function numbers(seed: number) {
  let state = seed;
  const next = (): number => {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4_294_967_296;
  };
  const between = (low: number, high: number) => low + Math.floor(next() * (high - low + 1));
  return {
    between,
    chance: (share: number) => next() < share,
    pick: <T>(items: readonly T[]): T => items[between(0, items.length - 1)],
  };
}
type Numbers = ReturnType<typeof numbers>;

const EXCEPTIONS = [
  undefined,
  undefined,
  undefined,
  undefined,
  "stock_to_issuer",
  "involuntary_conversion",
  "after_death",
  "no_tax_avoidance",
] as const;

function madeUpBuyer(random: Numbers, year: number): InstallmentSaleFactValue["relatedParty"] {
  const { between, chance, pick } = random;
  const depreciable = chance(0.2);
  const resold = chance(0.8);
  return {
    name: "Buyer",
    address: "1 Main Street",
    identifyingNumber: "400-00-0000",
    marketableSecurities: chance(0.3),
    depreciableInBuyersHands: depreciable,
    section1239RelatedPerson: depreciable ? chance(0.5) : undefined,
    depreciableSaleNoTaxAvoidance: depreciable ? chance(0.5) : undefined,
    resoldThisYear: resold,
    secondDisposition: resold
      ? {
          date:
            year === 2023 && chance(0.5)
              ? pick(["2025-05-14", "2025-05-15", "2025-05-16"])
              : `2025-${pick(["01", "06", "12"])}-${pick(["10", "28"])}`,
          amountRealized: between(5_000, 900_000),
          exception: pick(EXCEPTIONS),
        }
      : undefined,
  };
}

function madeUpSale(random: Numbers): InstallmentSaleFactValue {
  const { between, chance, pick } = random;
  const year = pick([1979, 1980, 1981, 2019, 2021, 2022, 2023, 2023, 2024, 2025, 2025, 2025]);
  const later = year < TAX_YEAR;
  const price = between(10_000, 900_000);
  const share = (most: number) => between(0, Math.floor(price * most));
  const depreciation = later && chance(0.4) ? share(0.3) : undefined;
  return {
    description: "Made-up property",
    propertyCode: 4,
    dateAcquired: "1975-02-03",
    dateSold: `${year}-05-15`,
    use: "capital_asset",
    sellingPriceDeterminable: true,
    sellingPrice: price,
    liabilitiesAssumed: chance(0.5) ? share(0.9) : undefined,
    costOrOtherBasis: share(0.9),
    depreciationAllowed: depreciation,
    recaptureIncome: depreciation === undefined ? undefined : share(0.2),
    expensesOfSale: share(0.08),
    excludedGain: chance(0.2) ? Math.min(share(0.8), 250_000) : undefined,
    paymentsThisYear: chance(0.9) ? share(0.6) : 0,
    paymentsPriorYears: later ? (chance(0.15) ? price : share(0.5)) : undefined,
    paymentsTreatedAsReceivedEarlier: later && chance(0.2) ? share(0.4) : undefined,
    remainingRecapture: later && chance(0.3) ? share(0.4) : undefined,
    relatedParty: chance(0.6) ? madeUpBuyer(random, year) : undefined,
    california: chance(0.5)
      ? { noTaxAvoidanceEstablished: chance(0.5) }
      : {
          noTaxAvoidanceEstablished: false,
          costOrOtherBasis: share(0.9),
          recaptureIncome: depreciation === undefined ? undefined : share(0.2),
        },
  };
}

/*
 * The engine's roundDollars rounds to cents first, so $68,283.4979 becomes $68,283.50 and then $68,284. The
 * rule drops an amount under 50 cents (R&TC § 18623(a)(2) and (c)). Pull request #1176 fixes it. True when that
 * explains each difference: line 24 or 35 is $1 higher, from 49.5 cents or more and less than 50.
 */
function isRoundedTwice(found: Violation[], onReturn: SaleOnReturn | undefined): boolean {
  if (onReturn === undefined) return false;
  const twice = (payments: number) => {
    const cents = ((payments * onReturn.line19.digits) % 10_000) / 100;
    return cents >= 49.5 && cents < 50;
  };
  const [income, resale] = [twice(onReturn.lines.line22), twice(onReturn.partIII?.line34 ?? 0)];
  const follows: Record<string, boolean> = {
    L24: income,
    L25: income,
    L26: income,
    L35: resale,
    L36: income || resale,
    L37: income || resale,
  };
  return found.every(
    ({ clause, expected, actual }) =>
      follows[clause.split("/")[1]] === true && Math.abs(actual - expected) === 1,
  );
}

/* All payments have come, and the engine still files the form or completes Part III. It adds no income then. */
function isPaidOff(facts: Sale, found: Violation[], onReturn: SaleOnReturn | undefined): boolean {
  return (
    ruleOf("Clause__453__e__1__B__AllPaymentsReceived", facts) &&
    found.every(({ clause }) => ["453(b)/method", "453(e)/Part III"].includes(clause)) &&
    (onReturn?.partIII?.line34 ?? 0) === 0 &&
    (lawfulSale(facts).kind === "form" || onReturn?.lines.line24 === 0)
  );
}

/*
 * The module and the engine's californiaSaleForm on made-up sales. They differ in three known cases, which
 * KNOWN_DIFFERENCES shows: § 453(g), an amount that the engine rounds twice, and a sale that is paid off. Every
 * other difference is a failure, but for facts that § 453(b)(1) does not call an installment sale.
 */
function compareSales(howMany: number): void {
  const random = numbers(18_031);
  const reached: Reached = new Map();
  const outcome = {
    same: 0,
    gap: 0,
    depreciableToEntity: 0,
    paidInItsYear: 0,
    roundedTwice: 0,
    paidOff: 0,
  };
  for (let index = 0; index < howMany; index += 1) {
    const value = madeUpSale(random);
    const facts = saleOf(value);
    const engine = engineSale(value);
    if ("gap" in engine) {
      outcome.gap += 1;
      continue;
    }
    const found = checkSale(facts, engine.onReturn);
    countSale(reached, facts, engine.onReturn);
    const clauses = new Set(found.map(({ clause }) => clause));
    if (found.length === 0) outcome.same += 1;
    else if (isRoundedTwice(found, engine.onReturn)) outcome.roundedTwice += 1;
    else if (clauses.has("453(g)/method")) outcome.depreciableToEntity += 1;
    else if (
      clauses.has("453(b)/method") &&
      !ruleOf("Clause__453__b__1__PaymentAfterTheYear", facts)
    )
      outcome.paidInItsYear += 1;
    else if (isPaidOff(facts, found, engine.onReturn)) outcome.paidOff += 1;
    else
      tracker.recordFail(
        `made-up sale ${index}: ${found.map(describeViolation).join("; ")} ${JSON.stringify(value)}`,
      );
  }
  console.log(
    `Made-up sales, module and engine: ${howMany}. The same on every line: ${outcome.same}. Left out, the engine reports a gap or waits: ${outcome.gap}.`,
  );
  console.log(
    `  Known differences: ${outcome.depreciableToEntity} under § 453(g), ${outcome.roundedTwice} rounded twice, ${outcome.paidOff} with a form or a Part III after the last payment ($0).`,
  );
  console.log(
    `  No installment sale by § 453(b)(1), because it is paid in full in its year, which the engine takes as given: ${outcome.paidInItsYear}.`,
  );
  printReached("Made-up sales that reach each rule:", reached);
}

/* === Exchanges === */

const place = (inCalifornia: boolean) => ({
  inCalifornia,
  ownershipPercent: 100,
  address: "1 Main Street",
});

function madeUpExchange(random: Numbers): [LikeKindExchangeFactValue, CaLikeKindExchangeFactValue] {
  const { between, chance, pick } = random;
  const year = pick([2012, 2013, 2014, 2015, 2019, 2023, 2024, 2025, 2025, 2025]);
  const value = between(50_000, 900_000);
  const some = (share: number, most: number) => (chance(share) ? between(1, most) : undefined);
  const basis = between(0, Math.floor(value * 1.4));
  const related = chance(0.4);
  const recapture = chance(0.2);
  const federal: LikeKindExchangeFactValue = {
    givenUp: {
      description: "Land",
      dateAcquired: "2001-02-03",
      dateTransferred: `${year}-03-10`,
      use: "investment",
      adjustedBasis: basis,
      liabilitiesAssumedByOtherParty: some(0.5, 200_000),
      recapture: recapture ? { section1245Depreciation: between(1, 60_000) } : undefined,
    },
    received: {
      description: "Land",
      dateReceived: `${year}-04-10`,
      fairMarketValue: value,
      liabilitiesAssumed: some(0.5, 200_000),
    },
    cashReceived: some(0.5, 150_000),
    cashPaid: some(0.3, 90_000),
    exchangeExpenses: some(0.6, 20_000),
    otherPropertyGivenUp: chance(0.2)
      ? {
          description: "Stock",
          fairMarketValue: between(1, 50_000),
          adjustedBasis: between(0, 50_000),
          dateAcquired: "2010-01-05",
          use: "investment",
        }
      : undefined,
    otherPropertyReceived: chance(0.2)
      ? { description: "Truck", fairMarketValue: between(1, 50_000) }
      : undefined,
    section121Exclusion: chance(0.15) ? between(1, 250_000) : undefined,
    relatedParty: related
      ? {
          name: "Sister",
          relationship: "Sister",
          address: "1 Main Street",
          identifyingNumber: "400-00-0000",
          relatedPartyDisposed: chance(0.3),
          taxpayerDisposed: chance(0.2),
          exception: pick([undefined, undefined, "death", "no_tax_avoidance"] as const),
        }
      : undefined,
  };
  const california: CaLikeKindExchangeFactValue = {
    givenUp: {
      ...place(chance(0.85)),
      priorDeferredExchange: false,
      californiaAdjustedBasis: chance(0.5)
        ? Math.max(0, basis + between(-40_000, 40_000))
        : undefined,
    },
    received: place(chance(0.1)),
    recognizedIn2025: chance(0.2),
    apportionmentPercent: some(0.1, 100),
  };
  return [federal, california];
}

/* The engine's form FTB 3840 for one exchange; undefined when it does not file one. */
function engineExchange(
  federal: LikeKindExchangeFactValue,
  california: CaLikeKindExchangeFactValue,
): { onReturn?: ExchangeOnReturn; gapOnLine8?: string } {
  const inputs = makeResolverInputs({
    facts: [
      { key: "like_kind_exchange.made-up", value: federal, category: "other" },
      { key: "ca_like_kind_exchange.made-up", value: california, category: "other" },
    ],
    decisions: [{ decisionKey: "decisions.scope.must_file_ca_540", decision: true }],
  });
  const [exchange] = form3840Exchanges(inputs).filing;
  if (exchange === undefined) return {};
  const side1 = side1Of(federal);
  const type = filingTypeOf(exchange);
  if (side1.realized === undefined || side1.recognized === undefined || type === undefined)
    throw new Error("the made-up exchange has no Side 1");
  const all = { ...side1.realized, ...side1.recognized } as unknown as Record<
    string,
    number | undefined
  >;
  const side1Lines = Object.fromEntries(
    Array.from({ length: 14 }, (_unused, index) => [
      `line${index + 7}`,
      all[`line${index + 12}`] ?? 0,
    ]),
  );
  const scheduleA = Object.entries(scheduleAOf(federal, california)).map(([name, amount]) => [
    `scheduleAL${name.slice(1)}`,
    amount,
  ]);
  const line8 = line8Of(exchange, side1);
  const value = line8 !== undefined && "value" in line8 ? line8.value : 0;
  const percentage = california.apportionmentPercent;
  return {
    onReturn: {
      questionB: { initial: "Initial", annual: "Annual", final: "Final" }[
        type
      ] as ExchangeOnReturn["questionB"],
      lines: {
        ...side1Lines,
        ...Object.fromEntries(scheduleA),
        scheduleALine8: value,
        scheduleALine10: value,
        scheduleALine11:
          percentage === undefined ? 0 : percentageOf(percentBoxes(percentage, 4)).digits,
      },
    },
    gapOnLine8: line8 !== undefined && "gap" in line8 ? line8.gap : undefined,
  };
}

const checkExchange = (facts: Exchange, onReturn: ExchangeOnReturn | undefined): Violation[] =>
  check({ sales: [], totals: NO_TOTALS, exchanges: [{ facts, onReturn }] });

/* Lines 15 and 21 of Form 8824, as the federal form figures them in any year. */
function form8824Of(federal: LikeKindExchangeFactValue): { line15: number; line21: number } {
  const part = form8824PartIII(federal);
  if (!("recognized" in part)) throw new Error("Form 8824 line 21 is a gap");
  return { line15: part.realized.line15, line21: part.recognized?.line21 ?? 0 };
}

/* The lines of the engine's form that are not those of `form`, without lines 8 and 10 when they are a gap. */
const otherLines = (
  form: ExchangeOnReturn,
  engine: ExchangeOnReturn,
  line8IsGap: boolean,
): string[] =>
  EXCHANGE_LINES.filter(
    (line) =>
      form.lines[line] !== engine.lines[line] &&
      !(line8IsGap && ["scheduleALine8", "scheduleALine10"].includes(line)),
  );

/*
 * On lines 8 and 10 the engine reports a gap when the California basis changes the recognized gain; the other
 * lines are still compared then. For a former home the engine follows the instructions, so each of its lines
 * must be the module's under the two readings that the module does not choose.
 */
function compareExchanges(howMany: number): void {
  const random = numbers(3840);
  const reached: Reached = new Map();
  const outcome = { same: 0, gap: 0, homes: 0, homeGaps: 0, line8: 0, line15: 0 };
  for (let index = 0; index < howMany; index += 1) {
    const [federal, california] = madeUpExchange(random);
    const form8824 = form8824Of(federal);
    const facts = exchangeOf(federal, california, form8824, form8824.line21);
    const { onReturn, gapOnLine8 } = engineExchange(federal, california);
    const line8IsGap = gapOnLine8 !== undefined;
    countExchange(reached, facts, onReturn);
    if (facts.homeGainExcluded > 0 && onReturn !== undefined) {
      const wrong = otherLines(exchangeAsInstructed(facts), onReturn, line8IsGap);
      const changed = otherLines(lawfulExchange(facts), onReturn, line8IsGap);
      outcome.homes += 1;
      if (line8IsGap) outcome.homeGaps += 1;
      if (changed.includes("scheduleALine8")) outcome.line8 += 1;
      if (changed.includes("line15")) outcome.line15 += 1;
      if (wrong.length > 0 || !isPutOff(facts))
        tracker.recordFail(
          `made-up home ${index}: not as the instructions say on ${wrong} ${JSON.stringify([federal, california])}`,
        );
      continue;
    }
    const isLine8 = (clause: string) => clause.endsWith("A L8") || clause.endsWith("A L10");
    const found = checkExchange(facts, onReturn).filter(
      ({ clause }) => !(line8IsGap && isLine8(clause)),
    );
    if (found.length > 0)
      tracker.recordFail(
        `made-up exchange ${index}: ${found.map(describeViolation).join("; ")} ${JSON.stringify([federal, california])}`,
      );
    else if (line8IsGap) outcome.gap += 1;
    else outcome.same += 1;
  }
  console.log(
    `Made-up exchanges, module and engine: ${howMany}. The same on every line: ${outcome.same}. The same but for lines 8 and 10, where the engine reports a gap: ${outcome.gap}.`,
  );
  console.log(
    `  Former homes: ${outcome.homes}, ${outcome.homeGaps} of them with a gap on line 8. Every other engine line is what the instructions say. The law differs on line 8 in ${outcome.line8} and on line 15 in ${outcome.line15} (known differences below).`,
  );
  printReached("Made-up exchanges that reach each rule:", reached);
}

/* === The income test of § 18031.5, which no engine input reaches === */

const BASE_EXCHANGE: Exchange = {
  dateGivenUp: "2023-06-01",
  givenUpInCalifornia: true,
  receivedInCalifornia: false,
  soldInATaxableTransaction: false,
  relatedPersonOrTaxpayerDisposed: false,
  dispositionDoesNotCount: false,
  valueReceived: 100_000,
  cashReceived: 0,
  otherPropertyReceived: 0,
  debtsOtherPartyAssumed: 0,
  debtsTaxpayerAssumed: 0,
  cashPaid: 0,
  otherPropertyGivenValue: 0,
  otherPropertyGivenBasis: 0,
  exchangeExpenses: 0,
  federalBasis: 20_000,
  californiaBasis: 20_000,
  homeGainExcluded: 0,
  form8824Line15: 0,
  form8824Line21: 0,
  californiaLine21: 0,
  apportionmentPercentage: 0,
};

/* Personal property with $80,000 of gain: does § 1031 still put the gain off in California? */
const INCOME_TEST: Array<[string, string, Partial<PersonalProperty>, boolean]> = [
  [
    "single, AGI $249,999",
    "2023-06-01",
    { filingStatus: "Single", adjustedGrossIncome: 249_999 },
    true,
  ],
  [
    "single, AGI $250,000",
    "2023-06-01",
    { filingStatus: "Single", adjustedGrossIncome: 250_000 },
    false,
  ],
  [
    "married filing separately, AGI $250,000",
    "2023-06-01",
    { filingStatus: "MFS", adjustedGrossIncome: 250_000 },
    false,
  ],
  [
    "joint, AGI $499,999",
    "2023-06-01",
    { filingStatus: "MFJ", adjustedGrossIncome: 499_999 },
    true,
  ],
  [
    "joint, AGI $500,000",
    "2023-06-01",
    { filingStatus: "MFJ", adjustedGrossIncome: 500_000 },
    false,
  ],
  [
    "head of household, AGI $499,999",
    "2023-06-01",
    { filingStatus: "HOH", adjustedGrossIncome: 499_999 },
    true,
  ],
  [
    "surviving spouse, AGI $499,999",
    "2023-06-01",
    { filingStatus: "QSS", adjustedGrossIncome: 499_999 },
    true,
  ],
  [
    "single, AGI $900,000, given up on January 10, 2019",
    "2019-01-10",
    { filingStatus: "Single", adjustedGrossIncome: 900_000, dateReceived: "2019-05-01" },
    true,
  ],
  [
    "single, AGI $900,000, given up on January 11, 2019",
    "2019-01-11",
    { filingStatus: "Single", adjustedGrossIncome: 900_000, dateReceived: "2019-05-01" },
    false,
  ],
  [
    "single, AGI $900,000, received on January 10, 2019",
    "2019-03-01",
    { filingStatus: "Single", adjustedGrossIncome: 900_000, dateReceived: "2019-01-10" },
    true,
  ],
  [
    "single, AGI $100,000, given up in 2024 and received in 2025",
    "2024-12-20",
    { filingStatus: "Single", adjustedGrossIncome: 100_000, dateReceived: "2025-02-01" },
    true,
  ],
  [
    "single, AGI $100,000, received in December 2024 and given up in January 2025",
    "2025-01-20",
    { filingStatus: "Single", adjustedGrossIncome: 100_000, dateReceived: "2024-12-20" },
    false,
  ],
  [
    "single, AGI $300,000, received in December 2024 and given up in January 2025",
    "2025-01-20",
    { filingStatus: "Single", adjustedGrossIncome: 300_000, dateReceived: "2024-12-20" },
    false,
  ],
  [
    "single, AGI $100,000, received in December 2023 and given up in January 2024",
    "2024-01-20",
    { filingStatus: "Single", adjustedGrossIncome: 100_000, dateReceived: "2023-12-20" },
    true,
  ],
  [
    "single, AGI $100,000, given up in 2025",
    "2025-01-02",
    { filingStatus: "Single", adjustedGrossIncome: 100_000, dateReceived: "2025-02-01" },
    false,
  ],
];

function incomeTest(): void {
  for (const [what, dateGivenUp, personal, expected] of INCOME_TEST) {
    const personalProperty = {
      dateReceived: "2023-08-01",
      filingStatus: "Single",
      adjustedGrossIncome: 0,
      ...personal,
    } as PersonalProperty;
    const facts = { ...BASE_EXCHANGE, dateGivenUp, personalProperty };
    // With the gain put off, a return with the form and one without it both pass. Else the form is wrong.
    const withForm = checkExchange(facts, lawfulExchange(facts)).length === 0;
    const without = checkExchange(facts, undefined).length === 0;
    if (isPutOff(facts) === expected && withForm === expected && without) tracker.recordPass();
    else tracker.recordFail(`§ 18031.5, ${what}: with a form ${withForm}, without one ${without}`);
  }
  console.log(
    `§ 18031.5 on personal property, on both sides of each limit: ${INCOME_TEST.length} cases, module only (the engine has no such fact)`,
  );
}

/*
 * 26 CFR § 15a.453-1(b)(5), example 4 (https://www.ecfr.gov/current/title-26/section-15a.453-1): price $806,955,
 * basis $200,000, a payment of $500,000, "the gross profit ratio is 75.21547%", and the gain is $376,077. The
 * module takes the 7 places. With the engine's 4 places the gain is $376,100.
 */
function regulationExample(): void {
  const facts: Sale = {
    ...saleOf({ ...LOT, california: undefined, relatedParty: undefined }),
    sellingPrice: 806_955,
    californiaBasis: 200_000,
    sellingExpenses: 0,
    paymentsThisYear: 500_000,
  };
  const income = (places: number) => {
    const law = lawfulSale(facts, places);
    if (law.kind !== "form") throw new Error("the regulation's example files no form");
    return {
      digits: law.form.line19.digits,
      line24: law.form.lines.line24,
      accepted: checkSale(facts, law.form).length === 0,
    };
  };
  const [exact, engine] = [income(7), income(4)];
  if (
    exact.digits === 7_521_547 &&
    exact.line24 === 376_077 &&
    exact.accepted &&
    engine.line24 === 376_100 &&
    engine.accepted
  )
    tracker.recordPass();
  else tracker.recordFail(`the regulation's example 4: ${JSON.stringify([exact, engine])}`);
  console.log(
    `26 CFR 15a.453-1(b)(5), example 4: 0.${exact.digits} of $500,000 is $${exact.line24}; with 4 places, as the engine prints, $${engine.line24}. Both are accepted.`,
  );
}

/* The ratio 2/3 in a year after the sale: 0.666667 and 0.6667 are both right, and line 24 must follow line 19. */
function laterYearRatio(): void {
  const facts = saleOf({
    ...LOT,
    dateSold: "2023-03-14",
    sellingPrice: 300_000,
    costOrOtherBasis: 100_000,
    expensesOfSale: 0,
    paymentsThisYear: 150_000,
    paymentsPriorYears: 50_000,
    relatedParty: undefined,
    california: undefined,
  });
  const results = [
    [6, 100_000, true],
    [4, 100_005, true],
    [4, 100_000, false],
    [6, 100_005, false],
    [3, 100_050, false],
  ].map(([places, line24, accepted]) => {
    const digits = Math.round((2 / 3) * 10 ** Number(places));
    const law = lawfulSale(facts, Number(places));
    if (law.kind !== "form") throw new Error("the later year files no form");
    const lines = { ...law.form.lines, line24: Number(line24), line26: Number(line24) };
    const found = checkSale(facts, { lines, line19: { digits, places: Number(places) } });
    return (found.length === 0) === accepted;
  });
  if (results.every(Boolean)) tracker.recordPass();
  else tracker.recordFail(`the ratio 2/3 in a later year: ${results}`);
}

/* === Known differences, each with a made-up taxpayer === */

const LOT: InstallmentSaleFactValue = {
  description: "Vacant lot",
  propertyCode: 4,
  dateAcquired: "2012-05-10",
  dateSold: "2025-03-14",
  use: "capital_asset",
  sellingPriceDeterminable: true,
  sellingPrice: 300_000,
  costOrOtherBasis: 100_000,
  paymentsThisYear: 60_000,
};

/* An entity that the seller controls, and property that it can depreciate. The seller did not depreciate it. */
const TO_AN_ENTITY: InstallmentSaleFactValue = {
  ...LOT,
  description: "Building held for investment, never rented",
  relatedParty: {
    name: "Trevane Holdings LLC",
    address: "1 Main Street",
    identifyingNumber: "12-3456789",
    depreciableInBuyersHands: true,
    section1239RelatedPerson: true,
    depreciableSaleNoTaxAvoidance: false,
    resoldThisYear: false,
  },
};

/* Securities sold to a brother in 1990, not traded on an exchange (§ 453(k)(2)), and paid off by 1995. */
const PAID_OFF: InstallmentSaleFactValue = {
  ...LOT,
  description: "Securities with a market, but not on an exchange",
  dateAcquired: "1985-01-10",
  dateSold: "1990-03-14",
  sellingPrice: 100_000,
  costOrOtherBasis: 40_000,
  paymentsThisYear: 0,
  paymentsPriorYears: 100_000,
  relatedParty: {
    name: "Brother",
    address: "1 Main Street",
    identifyingNumber: "400-00-0000",
    marketableSecurities: true,
    depreciableInBuyersHands: false,
    resoldThisYear: false,
  },
};

const ROUNDED_TWICE: InstallmentSaleFactValue = { ...LOT, paymentsThisYear: 44_862 };

/* Dairy cows held 20 months: not section 1231 property (IRC § 1231(b)(3)(A)). */
const DAIRY_COWS: InstallmentSaleFactValue = {
  ...LOT,
  description: "Dairy cows",
  propertyCode: 3,
  dateAcquired: "2023-07-10",
  dateSold: "2025-03-14",
  use: "business",
  animal: "cattle_or_horse",
  nonSection1411TradeOrBusiness: false,
  sellingPrice: 80_000,
  costOrOtherBasis: 50_000,
  paymentsThisYear: 40_000,
  california: { costOrOtherBasis: 48_000 },
};

/* A former home in California, rented out before it was exchanged for a rental in Nevada. */
const FORMER_HOME: LikeKindExchangeFactValue = {
  givenUp: {
    description: "Rental house, Sacramento CA",
    dateAcquired: "2012-01-05",
    dateTransferred: "2025-04-11",
    use: "business_or_rental",
    adjustedBasis: 210_000,
  },
  received: {
    description: "Rental house, Reno NV",
    dateReceived: "2025-05-02",
    fairMarketValue: 460_000,
  },
  cashReceived: 10_000,
  section121Exclusion: 230_000,
};
const TO_NEVADA: CaLikeKindExchangeFactValue = {
  givenUp: { ...place(true), priorDeferredExchange: false },
  received: place(false),
  recognizedIn2025: false,
};

const engineLine24 = (value: InstallmentSaleFactValue): number => {
  const engine = engineSale(value);
  return "gap" in engine ? NaN : (engine.onReturn?.lines.line24 ?? 0);
};
const lawfulGain = (value: InstallmentSaleFactValue): number => {
  const law = lawfulSale(saleOf(value));
  return law.kind === "whole" ? law.gain : law.kind === "form" ? law.form.lines.line24 : 0;
};
/* One line of FTB 3840 on both sides. The California basis is the federal one when it is not stated. */
function homeLine(
  federal: LikeKindExchangeFactValue,
  line: string,
  californiaAdjustedBasis?: number,
): number[] {
  const california = { ...TO_NEVADA, givenUp: { ...TO_NEVADA.givenUp, californiaAdjustedBasis } };
  const engine = engineExchange(federal, california);
  const law = lawfulExchange(exchangeOf(federal, california, form8824Of(federal), 0));
  const isGap = engine.gapOnLine8 !== undefined && line === "scheduleALine8";
  return [isGap ? NaN : (engine.onReturn?.lines[line] ?? NaN), law.lines[line]];
}

/* Basis $210,000 for a house worth $160,000 and $150,000 of cash: more money than the $100,000 of gain. */
const HOME_FOR_CASH: LikeKindExchangeFactValue = {
  ...FORMER_HOME,
  received: { ...FORMER_HOME.received, fairMarketValue: 160_000 },
  cashReceived: 150_000,
  section121Exclusion: 60_000,
};

/* Basis $200,000, and $230,000 for California. The exclusion is less than the federal gain only. */
const HIGHER_BASIS: LikeKindExchangeFactValue = {
  ...FORMER_HOME,
  givenUp: { ...FORMER_HOME.givenUp, adjustedBasis: 200_000 },
  cashReceived: undefined,
  section121Exclusion: 250_000,
};

/* A whole return: a scenario with its sales and exchanges taken out and another sale put in. */
async function returnWith(slug: string, value: InstallmentSaleFactValue): Promise<Evaluated> {
  const base = await scenarioNamed("joline");
  const kept = base.facts.filter(({ key }) => !key.startsWith("installment_sale."));
  const row = {
    ...kept[0],
    id: slug,
    category: "capital_gains",
    key: `installment_sale.${slug}`,
    value,
  };
  return wholeReturn({ ...base, facts: [...kept, row] });
}

interface KnownDifference {
  what: string;
  why: string;
  found: () => Promise<number[]> | number[];
  amounts: [engine: number, law: number];
}

const KNOWN_DIFFERENCES: KnownDifference[] = [
  {
    what: "gain of 2025 from a building sold for $300,000 (basis $100,000, $60,000 paid) to a company the seller controls",
    why: "IRC § 453(g)(1): the installment method does not apply to property the buyer can depreciate, and all payments count in 2025. An engine error on the state forms only: form FTB 3805E and Schedule D (540) line 1 do not read the answers (3805e/sale.ts). Federal Form 6252 does, and its gap stops the whole return, so no wrong tax is filed",
    found: () => [engineLine24(TO_AN_ENTITY), lawfulGain(TO_AN_ENTITY)],
    amounts: [40_002, 200_000],
  },
  {
    what: "line 24, a payment of $44,862 at 0.6667, which is $29,909.4954",
    why: "The rule drops an amount under 50 cents (R&TC § 18623(a)(2) and (c)). The engine rounds to $29,909.50 first. Pull request #1176 fixes roundDollars; remove this entry and isRoundedTwice then",
    found: () => [engineLine24(ROUNDED_TWICE), lawfulGain(ROUNDED_TWICE)],
    amounts: [29_910, 29_909],
  },
  {
    what: "Schedule D-1 line 4, dairy cows held 20 months, line 26 of $16,000",
    why: "IRC § 1231(b)(3)(A) wants 24 months for cattle, so the gain is ordinary, on line 10. The engine uses 1 year for California (longTerm in 3805e/sale.ts), and 24 months on federal Form 4797. The law is right",
    found: async () => {
      const facts = saleOf(DAIRY_COWS);
      const totals = totalsOf(await returnWith("dairy-cows", DAIRY_COWS));
      const law = lawfulSale(facts);
      const onReturn = law.kind === "form" ? law.form : undefined;
      return [totals.scheduleD1Line4, lawfulTotals([{ facts, onReturn }]).scheduleD1Line4];
    },
    amounts: [16_000, 0],
  },
  {
    what: "FTB 3840 Schedule A line 8, a former home with $230,000 of excluded gain and $260,000 of gain",
    why: '§ 18032(a) follows gain that is put off "because of Section 1031". The engine copies Form 8824 line 24, which still holds the excluded gain (CA3840-LINE8-EXCLUDED-GAIN). No tax of 2025 depends on it',
    found: () => homeLine(FORMER_HOME, "scheduleALine8"),
    amounts: [260_000, 30_000],
  },
  {
    what: "the same line, federal basis $200,000, California basis $230,000, value $460,000 and $250,000 excluded",
    why: "IRC § 121(a) excludes gain, so no more than the $230,000 of California gain, and nothing is put off. No form is required",
    found: () => homeLine(HIGHER_BASIS, "scheduleALine8", 230_000),
    amounts: [230_000, 0],
  },
  {
    what: "FTB 3840 line 15, a former home with $100,000 of gain, $150,000 of cash and $60,000 excluded",
    why: "Rev. Proc. 2005-14, section 4.02(1): § 121 applies first, and $40,000 of gain is left (CA3840-LINE15-EXCLUDED-GAIN). The engine follows the Form 8824 instructions. Form 8824 line 20 has the same amount, so the tax of 2025 changes there",
    found: () => homeLine(HOME_FOR_CASH, "line15"),
    amounts: [90_000, 40_000],
  },
  {
    what: "number of forms FTB 3805E for securities sold to a brother in 1990 and paid off by 1995",
    why: "IRC § 453(e)(1)(B): the resale rule ends when the seller has received all payments. The engine still files the form for Part III, with no income",
    found: () => [
      Object.keys(engineSale(PAID_OFF)).length,
      lawfulSale(saleOf(PAID_OFF)).kind === "nothing" ? 0 : 1,
    ],
    amounts: [1, 0],
  },
];

async function reportKnownDifferences(): Promise<void> {
  console.log("KNOWN DIFFERENCES between the engine and the law. No scenario reaches them:");
  for (const { what, why, found, amounts } of KNOWN_DIFFERENCES) {
    const [engine, law] = await found();
    console.log(`  - ${what}: engine ${engine}, law ${law}. ${why}.`);
    if (engine !== amounts[0] || law !== amounts[1])
      tracker.recordFail(`the known difference changed or went away: ${what} (${engine}, ${law})`);
  }
}

/* === Negative tests === */

function expectClause(what: string, found: Violation[], suffix: string): void {
  tracker.recordNeg(
    found.some(({ clause }) => clause.endsWith(suffix)),
    `${what}: no violation from a clause ending in ${suffix}`,
  );
}

const saleSuffix = (name: string): string => `/L${name.slice("line".length)}`;
const exchangeSuffix = (name: string): string =>
  name.startsWith("scheduleA") ? `/A L${name.slice("scheduleALine".length)}` : saleSuffix(name);

/* Each printed line of a passing return, changed by 1,000 and by 1, and each amount it sends on. */
function changedLines(name: string): void {
  const base = passing.get(name);
  if (base === undefined) {
    tracker.recordNeg(false, `${name}, a sample for the negative tests, did not pass`);
    return;
  }
  for (const change of [1000, 1]) {
    const plus = (lines: Lines, line: string): Lines => ({
      ...lines,
      [line]: lines[line] + change,
    });
    base.sales.forEach((pair, index) => {
      const form = pair.onReturn;
      if (form === undefined) return;
      const withForm = (changed: SaleOnReturn): Violation[] =>
        check({
          ...base,
          sales: base.sales.map((each, at) =>
            at === index ? { ...pair, onReturn: changed } : each,
          ),
        });
      for (const line of SALE_LINES)
        expectClause(
          `${name} sale ${index} ${line} + ${change}`,
          withForm({ ...form, lines: plus(form.lines, line) }),
          saleSuffix(line),
        );
      for (const line of Object.keys(form.partIII ?? {}))
        expectClause(
          `${name} sale ${index} ${line} + ${change}`,
          withForm({ ...form, partIII: plus(form.partIII ?? {}, line) }),
          saleSuffix(line),
        );
      const digits = form.line19.digits + change;
      expectClause(
        `${name} sale ${index} line 19 + ${change}`,
        withForm({ ...form, line19: { ...form.line19, digits } }),
        "/L19",
      );
      expectClause(
        `${name} sale ${index} with 3 places`,
        withForm({ ...form, line19: { ...form.line19, places: 3 } }),
        "/L19 places",
      );
    });
    base.exchanges.forEach((pair, index) => {
      const form = pair.onReturn;
      if (form === undefined) return;
      for (const line of EXCHANGE_LINES)
        expectClause(
          `${name} exchange ${index} ${line} + ${change}`,
          check({
            ...base,
            exchanges: base.exchanges.map((each, at) =>
              at === index
                ? { ...pair, onReturn: { ...form, lines: plus(form.lines, line) } }
                : each,
            ),
          }),
          exchangeSuffix(line),
        );
    });
    for (const [key, suffix] of [
      ["scheduleDLine1", "(540) L1"],
      ["scheduleD1Line4", "D-1 L4"],
      ["scheduleD1Line10", "D-1 L10"],
      ["scheduleD1Line15", "D-1 L15"],
    ] as const)
      if (base.sales.length > 0)
        expectClause(
          `${name} ${key} + ${change}`,
          check({ ...base, totals: { ...base.totals, [key]: base.totals[key] + change } }),
          suffix,
        );
  }
}

/* A form left out, a form too many, and a resale left out. */
function missingForms(): void {
  const [exchange, sale] = [passing.get("ingtar"), passing.get("joline")];
  if (exchange === undefined || sale === undefined) {
    tracker.recordNeg(false, "ingtar and joline, the samples for the negative tests, did not pass");
    return;
  }
  const [{ facts, onReturn }] = exchange.exchanges;
  expectClause("no form FTB 3840", checkExchange(facts, undefined), "18032(a)/file");
  expectClause(
    "form FTB 3840 for property received in California",
    checkExchange({ ...facts, receivedInCalifornia: true }, onReturn),
    "18032(a)/file",
  );
  expectClause(
    "the wrong box of Question B",
    checkExchange(facts, { questionB: "Annual", lines: onReturn?.lines ?? {} }),
    "/Question B",
  );
  const lot = sale.sales.find(({ onReturn: form }) => form?.partIII !== undefined);
  if (lot?.onReturn === undefined) {
    tracker.recordNeg(false, "joline has no resale");
    return;
  }
  expectClause("no form FTB 3805E", checkSale(lot.facts, undefined), "453(b)/method");
  expectClause(
    "Part III left out",
    checkSale(lot.facts, { ...lot.onReturn, partIII: undefined }),
    "/Part III",
  );
  const loss = {
    ...BASE_EXCHANGE,
    dateGivenUp: "2025-06-01",
    federalBasis: 150_000,
    californiaBasis: 150_000,
  };
  expectClause(
    "no form FTB 3840 for a loss of $50,000 that is put off",
    checkExchange(loss, undefined),
    "18032(a)/file",
  );
}

/*
 * Every input decides something. Each field of a sale and of an exchange, at every level, is changed on a
 * lawful return; the check must then report the return as wrong.
 */
const RESOLD_LOT: Sale = {
  dateSold: "2023-05-15",
  use: "CapitalAsset",
  sellingPrice: 400_000,
  debtsBuyerAssumed: 100_000,
  californiaBasis: 120_000,
  californiaDepreciation: 20_000,
  sellingExpenses: 10_000,
  recaptureIncome: 15_000,
  homeGainExcluded: 30_000,
  paymentsThisYear: 40_000,
  paymentsBeforeThisYear: 50_000,
  treatedAsReceivedNotYetPaid: 5_000,
  otherRecaptureLeft: 60_000,
  buyer: {
    depreciableForBuyer: true,
    controlledEntity: true,
    saleNotToAvoidTax: true,
    marketableSecurities: true,
    resale: { date: "2025-06-10", amountRealized: 180_000, exception: "NoException" },
  },
};
const withBuyer = (change: object): Sale => ({
  ...RESOLD_LOT,
  buyer: { ...RESOLD_LOT.buyer!, ...change },
});
const withResale = (change: object): Sale =>
  withBuyer({ resale: { ...RESOLD_LOT.buyer!.resale!, ...change } });
const taxAvoidance = withBuyer({ saleNotToAvoidTax: false });
const landInTime = withResale({ date: "2025-05-15" });
const landInTimeSale: Sale = {
  ...landInTime,
  buyer: { ...landInTime.buyer!, marketableSecurities: false },
};

/* Each entry: the field, a sale, and the same sale with another answer. */
const SALE_CHANGES: Array<[string, Sale, Sale]> = [
  ...(Object.keys(RESOLD_LOT) as Array<keyof Sale>)
    .filter((key) => typeof RESOLD_LOT[key] === "number")
    .map((key): [string, Sale, Sale] => [
      key,
      RESOLD_LOT,
      { ...RESOLD_LOT, [key]: Number(RESOLD_LOT[key]) + 1000 },
    ]),
  ["dateSold", RESOLD_LOT, { ...RESOLD_LOT, dateSold: "1980-05-15" }],
  ["use", RESOLD_LOT, { ...RESOLD_LOT, use: "OrdinaryProperty" }],
  ["use", RESOLD_LOT, { ...RESOLD_LOT, use: "Section1231Property" }],
  ["buyer", RESOLD_LOT, { ...RESOLD_LOT, buyer: undefined }],
  [
    "buyer.depreciableForBuyer",
    { ...taxAvoidance, buyer: { ...taxAvoidance.buyer!, depreciableForBuyer: false } },
    taxAvoidance,
  ],
  [
    "buyer.controlledEntity",
    { ...taxAvoidance, buyer: { ...taxAvoidance.buyer!, controlledEntity: false } },
    taxAvoidance,
  ],
  ["buyer.saleNotToAvoidTax", RESOLD_LOT, taxAvoidance],
  ["buyer.marketableSecurities", RESOLD_LOT, withBuyer({ marketableSecurities: false })],
  ["buyer.resale", RESOLD_LOT, withBuyer({ resale: undefined })],
  [
    "buyer.resale.date",
    landInTimeSale,
    {
      ...landInTimeSale,
      buyer: {
        ...landInTimeSale.buyer!,
        resale: { ...landInTimeSale.buyer!.resale!, date: "2025-05-16" },
      },
    },
  ],
  ["buyer.resale.amountRealized", RESOLD_LOT, withResale({ amountRealized: 170_000 })],
  ...(["StockToTheIssuer", "InvoluntaryConversion", "AfterADeath", "NoTaxAvoidance"] as const).map(
    (exception): [string, Sale, Sale] => [
      "buyer.resale.exception",
      RESOLD_LOT,
      withResale({ exception }),
    ],
  ),
];

const RICH_EXCHANGE: Exchange = {
  ...BASE_EXCHANGE,
  cashReceived: 9_000,
  otherPropertyReceived: 3_000,
  debtsOtherPartyAssumed: 8_000,
  debtsTaxpayerAssumed: 5_000,
  cashPaid: 1_000,
  otherPropertyGivenValue: 1_500,
  otherPropertyGivenBasis: 700,
  exchangeExpenses: 2_000,
  californiaBasis: 24_000,
  homeGainExcluded: 4_000,
  form8824Line15: 10_500,
  form8824Line21: 2_500,
  californiaLine21: 7_000,
  apportionmentPercentage: 400_000,
};
const DISPOSED: Exchange = { ...RICH_EXCHANGE, relatedPersonOrTaxpayerDisposed: true };
const PERSONAL: Exchange = {
  ...RICH_EXCHANGE,
  personalProperty: {
    dateReceived: "2023-08-01",
    filingStatus: "MFJ",
    adjustedGrossIncome: 300_000,
  },
};
const personal = (change: Partial<PersonalProperty>): Exchange => ({
  ...PERSONAL,
  personalProperty: { ...PERSONAL.personalProperty!, ...change },
});
const EXCHANGE_CHANGES: Array<[string, Exchange, Exchange]> = [
  ...(Object.keys(RICH_EXCHANGE) as Array<keyof Exchange>)
    .filter((key) => typeof RICH_EXCHANGE[key] === "number")
    .map((key): [string, Exchange, Exchange] => [
      key,
      RICH_EXCHANGE,
      { ...RICH_EXCHANGE, [key]: Number(RICH_EXCHANGE[key]) + 1000 },
    ]),
  ["dateGivenUp", RICH_EXCHANGE, { ...RICH_EXCHANGE, dateGivenUp: "2013-06-01" }],
  ["givenUpInCalifornia", RICH_EXCHANGE, { ...RICH_EXCHANGE, givenUpInCalifornia: false }],
  ["receivedInCalifornia", RICH_EXCHANGE, { ...RICH_EXCHANGE, receivedInCalifornia: true }],
  [
    "soldInATaxableTransaction",
    RICH_EXCHANGE,
    { ...RICH_EXCHANGE, soldInATaxableTransaction: true },
  ],
  ["relatedPersonOrTaxpayerDisposed", RICH_EXCHANGE, DISPOSED],
  ["dispositionDoesNotCount", DISPOSED, { ...DISPOSED, dispositionDoesNotCount: true }],
  ["personalProperty", RICH_EXCHANGE, personal({ adjustedGrossIncome: 600_000 })],
  ["personalProperty.adjustedGrossIncome", PERSONAL, personal({ adjustedGrossIncome: 500_000 })],
  ["personalProperty.filingStatus", PERSONAL, personal({ filingStatus: "Single" })],
  [
    "personalProperty.dateReceived",
    personal({ adjustedGrossIncome: 600_000, dateReceived: "2019-01-10" }),
    personal({ adjustedGrossIncome: 600_000 }),
  ],
];

/* The lawful return for `facts`, as the module figures it, checked against other facts. */
function saleWithOtherFacts(facts: Sale, other: Sale): Violation[] {
  const law = lawfulSale(facts);
  if (law.kind !== "form") throw new Error("the sample sale has no form FTB 3805E");
  const own = [{ facts, onReturn: law.form }];
  if (check({ sales: own, totals: lawfulTotals(own), exchanges: [] }).length > 0)
    throw new Error("the sample sale is not lawful");
  return check({
    sales: [{ facts: other, onReturn: law.form }],
    totals: lawfulTotals(own),
    exchanges: [],
  });
}

function exchangeWithOtherFacts(facts: Exchange, other: Exchange): Violation[] {
  const form = lawfulExchange(facts);
  if (checkExchange(facts, form).length > 0) throw new Error("the sample exchange is not lawful");
  return checkExchange(other, form);
}

function everyInputDecides(): void {
  const saleFields = new Set(SALE_CHANGES.map(([field]) => field));
  const exchangeFields = new Set(EXCHANGE_CHANGES.map(([field]) => field));
  const { buyer } = RESOLD_LOT;
  const wanted = [
    ...Object.keys(RESOLD_LOT),
    ...Object.keys(buyer!).map((key) => `buyer.${key}`),
    ...Object.keys(buyer!.resale!).map((key) => `buyer.resale.${key}`),
  ].filter((field) => !saleFields.has(field));
  const wantedOfExchange = [
    ...Object.keys(PERSONAL),
    ...Object.keys(PERSONAL.personalProperty!).map((key) => `personalProperty.${key}`),
  ].filter((field) => !exchangeFields.has(field));
  tracker.recordNeg(
    wanted.length + wantedOfExchange.length === 0,
    `no test for ${[...wanted, ...wantedOfExchange]}`,
  );
  for (const [field, facts, other] of SALE_CHANGES)
    tracker.recordNeg(
      saleWithOtherFacts(facts, other).length > 0,
      `the input ${field} of a sale decides nothing`,
    );
  for (const [field, facts, other] of EXCHANGE_CHANGES)
    tracker.recordNeg(
      exchangeWithOtherFacts(facts, other).length > 0,
      `the input ${field} of an exchange decides nothing`,
    );
  console.log(
    `Inputs that decide something: ${saleFields.size} of a sale and ${exchangeFields.size} of an exchange, all of them`,
  );
}

/* === The sales of scenarios outside California === */

function compareOutsideCalifornia(): void {
  for (const [name, value] of outsideCalifornia) {
    const engine = engineSale(value);
    if ("gap" in engine) {
      console.log(`  - ${name}: the engine reports a ${engine.gap}`);
      continue;
    }
    const found = checkSale(saleOf(value), engine.onReturn);
    if (found.length === 0) tracker.recordPass();
    else tracker.recordFail(`${name}: ${found.map(describeViolation).join("; ")}`);
    console.log(
      `  - ${name}: line 24 is ${engine.onReturn?.lines.line24}, line 35 is ${engine.onReturn?.partIII?.line35 ?? "blank"}`,
    );
  }
}

async function main(): Promise<void> {
  const total = await forEachReturn(
    ["form-6252", "form-8824", F3805E, F3840],
    tracker,
    leftOut,
    sweepReturn,
  );
  console.log(`2025 scenarios: ${total}`);
  console.log(
    `Returns checked: ${counts.returns}, with ${counts.sales} forms FTB 3805E (${SALE_LINES.length + 1} lines and Part III) and ${counts.exchanges} form FTB 3840 (${EXCHANGE_LINES.length} lines and Question B)`,
  );
  printReached(
    "Forms of scenarios that reach each rule (0: only the made-up cases below reach it):",
    reachedByScenarios,
  );
  console.log(`Left out (${leftOut.length}):`);
  for (const each of leftOut) console.log(`  - ${each}`);
  console.log("Their sales, figured as if the seller lived in California:");
  compareOutsideCalifornia();
  compareSales(3000);
  compareExchanges(1500);
  incomeTest();
  regulationExample();
  laterYearRatio();
  await reportKnownDifferences();
  for (const name of ["joline", "uno", "kwamesa", "ingtar"]) changedLines(name);
  missingForms();
  everyInputDecides();
  tracker.finish("CA-18031");
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
