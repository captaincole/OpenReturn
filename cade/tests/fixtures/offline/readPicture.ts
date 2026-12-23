import { readFileSync } from "node:fs";
import { readDocument } from "../../../src/mastra/documents/read";

/* Reads the picture it is given and ends by itself: readPicture.test.ts runs it in a process of its own. */
void readDocument(readFileSync(process.argv[2])).then((read) =>
  process.stdout.write(JSON.stringify(read)),
);
