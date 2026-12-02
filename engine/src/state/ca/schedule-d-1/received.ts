/*
 * The amounts other forms send to Schedule D-1, with California amounts:
 * FTB 3805E for lines 4, 10 and 15, and federal Form 8824 "using California
 * amounts" for lines 5 and 16 (ca-540-sched-d1-inst-2025::sec::b-special-rules::b01).
 * Both are figured from the facts alone: FTB 3805E reads Schedule D (540), which
 * reads this schedule, so this schedule cannot read FTB 3805E's resolver.
 */

import {
  exchangeSlugOf,
  makeCaLikeKindExchangeFactKey,
  readCaLikeKindExchangeFacts,
  readInstallmentSaleFacts,
  readLikeKindExchangeFacts,
  type CaLikeKindExchangeFact,
  type ExchangeRecapture,
  type LikeKindExchangeFact,
  type LikeKindExchangeFactValue,
} from "../../../facts/index.js";
import type { InstallmentAmounts } from "../../../federal/4797/lines.js";
import { routed, sendsToForm4797, type Destination } from "../../../federal/6252/totals.js";
import { form4797Receipt, type Form4797Receipt } from "../../../federal/8824/receivers.js";
import { resolve8824Info } from "../../../federal/8824/resolveInfo.js";
import { roundDollars } from "../../../money.js";
import { filingStatusOf, type ResolverInputs } from "../../../resolverInputs.js";
import { californiaAmountsDiffer } from "../3805e/lines.js";
import { californiaSaleForm, filesThisYear } from "../3805e/sale.js";

const FTB_3805E_KEY = "decisions.scope.must_file_3805e";

export interface CaliforniaInstallment {
  amounts: InstallmentAmounts;
  /* Why line 4 or line 15 is a gap; undefined when neither is. */
  gaps?: { line4?: string; line15?: string };
  /* The first gap of lines 4, 10 and 15: lines 7 to 21 are a gap with it. */
  gap?: string;
  /* The sales that send an amount here and state California amounts that differ. */
  differingKeys: string[];
}

const NO_AMOUNTS: InstallmentAmounts = { line4: [], line10: [], line15: [], waits: false };

/* Why no FTB 3805E amount can be figured: a malformed fact, or the form filed by decision with no fact. */
function installmentFactsGap(inputs: ResolverInputs): string | undefined {
  const read = readInstallmentSaleFacts(inputs.facts);
  if (read.malformedKeys.length > 0) {
    return `Malformed installment sale fact(s): ${read.malformedKeys.join(", ")}. FTB 3805E's amounts for lines 4, 10 and 15 are not known.`;
  }
  if (inputs.decisionByKey.get(FTB_3805E_KEY) === true && read.sales.length === 0) {
    return "FTB 3805E files by decision with no installment sale fact, so its amounts for lines 4, 10 and 15 are not known.";
  }
  return undefined;
}

/*
 * Lines 4, 10 and 15 (ca-3805e-inst-2025::sec::line-26-and-line-37::b01,
 * line-25-and-line-36::b01; ca-540-sched-d1-inst-2025::sec::part-ii::b01):
 * "Trade or Business Property. Enter this amount on Schedule D-1, line 4, if the
 * property was held for more than one year", else line 10; lines 25 and 36 on
 * line 15. Each FTB 3805E that files this year and sends an amount here, with
 * California's amounts (3805e/sale.ts). The routing is federal Form 6252's
 * (6252/totals.ts), whose line instructions say the same.
 *
 * DECISION (2026-12-01, by the author, schedule-d-1-1): which old sales send
 * remaining recapture to line 15. Text A, the line 15 instruction: "IRC Sections
 * 1245 and 1250 property if you are still reporting ordinary gain from sales
 * before June 7, 1984" (ca-540-sched-d1-inst-2025::sec::part-ii::b01). Text B,
 * FTB 3805E lines 25 and 36: "IRC Sections 1245 and 1250 property sold before
 * January 1, 1985" (ca-3805e-inst-2025::sec::line-25-and-line-36::b01). The
 * engine follows Text A, the line's own instruction, which the installment sale
 * fact's remainingRecapture already holds (pre-June 7, 1984 recapture).
 */
export function californiaInstallment(inputs: ResolverInputs): CaliforniaInstallment {
  const factsGap = installmentFactsGap(inputs);
  if (factsGap !== undefined) {
    return {
      amounts: NO_AMOUNTS,
      gaps: { line4: factsGap, line15: factsGap },
      gap: factsGap,
      differingKeys: [],
    };
  }
  const joint = filingStatusOf(inputs) === "married_filing_jointly";
  const forms = readInstallmentSaleFacts(inputs.facts)
    .sales.map((sale) => californiaSaleForm(sale.key, sale.value, joint))
    .filter((form) => filesThisYear(form) && sendsToForm4797(form));
  const sent = routed(forms);
  const gapOf = (line: Destination | undefined) =>
    line?.gap === undefined ? undefined : `FTB 3805E: ${line.gap}`;
  const amountsOf = (line: Destination | undefined) =>
    line === undefined || line.gap !== undefined ? [] : line.amounts;
  const lines = [sent.form4797Line4, sent.form4797Line10, sent.form4797Line15];
  const gaps = { line4: gapOf(sent.form4797Line4), line15: gapOf(sent.form4797Line15) };
  const gap = gaps.line4 ?? gapOf(sent.form4797Line10) ?? gaps.line15;
  return {
    amounts: {
      line4: amountsOf(sent.form4797Line4),
      line10: amountsOf(sent.form4797Line10),
      line15: amountsOf(sent.form4797Line15),
      waits: lines.some((line) => line?.waits === true),
    },
    gaps: gap === undefined ? undefined : gaps,
    gap,
    differingKeys: forms
      .filter((form) => californiaAmountsDiffer(form.sale))
      .map((form) => form.key),
  };
}

export interface CaliforniaExchanges {
  /* Form 8824's lines 5 and 16 amounts with the California basis and recapture, or its gap. */
  receipt: Form4797Receipt;
  /* The California exchange facts that state a basis or a recapture that changes Form 8824. */
  differingKeys: string[];
  /* The California exchange facts that must also state the California recapture. */
  waitingKeys: string[];
}

const hasRecapture = (recapture: ExchangeRecapture | undefined): boolean =>
  (recapture?.section1245Depreciation ?? 0) > 0 ||
  (recapture?.section1250OrdinaryIfSold ?? 0) > 0 ||
  recapture?.section1252To1255 === true;

interface CaliforniaExchange {
  exchange: LikeKindExchangeFact;
  californiaKey: string;
  /* The exchange with the California basis and recapture in place of the federal ones. */
  value: LikeKindExchangeFactValue;
  /* The basis differs, the federal fact has recapture, and no California recapture is stated. */
  waits: boolean;
}

/*
 * One business or rental exchange whose California fact states a basis that
 * differs (whole dollars) or a recapture. A different basis comes from different
 * depreciation, so the federal recapture of Form 8824 line 21 does not serve: with
 * federal recapture and no California recapture stated, the exchange waits for
 * the fact's californiaRecapture. An investment exchange goes to Schedule D (540),
 * not here.
 */
function californiaExchange(
  exchange: LikeKindExchangeFact,
  california: CaLikeKindExchangeFact | undefined,
): CaliforniaExchange | undefined {
  const givenUp = exchange.value.givenUp;
  const stated = california?.value.givenUp;
  if (california === undefined || stated === undefined || givenUp.use !== "business_or_rental") {
    return undefined;
  }
  const basis = stated.californiaAdjustedBasis ?? givenUp.adjustedBasis;
  const basisDiffers = roundDollars(basis) !== roundDollars(givenUp.adjustedBasis);
  if (!basisDiffers && stated.californiaRecapture === undefined) return undefined;
  return {
    exchange,
    californiaKey: california.key,
    value: {
      ...exchange.value,
      givenUp: {
        ...givenUp,
        adjustedBasis: basis,
        recapture: stated.californiaRecapture ?? givenUp.recapture,
      },
    },
    waits:
      basisDiffers && stated.californiaRecapture === undefined && hasRecapture(givenUp.recapture),
  };
}

/* The facts with each California exchange's value in place of its federal fact. */
function withCaliforniaValues(inputs: ResolverInputs, changed: CaliforniaExchange[]) {
  const byKey = new Map(changed.map((each) => [each.exchange.key, each.value]));
  const facts = inputs.facts.map((row) =>
    byKey.has(row.key) ? { ...row, value: byKey.get(row.key) } : row,
  );
  const factByKey = new Map(inputs.factByKey);
  for (const [key, value] of byKey) factByKey.set(key, value);
  return { ...inputs, facts, factByKey };
}

/*
 * Lines 5 and 16: "enter the gain or loss, if any, from federal Form 8824 (using
 * California amounts) on line 5 or line 16, whichever applies"
 * (ca-540-sched-d1-inst-2025::sec::b-special-rules::b01). Federal Form 8824's
 * arithmetic and routing (federal/8824) on the exchanges with the California
 * basis and recapture of each California exchange fact (an absent amount is the
 * federal one, as for every Schedule D-1 amount: QUESTIONS.md item 4).
 */
export function californiaExchanges(inputs: ResolverInputs): CaliforniaExchanges {
  const california = readCaLikeKindExchangeFacts(inputs.facts).facts;
  const californiaOf = (exchange: LikeKindExchangeFact) => {
    const slug = exchangeSlugOf(exchange.key);
    const key = slug === undefined ? undefined : makeCaLikeKindExchangeFactKey(slug);
    return california.find((fact) => fact.key === key);
  };
  const changed = readLikeKindExchangeFacts(inputs.facts).facts.flatMap(
    (exchange) => californiaExchange(exchange, californiaOf(exchange)) ?? [],
  );
  const totals = resolve8824Info(withCaliforniaValues(inputs, changed)).form8824Totals;
  return {
    receipt: form4797Receipt(totals),
    differingKeys: changed.map((each) => each.californiaKey),
    waitingKeys: changed.filter((each) => each.waits).map((each) => each.californiaKey),
  };
}
