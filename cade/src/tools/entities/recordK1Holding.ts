import {
  K1_CATEGORY,
  K1_NET_INCOME_SOURCES,
  makeK1HoldingFactKey,
  type K1CarriedBasisLosses,
  type K1CarriedLosses,
  type K1HoldingFactValue,
  type K1Section163jAnswers,
  type PartnerLiabilities,
} from "@openreturn/engine/facts";
import { z } from "zod";
import { listFactsByKeys } from "../../db/taxFacts";
import { createTool } from "../../tool";
import { requireUserContext } from "../core/userContext";
import { recordIngestFact } from "../ingest/ingestShared";

const amount = z.number().nonnegative();

/* A missing, extra or mistyped item (against the engine's type) fails to compile. */
const basisLosses: { [K in keyof K1CarriedBasisLosses]-?: z.ZodType<K1CarriedBasisLosses[K]> } = {
  ordinaryBusinessLoss: amount.optional().describe("Line 35"),
  netRentalRealEstateLoss: amount.optional().describe("Line 36"),
  otherNetRentalLoss: amount.optional().describe("Line 37"),
  netShortTermCapitalLoss: amount.optional().describe("Line 38, the short-term part"),
  netLongTermCapitalLoss: amount.optional().describe("Line 38, the long-term part"),
  netSection1231Loss: amount.optional().describe("Line 39"),
  otherLoss: amount.optional().describe("Line 40"),
  section179Deduction: amount.optional().describe("Line 41"),
  cashCharitableContributions: amount
    .optional()
    .describe("Line 42: cash gifts to 60% organizations (box 12 code A)"),
  otherCharitableContributions: amount.optional().describe("Line 42: every other gift"),
  investmentInterestExpense: amount.optional().describe("Line 43"),
  section59eExpenditures: amount.optional().describe("Line 44"),
  otherDeductions: amount.optional().describe("Line 45"),
  foreignTaxes: amount.optional().describe("Line 46"),
};

const carriedLosses: { [K in keyof K1CarriedLosses]-?: z.ZodType<K1CarriedLosses[K]> } = {
  basis: z
    .object(basisLosses)
    .optional()
    .describe(
      "S corporation: losses the basis limit held back, by item, positive amounts: last year's Form 7203 Part III column (e)",
    ),
  atRisk: z
    .object(basisLosses)
    .optional()
    .describe(
      "Losses the at-risk limit held back (last year's Form 6198), by item, positive amounts: a box 1 loss is ordinaryBusinessLoss",
    ),
  passive: amount.optional().describe("Prior-year unallowed passive loss (last year's Form 8582)"),
};

const section163j: { [K in keyof K1Section163jAnswers]-?: z.ZodType<K1Section163jAnswers[K]> } = {
  section743bPositiveDepreciation: amount
    .optional()
    .describe(
      "Of the section 743(b) positive adjustments (box 11 code F), the part that is a change in depreciation, amortization or depletion, from the partnership's statement; 0 when none",
    ),
  section743bNegativeDepreciation: amount
    .optional()
    .describe(
      "Of the section 743(b) negative adjustments (box 13 code V), the part that is depreciation, amortization or depletion, from the partnership's statement; 0 when none",
    ),
  dispositionGainInAti: z
    .number()
    .optional()
    .describe(
      "Sale of the whole partnership interest: the part of the gain that counts in adjusted taxable income for Form 8990, from the partnership's statement, signed: a loss is negative",
    ),
  trustIncomeForInterest: amount
    .optional()
    .describe(
      "Trust or estate K-1: the income the trust or estate needed to deduct its own business interest expense, from its statement; 0 when none",
    ),
  negativeExpenseCarriedIn: amount
    .optional()
    .describe(
      "Partnership: excess business interest expense of earlier years still held back by the basis limit at the start of the year (negative section 163(j) expense), from last year's Form 8990 statement",
    ),
};

const section163jDescription =
  "Form 8990 answers that no K-1 box prints. Ask only when the engine asks for this holding on Form 8990";

const liabilities: { [K in keyof PartnerLiabilities]-?: z.ZodType<PartnerLiabilities[K]> } = {
  nonrecourse: amount.optional(),
  qualifiedNonrecourseFinancing: amount.optional(),
  recourse: amount.optional(),
};

const serviceLossRule =
  "For a specified service business, the part that counted in the year the loss arose: all of it at or below that year's threshold, that year's percentage within the phase-in range, 0 above it. A worksheet amount already has this, so apply no percentage again.";

const answers: { [K in keyof K1HoldingFactValue]-?: z.ZodType<K1HoldingFactValue[K]> } = {
  owner: z
    .enum(["taxpayer", "spouse"])
    .optional()
    .describe("On a joint return, whose K-1 it is: the person Part II names"),
  materiallyParticipated: z
    .boolean()
    .optional()
    .describe("The owner materially participated in the entity's business (the seven tests)"),
  activelyParticipated: z
    .boolean()
    .optional()
    .describe("The owner actively participated in the entity's rental real estate"),
  realEstateProfessional: z
    .boolean()
    .optional()
    .describe("A real estate professional who materially participated in the entity's rentals"),
  interestAcquiredBefore1990: z
    .boolean()
    .optional()
    .describe(
      "K-1 with a passive low-income housing credit: the owner acquired the interest in the entity before 1990",
    ),
  tradesFinancialInstruments: z
    .boolean()
    .optional()
    .describe(
      "True only when the entity's business is trading stocks, securities, options or commodities (a trading partnership or fund); its income stays in net investment income (Form 8960)",
    ),
  netIncomeSource: z
    .enum(K1_NET_INCOME_SOURCES)
    .optional()
    .describe(
      "Partnership with passive net income: where the income comes from. rental_to_nonpassive_activity: it rents property to a business the owner materially participates in; nondepreciable_rental: less than 30% of the rented property's unadjusted basis is depreciable (mostly land); development_rental: property rented incidental to a development activity and sold at a gain within 12 months of the first rental; significant_participation: a business the owner worked in for more than 100 hours without materially participating; equity_financed_lending: a passive equity-financed lending activity; none: none of these",
    ),
  stockBasisAtStart: amount
    .optional()
    .describe(
      "S corporation: stock basis at the start of the year (last year's Form 7203 line 15)",
    ),
  capitalContributions: amount
    .optional()
    .describe("S corporation: capital contributed or stock bought this year (Form 7203 line 2)"),
  loanBalanceAtStart: amount
    .optional()
    .describe("S corporation: the owner's loans to it at the start of the year; 0 if none"),
  newLoans: amount.optional().describe("S corporation: new loans to it this year; 0 if none"),
  debtBasisAtStart: amount
    .optional()
    .describe(
      "S corporation: debt basis of the loans at the start of the year (Form 7203 line 21)",
    ),
  stockAcquiredAs: z
    .enum(["original_shareholder", "purchased", "inherited", "gift", "other"])
    .optional()
    .describe("S corporation: how the stock was acquired (Form 7203 item D)"),
  partnershipBasisAtStart: amount
    .optional()
    .describe("Partnership: adjusted basis of the interest at the start of the year"),
  foreignLiabilitiesAtStart: z
    .object(liabilities)
    .optional()
    .describe(
      "Schedule K-1 (Form 8865) only: the partner's share of the partnership's liabilities at the start of the year, which that K-1 does not print; an empty object when there is none",
    ),
  foreignLiabilitiesAtEnd: z
    .object(liabilities)
    .optional()
    .describe(
      "Schedule K-1 (Form 8865) only: the partner's share of the partnership's liabilities at the end of the year; an empty object when there is none",
    ),
  allInvestmentAtRisk: z
    .boolean()
    .optional()
    .describe("All of the owner's investment in the activity is at risk"),
  carriedLosses: z
    .object(carriedLosses)
    .optional()
    .describe("Losses held back in earlier years, by limit; pass every carried amount each time"),
  carriedQualifiedBusinessLoss: amount
    .optional()
    .describe(
      `The qualified (QBI) part of the carried ordinary loss from the QBI Loss Tracking Worksheet (0 before 2018). ${serviceLossRule}`,
    ),
  carriedLossYears: z
    .array(
      z.object({
        year: z.number().int().describe("The year the loss arose"),
        loss: amount.describe("That year's loss still carried"),
        qualified: amount.describe(`Its qualified (QBI) part (0 before 2018). ${serviceLossRule}`),
      }),
    )
    .optional()
    .describe(
      "The carried ordinary loss by year, from the QBI Loss Tracking Worksheet. Ask only when the engine asks: part of the carried loss is allowed and part of it is qualified",
    ),
  carriedPassiveQualifiedBusinessLoss: amount
    .optional()
    .describe(
      `The qualified (QBI) part of carried passive or at-risk losses (0 before 2018 or if non-qualified) for Form 8995 line 3 or Form 8995-A Schedule C line 2. ${serviceLossRule}`,
    ),
  disposedOfEntirely: z
    .boolean()
    .optional()
    .describe("The owner sold or gave up the entire interest this year, or the trust ended"),
  disposedToSpouse: z
    .boolean()
    .optional()
    .describe(
      "S corporation: all of the stock went to a spouse, or to a former spouse because of a divorce. Ask only when the owner gave up all of the stock this year",
    ),
  partialDisposal: z
    .object({
      date: z.string().describe("The day the shares were sold, redeemed or given away, YYYY-MM-DD"),
      basisAtStart: amount.describe("The basis of those shares at the start of the year"),
      distributions: amount.describe(
        "Distributions the corporation paid on those shares before that day; 0 if none",
      ),
    })
    .optional()
    .describe(
      "S corporation: the owner sold, redeemed or gave away part of the stock this year (the K-1 shows fewer shares at the end of the year)",
    ),
  gainOnDisposition: z
    .number()
    .optional()
    .describe(
      "The gain on the sale of the entire interest, signed: a loss is negative. Only when the owner sold the whole interest in a partnership this year",
    ),
  californiaCapitalGain: z
    .number()
    .optional()
    .describe(
      "California return: the net capital gain on the entity's California Schedule K-1 (100S, 541, 565 or 568), signed: a loss is negative. Only when the federal K-1 has a capital gain or loss",
    ),
  californiaScheduleEAdjustment: z
    .number()
    .optional()
    .describe(
      "California return: the total California adjustment, column (c) of the California Schedule K-1, on the items that go on federal Schedule E (ordinary business income, rental income, guaranteed payments, section 179), signed: negative when California's amount is less income; 0 when none",
    ),
  section163j: z.object(section163j).optional().describe(section163jDescription),
};

const definedOnly = <T extends object>(value: T): Partial<T> =>
  Object.fromEntries(
    Object.entries(value).filter(([, field]) => field !== undefined),
  ) as Partial<T>;

/* The answers recorded so far with this call's on top; a field this call leaves out keeps its answer. */
export function mergeHolding(
  previous: K1HoldingFactValue | undefined,
  given: K1HoldingFactValue,
): K1HoldingFactValue {
  const merged = { ...previous, ...definedOnly(given) };
  // The Form 8990 answers merge one level down, so a later answer keeps the earlier ones.
  if (previous?.section163j === undefined || given.section163j === undefined) return merged;
  return { ...merged, section163j: { ...previous.section163j, ...definedOnly(given.section163j) } };
}

const isRecord = (value: unknown): value is K1HoldingFactValue =>
  typeof value === "object" && value !== null;

export const recordK1Holding = createTool({
  id: "record-k1-holding",
  description:
    "Record the owner's answers about one Schedule K-1 entity that no K-1 prints: whose it is, participation, at-risk, S corporation basis and loans, and losses carried from earlier years. Pass the entityId that ingest-schedule-k1 returned. Pass only the answers the user gave: a field you leave out keeps its earlier answer. Writes the fact k1.holding.<entityId> under category 'k1'.",
  inputSchema: z.object({
    year: z.number().int(),
    entityId: z.string().describe("The entityId ingest-schedule-k1 returned for this K-1"),
    ...answers,
    sourceNote: z.string().default("K-1 holding answers stated by the user"),
  }),
  outputSchema: z.object({ factKey: z.string(), holding: z.record(z.string(), z.unknown()) }),
  execute: async (input, context) => {
    const { scope, userId, filingId } = await requireUserContext(context);
    const { year, sourceNote, entityId, ...given } = input;
    const factKey = makeK1HoldingFactKey(entityId);
    const [previous] = await listFactsByKeys(scope, year, [factKey]);
    const holding = mergeHolding(isRecord(previous?.value) ? previous.value : undefined, given);
    await recordIngestFact(
      { scope, userId, filingId, year, sourceNote },
      K1_CATEGORY,
      factKey,
      holding,
    );
    return { factKey, holding: { ...holding } };
  },
});
