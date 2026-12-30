/* What Cade did in each turn, by return. Each step that he takes is a write, so it shows at once. */
import type { DbAdapter } from "../../kernel/types";
import { listTurns, type TraceTurn } from "../trace";
import type { DatabaseWrites } from "./databaseWrites";
import type { Readable } from "./readable";
import { savedByKey, savedState } from "./rereading";

/** The turns of a return, the newest first; null until they are read. */
export type Activity = (filingId: string) => Readable<TraceTurn[] | null>;

export function activityOf(db: DbAdapter, writes: DatabaseWrites): Activity {
  const turns = savedByKey((filingId) =>
    savedState<TraceTurn[] | null>({
      what: "activity",
      writes,
      tables: ["trace_turns", "trace_steps"],
      nothing: null,
      read: () => listTurns(db, filingId),
    }),
  );
  return (filingId) => turns(filingId).state;
}
