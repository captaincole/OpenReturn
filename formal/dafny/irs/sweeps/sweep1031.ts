/*
 * Runs the § 1031 module (Form 8824 Parts I to III) on every 2025 scenario.
 *
 * What is checked:
 *   - each like-kind exchange fact: lines 12 to 25c of its own copy of Form 8824, or that Part III is
 *     rightly blank;
 *   - each return with an exchange: the gain that Schedule D lines 4 and 11 and Form 4797 lines 5 and 16
 *     report, all exchanges together. This is where a related person's sale (§ 1031(f)(1)) shows.
 *
 * Where each `Facts` field comes from:
 *   - Scenario facts (`like_kind_exchange.*`): the dates, the amounts, the use of the property given up,
 *     the depreciation, the parts of the property received and the answers about a related person.
 *     The due date of the return is computed from the year of the transfer and the answer about an extension.
 *   - Lines of the engine: none for an exchange. For the whole return, what the four lines take from
 *     elsewhere: Form 8824 lines 35 and 36 (§ 1043, no module) and the gain of Form 4797 Part I
 *     (IRC_1231_1245_1250_BusinessSales).
 *   - Constants, because the engine asks no question. Its fact is by definition one exchange of real property
 *     held for business or investment for one other such property: both properties are real property, both are
 *     in the United States, the property received is held for business or investment, and there is one
 *     property on each side.
 *   - ASSUMED: the value and the adjusted basis of the § 1245 parts given up. The engine's fact holds their
 *     depreciation only. The sweep takes parts worth enough that the depreciation is the limit, and prints
 *     what the law gives when they are worth less (KNOWN_DIFFERENCES).
 *
 * The made cases run through the engine's own function for one exchange. They reach the rules that no
 * scenario reaches. A case that the engine reports as a gap is printed with the amount that the law taxes.
 */

import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

import engineMod from "../../../../engine/src/engine.js";
import type { LikeKindExchangeFactValue } from "../../../../engine/src/facts/index.js";
import factsMod from "../../../../engine/src/facts/index.js";
import exchangeMod from "../../../../engine/src/federal/8824/exchange.js";
import registryMod from "../../../../engine/src/registry.js";
import runScenarioMod from "../../../../engine/tests/golden/runScenario.js";
import scenariosMod from "../../../../engine/tests/scenarios/index.js";
import { hasField, num, SweepTracker } from "../../scripts/sweepHelpers.js";

const { evaluateForm } = engineMod as typeof import("../../../../engine/src/engine.js");
const { readLikeKindExchangeFacts } =
  factsMod as typeof import("../../../../engine/src/facts/index.js");
const { evaluateExchange } =
  exchangeMod as typeof import("../../../../engine/src/federal/8824/exchange.js");
const { getFormSpec } = registryMod as typeof import("../../../../engine/src/registry.js");
const { evaluateScenarioForms } =
  runScenarioMod as typeof import("../../../../engine/tests/golden/runScenario.js");
const { loadScenarios } =
  scenariosMod as typeof import("../../../../engine/tests/scenarios/index.js");

type Scenario = Awaited<ReturnType<typeof loadScenarios>>[number];
/* The declared type of evaluateScenarioForms leaves out the context that it returns. */
type Evaluated = Awaited<ReturnType<typeof evaluateScenarioForms>> & {
  ctx: Parameters<typeof evaluateForm>[1];
};
type EvaluatedForm = ReturnType<typeof evaluateForm>;
type Fields = Record<string, unknown>;

const TAX_YEAR = 2025;
const FORM = "form-8824";

/* === The compiled module === */

const here = dirname(fileURLToPath(import.meta.url));
const bundle = readFileSync(resolve(here, "../../generated/IrsChecker.js"), "utf8");
const dafny = vm.runInNewContext(
  `${bundle}\n;({ _dafny, BigNumber, IRC__1031__LikeKindExchange })`,
  {
    require: createRequire(resolve(here, "../../../package.json")),
    console,
    process,
    Buffer,
  },
);
const law = dafny.IRC__1031__LikeKindExchange;
const checks = law.__default;

/* The module counts whole dollars. A fact with cents would need another rounding, so it stops the sweep. */
function big(amount: number | undefined): unknown {
  const value = amount ?? 0;
  if (!Number.isInteger(value)) throw new Error(`An exchange fact has cents: ${value}`);
  return new dafny.BigNumber(value);
}

/* === From the engine's fact to the module's facts === */

/* The value and the basis of the § 1245 parts given up, which the engine's fact does not hold. */
interface Parts {
  value: number;
  basis: number;
}

const DAY = 86_400_000;
const daysBetween = (from: string, to: string): number =>
  (Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY;

/* § 6072(a), moved by § 7503 in 2023, and the six months of Form 4868. */
const DUE_DATES: Record<string, [due: string, extended: string]> = {
  "2022": ["2023-04-18", "2023-10-16"],
  "2023": ["2024-04-15", "2024-10-15"],
  "2024": ["2025-04-15", "2025-10-15"],
  "2025": ["2026-04-15", "2026-10-15"],
};

function dayReturnIsDue(value: LikeKindExchangeFactValue): number {
  const transferred = value.givenUp.dateTransferred;
  const dates = DUE_DATES[transferred.slice(0, 4)];
  if (dates === undefined) throw new Error(`No due date for a transfer on ${transferred}`);
  return daysBetween(transferred, value.returnExtended === true ? dates[1] : dates[0]);
}

function propertyOf(value: LikeKindExchangeFactValue): unknown {
  const { received, givenUp } = value;
  const day = (date: string): unknown => big(daysBetween(givenUp.dateTransferred, date));
  return law.ReplacementProperty.create_ReplacementProperty(
    big(received.fairMarketValue),
    true,
    law.PropertyUse.create_BusinessOrInvestment(),
    true,
    received.dateIdentified === undefined
      ? law.Identification.create_NotIdentified()
      : law.Identification.create_IdentifiedOnDay(day(received.dateIdentified)),
    day(received.dateReceived),
    big(received.section1250Value),
    big(received.section1245Value),
    big(received.section1252To1255Value),
    big(received.intangibleValue),
  );
}

/* What the property given up was worth, in a deal at arm's length. */
const valueGivenUp = (value: LikeKindExchangeFactValue): number =>
  value.received.fairMarketValue +
  (value.cashReceived ?? 0) +
  (value.otherPropertyReceived?.fairMarketValue ?? 0) +
  (value.givenUp.liabilitiesAssumedByOtherParty ?? 0) -
  (value.received.liabilitiesAssumed ?? 0) -
  (value.cashPaid ?? 0) -
  (value.otherPropertyGivenUp?.fairMarketValue ?? 0);

function recaptureOf(value: LikeKindExchangeFactValue, parts: Parts | undefined): unknown {
  const { section1245Depreciation = 0, section1250OrdinaryIfSold = 0 } =
    value.givenUp.recapture ?? {};
  if (section1245Depreciation > 0) {
    if (parts === undefined) throw new Error("The § 1245 parts need a value and a basis");
    const rest = valueGivenUp(value) - parts.value;
    return law.Recapture.create_Section1245Parts(
      ...[section1245Depreciation, parts.basis, parts.value, rest].map(big),
    );
  }
  return section1250OrdinaryIfSold > 0
    ? law.Recapture.create_AllSection1250(big(section1250OrdinaryIfSold))
    : law.Recapture.create_NoRecapture();
}

const EXCEPTIONS = {
  death: "AfterADeath",
  involuntary_conversion: "InvoluntaryConversion",
  no_tax_avoidance: "NoTaxAvoidance",
} as const;

function otherPartyOf({ relatedParty }: LikeKindExchangeFactValue): unknown {
  if (relatedParty === undefined) return law.OtherParty.create_Unrelated();
  const exception = relatedParty.exception ? EXCEPTIONS[relatedParty.exception] : "NoException";
  return law.OtherParty.create_Related(
    relatedParty.relatedPartyDisposed === true,
    relatedParty.taxpayerDisposed === true,
    relatedParty.soldIntoExchange === true,
    law.DispositionException[`create_${exception}`](),
  );
}

const factsOf = (value: LikeKindExchangeFactValue, parts?: Parts): unknown =>
  law.Facts.create_Facts(
    big(Number(value.givenUp.dateTransferred.slice(0, 4))),
    false,
    true,
    law.PropertyUse.create_BusinessOrInvestment(),
    true,
    big(value.givenUp.adjustedBasis),
    recaptureOf(value, parts),
    big(dayReturnIsDue(value)),
    dafny._dafny.Seq.of(propertyOf(value)),
    big(value.cashReceived),
    big(value.otherPropertyReceived?.fairMarketValue),
    big(value.givenUp.liabilitiesAssumedByOtherParty),
    big(value.received.liabilitiesAssumed),
    big(value.cashPaid),
    big(value.otherPropertyGivenUp?.fairMarketValue),
    big(value.otherPropertyGivenUp?.adjustedBasis),
    big(value.exchangeExpenses),
    big(value.section121Exclusion),
    otherPartyOf(value),
  );

/* === Part III === */

const LINES: ReadonlyArray<[name: string, suffix: string]> = [
  ["12", "12_fmv_other_property_given_up"],
  ["13", "13_adjusted_basis_other_property_given_up"],
  ["14", "14_gain_loss_other_property_given_up"],
  ["15", "15_cash_other_property_received"],
  ["16", "16_fmv_like_kind_property_received"],
  ["17", "17_add_lines_15_and_16"],
  ["18", "18_adjusted_basis_like_kind_given_up"],
  ["19", "19_realized_gain_loss"],
  ["20", "20_smaller_of_line_15_or_19"],
  ["21", "21_ordinary_income_recapture"],
  ["22", "22_subtract_line_21_from_20"],
  ["23", "23_recognized_gain"],
  ["24", "24_deferred_gain_loss"],
  ["25", "25_basis_like_kind_property_received"],
  ["25a", "25a_basis_section_1250_property"],
  ["25b", "25b_basis_section_1245_property"],
  ["25c", "25c_basis_intangible_property"],
];
/* The form says to leave these blank when there is no such property. They count as 0. */
const MAY_BE_BLANK = new Set(["12", "13", "14", "21", "25a", "25b", "25c"]);

/* The lines of Part III by number; no names when Part III is blank. */
type Lines = Record<string, number>;

const lineId = (suffix: string): string => `${FORM}.1.line.${suffix}`;

function readLines(fields: Fields): { lines: Lines; blank: string[] } {
  const shown = LINES.filter(([, suffix]) => hasField(fields, lineId(suffix)));
  if (shown.length === 0) return { lines: {}, blank: [] };
  return {
    lines: Object.fromEntries(LINES.map(([name, suffix]) => [name, num(fields, lineId(suffix))])),
    blank: LINES.map(([name]) => name).filter(
      (name) => !MAY_BE_BLANK.has(name) && !shown.some(([each]) => each === name),
    ),
  };
}

const partIIIOf = (lines: Lines): unknown =>
  "19" in lines
    ? law.PartIII.create_Completed(...LINES.map(([name]) => big(lines[name])))
    : law.PartIII.create_NotCompleted();

/* === Violations === */

interface Violation {
  clause: string;
  law: number;
  engine: number;
}

const textOf = (found: Violation[]): string =>
  found.map((each) => `${each.clause}: law ${each.law}, return ${each.engine}`).join("; ");

const violationsOf = (found: { length: number; [index: number]: any }): Violation[] =>
  Array.from({ length: found.length }, (_unused, index) => ({
    clause: found[index].dtor_clause.toVerbatimString(false),
    law: found[index].dtor_expected.toNumber(),
    engine: found[index].dtor_actual.toNumber(),
  }));

const checkForm = (facts: unknown, lines: Lines): Violation[] =>
  violationsOf(checks.Check__IRC__1031(facts, partIIIOf(lines)));

const checkReturn = (all: unknown[], fromOtherForms: number, onReturn: number): Violation[] =>
  violationsOf(
    checks.Check__IRC__1031__Return(
      dafny._dafny.Seq.of(...all),
      big(fromOtherForms),
      big(onReturn),
    ),
  );

/* The gain or loss of the exchange that the law takes into account in 2025. */
const gainByLaw = (facts: unknown): number =>
  checks.Clause__1031__GainOfTheYear(facts).toNumber() as number;

/* === Known differences === */

interface KnownDifference {
  why: string;
  lines: Record<string, [law: number, engine: number]>;
}

const PARTS =
  "1031-1245-PARTS-OWN-LIMIT, 26 CFR 1.1245-4(d)(4): § 1245 property received replaces the § 1245 parts first. The engine does not ask what the parts given up were worth";

const KNOWN_DIFFERENCES: Record<string, KnownDifference> = {
  "dobraine quarry-road-site, if the bins were worth $50,000": {
    why: `${PARTS}, so this return is right only if the bins were worth enough`,
    lines: { "8824 line 21": [0, 18_000], "8824 line 22": [26_000, 8_000] },
  },
  "kwamesa shed-site, if the bins were worth $50,000": {
    why: `${PARTS}, so this return is right only if the bins were worth enough`,
    lines: { "8824 line 21": [0, 18_000], "8824 line 22": [26_000, 8_000] },
  },
  "case parts for parts": {
    why: `${PARTS}. With no money, the engine recognizes gain and the law none`,
    lines: {
      "8824 line 21": [0, 35_000],
      "8824 line 23": [0, 35_000],
      "8824 line 24": [120_000, 85_000],
      "8824 line 25": [100_000, 135_000],
      "8824 line 25a": [75_000, 101_250],
      "8824 line 25b": [25_000, 33_750],
      "1031 gain on the return": [0, 35_000],
    },
  },
  "case Finley": {
    why: "1031-1250-BASIS-SPLIT, 26 CFR 1.1250-3(d)(4): the building counts for $5,000 less than its value, the recapture put off. The engine and the instructions share the basis by value",
    lines: { "8824 line 25a": [130_233, 131_250], "8824 line 25b": [44_767, 43_750] },
  },
  "case home, money above the gain": {
    why: "1031-HOME-EXCLUSION-GAIN-LEFT, Rev. Proc. 2005-14 section 4.02(1): a gain of $280,000 less $250,000 excluded leaves $30,000. The engine and the instructions tax $50,000",
    lines: {
      "8824 line 20": [30_000, 50_000],
      "8824 line 22": [30_000, 50_000],
      "8824 line 23": [30_000, 50_000],
      "8824 line 24": [250_000, 230_000],
      "8824 line 25": [180_000, 200_000],
      "1031 gain on the return": [30_000, 50_000],
    },
  },
  "case home, sister sells": {
    why: "1031-F1-EXCLUDED-GAIN: § 1031(f)(1) brings back the $30,000 put off. The engine reports all of line 24, with the $250,000 that § 121 excludes",
    lines: { "1031 gain on the return": [30_000, 280_000] },
  },
};

const tracker = new SweepTracker();
const met = new Set<string>();
const leftOut: string[] = [];
const counts = { scenarios: 0, none: 0, forms: 0, returns: 0, cases: 0, gaps: 0 };

function settleKnown(name: string, known: KnownDifference, found: Violation[]): void {
  met.add(name);
  console.log(`KNOWN DIFFERENCE ${name}: ${textOf(found)}. ${known.why}.`);
  const isListed = (each: Violation): boolean =>
    known.lines[each.clause]?.[0] === each.law && known.lines[each.clause]?.[1] === each.engine;
  const others = found.filter((each) => !isListed(each));
  const gone = Object.keys(known.lines).filter(
    (clause) => !found.some((each) => each.clause === clause),
  );
  if (others.length > 0) tracker.recordFail(`${name}: not a known difference: ${textOf(others)}`);
  if (gone.length > 0) tracker.recordFail(`${name}: the difference is gone: ${gone.join(", ")}`);
}

/* True when the return agrees with the law. */
function record(name: string, found: Violation[]): boolean {
  const known = KNOWN_DIFFERENCES[name];
  if (known !== undefined) settleKnown(name, known, found);
  else if (found.length > 0) tracker.recordFail(`${name}: ${textOf(found)}`);
  else tracker.recordPass();
  return known === undefined && found.length === 0;
}

/* === Which rules the checked exchanges reach === */

interface Checked {
  name: string;
  value: LikeKindExchangeFactValue;
  facts: unknown;
  lines: Lines;
}

const dayReceived = ({ value }: Checked): number =>
  daysBetween(value.givenUp.dateTransferred, value.received.dateReceived);
const relieved = ({ value }: Checked): number => value.givenUp.liabilitiesAssumedByOtherParty ?? 0;
const added = ({ value }: Checked): number =>
  (value.received.liabilitiesAssumed ?? 0) +
  (value.cashPaid ?? 0) +
  (value.otherPropertyGivenUp?.fairMarketValue ?? 0);
const depreciation = ({ value }: Checked): number =>
  value.givenUp.recapture?.section1245Depreciation ?? 0;
const income1250 = ({ value }: Checked): number =>
  value.givenUp.recapture?.section1250OrdinaryIfSold ?? 0;

const RULES: ReadonlyArray<[rule: string, reached: (each: Checked) => boolean]> = [
  ["§ 1031(b): the money received is the limit", ({ lines }) => lines["20"] === lines["15"]],
  [
    "§ 1031(b): the realized gain is the limit",
    ({ lines }) => lines["15"] > lines["19"] && lines["19"] > 0,
  ],
  ["§ 1031(c): a loss is not recognized", ({ lines }) => lines["19"] < 0],
  ["§ 1031(a)(3)(A): received after day 45", (each) => dayReceived(each) > 45],
  ["§ 1031(a)(3)(B): received on day 180", (each) => dayReceived(each) === 180],
  [
    "§ 1031(a)(3)(B)(ii): received after April 15, return extended",
    ({ value }) => value.returnExtended === true,
  ],
  ["liabilities net of what was added", (each) => relieved(each) > 0 && added(each) > 0],
  ["expenses reduce the money", ({ value }) => (value.exchangeExpenses ?? 0) > 0],
  [
    "expenses above the money go to basis",
    ({ value, lines }) => (value.exchangeExpenses ?? 0) > 0 && lines["15"] === 0,
  ],
  [
    "§ 1245(a)(1): the depreciation is the limit",
    (each) => depreciation(each) > 0 && each.lines["21"] === depreciation(each),
  ],
  [
    "§ 1245(b)(4): recapture above the money",
    (each) => depreciation(each) > 0 && each.lines["21"] > each.lines["20"],
  ],
  [
    "§ 1250(d)(4)(A)(i): the gain recognized is the limit",
    (each) => income1250(each) > 0 && each.lines["21"] === each.lines["20"],
  ],
  [
    "§ 1250(d)(4)(C): too little § 1250 property received",
    (each) => income1250(each) > 0 && each.lines["21"] > each.lines["20"],
  ],
  ["§ 121 exclusion", ({ value }) => (value.section121Exclusion ?? 0) > 0],
  ["a related person, no disposition", ({ value, lines }) => isQuiet(value) && "19" in lines],
  [
    "§ 1031(f)(1): a disposition that counts",
    ({ value }) => isDisposed(value) && value.relatedParty?.exception === undefined,
  ],
  [
    "§ 1031(f)(2): a disposition that does not count",
    ({ value }) => isDisposed(value) && value.relatedParty?.exception !== undefined,
  ],
];

const isDisposed = ({ relatedParty }: LikeKindExchangeFactValue): boolean =>
  relatedParty?.relatedPartyDisposed === true || relatedParty?.taxpayerDisposed === true;
const isQuiet = (value: LikeKindExchangeFactValue): boolean =>
  value.relatedParty !== undefined && !isDisposed(value);

const reachedByScenarios = new Map(RULES.map(([rule]) => [rule, 0]));
const reachedByCases = new Map(RULES.map(([rule]) => [rule, 0]));

function countRules(reached: Map<string, number>, each: Checked): void {
  for (const [rule, isReached] of RULES)
    if (isReached(each)) reached.set(rule, (reached.get(rule) ?? 0) + 1);
}

/* === The scenarios === */

const isFiled = (result: Evaluated, formId: string): boolean => {
  const mustFile = result.forms.get(formId)?.mustFile;
  return mustFile?.ok === true && mustFile.value === true;
};

const fieldsOf = (form: EvaluatedForm | undefined): Fields =>
  Object.fromEntries(
    (form?.fields ?? []).flatMap((each) =>
      each.result?.ok ? [[each.fieldId, each.result.value]] : [],
    ),
  );

/* The reason the engine gives for a line of Part III it does not figure; undefined when it gives none. */
function engineGap(form: EvaluatedForm): string | undefined {
  const ids = LINES.map(([, suffix]) => lineId(suffix));
  for (const { fieldId, result } of form.fields) {
    if (!ids.includes(fieldId) || result === undefined || result.ok) continue;
    const gap = result as { unsupported?: boolean; behindGap?: unknown; reason?: string };
    if (gap.unsupported === true || gap.behindGap !== undefined) return gap.reason ?? "no reason";
  }
  return undefined;
}

/* Every copy of Form 8824. The first is on the return; the others are made as the renderer makes them. */
function copiesOf(result: Evaluated): EvaluatedForm[] {
  const first = result.forms.get(FORM);
  if (first === undefined || !isFiled(result, FORM)) return [];
  const { copies } = getFormSpec(FORM);
  const shared = {
    fieldResults: new Map(
      [...result.forms].flatMap(([formId, form]) =>
        formId === FORM ? [] : form.fields.map((each) => [each.fieldId, each.result] as const),
      ),
    ),
    formMustFiles: new Map([...result.forms].map(([formId, form]) => [formId, form.mustFile])),
    settling: true,
  };
  return Array.from({ length: copies?.count(result.ctx.filingInfo) ?? 1 }, (_unused, index) => {
    if (index === 0) return first;
    const filingInfo = copies?.select(result.ctx.filingInfo, index);
    return evaluateForm(FORM, { ...result.ctx, filingInfo }, result.catalog, shared);
  });
}

/* The § 1245 parts of the two scenarios that have some. See ASSUMED in the header. */
const AMPLE: Parts = { value: 100_000, basis: 0 };
const NO_MORE_THAN_RECEIVED: Parts = { value: 50_000, basis: 0 };

function sweepExchange(name: string, value: LikeKindExchangeFactValue, form: EvaluatedForm) {
  const gap = engineGap(form);
  if (gap !== undefined) {
    leftOut.push(`${name}: the engine reports a gap: ${gap}`);
    return undefined;
  }
  const { lines, blank } = readLines(fieldsOf(form));
  if (blank.length > 0) tracker.recordFail(`${name}: blank lines ${blank.join(", ")}`);
  const hasParts = (value.givenUp.recapture?.section1245Depreciation ?? 0) > 0;
  const checked = { name, value, facts: factsOf(value, hasParts ? AMPLE : undefined), lines };
  counts.forms += 1;
  countRules(reachedByScenarios, checked);
  record(name, checkForm(checked.facts, lines));
  if (hasParts) {
    const facts = factsOf(value, NO_MORE_THAN_RECEIVED);
    record(`${name}, if the bins were worth $50,000`, checkForm(facts, lines));
  }
  return checked;
}

/*
 * Forms that also send a gain to Schedule D line 4 or 11. None may file, or the total is not known. An
 * installment sale of business property is the exception: Form 4797 lines 4 and 15 take all its income.
 */
const OTHER_SOURCES = ["form-4684", "form-6252", "form-6781", "form-8621"];

const isBusinessInstallmentSale = (form6252: Fields, form4797: Fields): boolean =>
  num(form6252, "form-6252.0.line.24_installment_sale_income") ===
  num(form4797, "form-4797.0.line.4_section_1231_gain_installment_sales") +
    num(form4797, "form-4797.0.line.15_ordinary_gain_installment_sales");

/* Form 4797 Part I: line 7 goes to Schedule D line 11, less the losses of earlier years on line 8. */
function gainOfForm4797PartI(fields: Fields): number {
  const line = (suffix: string): number => num(fields, `form-4797.0.line.${suffix}`);
  const gain = line("7_net_section_1231_gain_loss");
  if (gain <= 0) return 0;
  return line("8_nonrecaptured_section_1231_losses") > 0
    ? Math.max(0, line("9_line_7_minus_line_8"))
    : gain;
}

function sweepReturn(
  name: string,
  result: Evaluated,
  copies: EvaluatedForm[],
  all: Checked[],
): void {
  const filedFields = (formId: string): Fields =>
    isFiled(result, formId) ? fieldsOf(result.forms.get(formId)) : {};
  const scheduleD = filedFields("schedule-d");
  const form4797 = filedFields("form-4797");
  const others = OTHER_SOURCES.filter((formId) => isFiled(result, formId)).filter(
    (formId) =>
      formId !== "form-6252" || !isBusinessInstallmentSale(filedFields("form-6252"), form4797),
  );
  if (others.length > 0) {
    tracker.recordFail(`${name}: ${others.join(", ")} also sends a gain to Schedule D`);
    return;
  }
  const onReturn =
    num(scheduleD, "schedule-d.0.line.4_short_term_gain_other_forms") +
    num(scheduleD, "schedule-d.0.line.11_long_term_gain_other_forms") +
    num(form4797, "form-4797.0.line.5_section_1231_like_kind_exchanges") +
    num(form4797, "form-4797.0.line.16_ordinary_like_kind_exchanges");
  const partIV = copies
    .map(fieldsOf)
    .reduce(
      (sum, fields) =>
        sum +
        num(fields, lineId("35_ordinary_income_recapture")) +
        num(fields, lineId("36_subtract_line_35_from_34")),
      0,
    );
  counts.returns += 1;
  const found = checkReturn(
    all.map(({ facts }) => facts),
    partIV + gainOfForm4797PartI(form4797),
    onReturn,
  );
  record(`${name} (Schedule D and Form 4797)`, found);
}

const passing = new Map<string, Checked>();

async function sweepScenario(scenario: Scenario): Promise<void> {
  const { facts, malformedKeys } = readLikeKindExchangeFacts(scenario.facts);
  const formIds = [
    ...new Set([
      ...scenario.forms.map(({ formId }) => formId),
      ...[FORM, "schedule-d", "form-4797", ...OTHER_SOURCES],
    ]),
  ];
  const result = (await evaluateScenarioForms(scenario, formIds)) as Evaluated;
  if (malformedKeys.length > 0)
    tracker.recordFail(`${scenario.name}: malformed ${malformedKeys.join(", ")}`);
  if (facts.length === 0) {
    if (isFiled(result, FORM)) leftOut.push(`${scenario.name}: Form 8824 files with no exchange`);
    counts.none += 1;
    return;
  }
  const copies = copiesOf(result);
  if (copies.length < facts.length) {
    tracker.recordFail(`${scenario.name}: ${facts.length} exchanges, ${copies.length} forms`);
    return;
  }
  const all = facts.flatMap(({ key, value }, index) => {
    const name = `${scenario.name} ${key.slice(key.indexOf(".") + 1)}`;
    const checked = sweepExchange(name, value, copies[index]);
    if (checked !== undefined) passing.set(name, checked);
    return checked ?? [];
  });
  if (all.length === facts.length) sweepReturn(scenario.name, result, copies, all);
  else leftOut.push(`${scenario.name} (Schedule D and Form 4797): an exchange was left out`);
}

/* === Made cases, through the engine's function for one exchange === */

type Changes = Omit<Partial<LikeKindExchangeFactValue>, "givenUp" | "received"> & {
  givenUp?: Partial<LikeKindExchangeFactValue["givenUp"]>;
  received?: Partial<LikeKindExchangeFactValue["received"]>;
};

/* Investment land for investment land on one day: basis $100,000, value $220,000, a gain of $120,000. */
const swap = (changes: Changes): LikeKindExchangeFactValue => ({
  ...changes,
  givenUp: {
    description: "Land",
    dateAcquired: "2015-01-10",
    dateTransferred: "2025-03-03",
    use: "investment",
    adjustedBasis: 100_000,
    ...changes.givenUp,
  },
  received: {
    description: "Land",
    dateReceived: "2025-03-03",
    fairMarketValue: 220_000,
    ...changes.received,
  },
});

const SISTER = { name: "Sister", relationship: "Sister", address: "2 Oak Street" };
const quiet = { ...SISTER, relatedPartyDisposed: false, taxpayerDisposed: false };
const sold = { ...SISTER, relatedPartyDisposed: true, taxpayerDisposed: false };
const deferred = (dateReceived: string, dateIdentified = "2025-04-10") => ({
  dateReceived,
  dateIdentified,
});
/* D and E of 26 CFR § 1.1031(d)-2, who are Taylor and Finley of the instructions. */
const taylor = (section1245Depreciation: number): LikeKindExchangeFactValue =>
  swap({
    givenUp: {
      liabilitiesAssumedByOtherParty: 80_000,
      recapture: { section1245Depreciation },
    },
    received: { fairMarketValue: 250_000, liabilitiesAssumed: 150_000, section1250Value: 250_000 },
    cashReceived: 40_000,
  });
/* Example 1 of Rev. Proc. 2005-14: basis $190,000, a townhouse worth $460,000 and $10,000. */
const formerHome: Changes = {
  givenUp: { adjustedBasis: 190_000 },
  received: { fairMarketValue: 460_000 },
  cashReceived: 10_000,
  section121Exclusion: 250_000,
};

interface MadeCase {
  value: LikeKindExchangeFactValue;
  parts?: Parts;
  /* The engine figures no line. The amount is the gain or loss that the law taxes in 2025. */
  gapWithLaw?: number;
}

const MADE_CASES: Record<string, MadeCase> = {
  "case received on day 180": { value: swap({ received: deferred("2025-08-30") }) },
  "case received on day 181": {
    value: swap({ received: deferred("2025-08-31") }),
    gapWithLaw: 120_000,
  },
  "case received on day 200 with $40,000": {
    value: swap({
      received: { ...deferred("2025-09-19"), fairMarketValue: 180_000 },
      cashReceived: 40_000,
    }),
    gapWithLaw: 120_000,
  },
  "case identified on day 46": {
    value: swap({ received: deferred("2025-06-01", "2025-04-18") }),
    gapWithLaw: 120_000,
  },
  "case identified on day 45": {
    value: swap({ received: deferred("2025-06-01", "2025-04-17") }),
  },
  "case received on day 45, not identified": {
    value: swap({ received: { dateReceived: "2025-04-17" } }),
  },
  "case late with a loss": {
    value: swap({ givenUp: { adjustedBasis: 300_000 }, received: deferred("2025-09-19") }),
    gapWithLaw: -80_000,
  },
  "case received after April 15, no extension": {
    value: swap({
      givenUp: { dateTransferred: "2025-12-01" },
      received: deferred("2026-05-01", "2026-01-10"),
      returnExtended: false,
    }),
    gapWithLaw: 120_000,
  },
  "case received after April 15, extension": {
    value: swap({
      givenUp: { dateTransferred: "2025-12-01" },
      received: deferred("2026-05-01", "2026-01-10"),
      returnExtended: true,
    }),
  },
  "case money above the gain": {
    value: swap({ received: { fairMarketValue: 60_000 }, cashReceived: 90_000 }),
  },
  "case loss with money": {
    value: swap({ received: { fairMarketValue: 60_000 }, cashReceived: 10_000 }),
  },
  "case expenses above the money": {
    value: swap({ cashReceived: 2_000, exchangeExpenses: 5_000 }),
  },
  "case sister keeps": { value: swap({ cashReceived: 20_000, relatedParty: quiet }) },
  "case sister sells": { value: swap({ cashReceived: 20_000, relatedParty: sold }) },
  "case sister dies, then a sale": {
    value: swap({ cashReceived: 20_000, relatedParty: { ...sold, exception: "death" } }),
  },
  "case 2024 exchange, taxpayer sells in 2025": {
    value: swap({
      givenUp: { dateTransferred: "2024-06-03" },
      received: { dateReceived: "2024-06-03" },
      cashReceived: 20_000,
      relatedParty: { ...quiet, taxpayerDisposed: true },
    }),
  },
  "case 2024 exchange, nobody sells": {
    value: swap({
      givenUp: { dateTransferred: "2024-06-03" },
      received: { dateReceived: "2024-06-03" },
      relatedParty: quiet,
    }),
  },
  "case sister sold the land into the exchange": {
    value: swap({ relatedParty: { ...quiet, soldIntoExchange: true } }),
    gapWithLaw: 120_000,
  },
  "case Taylor": { value: taylor(35_000), parts: { value: 55_000, basis: 0 } },
  "case Taylor, $50,000": { value: taylor(50_000), parts: { value: 55_000, basis: 0 } },
  "case parts for parts": {
    value: swap({
      givenUp: { recapture: { section1245Depreciation: 35_000 } },
      received: { section1245Value: 55_000, section1250Value: 165_000 },
    }),
    parts: { value: 55_000, basis: 0 },
  },
  "case Finley": {
    value: swap({
      givenUp: {
        adjustedBasis: 175_000,
        liabilitiesAssumedByOtherParty: 150_000,
        recapture: { section1250OrdinaryIfSold: 35_000 },
      },
      received: {
        liabilitiesAssumed: 80_000,
        section1250Value: 165_000,
        section1245Value: 55_000,
      },
      cashPaid: 40_000,
    }),
  },
  "case building for land": {
    value: swap({
      givenUp: { recapture: { section1250OrdinaryIfSold: 35_000 } },
      received: { section1250Value: 0 },
    }),
  },
  "case home": { value: swap(formerHome) },
  "case home, money above the gain": {
    value: swap({
      ...formerHome,
      givenUp: { adjustedBasis: 200_000 },
      received: { fairMarketValue: 180_000 },
      cashReceived: 300_000,
    }),
  },
  "case home, sister sells": { value: swap({ ...formerHome, relatedParty: sold }) },
};

function runGapCase(name: string, { value }: MadeCase, expected: number): void {
  const outcome = evaluateExchange({ key: "like_kind_exchange.case", value });
  const gain = gainByLaw(factsOf(value));
  const formRefused = checkForm(factsOf(value), {}).length === 0;
  if (outcome.kind !== "gap") tracker.recordFail(`${name}: the engine figures it: ${outcome.kind}`);
  else if (gain !== expected || !formRefused)
    tracker.recordFail(`${name}: the law taxes ${gain}, expected ${expected}`);
  else {
    counts.gaps += 1;
    console.log(`GAP ${name}: the law taxes ${gain} in 2025 and has no Part III. Engine: no line.`);
  }
}

function runMadeCase(name: string, made: MadeCase): void {
  if (made.gapWithLaw !== undefined) {
    runGapCase(name, made, made.gapWithLaw);
    return;
  }
  const outcome = evaluateExchange({ key: "like_kind_exchange.case", value: made.value });
  if (outcome.kind !== "filed" || outcome.form.route.gap || outcome.form.route.waits) {
    tracker.recordFail(`${name}: the engine does not figure it: ${JSON.stringify(outcome)}`);
    return;
  }
  const { realized, recognized, basisParts, route } = outcome.form;
  const engine: Record<string, number | undefined> = {
    ...realized,
    ...recognized,
    line25a: basisParts?.section1250,
    line25b: basisParts?.section1245,
    line25c: basisParts?.intangible,
  };
  const lines: Lines =
    recognized === undefined
      ? {}
      : Object.fromEntries(LINES.map(([line]) => [line, engine[`line${line}`] ?? 0]));
  const facts = factsOf(made.value, made.parts);
  const sent = Object.values(route.amounts).reduce((sum, amount) => sum + amount, 0);
  const checked = { name, value: made.value, facts, lines };
  counts.cases += 1;
  countRules(reachedByCases, checked);
  if (record(name, [...checkForm(facts, lines), ...checkReturn([facts], 0, sent)]))
    passing.set(name, checked);
}

/* === Negative tests === */

function expectClause(name: string, found: Violation[], clause: string): void {
  tracker.recordNeg(
    found.some((each) => each.clause === clause),
    `${name}: no violation from ${clause}`,
  );
}

function sampleOf(name: string): Checked {
  const sample = passing.get(name);
  if (sample === undefined) throw new Error(`${name} did not pass, so no negative test can run`);
  return sample;
}

/* Every line of a right form, changed by $1,000 and by $1. */
function changeEachLine(name: string): void {
  const { facts, lines } = sampleOf(name);
  for (const [line] of LINES) {
    for (const change of [1_000, 1]) {
      const wrong = { ...lines, [line]: lines[line] + change };
      expectClause(`${name} ${line} + ${change}`, checkForm(facts, wrong), `8824 line ${line}`);
    }
  }
}

/* The facts that decide the exchange, changed one at a time under an unchanged return. */
function changeTheFacts(): void {
  const { value, lines } = sampleOf("gaul bastrop-land");
  const changed = (changes: Partial<LikeKindExchangeFactValue>) =>
    factsOf({ ...value, ...changes });
  const received = (changes: Partial<LikeKindExchangeFactValue["received"]>) =>
    changed({ received: { ...value.received, ...changes } });
  const partIII = "8824 Part III";
  expectClause(
    "received on day 200",
    checkForm(received({ dateReceived: "2025-11-25" }), lines),
    partIII,
  );
  expectClause(
    "identified on day 60",
    checkForm(received({ dateIdentified: "2025-07-08" }), lines),
    partIII,
  );
  const intoIt = { ...value.relatedParty!, soldIntoExchange: true };
  expectClause("(f)(4)", checkForm(changed({ relatedParty: intoIt }), lines), partIII);
  const brotherSells = changed({
    relatedParty: { ...value.relatedParty!, relatedPartyDisposed: true },
  });
  const taxed = lines["23"] + lines["14"];
  tracker.recordNeg(checkReturn([changed({})], 0, taxed).length === 0, "the right gain is refused");
  expectClause("(f)(1)", checkReturn([brotherSells], 0, taxed), "1031 gain on the return");
  const noCash = changed({ cashReceived: 0 });
  expectClause("no cash", checkForm(noCash, lines), "8824 line 15");
}

/* A failed exchange printed as if it had worked: the first defect of the earlier module. */
function lateFormTest(): void {
  const { value } = MADE_CASES["case received on day 200 with $40,000"];
  const onTime = { ...value, received: { ...value.received, ...deferred("2025-08-30") } };
  const outcome = evaluateExchange({ key: "like_kind_exchange.case", value: onTime });
  const deferredGain = outcome.kind === "filed" ? outcome.form.recognized?.line24 : undefined;
  tracker.recordNeg(deferredGain === 80_000, "the exchange on time defers $80,000");
  expectClause("late", checkReturn([factsOf(value)], 0, 40_000), "1031 gain on the return");
}

/* === Report === */

function report(): void {
  console.log(`2025 scenarios: ${counts.scenarios}. With no exchange: ${counts.none}`);
  console.log(`Exchanges with every line of Part III checked: ${counts.forms}`);
  console.log(`Returns with the gain on Schedule D and Form 4797 checked: ${counts.returns}`);
  console.log(
    `Made cases that the engine figures: ${counts.cases}. That it refuses: ${counts.gaps}`,
  );
  console.log("How many reach each rule (scenarios, made cases):");
  for (const [rule] of RULES) {
    const [scenarios, cases] = [reachedByScenarios.get(rule), reachedByCases.get(rule)];
    console.log(`  ${String(scenarios).padStart(3)} ${String(cases).padStart(3)}  ${rule}`);
  }
  console.log(`Left out (${leftOut.length}):`);
  for (const each of leftOut) console.log(`  - ${each}`);
  console.log(`Known differences, not counted as passed: ${met.size}`);
}

async function main(): Promise<void> {
  const scenarios = (await loadScenarios()).filter(({ taxYear }) => taxYear === TAX_YEAR);
  counts.scenarios = scenarios.length;
  for (const scenario of scenarios) {
    if (scenario.skip) leftOut.push(`${scenario.name}: the scenario is marked skip`);
    else await sweepScenario(scenario);
  }
  for (const [name, made] of Object.entries(MADE_CASES)) runMadeCase(name, made);
  for (const name of Object.keys(KNOWN_DIFFERENCES))
    if (!met.has(name)) tracker.recordFail(`${name}: a known difference that no check reached`);
  changeEachLine("gaul bastrop-land");
  changeEachLine("case Taylor");
  changeTheFacts();
  lateFormTest();
  report();
  tracker.finish("IRC-1031");
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
