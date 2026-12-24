import { MASTRA_RESOURCE_ID_KEY } from "@mastra/core/request-context";
import { registerApiRoute } from "@mastra/core/server";
import { cade } from "../../agents/cade";
import { deleteFilingBlobs } from "../../db/blobStore";
import { createOwnerFiling, deleteFilingCascade, getMembership } from "../../db/filings";
import { deductionsThreadId, mainThreadId } from "../../threads";

/* The SQL cascade does not reach the blob files or the Mastra threads: this route deletes both. */

export const deleteFilingRoute = registerApiRoute("/app/filings/:filingId", {
  method: "DELETE",
  handler: async (ctx) => {
    const requestContext = ctx.get("requestContext");
    const callerId = requestContext?.get(MASTRA_RESOURCE_ID_KEY) as string | undefined;
    if (!callerId) return ctx.json({ error: "unauthorized" }, 401);

    const filingId = ctx.req.param("filingId");
    if (!filingId) return ctx.json({ error: "missing filingId" }, 400);

    /* There is no RLS: this gate is all that keeps the caller from another filing. */
    const ownership = await getMembership(filingId, callerId, "owner");
    if (!ownership) return ctx.json({ error: "forbidden" }, 403);
    const taxYear = ownership.taxYear;

    /*
     * Two databases and a folder cannot change as one. So an empty filing takes this one's place
     * first: if that fails, nothing is lost. It goes last: if a step between fails, the user can
     * delete again, and no thread is left to open in the next filing of the same year.
     */
    const memory = await cade.getMemory();
    await createOwnerFiling({ filingId, userId: callerId, taxYear, replace: true });
    await deleteFilingBlobs(filingId);
    await memory?.deleteThread(mainThreadId(callerId, taxYear));
    await memory?.deleteThread(deductionsThreadId(callerId, taxYear));
    await deleteFilingCascade(filingId);

    return ctx.json({ ok: true, filingId, taxYear });
  },
});
