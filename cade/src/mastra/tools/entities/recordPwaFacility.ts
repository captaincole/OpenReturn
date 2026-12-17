import { createTool } from "@mastra/core/tools";
import {
  isPwaFacilityFactKey,
  PWA_CREDIT_FORMS,
  type PwaFacilityFactValue,
} from "@openreturn/engine/facts";
import { z } from "zod";
import { cadeRequestContextSchema } from "../../server/requestContext";
import { requireUserContext } from "../core/userContext";
import { recordIngestFact } from "../ingest/ingestShared";

/* Columns (a) to (c) of every Form 7220 table. */
const employer = {
  employer: z
    .string()
    .describe(
      "Column (a): the entity that directly employs the workers (the user, a contractor or a subcontractor)",
    ),
  ein: z.string().describe("Column (b): that entity's EIN, ##-#######"),
  classification: z
    .string()
    .describe('Column (c): the labor classification of the wage determination ("Electrician")'),
};

const wageRow = z.object({
  ...employer,
  workers: z.number().int().min(0).describe("Column (d): the number of laborers and mechanics"),
  hours: z
    .number()
    .min(0)
    .describe("Column (e): the total hours they worked, apprentices included"),
  wages: z.number().min(0).describe("Column (f): the total hourly wages paid to them, dollars"),
  fringeBenefits: z
    .number()
    .min(0)
    .describe("Column (g): the total bona fide fringe benefits paid to them, dollars"),
});

const apprenticeRow = z.object({
  ...employer,
  apprentices: z.number().int().min(0).describe("Column (d): the number of qualified apprentices"),
  hours: z.number().min(0).describe("Column (e): the total labor hours they worked"),
  wages: z.number().min(0).describe("Column (f): the total hourly wages paid to them, dollars"),
  fringeBenefits: z
    .number()
    .min(0)
    .describe("Column (g): the fringe benefits paid to them, dollars"),
  hoursShort: z
    .number()
    .min(0)
    .describe(
      "Column (h): the labor hours for which the labor hours or the participation requirement was not met. Ask it for every row; 0 only when the user says both requirements were met",
    ),
});

const correctionRow = z.object({
  ...employer,
  workersUnderWaiver: z
    .number()
    .int()
    .min(0)
    .optional()
    .describe("Column (d): the workers for whom the user relies on the penalty waiver"),
  workersWithPenalty: z
    .number()
    .int()
    .min(0)
    .optional()
    .describe("Column (e): the workers for whom the user pays the $5,000 penalty"),
  correctionPayments: z
    .number()
    .min(0)
    .describe("Column (g)(i): the correction payments made to the workers, dollars"),
  interest: z.number().min(0).describe("Column (g)(ii): the interest paid on them, dollars"),
});

const goodFaithRow = z.object({
  ...employer,
  apprenticesRequested: z
    .number()
    .int()
    .min(0)
    .describe("Column (d): the apprentices requested from the registered apprenticeship program"),
  hoursNeeded: z
    .number()
    .min(0)
    .describe("Column (e): the hours needed to meet the labor hours requirement"),
  hoursDenied: z
    .number()
    .min(0)
    .describe("Column (f): the hours for which apprentices were requested and denied"),
  response: z
    .enum(["denied", "no_response"])
    .describe(
      '"denied": the program denied the request in whole or in part. "no_response": it did not answer in time',
    ),
});

/* What the tool takes: the pending key, then the engine's Form 7220 fact field by field. */
export const pwaFacilityInput = z.object({
  year: z.number().int(),
  pendingKey: z
    .string()
    .describe(
      "The `pwa.facility.<id>` key, exactly as `pendingFacts` lists it. Never make one up.",
    ),
  claimedOn: z
    .enum(PWA_CREDIT_FORMS)
    .describe(
      "Line 6: the form that claims the increased credit or deduction for this facility. For Form 3468, the part that holds its credit: Part III (section 48C), Part V (section 48E) or Part VI (section 48)",
    ),
  registrationNumber: z
    .string()
    .optional()
    .describe(
      "Line 1: the IRS registration number, only with an elective payment or a transfer election",
    ),
  description: z.string().describe("Line 2a: a short description of the facility"),
  address: z.string().optional().describe("Line 2b: the facility's address, when it has one"),
  coordinates: z
    .object({ latitude: z.number(), longitude: z.number() })
    .optional()
    .describe("Line 2c: decimal degrees, north and east positive; for a facility with no address"),
  constructionBegan: z.string().describe("Line 3: the date construction began, YYYY-MM-DD"),
  placedInService: z
    .string()
    .describe(
      "Line 4: the date first placed in service, YYYY-MM-DD (a Form 8908 home: the date it was acquired)",
    ),
  projectLaborAgreement: z
    .boolean()
    .describe("Line 7: the work was done under a qualifying project labor agreement"),
  correctionsPaidByClaimDate: z
    .boolean()
    .optional()
    .describe(
      "Only with a project labor agreement and correction payments: every correction payment was paid on or before the date the return claims the increased amount",
    ),
  alterationsOrRepairs: z
    .boolean()
    .describe("Line 10: alterations or repairs were done on the facility during the tax year"),
  wages: z
    .array(wageRow)
    .optional()
    .describe(
      "Part II, one row per employer and classification. Needed when the facility was placed in service this year, or line 10 is yes",
    ),
  apprentices: z
    .array(apprenticeRow)
    .optional()
    .describe(
      "Part III, one row per employer and classification. Needed when the facility was placed in service this year; never for Form 8908 or Form 7213",
    ),
  corrections: z
    .array(correctionRow)
    .optional()
    .describe(
      "Part IV: the prevailing wage correction payments. Pass an empty list when the user says none were made (line 8 No)",
    ),
  goodFaithRequests: z
    .array(goodFaithRow)
    .optional()
    .describe(
      "Part V: the apprentice requests for which the user relies on the Good Faith Effort Exception. Pass an empty list when there are none (line 9 No); never for Form 8908 or Form 7213",
    ),
  sourceNote: z.string().default("Form 7220 answers stated by the user from payroll records"),
});

export const recordPwaFacility = createTool({
  id: "record-pwa-facility",
  requestContextSchema: cadeRequestContextSchema,
  description:
    "Record the Form 7220 answers (prevailing wage and apprenticeship verification) for one facility, from the user's payroll records. Call it only for a `pwa.facility.<id>` key that `pendingFacts` lists, once per key; to correct a facility, call again with every field. Never estimate a row: an amount the user does not have stays unasked until they bring the records.",
  inputSchema: pwaFacilityInput,
  outputSchema: z.object({ factKey: z.string() }),
  execute: async (input, context) => {
    const { scope, userId, filingId } = await requireUserContext(context);
    const { year, sourceNote, pendingKey, ...value } = input;
    if (!isPwaFacilityFactKey(pendingKey)) {
      throw new Error(
        `"${pendingKey}" is not a pwa.facility.<id> key. Pass the key exactly as pendingFacts lists it.`,
      );
    }
    await recordIngestFact(
      { scope, userId, filingId, year, sourceNote },
      "other",
      pendingKey,
      value satisfies PwaFacilityFactValue,
    );
    return { factKey: pendingKey };
  },
});
