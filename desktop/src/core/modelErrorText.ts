const UNREACHABLE_PREFIX = "error sending request for url (";

/** Turns a failed model request into words a person can act on. */
export function modelErrorText(err: unknown): string {
  const message = err instanceof Error ? err.message : String(err);
  if (!message.startsWith(UNREACHABLE_PREFIX)) return message;
  const address = message.slice(UNREACHABLE_PREFIX.length).split(")")[0];
  const host = address.split("/").slice(0, 3).join("/");
  return `The model server at ${host} did not answer. Check that it is on and on this network, or pick another model in Settings.`;
}
