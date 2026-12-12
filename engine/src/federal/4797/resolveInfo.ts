import {
  RENTAL_KEYS,
  SECTION_1231_KEYS,
  businessesOnReturn,
  farmsOnReturn,
  getForm1099SFacts,
  productionOfIncomePart,
  readBusinessPropertySaleFacts,
  readSection179RecaptureFacts,
  rentalsOnReturn,
  section179RecaptureAmount,
  type BusinessPropertySaleFact,
  type BusinessPropertySaleFactValue,
  type Form1099SFactValue,
  type Section179RecaptureFact,
} from "../../facts/index.js";
import { filingStatusOf, num, resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import { form6252TotalsOf } from "../6252/resolveInfo.js";
import { sendsToForm4797, type Destination } from "../6252/totals.js";
import { basisIncreasesBySale } from "../8582-cr/basisIncrease.js";
import { resolve8582Info } from "../8582/resolveInfo.js";
import { sellerSaleGap } from "../8594/figures.js";
import { form4797Receipt, type Form4797Receipt } from "../8824/receivers.js";
import { resolve8824Info } from "../8824/resolveInfo.js";
import { qofSection1231GapOf } from "../8997/resolveInfo.js";
import { describeItem, entityTitle, passThroughEntitiesOnReturn } from "../passThrough/items.js";
import { booleanFact, isPassiveActivity, spousePropertiesOnReturn } from "../rentals/passive.js";
import {
  NO_ACTIVITY,
  activityOf,
  form4797Activities,
  section1231ByActivity,
  type LinkedExchange,
} from "./activities.js";
import { atRiskGap, isLossRow, passiveActivityGap } from "./activityLimits.js";
import { withBusinessAtRiskLimit } from "./atRiskLimit.js";
import { casualtyFeeds, withCasualtyGap } from "./casualty.js";
import {
  employeeExpensesKeys,
  employeeVehicleRecapture,
  reachesEmployeeVehicle,
} from "./employeeVehicle.js";
import type { Form4797FilingInfo } from "./filingInfo.js";
import {
  form4797Lines,
  type Form4797Inputs,
  type Form4797Lines,
  type InstallmentAmounts,
} from "./lines.js";
import type { PassiveLimit } from "./passiveLimit.js";
import { placeProperty, saleGap, type PlacedProperty } from "./properties.js";
import { priceOf, sharedForms } from "./saleAmount.js";

export { priceOf, sharedForms };

const MUST_FILE_KEY = "decisions.scope.must_file_4797";

/*
 * What Form 6252 sends: line 26 or 37 to line 4 or line 10, line 25 or 36 to
 * line 15 (irs-4797-inst-2025::sec::installment-sales::b01;
 * irs-6252-form-2025::sec::line-26::b01). A sale's gap holds its line and the
 * summary; a sale that waits leaves lines 4 and 7–18b blank.
 */
function installmentFeeds(inputs: ResolverInputs) {
  const totals = form6252TotalsOf(inputs);
  const keys = (totals?.forms ?? []).filter(sendsToForm4797).map((form) => form.key);
  const lines = {
    line4: totals?.form4797Line4,
    line10: totals?.form4797Line10,
    line15: totals?.form4797Line15,
  };
  const gapOf = (line: Destination | undefined) =>
    line?.gap === undefined ? undefined : `Form 6252: ${line.gap}`;
  const gaps = {
    line4: gapOf(lines.line4),
    line10: gapOf(lines.line10),
    line15: gapOf(lines.line15),
  };
  const amountsOf = (line: Destination | undefined) =>
    line === undefined || line.gap !== undefined ? [] : line.amounts;
  const amounts: InstallmentAmounts = {
    line4: amountsOf(lines.line4),
    line10: amountsOf(lines.line10),
    line15: amountsOf(lines.line15),
    waits: Object.values(lines).some((line) => line?.waits === true),
  };
  const gap = gaps.line4 ?? gaps.line10 ?? gaps.line15;
  return { keys, gaps: gap === undefined ? undefined : gaps, amounts, gap };
}

/* The K-1s with a net section 1231 gain or loss, which goes in Part I (irs-4797-inst-2025::sec::line-7::b01). */
function section1231K1s(inputs: ResolverInputs, joint: boolean) {
  return passThroughEntitiesOnReturn(inputs.facts, joint).entities.flatMap((entity) => {
    const items = entity.items.filter(
      (item) => item.type === "net_section_1231_gain" && (item.amount ?? 0) !== 0,
    );
    return items.length > 0 ? [{ entity, items }] : [];
  });
}

const LINE_7_GAIN_GAP =
  "A passive rental's loss on line 2 goes on Form 4797 only as Form 8582 allows it (passiveLimit.ts), and with less of it allowed line 7 can be a gain, which goes to Schedule D line 11 (irs-4797-inst-2025::sec::line-7::b01). Schedule D, the line 8 answer and the Unrecaptured Section 1250 Gain Worksheet read Form 4797's lines before Form 8582 allocates the loss, so lines 7 to 18b are a gap.";

/*
 * The rentals on the return that are, or may be, passive activities (Form 8582
 * Parts IV and V); `certain` keeps only the ones that are.
 */
function passiveRentalKeys(inputs: ResolverInputs, joint: boolean, certain = false): Set<string> {
  const professional = booleanFact(inputs.factByKey.get(RENTAL_KEYS.realEstateProfessional));
  const passive = (value: Parameters<typeof isPassiveActivity>[0]) => {
    const answer = isPassiveActivity(value, professional);
    return certain ? answer === true : answer !== false;
  };
  return new Set(
    rentalsOnReturn(inputs.facts, joint)
      .properties.filter((each) => passive(each.value))
      .map((each) => each.key),
  );
}

/* Why a loss row's activity limit cannot be figured: the at-risk rules, then the passive rules (activityLimits.ts). */
function activityLimitGap(
  inputs: ResolverInputs,
  joint: boolean,
  placed: PlacedProperty[],
  activities: Array<string | undefined>,
): string | undefined {
  if (!placed.some(isLossRow)) return undefined;
  return (
    atRiskGap(inputs, joint, placed, activities) ??
    passiveActivityGap(inputs, joint, placed, activities, {
      passive: passiveRentalKeys(inputs, joint, true),
      form8582Files: resolve8582Info(inputs).mustFile?.["form-8582"]?.value === true,
    })
  );
}

/*
 * A loss on line 2 or 10 while Form 8582 files: "If you have an overall loss from
 * passive activities and you report a loss on an asset used in a passive activity,
 * use Form 8582 ... to see how much loss is allowed before entering it on Form 4797"
 * (irs-4797-inst-2025::sec::passive-loss-limitations::b01). A passive rental's
 * loss takes Form 8582's allowed loss at evaluation (passiveLimit.ts). A loss
 * whose activity is not answered waits; a passive business's loss is a gap
 * (activityLimitGap, before this).
 *
 * The limit can only shrink a loss. With each passive loss at 0, line 7 still
 * zero or a loss means line 7 stays a loss whatever Form 8582 allows: Schedule D
 * line 11, line 8 and the section 1250 worksheet read nothing from Form 4797, and
 * only the rows and lines 7–18b change. Otherwise lines 7–18b are a gap.
 */
function passiveLimitOf(
  inputs: ResolverInputs,
  joint: boolean,
  placed: PlacedProperty[],
  activities: Array<string | undefined>,
  lineInputs: Form4797Inputs,
): { limit?: PassiveLimit; gap?: string } {
  if (!placed.some(isLossRow)) return {};
  if (resolve8582Info(inputs).mustFile?.["form-8582"]?.value !== true) return {};
  const losing = (index: number) => isLossRow(placed[index]);
  const rentals = passiveRentalKeys(inputs, joint);
  const limited = activities.map((each, index) =>
    losing(index) && each !== undefined && rentals.has(each) ? each : undefined,
  );
  const open = (index: number) => losing(index) && activities[index] === undefined;
  const waits = placed.some((_, index) => open(index));
  if (!waits && limited.every((each) => each === undefined)) return {};
  const mayShrink = (index: number) => limited[index] !== undefined || open(index);
  const bound = form4797Lines({
    ...lineInputs,
    properties: placed.map((each, index) =>
      each.part === "part_iii" || !mayShrink(index)
        ? each
        : { ...each, row: { ...each.row, gainOrLoss: 0 } },
    ),
  });
  if ((bound.line7 ?? 0) > 0) return { gap: LINE_7_GAIN_GAP };
  return { limit: { inputs: lineInputs, activities: limited, waits } };
}

/*
 * Why lines 7–18b cannot be figured: a K-1 section 1231 item, or a Form 8824
 * amount the engine cannot carry. A Form 6252 gap is the resolver's next choice.
 */
function summaryGap(
  inputs: ResolverInputs,
  joint: boolean,
  exchangeGap: string | undefined,
): string | undefined {
  const k1s = section1231K1s(inputs, joint).map(
    ({ entity, items }) => `${entityTitle(entity)}: ${items.map(describeItem).join(", ")}`,
  );
  if (k1s.length > 0) {
    return `${k1s.join("; ")} goes in Part I (irs-4797-inst-2025::sec::line-7::b01), and the engine has no route for a K-1 section 1231 item.`;
  }
  return exchangeGap;
}

/* A sale with no stated price whose Form 1099-S also reports another sale. */
function sharedFormGap(sales: BusinessPropertySaleFact[], shared: Set<string>) {
  const sale = sales.find(
    ({ value }) => value.grossSalesPrice === undefined && shared.has(value.form1099SKey ?? ""),
  );
  return sale === undefined
    ? undefined
    : `${sale.value.description}: its Form 1099-S also reports another property's sale, and the amount realized is split between them by fair market value (depreciable-property-and-other-property::b01); the sale states no price of its own.`;
}

/* Line 1a: box 2 of each Form 1099-S a sale names, each form once (irs-4797-inst-2025::sec::line-1a::b01). */
export function reportedProceeds(
  sales: BusinessPropertySaleFact[],
  forms: Map<string, Form1099SFactValue>,
) {
  const named = new Set(sales.flatMap((sale) => sale.value.form1099SKey ?? []));
  return [...named].flatMap((key) => {
    const form = forms.get(key);
    return form === undefined ? [] : [form.box2];
  });
}

/* The businessIds and farmIds of the Schedule C businesses and Schedule F farms on this return. */
function scheduleIdsOnReturn(inputs: ResolverInputs, joint: boolean) {
  const idOf = (key: string) => key.split(".")[1] ?? "";
  return {
    employeeKeys: employeeExpensesKeys(inputs.facts),
    businessIds: new Set(
      businessesOnReturn(inputs.facts, joint).businesses.map((each) => idOf(each.key)),
    ),
    farmIds: new Set(farmsOnReturn(inputs.facts, joint).farms.map((each) => idOf(each.key))),
  };
}

/* Line 35 reaches a Schedule C business, a Schedule F farm, or an employee's car (Schedule 1 line 8z) on this return. */
function reachesSchedule(
  recapture: Section179RecaptureFact,
  ids: ReturnType<typeof scheduleIdsOnReturn>,
) {
  const { value } = recapture;
  return (
    (value.businessId !== undefined && ids.businessIds.has(value.businessId)) ||
    (value.farmId !== undefined && ids.farmIds.has(value.farmId)) ||
    reachesEmployeeVehicle(recapture, ids.employeeKeys)
  );
}

/* Line 35 reaches only a Schedule C business or a Schedule F farm on this return; any other recapture is a gap for its column. */
function partIVGaps(
  recaptures: Section179RecaptureFact[],
  ids: ReturnType<typeof scheduleIdsOnReturn>,
) {
  const gapFor = (column: string) => {
    const lost = recaptures.filter(
      (each) => each.value.column === column && !reachesSchedule(each, ids),
    );
    return lost.length === 0
      ? undefined
      : `${lost.map(({ value }) => value.description).join(", ")}: line 35 goes on the schedule that took the deduction (irs-4797-inst-2025::sec::line-35::b01); the engine carries it only to a Schedule C business, a Schedule F farm or an employee's car on Form 2106 on this return.`;
  };
  const gaps = { section179: gapFor("section_179"), section280f: gapFor("section_280f") };
  return gaps.section179 || gaps.section280f ? gaps : undefined;
}

/*
 * Why the return's income leaves out part of line 35: a recapture that reaches
 * no schedule on this return, or the part of a property's recapture
 * attributable to the production of income, which line 35 allocates "to the
 * appropriate schedules" (irs-4797-inst-2025::sec::line-35::b01) and the engine
 * carries to none. Schedule 1 line 4 shows it (receivers.ts), so total income
 * is never figured without the recapture.
 */
function partIVIncomeGap(
  recaptures: Section179RecaptureFact[],
  ids: ReturnType<typeof scheduleIdsOnReturn>,
): string | undefined {
  const lost = recaptures.filter(
    (each) =>
      section179RecaptureAmount(each.value) > 0 &&
      (!reachesSchedule(each, ids) || productionOfIncomePart(each.value) > 0),
  );
  if (lost.length === 0) return undefined;
  return `Form 4797 line 35: ${lost.map(({ value }) => value.description).join(", ")}: the recapture, or its part attributable to the production of income, goes as other income on the schedule that took the deduction (irs-4797-inst-2025::sec::line-35::b01), and the engine carries it only to a Schedule C business, a Schedule F farm or an employee's car on Form 2106 on this return. Total income would leave it out.`;
}

/*
 * Who files: a sale or exchange of business property, a K-1 section 1231 item,
 * a recapture when business use drops to 50% or less
 * (irs-4797-inst-2025::sec::general-instructions::b01,
 * ::where-to-make-first-entry-for-certain-items::b04), a Form 6252 amount for
 * line 4, 10 or 15 (installmentFeeds), a Form 8824 amount for line 5 or 16
 * (8824/receivers.ts), or the seller's Form 8594 of a business's assets
 * (8594/figures.ts). The explicit decision still wins.
 */
/*
 * The sales with the basis increase of a Form 8582-CR Part VI election: "increase
 * the basis of the credit property immediately before the disposition"
 * (irs-8582cr-inst-2025::sec::line-38::b01), so line 21 and column (f) take it.
 */
function withBasisIncreases(
  read: ReturnType<typeof readBusinessPropertySaleFacts>,
  facts: ResolverInputs["facts"],
): ReturnType<typeof readBusinessPropertySaleFacts> {
  const increases = basisIncreasesBySale(facts);
  if (increases.size === 0) return read;
  const sales = read.sales.map((sale) => {
    const increase = increases.get(sale.key);
    if (increase === undefined) return sale;
    return {
      ...sale,
      value: { ...sale.value, costOrOtherBasis: sale.value.costOrOtherBasis + increase },
    };
  });
  return { ...read, sales };
}

function mustFile4797(inputs: ResolverInputs, joint: boolean, exchangeKeys: string[]) {
  const seller = sellerSaleGap(inputs.facts);
  const sellerKeys = seller?.keys ?? [];
  const sales = withBasisIncreases(readBusinessPropertySaleFacts(inputs.facts), inputs.facts);
  const recaptures = readSection179RecaptureFacts(inputs.facts);
  const k1Keys = section1231K1s(inputs, joint).map(({ entity }) => entity.key);
  const installment = installmentFeeds(inputs);
  const casualty = casualtyFeeds(inputs);
  const keys = [
    ...sales.sales.map((sale) => sale.key),
    ...sales.malformedKeys,
    ...recaptures.recaptures.map((each) => each.key),
    ...recaptures.malformedKeys,
    ...k1Keys,
    ...installment.keys,
  ];
  const resolution = resolveMustFile(inputs.decisionByKey, {
    explicitKey: MUST_FILE_KEY,
    fallbacks: [
      {
        rule: `fallback: ${keys.length} business property sale, K-1 section 1231, Part IV recapture or Form 6252 installment sale fact(s)`,
        value: keys.length > 0,
        triggeredByFactKeys: keys,
      },
      {
        rule: `fallback: ${exchangeKeys.length} like-kind exchange(s) for line 5 or 16 (Form 8824)`,
        value: exchangeKeys.length > 0,
        triggeredByFactKeys: exchangeKeys,
      },
      {
        rule: `fallback: ${sellerKeys.length} sale(s) of a business's assets as the seller (Form 8594)`,
        value: sellerKeys.length > 0,
        triggeredByFactKeys: sellerKeys,
      },
      // MANUAL EDIT: Form 4684 line 39 goes on line 3, with no other place (4797/casualty.ts).
      {
        rule: "fallback: a Form 4684 line 39 casualty or theft gain (line 3)",
        value: casualty.requiresForm4797,
        triggeredByFactKeys: casualty.requiresForm4797 ? casualty.keys : [],
      },
    ],
  });
  const casualtyCount = casualty.amounts === undefined ? 0 : casualty.keys.length;
  const factCount = keys.length + exchangeKeys.length + casualtyCount;
  // The seller's Form 8594 has no amount of its own here: it is the gap of the lines that take the sale.
  const noFacts = seller?.gap ?? NO_FACTS;
  return {
    resolution,
    sales,
    recaptures,
    installment,
    casualty,
    factCount,
    noFacts,
    sellerGap: seller?.gap,
  };
}

const NO_FACTS =
  "Form 4797 files by decision, but no business property sale, K-1 section 1231, Part IV recapture, installment sale or like-kind exchange fact gives its amounts.";

/*
 * The activity each sale names when it is on this return (a Schedule C business,
 * a rental property), or NO_ACTIVITY. A sale that names none while the return
 * has a business or a rental, or names one not on the return, is unanswered:
 * Cade asks for the sale again. With neither on the return, a sale that names
 * none is NO_ACTIVITY.
 */
function saleActivities(
  inputs: ResolverInputs,
  joint: boolean,
  sales: Array<{
    key: string;
    value: Pick<BusinessPropertySaleFactValue, "businessId" | "rentalId">;
  }>,
) {
  const onReturn = new Set([
    ...businessesOnReturn(inputs.facts, joint).businesses.map((each) => each.key),
    ...rentalsOnReturn(inputs.facts, joint).properties.map((each) => each.key),
  ]);
  const activities = sales.map((sale) => {
    const named = activityOf(sale.value);
    if (named === undefined) return onReturn.size === 0 ? NO_ACTIVITY : undefined;
    return named === NO_ACTIVITY || onReturn.has(named) ? named : undefined;
  });
  const unanswered = sales.flatMap((sale, index) =>
    activities[index] === undefined ? [sale.key] : [],
  );
  return { activities, unanswered };
}

/* The gap for every activity's amounts: no line of the form is figured. */
function activitiesGap(activities: Array<string | undefined>, gap: string, waiting: boolean) {
  const keys = [...new Set(activities.flatMap((each) => each ?? []))];
  return {
    amounts: keys.map((key) => ({ key, ordinary: 0, total: 0 })),
    ordinaryGap: gap,
    totalGap: gap,
    waiting,
  };
}

/*
 * The activity of each Form 8824 exchange with a line 5 or 16 amount, named on
 * the exchange's property given up the way a sale names one (saleActivities).
 */
function exchangeActivities(inputs: ResolverInputs, joint: boolean, receipt: Form4797Receipt) {
  const named = saleActivities(
    inputs,
    joint,
    receipt.activities.map((each) => ({ key: each.key, value: each.value.givenUp })),
  );
  const linked: LinkedExchange[] = receipt.activities.flatMap((each, index) => {
    const activity = named.activities[index];
    return activity === undefined
      ? []
      : [{ activity, section1231: each.section1231, ordinary: each.ordinary }];
  });
  return { ...named, linked };
}

/* Each activity's amounts on the figured form; the summary gap holds the ordinary ones. */
function activitiesOf(
  placed: PlacedProperty[],
  activities: Array<string | undefined>,
  lines: Form4797Lines,
  summary: string | undefined,
  exchanges: ReturnType<typeof exchangeActivities>,
) {
  const linked = placed.flatMap((each, index) => {
    const activity = activities[index];
    return activity === undefined ? [] : [{ ...each, activity }];
  });
  const figured = form4797Activities(linked, lines, exchanges.linked);
  const waiting =
    activities.includes(undefined) || exchanges.unanswered.length > 0 || lines.waitsForLine8;
  const section1231 = section1231ByActivity(linked, exchanges.linked);
  return { ...figured, ordinaryGap: summary ?? figured.ordinaryGap, waiting, section1231 };
}

/* The section 1250 properties of Part III, for the Unrecaptured Section 1250 Gain Worksheet lines 1–3. */
function section1250Properties(placed: PlacedProperty[]) {
  return placed.flatMap((each) =>
    each.part === "part_iii" && each.kind === "section_1250"
      ? [
          {
            line22: each.column.line22,
            line24: each.column.line24,
            line26g: each.column.line26g ?? 0,
          },
        ]
      : [],
  );
}

/*
 * QBI takes an activity's ordinary amounts from the resolver's lines, which keep
 * each passive loss in full, so with a limited loss they are a gap (qbi/form4797.ts).
 */
function qbiGapOf(limit: PassiveLimit | undefined): string | undefined {
  return limit === undefined
    ? undefined
    : "A passive rental's loss on line 2 or 10 takes Form 8582's allowed loss at evaluation (passiveLimit.ts), and QBI reads the loss in full, so the ordinary amounts are not known.";
}

export function resolve4797Info(inputs: ResolverInputs): Form4797FilingInfo {
  const joint = spousePropertiesOnReturn(filingStatusOf(inputs));
  const receipt = form4797Receipt(resolve8824Info(inputs).form8824Totals);
  const { resolution, sales, recaptures, installment, casualty, factCount, noFacts, sellerGap } =
    mustFile4797(inputs, joint, receipt.keys);
  const filed: Form4797FilingInfo = { mustFile: { "form-4797": resolution } };
  if (resolution.value !== true) return filed;
  const { activities, unanswered: unansweredSales } = saleActivities(inputs, joint, sales.sales);
  const exchanges = exchangeActivities(inputs, joint, receipt);
  const unanswered = [...unansweredSales, ...exchanges.unanswered];
  const asks = { "form-4797": unanswered };
  const waiting = unanswered.length > 0;
  const malformed = [...sales.malformedKeys, ...recaptures.malformedKeys];
  const forms = getForm1099SFacts(inputs.facts);
  const shared = sharedForms(sales.sales);
  const gap =
    (factCount === 0 ? noFacts : undefined) ??
    (malformed.length > 0 ? `Malformed Form 4797 fact(s): ${malformed.join(", ")}.` : undefined) ??
    sharedFormGap(sales.sales, shared) ??
    sales.sales.map((sale) => saleGap(sale.value, priceOf(sale, forms, shared))).find(Boolean);
  if (gap) {
    return {
      ...filed,
      form4797Gap: gap,
      form4797Activities: activitiesGap([...activities, ...exchanges.activities], gap, waiting),
      missingInputs: asks,
    };
  }
  const inFull = sales.sales.map((sale) =>
    placeProperty(sale.value, priceOf(sale, forms, shared) ?? 0),
  );
  // A business with some investment not at risk: Form 6198 allows part of its loss rows (atRiskLimit.ts).
  const atRisk = withBusinessAtRiskLimit(inputs, joint, inFull, activities);
  const placed = atRisk.placed;
  const lineInputs: Form4797Inputs = {
    properties: placed,
    atRiskWaits: atRisk.waitsOn.length > 0,
    reportedProceeds: reportedProceeds(sales.sales, forms),
    nonrecapturedLosses: num(inputs, SECTION_1231_KEYS.nonrecapturedLosses),
    recaptures: recaptures.recaptures.map((each) => each.value),
    installment: installment.amounts,
    likeKindExchanges: { line5: receipt.line5, line16: receipt.line16 },
    casualty: casualty.amounts,
  };
  const lines = form4797Lines(lineInputs);
  const passive = passiveLimitOf(inputs, joint, placed, activities, lineInputs);
  const scheduleIds = scheduleIdsOnReturn(inputs, joint);
  // A QOF deferral or inclusion of section 1231 gain is a line 2 row the engine does not print (8997).
  const summary =
    sellerGap ??
    summaryGap(inputs, joint, receipt.gap) ??
    installment.gap ??
    casualty.gap ??
    atRisk.gap ??
    activityLimitGap(inputs, joint, placed, activities) ??
    passive.gap ??
    qofSection1231GapOf(inputs);
  // A Form 6252 sale that waits is asked on Form 6252; line 8 is asked only for its own wait.
  const asksLine8 =
    lines.waitsForLine8 &&
    !installment.amounts.waits &&
    !casualty.amounts?.waits &&
    !lineInputs.atRiskWaits;
  return {
    ...filed,
    form4797: lines,
    form4797PassiveLimit: summary === undefined ? passive.limit : undefined,
    form4797SummaryGap: summary,
    form4797ExchangeGap: receipt.gap,
    form4797InstallmentGaps: installment.gaps,
    form4797Activities: withCasualtyGap(
      activitiesOf(placed, activities, lines, summary ?? qbiGapOf(passive.limit), exchanges),
      lines.line3 === undefined && lines.line14 === undefined ? undefined : casualty.amounts,
    ),
    form4797CasualtyGap: casualty.gap,
    form4797PartIVGap: partIVGaps(recaptures.recaptures, scheduleIds),
    form4797IncomeGap: partIVIncomeGap(recaptures.recaptures, scheduleIds),
    // An employee's car: line 35 goes on Schedule 1 line 8z (employeeVehicle.ts, decision 4797-1).
    form4797EmployeeRecapture: employeeVehicleRecapture(
      recaptures.recaptures,
      scheduleIds.employeeKeys,
    ),
    form4797Section1250: section1250Properties(placed),
    missingInputs: {
      "form-4797": [
        ...unanswered,
        ...atRisk.waitsOn,
        ...(asksLine8 ? [SECTION_1231_KEYS.nonrecapturedLosses] : []),
      ],
    },
  };
}
