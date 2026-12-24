import type { ChildProcess, ForkOptions } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { setTimeout as soon } from "node:timers/promises";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { readApart } from "../../../../src/mastra/documents/reader";

/*
 * The processes that read files, with another program in the reader's place: it does with each
 * page what the "file" says. The real one is in read.test.ts and integration/readPicture.test.ts.
 */

const PROGRAM = path.join(mkdtempSync(path.join(tmpdir(), "openreturn-reader-")), "fake.mjs");
writeFileSync(
  PROGRAM,
  `const say = (said) => new Promise((done) => process.send(said, () => done()));
  const DOES = {
    hangs: () => { for (;;); },
    breaks: () => process.kill(process.pid, "SIGSEGV"),
    leaves: () => process.exit(1),
    isTold: () => process.kill(process.pid, "SIGTERM"),
    faults: () => say({ fault: "[documents] a page could not be read: RangeError" }),
    says: () => {},
  };
  process.on("message", async ({ bytes, from, limits: { pictures } }) => {
    const { opening = "says", pages = [], read = { pages: [] } } = JSON.parse(Buffer.from(bytes));
    if (opening === "isDeaf") return;
    await say({ began: true });
    await DOES[opening]();
    if (pages.length) await say({ count: pages.length });
    for (let number = from; number <= pages.length; number += 1) {
      await DOES[pages[number - 1]]();
      await say({ page: { number, width: pictures, height: process.pid, words: [] }, pictures: pictures - 1 });
    }
    await say({ read });
  });`,
);

const forks = vi.hoisted(() => ({ made: [] as ChildProcess[], execPath: "" }));
vi.mock("node:child_process", async (original) => {
  const real = await original<typeof import("node:child_process")>();
  const fork = (_program: string, ...rest: [string[], ForkOptions]) => {
    const child = real.fork(PROGRAM, ...rest);
    forks.made.push(child);
    return child;
  };
  return { ...real, fork };
});
vi.mock("../../../../src/mastra/documents/install", () => ({
  nodeFor: () => ({ execPath: forks.execPath }),
}));

const file = (does: object, type: "pdf" | "picture" = "pdf") => ({
  bytes: Buffer.from(JSON.stringify(does)),
  type,
  limits: { pages: 40, pictures: 15 },
});
const pagesOf = (...pages: string[]) => file({ pages });
const refused = (number: number, reason = "failed") => ({ number, refused: reason });

let log: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  forks.made.length = 0;
  forks.execPath = process.execPath;
  log = vi.spyOn(console, "error").mockImplementation(() => {});
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "performance"] });
});
/* The processes are the module's own, so each test ends them, as a minute with nothing to read does. */
afterEach(async () => {
  vi.advanceTimersByTime(60_000);
  await vi.waitFor(() => expect(forks.made.some(({ connected }) => connected)).toBe(false));
  vi.useRealTimers();
  vi.restoreAllMocks();
});

/* Lets so many pages hang for as long as they may. */
async function hang(pages = 1) {
  for (let page = 0; page < pages; page += 1) {
    await soon(400);
    vi.advanceTimersByTime(120_000);
  }
}

it("reads one file after the other in a process that it keeps for a minute", async () => {
  const first = await readApart(pagesOf("says", "says"));
  expect(first).toMatchObject({ pages: [{ number: 1 }, { number: 2 }] });
  const warned = vi.fn();
  process.on("warning", warned);
  for (let index = 0; index < 12; index += 1) await readApart(pagesOf("says"));
  await soon(10);
  process.off("warning", warned);
  /* A listener left behind by each file would be a warning by the eleventh. */
  expect(warned).not.toHaveBeenCalled();
  expect(forks.made).toHaveLength(1);
  vi.advanceTimersByTime(59_000);
  await soon(50);
  expect(forks.made[0].connected).toBe(true);
});

it.each(["hangs", "breaks", "leaves"])(
  "loses the page on which the process %s, and reads the next with a new one",
  async (fault) => {
    const reading = readApart(pagesOf("says", fault, "says"));
    if (fault === "hangs") await hang();
    const read = await reading;
    expect(read).toMatchObject({ pages: [{ number: 1 }, refused(2), { number: 3 }] });
    /* The new process is told how many pictures are left. */
    expect(read).toMatchObject({ pages: [{ width: 15 }, {}, { width: 14 }] });
    expect(forks.made).toHaveLength(2);
    expect(log.mock.calls).toEqual([
      [expect.stringMatching(/^\[documents\] the reader ended on page 2: (SIGKILL|SIGSEGV|1)$/)],
    ]);
  },
);

it("reads no more of a file that has had its time, and says so of the rest", async () => {
  const reading = readApart(pagesOf("says", ...Array.from({ length: 9 }, () => "hangs")));
  /* Two minutes for a page, and seven for a file with fifteen pictures. */
  await hang(4);
  const pages = [2, 3, 4].map((number) => refused(number));
  const rest = [5, 6, 7, 8, 9, 10].map((number) => refused(number, "limit"));
  expect(await reading).toEqual({ pages: [expect.anything(), ...pages, ...rest] });
});

it.each([
  ["breaks", "damaged"],
  ["leaves", "failed"],
  /* As a computer short of memory does. */
  ["isTold", "failed"],
  ["hangs", "failed"],
])("refuses a photo on which the process %s as %s", async (opening, reason) => {
  const reading = readApart(file({ opening }, "picture"));
  if (opening === "hangs") await hang();
  expect(await reading).toEqual({ refused: reason });
});

it("reads a file with a new process when the one it was given to had just ended", async () => {
  await readApart(pagesOf("says"));
  forks.made[0].kill("SIGKILL");
  expect(await readApart(pagesOf("says"))).toMatchObject({ pages: [{ number: 1 }] });
  /* Not where the file is what ends it. */
  expect(await readApart(file({ opening: "breaks" }))).toEqual({ refused: "damaged" });
  expect(forks.made).toHaveLength(2);
});

it("fails, and says why in the log, when no process can be started", async () => {
  forks.execPath = "/nowhere/node";
  expect(await readApart(pagesOf("says"))).toEqual({ refused: "failed" });
  expect(log.mock.calls[0]).toEqual(["[documents] the reader could not be started: ENOENT"]);
});

/* A server that is packed as one program, and was not told of a Node, starts itself. */
it("gives up soon on a process that does not answer, and says what to set", async () => {
  const reading = readApart(file({ opening: "isDeaf" }));
  await soon(400);
  vi.advanceTimersByTime(30_000);
  expect(await reading).toEqual({ refused: "failed" });
  expect(log.mock.calls).toEqual([[expect.stringMatching(/did not answer.*READER_NODE_PATH/)]]);
});

it("reads nothing more in a process that had a damaged file", async () => {
  expect(await readApart(file({ read: { refused: "damaged" } }))).toEqual({ refused: "damaged" });
  expect(await readApart(pagesOf("says"))).toMatchObject({ pages: [{ number: 1 }] });
  expect(forks.made).toHaveLength(2);
});

it("passes a refusal on, and a fault to the log", async () => {
  const read = { refused: "password" };
  expect(await readApart(file({ opening: "faults", read }))).toEqual(read);
  expect(log.mock.calls).toEqual([["[documents] a page could not be read: RangeError"]]);
});

it("stops when it is called off, and the next file gets a new process", async () => {
  const call = new AbortController();
  const reading = readApart(pagesOf("hangs", "says"), call.signal);
  await soon(400);
  call.abort();
  await expect(reading).rejects.toThrow("aborted");
  await expect(readApart(pagesOf("says"), call.signal)).rejects.toThrow("aborted");
  expect(await readApart(pagesOf("says"))).toMatchObject({ pages: [{ number: 1 }] });
  expect(forks.made).toHaveLength(2);
});

it("reads two files at once, and a third when one of them is through", async () => {
  const slow = readApart(pagesOf("hangs"));
  const [second, third] = await Promise.all([
    readApart(pagesOf("says")),
    readApart(pagesOf("says")),
  ]);
  expect(third).toEqual(second);
  expect(forks.made).toHaveLength(2);
  await hang();
  expect(await slow).toEqual({ pages: [refused(1)] });
});
