import { createTokenizer } from "../db/idVault";
import { redactIds } from "../models";
import { requireUserContext } from "../tools/core/userContext";
import { putBack, putBackText, resolveDeep, tokensIn } from "./idResolve";

/*
 * The tool side of REDACT_IDS. The model only ever has tokens ([SSN-1]), so before
 * a tool's body runs, each token in its input becomes the number it stands for,
 * from the filing's vault (redact/idResolve.ts, which also refuses a made-up or
 * miscopied token and a number in a field of another kind). Everything the tool
 * stores is therefore real: a token is never stored, in a value, a key or a note.
 *
 * With REDACT_IDS on, what the tool gives back is covered again. Its output is
 * tokenized like any text, and then each value this call resolved is put back
 * as the token it came from, exactly: that also covers a number too short to
 * be recognized anywhere else (a five-digit account number in a message).
 *
 * When the tool throws, the model gets the tool's own words, covered the same
 * way: they say what to change ("split the facts into calls of 5"). It never
 * gets the error's cause or stack.
 *
 * Tokens are resolved whether or not REDACT_IDS is on now: a thread from a time
 * it was on still holds them. With it off, text that only has a token's shape
 * and is not in the vault is left as written.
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
    if (!redact && tokensIn(input).size === 0) return execute.call(tool, input, context);
    const { scope } = await requireUserContext(context as Parameters<typeof requireUserContext>[0]);
    const { value, used } = await resolveDeep(scope, input, redact);
    if (!redact) return execute.call(tool, value, context);
    try {
      const output = await execute.call(tool, value, context);
      return await putBack(await (await createTokenizer(scope)).deep(output), used);
    } catch (error) {
      const words = error instanceof Error && error.message ? error.message : "The tool failed.";
      /* A new error: the tool's own may carry the real arguments in its cause or stack. */
      throw new Error(await (await createTokenizer(scope)).text(putBackText(words, used)));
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
