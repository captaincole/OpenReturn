import type { ProcessLLMRequestArgs } from "@mastra/core/processors";
import type { RequestContext } from "@mastra/core/request-context";
import type { Scope } from "../../db/appDb";
import { resolveOwnerFilingForYear } from "../../db/filings";
import { DEMO_TAX_YEAR } from "../../server/demoSession";
import type { CadeRequestContext } from "../../server/requestContext";
import { threadTaxYear } from "../../threads";

export interface UserContext {
  userId: string;
  filingId: string;
  taxYear: number;
  scope: Scope;
  authEmail: string | null;
}

interface ToolContext {
  requestContext?: RequestContext<CadeRequestContext>;
  agent?: { threadId?: string; resourceId?: string };
}

/*
 * Mastra supplies the resolved thread on tool calls, but processors get it on
 * MessageList. Use the run's memory scope, never a field on a client message.
 */
export function requireProcessorUserContext(
  args: Pick<ProcessLLMRequestArgs, "requestContext" | "messageList">,
): Promise<UserContext> {
  return requireUserContext({
    requestContext: args.requestContext as RequestContext<CadeRequestContext> | undefined,
    agent: args.messageList?.serialize().memoryInfo ?? undefined,
  });
}

/* Throws when a value cannot resolve: a misconfiguration must surface, not hide behind defaults. */
export async function requireUserContext(
  toolContext: ToolContext | undefined,
): Promise<UserContext> {
  const rc = toolContext?.requestContext;
  if (!rc)
    throw new Error("requestContext missing — was this tool called outside an authed request?");
  const userId = rc.get("userId");
  const authEmail = rc.get("userEmail") ?? null;
  if (!userId)
    throw new Error("owner missing — complete first-run setup in the web app before chatting");
  const { threadId, resourceId } = toolContext?.agent ?? {};
  if (resourceId !== undefined && resourceId !== userId) {
    throw new Error("The conversation belongs to another user.");
  }
  /* Standalone tools and evals can run without memory. A supplied thread must resolve. */
  const taxYear = threadId === undefined ? DEMO_TAX_YEAR : threadTaxYear(userId, threadId);
  const filing = await resolveOwnerFilingForYear(userId, taxYear);
  return {
    userId,
    filingId: filing.id,
    taxYear,
    scope: { userId, filingId: filing.id },
    authEmail,
  };
}
