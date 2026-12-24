/*
 * What goes wrong while a file is read, as a line for the server's log. It names the
 * error's class only: the message may quote the document.
 */

/* Something that the install lacks. No document can say that, so it is named in full. */
export class Missing extends Error {}

let say = (line: string) => console.error(line);
export const sayFaultsTo = (way: typeof say): void => {
  say = way;
};

export function tellFault(what: string, error: unknown): void {
  const name = error instanceof Error ? error.constructor.name : typeof error;
  say(`[documents] ${what}: ${error instanceof Missing ? error.message : name}`);
}
