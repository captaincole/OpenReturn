/* One at a time: Cade can call two tools in one turn, and the second must see what the first wrote. */
let queue: Promise<unknown> = Promise.resolve();

export function inTurn<Result>(work: () => Promise<Result>): Promise<Result> {
  const run = queue.then(work);
  queue = run.catch(() => undefined);
  return run;
}
