import { createTool } from "@mastra/core/tools";
import {
  makeForm8949BoxDecisionKey,
  parseTradeFact,
  type TradeFactValue,
} from "@openreturn/engine/facts";
import { z } from "zod";
import { listDecisions } from "../../db/aiDecisions";
import {
  listFactsByKeys,
  listOpenQuestions,
  noteQuestion,
  recordFacts,
  type TaxFact,
} from "../../db/taxFacts";
import { cadeRequestContextSchema } from "../../server/requestContext";
import { requireUserContext, type UserContext } from "../core/userContext";
import { RECORD_EMPLOYER_SHARES, withWagesInBasis } from "../ingest/employerShares";

const answerField = z
  .enum(["not_from_employer", "rsu", "other_stock_plan"])
  .describe(
    "not_from_employer: the $0 basis stays. rsu: restricted stock units. other_stock_plan: stock options or a purchase plan (ESPP).",
  );

const salesField = z
  .array(
    z.object({
      tradeKey: z.string().describe("The tradeKey ingest-1099-b returned"),
      amountInWages: z
        .number()
        .optional()
        .describe(
          "RSUs only: the dollars that were in wages for the shares in this sale, as a positive number, from the broker's supplemental statement or the vesting record. Omit when the user has neither. Never estimate it.",
        ),
    }),
  )
  .describe("Every sale of this company that ingest-1099-b listed");

type Answer = z.infer<typeof answerField>;
type SaleInput = z.infer<typeof salesField>[number];
interface Sale extends SaleInput {
  trade: TradeFactValue;
}

const refuse = (reason: string): never => {
  throw new Error(`${reason} Nothing was recorded.`);
};

/* The $0 sale as the form prints it. A corrected sale can be answered again. */
function printedSale(tradeKey: string, trade: TradeFactValue | undefined): TradeFactValue {
  if (trade === undefined) return refuse(`${tradeKey} is not a sale on this return.`);
  const corrected = trade.adjustmentCode === "B";
  if (trade.costBasis !== 0 && !(corrected && trade.costBasis === undefined)) {
    return refuse(`${tradeKey} has no printed basis of $0.`);
  }
  if (trade.adjustmentCode && !corrected) {
    return refuse(
      `${tradeKey} already has code ${trade.adjustmentCode}, and a CPA must combine the two adjustments.`,
    );
  }
  return { ...trade, costBasis: 0, adjustmentCode: undefined, adjustmentAmount: undefined };
}

async function loadSales(user: UserContext, answer: Answer, inputs: SaleInput[]): Promise<Sale[]> {
  if (inputs.length === 0) return refuse("Name at least one sale.");
  const facts = await listFactsByKeys(
    user.scope,
    user.taxYear,
    inputs.map((sale) => sale.tradeKey),
  );
  const trades = new Map(facts.map((fact) => [fact.key, parseTradeFact(fact)?.trade]));
  return inputs.map((sale) => {
    if (sale.amountInWages !== undefined && (answer !== "rsu" || sale.amountInWages <= 0)) {
      return refuse("amountInWages is for RSUs only and must be above 0.");
    }
    return { ...sale, trade: printedSale(sale.tradeKey, trades.get(sale.tradeKey)) };
  });
}

/* The sale and its correct basis, under the key whose fact lets the return file. */
async function answeredSale(
  user: UserContext,
  { tradeKey, trade }: Sale,
  amountInWages: number,
  sourceNote: string,
): Promise<TaxFact[]> {
  const [box] = await listDecisions(user.scope, {
    decisionKey: makeForm8949BoxDecisionKey(trade.tradeId),
    limit: 1,
  });
  const value = amountInWages === 0 ? trade : withWagesInBasis(trade, box?.decision, amountInWages);
  const row = { userId: user.userId, filingId: user.filingId, taxYear: user.taxYear };
  const saleNote = `Form 1099-B prints a basis of $0. ${sourceNote}`;
  return [
    {
      ...row,
      id: crypto.randomUUID(),
      category: "investment_income",
      key: tradeKey,
      value,
      sourceNote: saleNote,
    },
    {
      ...row,
      id: crypto.randomUUID(),
      category: "capital_gains",
      key: `${tradeKey}.reported_basis`,
      value: amountInWages,
      sourceNote,
    },
  ];
}

const questionFor = (answer: Answer, sales: Sale[]): string => {
  const company = sales[0].trade.description;
  const dates = [...new Set(sales.map((sale) => sale.trade.dateSold))].join(", ");
  return answer === "rsu"
    ? `How much was in your wages for the ${company} shares sold on ${dates}? Your broker's supplemental statement or your vesting record shows it.`
    : `The ${company} shares sold on ${dates} came from stock options or a purchase plan. A CPA must find how much of their value was in wages: the broker's basis of $0 leaves it out.`;
};

/* A recorded answer cannot be taken back: the sale would not hold the return again, so the tool must not say it does. */
async function refuseIfAnswered(user: UserContext, sales: Sale[]): Promise<void> {
  const answers = await listFactsByKeys(
    user.scope,
    user.taxYear,
    sales.map((sale) => `${sale.tradeKey}.reported_basis`),
  );
  if (answers.length === 0) return;
  refuse(
    `${answers.map((answer) => answer.key).join(", ")} already has an answer, and the return cannot wait for it again. Tell the user that a CPA must correct this sale before the return is filed.`,
  );
}

/* One open question for these sales, however often the taxpayer gives the same answer. */
async function askOnce(user: UserContext, question: string, sales: Sale[]): Promise<void> {
  const open = await listOpenQuestions(user.scope);
  if (open.some((row) => row.question === question)) return;
  await noteQuestion(user.scope, {
    id: crypto.randomUUID(),
    userId: user.userId,
    filingId: user.filingId,
    question,
    context: `Sales: ${sales.map((sale) => sale.tradeKey).join(", ")}`,
  });
}

export const recordEmployerShares = createTool({
  id: RECORD_EMPLOYER_SHARES,
  requestContextSchema: cadeRequestContextSchema,
  description:
    "Record where the shares of one company came from, for the sales ingest-1099-b listed in employerSharesToAskAbout. For RSUs with the amount that was in wages, it records Form 8949 code B and the correction; the printed $0 stays on the sale. Without the amount, and for stock options and purchase plans, it records an open question, and the return cannot file until a person settles it.",
  inputSchema: z.object({
    answer: answerField,
    sales: salesField,
    sourceNote: z
      .string()
      .describe("Where the answer came from: the document, or the user's words and the date"),
  }),
  outputSchema: z.object({
    settled: z.array(z.string()).describe("The sales that no longer wait"),
    stillOpen: z.array(z.string()).describe("The sales that keep the return from filing"),
    openQuestion: z.string().nullable(),
  }),
  execute: async (input, context) => {
    const user = await requireUserContext(context);
    const sales = await loadSales(user, input.answer, input.sales);
    const amountOf = (sale: Sale): number | undefined =>
      input.answer === "not_from_employer" ? 0 : sale.amountInWages;
    const settled = sales.filter((sale) => amountOf(sale) !== undefined);
    const stillOpen = sales.filter((sale) => amountOf(sale) === undefined);

    await refuseIfAnswered(user, stillOpen);

    const rows = await Promise.all(
      settled.map((sale) => answeredSale(user, sale, amountOf(sale) ?? 0, input.sourceNote)),
    );
    if (rows.length > 0) await recordFacts(user.scope, rows.flat());
    const openQuestion = stillOpen.length > 0 ? questionFor(input.answer, stillOpen) : null;
    if (openQuestion !== null) await askOnce(user, openQuestion, stillOpen);
    return {
      settled: settled.map((sale) => sale.tradeKey),
      stillOpen: stillOpen.map((sale) => sale.tradeKey),
      openQuestion,
    };
  },
});
