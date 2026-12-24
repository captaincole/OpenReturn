import { Mastra } from "@mastra/core";
import "dotenv/config";
import { cade } from "./agents/cade";
import { cadeDeductions } from "./agents/cadeDeductions";
import { ensureAppSchema } from "./db/appDb";
import { ConsoleLogger } from "./server/consoleLogger";
import { createObservability } from "./server/observability";
import { requestGuard } from "./server/requestGuard";
import { appStateRoute } from "./server/routes/appState";
import { addAskTurnRoute, createAskRoute, getAskThreadRoute } from "./server/routes/ask";
import { createFilingRoute } from "./server/routes/createFiling";
import { deleteFilingRoute } from "./server/routes/deleteFiling";
import { listPriorYearRunsRoute, startPriorYearIngestRoute } from "./server/routes/priorYear";
import { retryReviewsRoute } from "./server/routes/retryReviews";
import { sessionResetRoute } from "./server/routes/sessionReset";
import { createStorage } from "./server/storage";
import { userMiddleware } from "./server/userMiddleware";
import { askTurnWorkflow } from "./workflows/askTurn";
import { ingestPriorReturnWorkflow } from "./workflows/ingestPriorReturn";
import { reviewDecisionWorkflow } from "./workflows/reviewDecision";

const storage = await createStorage();

/*
 * app.db gets its tables before the server listens. The web app reads the same
 * file, and its first page can load before Cade's first request. The health
 * check does not help: the built server answers it before any middleware runs.
 */
await ensureAppSchema();

/* Hoisted for onError: Mastra does not log unhandled handler exceptions before its 500. */
const logger = new ConsoleLogger({ name: "openreturn", level: "info" });

export const mastra = new Mastra({
  /*
   * Cade, once per conversation: the return's thread and its deductions thread
   * (short instructions, few tools). Grounding and tax-code answers come from
   * Canon over MCP (canon/client.ts).
   */
  agents: { cade, cadeDeductions },
  workflows: {
    reviewDecision: reviewDecisionWorkflow,
    askTurn: askTurnWorkflow,
    ingestPriorReturn: ingestPriorReturnWorkflow,
  },
  storage,
  logger,
  observability: createObservability(),
  /* documents/install.ts names the files of these itself, so the build can't see that a server needs them. */
  bundler: { dynamicPackages: ["tesseract.js", "@tesseract.js-data/eng"] },
  server: {
    /* Without a host, Node listens on every interface. MASTRA_HOST opens it wider. */
    host: process.env.MASTRA_HOST ?? "127.0.0.1",
    /*
     * Mastra catches handler throws before any middleware sees them; without this hook
     * they become a generic 500 with no log.
     */
    onError: (err, ctx) => {
      logger.error("unhandled handler error", {
        method: ctx.req.method,
        path: ctx.req.path,
        err,
      });
      return ctx.json({ error: "internal server error" }, 500);
    },
    /* The browser never calls the agent. Else Mastra sends Access-Control-Allow-Origin: *. */
    cors: false,
    middleware: [
      /* First: refuse foreign Origin and Host headers before anything reads the user. */
      requestGuard,
      userMiddleware,
    ],
    apiRoutes: [
      appStateRoute,
      createFilingRoute,
      deleteFilingRoute,
      retryReviewsRoute,
      sessionResetRoute,
      createAskRoute,
      addAskTurnRoute,
      getAskThreadRoute,
      startPriorYearIngestRoute,
      listPriorYearRunsRoute,
    ],
  },
});
