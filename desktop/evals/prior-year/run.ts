/* npm run eval:prior-year -- [model…] [--tier=smoke|politician] [--case=<part of an id>] [--out=<folder>] */
import { newOutDir, startEval } from "../lib/start.ts";
import { optionsFromArgs } from "./options.ts";

await startEval("prior-year", optionsFromArgs(process.argv.slice(2), newOutDir("prior-year")));
