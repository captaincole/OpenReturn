import { createTool } from "@mastra/core/tools";
import { makeDependentFactKey, type DependentFactValue } from "@openreturn/engine/facts";
import { z } from "zod";
import type { Scope } from "../../db/appDb";
import { listFactsByKeys } from "../../db/taxFacts";
import { cadeRequestContextSchema } from "../../server/requestContext";
import { requireUserContext } from "../core/userContext";
import { recordIngestFact, slugify } from "../ingest/ingestShared";

export const recordDependent = createTool({
  id: "record-dependent",
  requestContextSchema: cadeRequestContextSchema,
  description:
    "Record one dependent the user claims (the 1040 Dependents table and Schedule 8812) from the user's answers. Call once per dependent; to correct one, call again with every field and the dependentId the first call returned. Do not decide the credit: the engine checks the child tax credit or the credit for other dependents from the date of birth, relationship, months in the home and SSN.",
  inputSchema: z.object({
    year: z.number().int(),
    dependentId: z
      .string()
      .optional()
      .describe(
        "The dependentId an earlier call returned for this person. Pass it to correct the person; leave it out for a new dependent.",
      ),
    firstName: z.string(),
    lastName: z.string(),
    ssn: z
      .string()
      .optional()
      .describe("Social security number, ###-##-####. Leave it out when the person has none."),
    ssnNotValidForEmployment: z
      .boolean()
      .optional()
      .describe(
        'Only when the user says so: true when the person\'s social security card says "Not Valid for Employment", says "Valid for Work Only With DHS Authorization" and that authorization has expired, or the SSN was issued after the return\'s due date (with extensions). Leave it out otherwise: the SSN then counts as valid',
      ),
    tin: z
      .string()
      .optional()
      .describe(
        "An ITIN or ATIN when there is no SSN (enough for the credit for other dependents)",
      ),
    relationship: z
      .string()
      .describe("As the 1040 prints it: Son, Daughter, Stepchild, Foster child, Niece, Parent, …"),
    dob: z.string().optional().describe("Date of birth, MM/DD/YYYY"),
    monthsLivedWithYou: z
      .number()
      .int()
      .min(0)
      .max(12)
      .optional()
      .describe("Months the person lived with the user in 2025"),
    placedWithYou: z
      .string()
      .optional()
      .describe(
        "MM/DD/YYYY: the date in 2025 the child was adopted, placed for adoption or placed as a foster child, when that happened during the year",
      ),
    livedInUs: z.boolean().optional().describe("Lived with the user in the United States"),
    usCitizenOrResident: z
      .boolean()
      .optional()
      .describe("A U.S. citizen, U.S. national or U.S. resident alien"),
    fullTimeStudent: z.boolean().optional(),
    permanentlyDisabled: z.boolean().optional(),
    grossIncome: z
      .number()
      .min(0)
      .optional()
      .describe(
        "The person's own gross income for 2025 (FTB 3532 line 4); 0 for none. Needed for anyone who is not the user's qualifying child (a parent, an adult child, a child who lived elsewhere): such a person is a dependent only with gross income under $5,200",
      ),
    shelteredWorkshopIncome: z
      .number()
      .min(0)
      .optional()
      .describe(
        "Only for a permanently and totally disabled person with gross income of $5,200 or more: the part of that income earned for services at a sheltered workshop, where medical care is the main reason the person is there. That part does not count toward the $5,200 limit",
      ),
    daysLivedWithYou: z
      .number()
      .int()
      .min(0)
      .max(366)
      .optional()
      .describe(
        "Days the person lived with the user in 2025 (FTB 3532 line 5). A user who was married or an RDP during the year counts half the days the spouse also lived there",
      ),
    daysLivedWithYouInUs: z
      .number()
      .int()
      .min(0)
      .max(366)
      .optional()
      .describe(
        "Form 8862 line 7: days of 2025 the child lived with the user in the United States, temporary absences counted as time there",
      ),
    dateOfDeath: z
      .string()
      .optional()
      .describe("MM/DD/YYYY: the date the person died, when that was during 2025"),
    form8332Release: z
      .boolean()
      .optional()
      .describe(
        "For a child who lived with the user half the year or less: the other parent released the claim on Form 8332",
      ),
    qualifyingChildOfAnotherTaxpayer: z
      .boolean()
      .optional()
      .describe(
        "Only for a child who lived with the user half the year or less and has no Form 8332 release: true when the person the child lived with must file a 2025 return or files one for more than a refund of withholding (the child is that person's qualifying child); false when that person does not have to file and files no return, or files only for a refund",
      ),
    adoptedByCitizen: z
      .boolean()
      .optional()
      .describe(
        "Only for a child who is not a U.S. citizen, national or resident alien and lived with the user all of 2025: true when the child is the user's adopted child (or was placed with the user for adoption) and the user is a U.S. citizen or U.S. national",
      ),
    residentOfCanadaOrMexico: z
      .boolean()
      .optional()
      .describe(
        "Only for a person who is not a U.S. citizen, national or resident alien and is claimed under a multiple support agreement: true when the person lived in Canada or Mexico",
      ),
    filedJointReturn: z
      .boolean()
      .optional()
      .describe(
        "Only for a person claimed under a multiple support agreement: true when the person filed a 2025 joint return with a spouse for more than a refund of withheld or estimated tax",
      ),
    relationshipViolatesLocalLaw: z
      .boolean()
      .optional()
      .describe(
        "Only for a person who is not the user's relative, lived with the user all of 2025 and is claimed under a multiple support agreement: true when the relationship violated local law",
      ),
    sourceNote: z.string().default("Dependent answers stated by the user"),
  }),
  outputSchema: z.object({ factKey: z.string(), dependentId: z.string() }),
  execute: async (input, context) => {
    const { scope, userId, filingId } = await requireUserContext(context);
    const { year, sourceNote, dependentId: givenId, ...value } = input;
    const dependentId =
      givenId ??
      (await unusedDependentId(scope, year, slugify(`${input.firstName} ${input.lastName}`)));
    const factKey = makeDependentFactKey(dependentId);
    await recordIngestFact(
      { scope, userId, filingId, year, sourceNote },
      "dependents",
      factKey,
      value satisfies DependentFactValue,
    );
    return { factKey, dependentId };
  },
});

const MAX_SAME_NAME = 20;

/* The ids a new dependent can take, in order: the name's slug, then the slug plus a number. */
export function dependentIdCandidates(base: string): string[] {
  return Array.from({ length: MAX_SAME_NAME }, (_, index) =>
    index === 0 ? base : `${base}-${index + 1}`,
  );
}

async function unusedDependentId(scope: Scope, year: number, base: string): Promise<string> {
  const candidates = dependentIdCandidates(base || "dependent");
  const taken = new Set(
    (await listFactsByKeys(scope, year, candidates.map(makeDependentFactKey))).map(
      (row) => row.key,
    ),
  );
  return candidates.find((id) => !taken.has(makeDependentFactKey(id))) ?? crypto.randomUUID();
}
