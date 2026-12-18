import { createTokenizer, hasTokens, resolveDeep, TokenInValueError } from "../db/idVault";
import { redactIds } from "../models";
import { requireUserContext } from "../tools/core/userContext";

/*
 * The tool side of REDACT_IDS. The model only ever has tokens ([SSN-1]), so before
 * a tool's body runs, restore facts and keys from the filing's vault. Keep
 * ambiguous short tokens in notes for the next model call. A key built from a TIN is
 * the key the tool wrote. After it runs, with REDACT_IDS on, every ID number in
 * its output becomes a token again.
 *
 * Tokens are resolved whether or not REDACT_IDS is on now: a thread from a time
 * it was on still holds them, and a token must never be stored as a value.
 *
 * Mastra checks the input against the tool's schema before this runs, so the
 * schema sees the token, not the number. An ID field in a tool's input schema
 * must accept the token form: a plain string, with no digit pattern or length.
 *
 * The wrapper is a copy of the tool with the same prototype, id, description and
 * schemas, so load_tool (ToolSearchProcessor) and the agent see the same tool.
 */

type Execute = (input: unknown, context?: unknown) => Promise<unknown>;
/* Any tool: the execute of a Mastra tool takes its own input type. */
type Executable = { id: string; execute?: (...args: never[]) => unknown };

export function withIdTokens<T extends Executable>(tool: T): T {
  const execute = tool.execute as Execute | undefined;
  if (!execute) return tool;
  const wrapped = Object.assign(Object.create(Object.getPrototypeOf(tool)) as T, tool);
  (wrapped as unknown as { execute: Execute }).execute = async (
    input: unknown,
    context?: unknown,
  ) => {
    const redact = redactIds();
    if (!redact && !hasTokens(input)) return execute.call(tool, input, context);
    const { scope, taxYear } = await requireUserContext(
      context as Parameters<typeof requireUserContext>[0],
    );
    /* An upload request can name a prior document year. Other top-level years select this return. */
    if (
      tool.id !== "request-document-upload" &&
      input &&
      typeof input === "object" &&
      "year" in input &&
      input.year !== undefined &&
      input.year !== taxYear
    ) {
      throw new Error("The tool year must match the conversation's filing year.");
    }
    const resolved = await resolveDeep(scope, input, redact);
    if (!redact) return execute.call(tool, resolved, context);
    try {
      const output = await execute.call(tool, resolved, context);
      return await (await createTokenizer(scope)).deep(output);
    } catch (error) {
      /* An exception can echo arbitrary resolved arguments, even in its cause or stack. */
      if (error instanceof TokenInValueError) throw error;
      throw new Error("The tool failed. Check the inputs and confirm the result before retrying.");
    }
  };
  return wrapped;
}

/* The same wrapper over every tool of a registry, keeping its keys. */
export function withIdTokensAll<R extends Record<string, Executable>>(tools: R): R {
  return Object.fromEntries(
    Object.entries(tools).map(([name, tool]) => [name, withIdTokens(tool)]),
  ) as R;
}
