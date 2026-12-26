import { z } from "zod";
import type { Scope } from "../../db/appDb";
import { listFactsByKeys, recordFact, recordFacts, type TaxFact } from "../../db/taxFacts";
import { requireUserContext } from "../core/userContext";

export interface IngestCtx {
  scope: Scope;
  userId: string;
  filingId: string;
  year: number;
  sourceNote: string | undefined;
}

const factRow = (ctx: IngestCtx, category: string, key: string, value: unknown): TaxFact => ({
  id: crypto.randomUUID(),
  userId: ctx.userId,
  filingId: ctx.filingId,
  taxYear: ctx.year,
  category,
  key,
  value,
  sourceNote: ctx.sourceNote,
});

export async function recordIngestFact(
  ctx: IngestCtx,
  category: string,
  key: string,
  value: unknown,
): Promise<void> {
  await recordFact(ctx.scope, factRow(ctx, category, key, value));
}

/*
 * As recordIngestFact, for a document that earlier answers can count.
 * `answersAbout` gives the keys of the answers that do not count this document,
 * whose key held `before`. The engine checks answers saved with their total.
 * Only older numeric answers are taken back here.
 */
export async function recordCountedFact(
  ctx: IngestCtx,
  category: string,
  key: string,
  value: unknown,
  answersAbout: (before: unknown) => string[],
): Promise<{ askAgain?: string[] }> {
  const [recorded] = await listFactsByKeys(ctx.scope, ctx.year, [key]);
  const answers = await listFactsByKeys(ctx.scope, ctx.year, answersAbout(recorded?.value));
  const outdated = answers.filter((row) => row.value !== null);
  const unbound = outdated.filter((row) => typeof row.value === "number");
  const takenBack = { ...ctx, sourceNote: `Taken back: ${key} came in or changed after it` };
  await recordFacts(ctx.scope, [
    factRow(ctx, category, key, value),
    ...unbound.map((row) => factRow(takenBack, row.category, row.key, null)),
  ]);
  return outdated.length > 0 ? { askAgain: outdated.map((row) => row.key) } : {};
}

export const askAgainField = z
  .array(z.string())
  .optional()
  .describe(
    "This form may change an earlier answer. Ask again only for keys still listed in `pendingFacts`, about all the forms on file.",
  );

export const AddressSchema = z.object({
  line1: z.string(),
  line2: z.string().optional(),
  city: z.string(),
  state: z.string(),
  zip: z.string(),
});

export const PayerSchema = z.object({
  name: z.string(),
  tin: z.string().describe("Payer's TIN printed on the form"),
  phone: z.string().optional(),
  address: AddressSchema.optional(),
});

export const slugify = (text: string): string =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

export const statementFields = {
  year: z.number().int(),
  accountSlug: z
    .string()
    .optional()
    .describe(
      "Stable slug for this account in fact keys. Defaults to slugified payer name. Use a single short token like 'apex-individual' or 'fidelity-brokerage'. Pass the same slug in every call for one statement.",
    ),
  payer: PayerSchema,
  accountNumber: z
    .string()
    .optional()
    .describe("The account number as printed. Leave it out when the form prints none."),
  sourceNote: z.string().optional(),
};

interface StatementInput {
  year: number;
  accountSlug?: string;
  payer: { name: string; tin: string };
  sourceNote?: string;
}

export const accountSlugFor = (input: Pick<StatementInput, "accountSlug" | "payer">): string =>
  input.accountSlug || slugify(input.payer.name) || `tin-${input.payer.tin.replace(/-/g, "")}`;

export async function statementContext(
  input: StatementInput,
  toolContext: Parameters<typeof requireUserContext>[0],
  form: string,
): Promise<{ ctx: IngestCtx; slug: string }> {
  const { scope, userId, filingId } = await requireUserContext(toolContext);
  const slug = accountSlugFor(input);
  const sourceNote = input.sourceNote ?? `${form} ingested via structured payload`;
  return { ctx: { scope, userId, filingId, year: input.year, sourceNote }, slug };
}
