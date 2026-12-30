/*
 * Reads a streamed answer: lines of `data: {json}`, which the network cuts anywhere. The last
 * line can come with no line end, so the reader is told when the answer is over.
 */
export function sseReader<Event>(onEvent: (event: Event) => void) {
  let rest = "";
  let failure: { reason: unknown } | null = null;

  const read = (line: string) => {
    const text = line.trim();
    /* Some servers send an error as bare JSON, or in a list. */
    const data = /^(data:|[{[])/.test(text) ? text.replace(/^data:/, "").trim() : "";
    if (data === "" || data === "[DONE]") return;
    try {
      const [first] = [JSON.parse(data) as Event | Event[]].flat() as Event[];
      if (first !== undefined) onEvent(first);
    } catch (reason) {
      failure ??= { reason };
    }
  };

  return {
    push(chunk: string): void {
      const lines = (rest + chunk).split("\n");
      rest = lines.pop() ?? "";
      lines.forEach(read);
    },
    /** Reads what is left, and throws when a piece could not be read. */
    end(): void {
      read(rest);
      rest = "";
      if (failure)
        throw new Error("A piece of the model's answer could not be read.", {
          cause: failure.reason,
        });
    },
  };
}
