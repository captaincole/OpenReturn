/* Cade and the person's Documents: he finds a file that is there, and adds it to the return he is in. */
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  DocumentShelf,
  FILED_RETURN_READER,
  type NewReading,
  type ShelfDocument,
} from "../../../src/core/documentShelf";
import { documentTools } from "../../../src/core/documentTools";
import type { FilingRecord } from "../../../src/core/filingStore";
import { createNavigation } from "../../../src/viewModels/navigation";
import { summaryScreen } from "../../../src/viewModels/summaryScreen";
import { HAIKU, openTestApp, type TestApp } from "../support/appModel";

const W2 = {
  year: 2025,
  employer: { name: "Brightside Logistics, Inc.", ein: "12-3456789" },
  employee: { ssn: "400-00-1234", firstName: "Dana", lastName: "Vance" },
  employerSlug: "brightside-logistics",
  box1: 79_000,
  box2: 9_420,
  sourceNote: "",
};
const w2Of = (taxYear: number): NewReading => ({
  toolName: "ingest-w2-structured",
  label: "W-2",
  issuer: "Brightside Logistics",
  taxYear,
  input: { ...W2, year: taxYear },
  problem: null,
});

let app: TestApp;
let shelf: DocumentShelf;
let filing: FilingRecord;
let other: FilingRecord;

beforeEach(async () => {
  app = await openTestApp();
  shelf = new DocumentShelf(app.model.kernel);
  filing = await app.model.store.createFiling(2025, "My return");
  other = await app.model.store.createFiling(2025, "What if I itemize");
});

async function putInDocuments(filename: string, readings: NewReading[], profile = "you" as const) {
  const bytes = new TextEncoder().encode(filename);
  const { document } = await shelf.addFile({ profile, filename, bytes });
  if (readings.length > 0) await shelf.replaceReadings(document.id, readings);
  return document;
}

interface Listed {
  documents: { documentId: string; filename: string; status: string; forms: object[] }[];
}
interface Added {
  added: object[];
  notAdded: { file: string; reason: string }[];
  factsRecorded: { key: string; value: unknown }[];
}

const call = <Result>(name: string, input: object, { id, taxYear, ownerId } = filing) =>
  documentTools(app.model.store, shelf)
    .tools.find((tool) => tool.name === name)!
    .execute(input, { filingId: id, taxYear, userId: ownerId }) as Promise<Result>;
const list = (of = filing) => call<Listed>("list-documents", {}, of);
const add = (documents: ShelfDocument[], to = filing) =>
  call<Added>("add-documents", { documentIds: documents.map(({ id }) => id) }, to);
const wagesOf = async ({ id }: FilingRecord) =>
  (await app.model.store.listFacts(id)).filter(({ category }) => category === "wages").length;

describe("Cade and the person's Documents", () => {
  it("adds a file from Documents when the person says in a return that they uploaded it", async () => {
    const w2 = await putInDocuments("w2.pdf", [w2Of(2025)]);
    const { conversations } = app.model;
    void conversations.send(filing, "return", { text: "I uploaded my W-2", model: HAIKU });
    const next = async () => {
      await vi.waitFor(() => expect(app.answers).toHaveLength(1));
      return app.answers.shift()!;
    };
    const first = await next();
    first.calls("list-documents", {});
    first.end();
    const second = await next();
    expect(await wagesOf(filing)).toBe(0);
    second.calls("add-documents", { documentIds: [w2.id] });
    second.end();
    const last = await next();
    last.says("I added your W-2 from Brightside Logistics.");
    last.end();
    await vi.waitFor(() =>
      expect(conversations.of(filing, "return").get()).toMatchObject({
        busy: false,
        messages: expect.arrayContaining([
          expect.objectContaining({ content: expect.stringContaining("I added your W-2") }),
        ]),
      }),
    );
    expect(await wagesOf(filing)).toBeGreaterThan(0);
    expect(await wagesOf(other)).toBe(0);
  });

  it("lists each form, and whether this return has it, can take it, or cannot", async () => {
    const mine = await putInDocuments("w2.pdf", [w2Of(2025)]);
    await putInDocuments("old.pdf", [w2Of(2023)]);
    await putInDocuments("new.pdf", []);
    await add([mine]);
    const byName = async (of: FilingRecord) =>
      Object.fromEntries((await list(of)).documents.map((one) => [one.filename, one]));
    const here = await byName(filing);
    expect(here["w2.pdf"].forms).toEqual([
      { form: "W-2 · Brightside Logistics", taxYear: 2025, state: "in this return" },
    ]);
    expect(here["old.pdf"].forms).toMatchObject([
      { state: "cannot be added", reason: "It is for tax year 2023, and this return is for 2025." },
    ]);
    expect(here["new.pdf"]).toMatchObject({
      forms: [],
      status: expect.stringContaining("not read yet"),
    });
    expect((await byName(other))["w2.pdf"].forms).toMatchObject([{ state: "can be added" }]);
    expect(JSON.stringify(here)).not.toContain("400-00-1234");
  });

  it("records the facts once, with no Social Security number in what Cade gets", async () => {
    const w2 = await putInDocuments("w2.pdf", [w2Of(2025)]);
    const first = await add([w2]);
    expect(first).toMatchObject({ added: [{ file: "w2.pdf" }], notAdded: [] });
    expect(first.factsRecorded).toContainEqual({ key: "identity.ssn", value: "recorded" });
    expect(JSON.stringify(first)).not.toContain("400-00-1234");
    const again = await add([w2]);
    expect(again).toMatchObject({
      added: [],
      notAdded: [{ file: "w2.pdf", reason: "in this return" }],
      factsRecorded: [],
    });
  });

  it("says why a file was not added", async () => {
    const unread = await putInDocuments("new.pdf", []);
    const lastYear = await putInDocuments("1040.pdf", [
      { ...w2Of(2025), toolName: FILED_RETURN_READER, label: "Filed return", input: {} },
    ]);
    const { added, notAdded } = await add([unread, lastYear, { ...unread, id: "gone" }]);
    expect(added).toEqual([]);
    expect(notAdded.map(({ reason }) => reason)).toEqual([
      "Documents has no file with this documentId.",
      expect.stringContaining("not read yet"),
      "It is the 2025 return. It goes into a 2026 return, as last year's.",
    ]);
  });

  it("asks Cade from the Summary, and leads to the conversation", async () => {
    await putInDocuments("w2.pdf", [w2Of(2025)]);
    const nav = createNavigation();
    const { state, actions } = summaryScreen(app.model, nav, filing);
    state.subscribe(() => {});
    await vi.waitFor(() => expect(state.get().documentsToUse).toBe(1));
    actions.addDocuments();
    expect(nav.section.get()).toBe("chat");
    await vi.waitFor(() => expect(app.answers).toHaveLength(1));
    const { messages } = app.model.conversations.of(filing, "return").get();
    expect(messages[0].content).toContain("Look in my Documents");
  });
});
