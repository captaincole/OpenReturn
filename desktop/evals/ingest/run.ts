/* npm run eval:ingest -- [model…] [--full] [--runs=N] [--doc=<part of a name>] [--out=<folder>] */
import { newOutDir, startEval } from "../lib/start.ts";
import { optionsFromArgs } from "./options.ts";

await startEval("ingest", optionsFromArgs(process.argv.slice(2), newOutDir("ingest")));
