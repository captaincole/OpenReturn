import { createTool } from "@mastra/core/tools";
import {
  caScheduleCaAdditionKey,
  makeDividendFactKey,
  makeInterestFactKey,
  makeMiscIncomeFactKey,
  type DividendFactValue,
  type InterestFactValue,
  type MiscIncomeFactValue,
} from "@openreturn/engine/facts";
import { z } from "zod";
import { cadeRequestContextSchema } from "../../server/requestContext";
import { dependentSlugField, recordChildForm, type ChildForm } from "../entities/ingestChild1099";
import {
  askAgainField,
  recordCountedFact,
  statementContext,
  statementFields,
} from "./ingestShared";

/*
 * One call per form, not per statement: after a long trade list, local models
 * broke the call's nesting about half the time and lost the whole call.
 */

const ONLY_NON_ZERO = "Pass only the boxes that have non-zero values.";

type Payer = "payerName" | "payerTin";

/* A 1099 prints U.S. dollars: the engine's foreign-currency part of the fact is not a box. */
type NotABox = Payer | "foreignCurrency";

/* A missing, extra or mistyped box (against the engine's fact value) fails to compile. */
type BoxSchemas<V> = { [K in keyof Omit<V, NotABox>]-?: z.ZodType<V[K]> };

interface FormSpec<V> {
  id: string;
  form: string;
  category: string;
  factKey: (slug: string) => string;
  boxes: BoxSchemas<V>;
  description: string;
  /* Set for a form a child may receive: the tool then takes dependentSlug (ingestChild1099.ts). */
  child?: ChildForm;
  /* The boxes of its tax-exempt interest, which California's answer about that interest counts. */
  taxExemptBoxes?: Array<keyof V>;
}

const outputSchema = z.object({
  accountSlug: z.string(),
  factKey: z.string(),
  askAgain: askAgainField,
  boxesNotOnChildFact: z
    .array(z.string())
    .optional()
    .describe("A child's form only: boxes with an amount that Form 8814 does not take"),
});

/* The fact value: the payer and the boxes the input passed. */
export function formValueOf<V>(
  spec: Pick<FormSpec<V>, "boxes">,
  input: { payer: { name: string; tin?: string } } & Record<string, unknown>,
): V {
  const boxes = Object.entries(input).filter(([key]) => key in spec.boxes);
  /* The boxes passed the schemas above, which BoxSchemas ties to V. */
  return {
    payerName: input.payer.name,
    payerTin: input.payer.tin,
    ...Object.fromEntries(boxes),
  } as V;
}

/* California's answer (Schedule CA line 2 column C) is about all the tax-exempt interest. */
const changesTaxExempt = <V>(
  { taxExemptBoxes = [] }: Pick<FormSpec<V>, "taxExemptBoxes">,
  value: V,
  before: V | undefined,
): boolean => taxExemptBoxes.some((box) => (before?.[box] ?? 0) !== (value[box] ?? 0));

function formTool<V extends { payerName: string; payerTin?: string }>(spec: FormSpec<V>) {
  return createTool({
    id: spec.id,
    requestContextSchema: cadeRequestContextSchema,
    description: `${spec.description} ${ONLY_NON_ZERO}`,
    inputSchema: z.object({
      ...statementFields,
      ...(spec.child ? { dependentSlug: dependentSlugField } : {}),
      ...(spec.boxes as z.ZodRawShape),
    }),
    outputSchema,
    execute: async (input, context) => {
      const { ctx, slug } = await statementContext(input, context, spec.form);
      const value = formValueOf(spec, input);
      const dependentSlug = (input as { dependentSlug?: string }).dependentSlug;
      if (spec.child && dependentSlug) {
        const child = { dependentSlug, payerSlug: slug, form: spec.child, value } as const;
        return { accountSlug: slug, ...(await recordChildForm(ctx, child)) };
      }
      const factKey = spec.factKey(slug);
      const { askAgain } = await recordCountedFact(ctx, spec.category, factKey, value, (before) =>
        changesTaxExempt(spec, value, before as V | undefined)
          ? [caScheduleCaAdditionKey("2b")]
          : [],
      );
      return { accountSlug: slug, factKey, askAgain };
    },
  });
}

export const ingest1099Int = formTool<InterestFactValue>({
  id: "ingest-1099-int",
  form: "1099-INT",
  category: "investment_income",
  factKey: makeInterestFactKey,
  child: "1099-INT",
  taxExemptBoxes: ["box8", "box13"],
  description:
    "Ingest one 1099-INT: a standalone form, or the 1099-INT section of a consolidated statement.",
  boxes: {
    box1: z.number().optional().describe("Interest income"),
    box2: z.number().optional().describe("Early withdrawal penalty"),
    box3: z.number().optional().describe("Interest on US savings bonds and Treasury obligations"),
    box4: z.number().optional().describe("Federal income tax withheld"),
    box5: z.number().optional().describe("Investment expenses"),
    box6: z.number().optional().describe("Foreign tax paid"),
    box7: z.string().optional().describe("Foreign country or US territory"),
    box8: z.number().optional().describe("Tax-exempt interest"),
    box9: z.number().optional().describe("Specified private activity bond interest"),
    box10: z.number().optional().describe("Market discount"),
    box11: z.number().optional().describe("Bond premium"),
    box12: z.number().optional().describe("Bond premium on Treasury obligations"),
    box13: z.number().optional().describe("Bond premium on tax-exempt bonds"),
    box15: z.string().optional().describe("State"),
    box16: z.string().optional().describe("State identification number"),
    box17: z.number().optional().describe("State income tax withheld"),
  },
});

export const ingest1099Div = formTool<DividendFactValue>({
  id: "ingest-1099-div",
  form: "1099-DIV",
  category: "investment_income",
  factKey: makeDividendFactKey,
  child: "1099-DIV",
  taxExemptBoxes: ["box12"],
  description:
    "Ingest one 1099-DIV: a standalone form, or the 1099-DIV section of a consolidated statement.",
  boxes: {
    box1a: z.number().optional().describe("Total ordinary dividends"),
    box1b: z.number().optional().describe("Qualified dividends"),
    box2a: z.number().optional().describe("Total capital gain distributions"),
    box2b: z.number().optional().describe("Unrecap. Sec. 1250 gain"),
    box2d: z.number().optional().describe("Collectibles (28%) gain"),
    box3: z.number().optional().describe("Non-dividend distributions"),
    box4: z.number().optional().describe("Federal income tax withheld"),
    box5: z.number().optional().describe("Section 199A dividends"),
    box6: z.number().optional().describe("Investment expenses"),
    box7: z.number().optional().describe("Foreign tax paid"),
    box9: z.number().optional(),
    box10: z.number().optional(),
    box12: z.number().optional().describe("Exempt-interest dividends"),
    box13: z.number().optional(),
    box14: z.string().optional().describe("State"),
    box15: z.string().optional().describe("State identification number"),
    box16: z.number().optional().describe("State tax withheld"),
  },
});

export const ingest1099Misc = formTool<MiscIncomeFactValue>({
  id: "ingest-1099-misc",
  form: "1099-MISC",
  category: "other",
  factKey: makeMiscIncomeFactKey,
  description:
    "Ingest one 1099-MISC: a standalone form, or the 1099-MISC section of a consolidated statement.",
  boxes: {
    businessId: z
      .string()
      .optional()
      .describe(
        "The businessId record-business returned, when the form reports income of that business (its amounts are in the business's gross receipts). Leave it out otherwise.",
      ),
    farmId: z
      .string()
      .optional()
      .describe(
        "The farmId of the Schedule F farm whose line 6a / 41 cropInsurance includes box 9 crop insurance proceeds. Leave it out otherwise.",
      ),
    farmRentalId: z
      .string()
      .optional()
      .describe(
        "The farmId of the Form 4835 crop-share farm rental whose line 5a includes box 9 crop insurance proceeds. Leave it out otherwise.",
      ),
    rentalPropertyId: z
      .string()
      .optional()
      .describe(
        "The propertyId record-rental returned, when box 1 rents or box 2 royalties belong to that rental or royalty property (its rents or royalties include them). Leave it out otherwise.",
      ),
    personalPropertyRental: z
      .boolean()
      .optional()
      .describe(
        "True when box 1 is rent for personal property (equipment, not real estate) and the user is not in the business of renting it",
      ),
    box1: z.number().optional().describe("Rents"),
    box2: z.number().optional().describe("Royalties"),
    box3: z.number().optional().describe("Other income"),
    box4: z.number().optional().describe("Federal income tax withheld"),
    box5: z.number().optional().describe("Fishing boat proceeds"),
    box6: z.number().optional().describe("Medical and health care payments"),
    box7: z.boolean().optional().describe("Direct sales of $5,000 or more (checkbox)"),
    box8: z.number().optional().describe("Substitute payments in lieu of dividends or interest"),
    box9: z.number().optional().describe("Crop insurance proceeds"),
    box10: z.number().optional().describe("Gross proceeds paid to an attorney"),
    box11: z.number().optional().describe("Fish purchased for resale"),
    box12: z.number().optional().describe("Section 409A deferrals"),
    box13: z.boolean().optional().describe("FATCA filing requirement"),
    box14: z.number().optional().describe("Excess golden parachute payments"),
    box15: z.number().optional().describe("Nonqualified deferred compensation"),
    box16: z.number().optional().describe("State tax withheld"),
    box17: z.string().optional().describe("State / payer's state number"),
    box18: z.number().optional().describe("State income"),
  },
});
