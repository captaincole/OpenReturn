/*
 * Shares a taxpayer got from their employer and sold. Their value at vesting is
 * already in the wages on the W-2, and the broker leaves it out of box 1e: "You
 * cannot increase initial basis for income recognized upon ... the vesting or
 * exercise of other equity-based compensation arrangements granted or acquired
 * after 2013" (irs-1099b-inst-2025::sec::box-1e-cost-or-other-basis::b09). So a
 * printed basis of $0 is a question, not an answer.
 *
 * Until the taxpayer answers, the $0 stands in the assumptions table under the
 * sale's `.reported_basis` key. An assumption in use keeps the return from being
 * ready to file. The answer is the fact with that key (recordEmployerShares.ts).
 * The engine reads box 1e first, so the row changes no line.
 */

import {
  makeReportedBasisFactKey,
  type Form8949Box,
  type TradeFactValue,
} from "@openreturn/engine/facts";
import { z } from "zod";
import type { Scope } from "../../db/appDb";
import { listAssumptions, recordAssumptions } from "../../db/assumptions";
import { listFactsByKeys, type TaxFactRow } from "../../db/taxFacts";
import { recordIngestFact, type IngestCtx } from "./ingestShared";

export const RECORD_EMPLOYER_SHARES = "record-employer-shares";

const REPORTED_BASIS_SUFFIX = ".reported_basis";

/* A share sale whose form prints a basis of $0, with no code B correction on it yet. */
export const mayLeaveOutWages = (trade: TradeFactValue): boolean =>
  trade.costBasis === 0 &&
  trade.noShareCount !== true &&
  trade.adjustmentCode?.toUpperCase().includes("B") !== true;

const BASIS_NOT_REPORTED: ReadonlySet<unknown> = new Set<Form8949Box>([
  "partI.boxB",
  "partII.boxE",
]);

/*
 * The sale with code B. Box A or D: "enter the basis shown on Form 1099-B ...
 * in column (e), even though that basis is incorrect. Correct the error by
 * entering an adjustment in column (g)". Box B or E: "enter the correct basis in
 * column (e), and enter -0- in column (g)" (irs-8949-inst-2025::sec::part-ii::b31).
 * There costBasis is left out, so column (e) takes the `.reported_basis` fact.
 */
export const withWagesInBasis = (
  trade: TradeFactValue,
  box: unknown,
  amountInWages: number,
): TradeFactValue =>
  BASIS_NOT_REPORTED.has(box)
    ? { ...trade, costBasis: undefined, adjustmentCode: "B", adjustmentAmount: 0 }
    : { ...trade, costBasis: 0, adjustmentCode: "B", adjustmentAmount: -amountInWages };

/* A statement read a second time keeps the correction the taxpayer already gave. */
export async function withEarlierAnswer(
  ctx: IngestCtx,
  accountSlug: string,
  trade: TradeFactValue,
  box: Form8949Box,
): Promise<TradeFactValue> {
  const key = makeReportedBasisFactKey(accountSlug, trade.tradeId);
  const [answer] = await listFactsByKeys(ctx.scope, ctx.year, [key]);
  const amount = answer?.value;
  return typeof amount === "number" && amount > 0 ? withWagesInBasis(trade, box, amount) : trade;
}

export const holdForEmployerQuestion = (
  ctx: IngestCtx,
  accountSlug: string,
  trade: TradeFactValue,
): Promise<void> =>
  recordAssumptions(ctx.scope, [
    {
      id: crypto.randomUUID(),
      userId: ctx.userId,
      filingId: ctx.filingId,
      taxYear: ctx.year,
      category: "capital_gains",
      key: makeReportedBasisFactKey(accountSlug, trade.tradeId),
      value: 0,
      sourceNote: `The Form 1099-B prints a basis of $0 for ${trade.description}. Ask whether the shares came from the user's employer, then call ${RECORD_EMPLOYER_SHARES}.`,
    },
  ]);

/* The $0 sales that still wait for the answer: held as an assumption, with no fact. */
async function salesWaiting(scope: Scope, year: number): Promise<TaxFactRow[]> {
  const held = (await listAssumptions(scope))
    .map((assumption) => assumption.key)
    .filter((key) => key.endsWith(REPORTED_BASIS_SUFFIX));
  const answered = new Set((await listFactsByKeys(scope, year, held)).map((fact) => fact.key));
  const tradeKeys = held
    .filter((key) => !answered.has(key))
    .map((key) => key.slice(0, -REPORTED_BASIS_SUFFIX.length));
  const sales = await listFactsByKeys(scope, year, [...new Set(tradeKeys)]);
  return sales.filter((sale) => mayLeaveOutWages(sale.value as TradeFactValue));
}

/*
 * A later statement for a sale that waits, with a basis above $0 or a code B on
 * it: the form settles the question, so its basis is the answer.
 */
export async function settleByForm(
  ctx: IngestCtx,
  accountSlug: string,
  trade: TradeFactValue,
): Promise<void> {
  if (trade.costBasis === undefined) return;
  const key = makeReportedBasisFactKey(accountSlug, trade.tradeId);
  const held = (await listAssumptions(ctx.scope)).some((assumption) => assumption.key === key);
  if (held) await recordIngestFact(ctx, "capital_gains", key, trade.costBasis);
}

/* The keys of `keys` that hold a sale's place until record-employer-shares answers it. */
export async function keysWaitingForAnswer(
  scope: Scope,
  year: number,
  keys: string[],
): Promise<string[]> {
  if (!keys.some((key) => key.endsWith(REPORTED_BASIS_SUFFIX))) return [];
  const waiting = new Set(
    (await salesWaiting(scope, year)).map((sale) => `${sale.key}${REPORTED_BASIS_SUFFIX}`),
  );
  return keys.filter((key) => waiting.has(key));
}

export const EmployerSharesQuestionSchema = z.object({
  company: z.string(),
  sales: z.array(
    z.object({
      tradeKey: z.string(),
      quantity: z.number().optional(),
      dateAcquired: z.string().optional(),
      dateSold: z.string(),
      proceeds: z.number(),
    }),
  ),
});
export type EmployerSharesQuestion = z.infer<typeof EmployerSharesQuestionSchema>;

const companyOf = (trade: TradeFactValue): string =>
  (trade.symbol ?? trade.cusip ?? trade.description).trim().toLowerCase();

/*
 * One question for each company with a sale in this call. Its sales include the
 * ones from earlier calls that still wait, so a long statement gets one question.
 */
export async function employerSharesToAskAbout(
  scope: Scope,
  year: number,
  tradeKeysOfCall: string[],
): Promise<EmployerSharesQuestion[]> {
  const inCall = new Set(tradeKeysOfCall);
  const sales = (await salesWaiting(scope, year))
    .map((fact) => ({ tradeKey: fact.key, trade: fact.value as TradeFactValue }))
    .sort((first, second) => first.tradeKey.localeCompare(second.tradeKey));
  const companies = new Set(
    sales.filter((sale) => inCall.has(sale.tradeKey)).map((sale) => companyOf(sale.trade)),
  );
  return [...companies].map((company) => {
    const ofCompany = sales.filter((sale) => companyOf(sale.trade) === company);
    return {
      company: ofCompany[0].trade.description,
      sales: ofCompany.map(({ tradeKey, trade }) => ({
        tradeKey,
        quantity: trade.quantity,
        dateAcquired: trade.dateAcquired,
        dateSold: trade.dateSold,
        proceeds: trade.proceeds,
      })),
    };
  });
}
