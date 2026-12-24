import { MASTRA_RESOURCE_ID_KEY } from "@mastra/core/request-context";
import { registerApiRoute } from "@mastra/core/server";
import { cade } from "../../agents/cade";
import { cadeWorkingMemorySchema, type PlanItem } from "../../agents/cade.workingMemory";
import { mainThreadId } from "../../threads";
import { buildAppState } from "../appStateData";
import { DEMO_TAX_YEAR } from "../demoSession";
import { REQUEST_CONTEXT_KEYS } from "../requestContext";

async function readCadePlan(threadId: string): Promise<PlanItem[]> {
  /* A missing or malformed plan must never take down the whole /app/state response. */
  try {
    const memory = await cade.getMemory();
    if (!memory) return [];
    const raw = await memory.getWorkingMemory({ threadId });
    if (!raw) return [];
    const parsed = cadeWorkingMemorySchema.safeParse(JSON.parse(raw));
    if (!parsed.success) return [];
    return parsed.data.plan ?? [];
  } catch {
    return [];
  }
}

export const appStateRoute = registerApiRoute("/app/state", {
  method: "GET",
  handler: async (ctx) => {
    const requestContext = ctx.get("requestContext");
    const userId = requestContext?.get(MASTRA_RESOURCE_ID_KEY) as string | undefined;
    const authEmail =
      (requestContext?.get(REQUEST_CONTEXT_KEYS.userEmail) as string | undefined) ?? null;
    if (!userId) return ctx.json({ error: "unauthorized" }, 401);

    const plan = await readCadePlan(mainThreadId(userId, DEMO_TAX_YEAR));
    return ctx.json(await buildAppState(userId, authEmail, plan));
  },
});
