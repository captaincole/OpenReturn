import type { Scope } from "../../db/appDb";
import { resolveOwnerFilingForYear } from "../../db/filings";
import { TAX_YEAR } from "../../taxYear";
import type { ToolContext } from "../../tool";

export interface UserContext {
  userId: string;
  filingId: string;
  taxYear: number;
  scope: Scope;
  authEmail: string | null;
}

/* Throws when a value cannot resolve: a misconfiguration must surface, not hide behind defaults. */
export async function requireUserContext(
  toolContext: ToolContext | undefined,
): Promise<UserContext> {
  const request = toolContext?.requestContext;
  if (!request) throw new Error("requestContext missing — for whom does this tool run?");
  const { userId, userEmail: authEmail } = request;
  if (!userId) throw new Error("owner missing — the request names no user");
  const taxYear = TAX_YEAR;
  const filing = await resolveOwnerFilingForYear(userId, taxYear);
  return {
    userId,
    filingId: filing.id,
    taxYear,
    scope: { userId, filingId: filing.id },
    authEmail,
  };
}
