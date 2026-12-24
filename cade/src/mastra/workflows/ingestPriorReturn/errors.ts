import { redactIds } from "../../models";
import { OutboundFileError } from "../../redact/attachments";
import { OutboundIdError } from "../../redact/outboundCheck";

/*
 * What a failed import says. The words go to the run's row (the card shows them),
 * the workflow's own record in mastra.db and the log. With REDACT_IDS on an
 * error from anywhere else may quote the return, or the request a page was in,
 * so of those only the class goes on, and the status a model's server answered with.
 */

/* An import that stopped for a reason we can say. Its message holds nothing from the file but page numbers. */
export class ImportError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ImportError";
  }
}

const OURS = [ImportError, OutboundIdError, OutboundFileError];

/* A class is a word from the code. A name that is anything else may come from the data. */
const className = ({ name }: Error) => (/^[A-Za-z_]+$/.test(name) ? name : "Error");

/* The model router wraps the server's answer in an error of its own. */
function statusOf(error: unknown, depth = 0): number | undefined {
  if (!(error instanceof Error) || depth > 5) return undefined;
  const { statusCode, status = statusCode } = error as { statusCode?: unknown; status?: unknown };
  return typeof status === "number" ? status : statusOf(error.cause, depth + 1);
}

/* `error` as it may be stored and shown. A new error: the first one's cause and stack stay here. */
export function withoutDetails(error: unknown): unknown {
  if (!redactIds() || OURS.some((each) => error instanceof each)) return error;
  const status = statusOf(error);
  const what = error instanceof Error ? className(error) : typeof error;
  return new ImportError(
    `The import stopped on an error (${what}${status ? `, status ${status}` : ""}). ` +
      `Details are withheld while REDACT_IDS is on.`,
  );
}
