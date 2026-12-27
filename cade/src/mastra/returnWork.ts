/*
 * The work that runs for a return, so that deleting the return stops it: a turn of Cade or a
 * review of Canon goes on for minutes, and sends the deleted answers to the model with each step.
 */
const controllers = new Map<string, AbortController>();

function controllerOf(filingId: string): AbortController {
  const known = controllers.get(filingId) ?? new AbortController();
  controllers.set(filingId, known);
  return known;
}

/** Aborts when the return is deleted. */
export const workSignal = (filingId: string): AbortSignal => controllerOf(filingId).signal;

/** Stops the work of a return, and any that starts later. */
export const stopWork = (filingId: string): void =>
  controllerOf(filingId).abort(new Error("The return was deleted."));

/** The return was not deleted after all. */
export const allowWork = (filingId: string): boolean => controllers.delete(filingId);
