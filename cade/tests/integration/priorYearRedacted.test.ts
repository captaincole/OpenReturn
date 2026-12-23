import net from "node:net";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  asked,
  type Asked,
  type Drawn,
  everythingIn,
  importReturn,
  pdfOf,
  printed,
  setAnswer,
} from "./priorYearHarness";

/*
 * Last year's return imported with REDACT_IDS on: page text goes out with tokens
 * in it, real values are stored, and a fault says nothing of the return. The
 * taxpayers are made up. `core` and `entities` stand in for what a model would
 * make of the text it was sent: they know a value only by its token.
 */

const { tokenFor } = await import("../../src/mastra/db/idVault");
const { getAppDb } = await import("../../src/mastra/db/appDb");
const { listPriorYearRuns } = await import("../../src/mastra/db/priorYearIngestRuns");
const { loadAndEvaluateScenario } = await import("../../src/mastra/loadScenario");
const { REFUSALS } = await import("../../src/mastra/documents/page");
const { workpaperOf } = await import("../../src/mastra/workflows/ingestPriorReturn/workpaper");

const [ROWAN, IMKE, WREN] = ["666-47-3826", "666-12-3456", "666 55 1212"];
const [KELP, ROUTING, ACCOUNT] = ["98-7654321", "021000021", "4455667788"];
const NUMBERS = [ROWAN, IMKE, WREN, KELP, ROUTING, ACCOUNT];

const COVER = ["Your 2024 tax return is enclosed. Please keep this copy for your records."];
const FORM_1040 = [
  "Form 1040 U.S. Individual Income Tax Return 2024",
  "Filing status: [x] Married filing jointly",
  `Rowan Ashgrove   Your social security number ${ROWAN}`,
  `Imke Ashgrove   Spouse's social security number ${IMKE}`,
  `Dependents: Wren Ashgrove   Social security number ${WREN}   Daughter`,
  "11 Adjusted gross income 481,105.",
  `35b Routing number ${ROUTING}   35d Account number ${ACCOUNT}`,
];
const SCHEDULE_E = [
  "Schedule E (Form 1040) 2024 Supplemental Income and Loss, page 2",
  `Part II   28 A   Tidewater Kelp Partners LP   Employer identification number ${KELP}`,
  "Passive loss not allowed 1,250.",
];
const SCAN: Drawn = { picture: `Form 4562, SSN ${ROWAN}` };

const unknown = { bornBeforeThreshold: "unknown", blind: "unknown", occupation: "" };
const nobody = { firstName: "", lastName: "", ssn: "", ...unknown };
const core = (more: object) => ({
  returnYear: 2024,
  filingStatus: "married_filing_jointly",
  taxpayer: nobody,
  spouse: nobody,
  address: { street: "", apt: "", city: "", state: "", zip: "" },
  dependents: [],
  spouseItemizesSeparate: "unknown",
  digitalAssets: "unknown",
  itemized: "unknown",
  filedForm2555: "unknown",
  preparerName: "",
  form1040Lines: [{ line: "line11", amount: 481105 }],
  schedule2Lines: [],
  schedule3Lines: [],
  ...more,
});
const entities = (more: object) => ({
  k1s: [],
  rentals: [],
  businesses: [],
  interestPayers: [],
  dividendPayers: [],
  childcareProviders: [],
  hasHouseholdEmployee: "unknown",
  hasForeignAccounts: "unknown",
  ...more,
});

/* The token that follows these words on the pages of a request. */
function after({ texts }: Asked, words: string): string {
  const found = new RegExp(`${words} (\\[[A-Z]+-\\d+[a-z]?\\])`).exec(
    texts.join("\n").replace(/ +/g, " "),
  );
  if (!found) throw new Error(`no token after "${words}"`);
  return found[1];
}

/* Triage by the first line of each page. */
const formOf = (text: string) =>
  text.includes("Form 1040 U.S.")
    ? "form_1040"
    : text.includes("Schedule E")
      ? "schedule_e"
      : "boilerplate";
const triage = ({ texts, pages }: Asked) => ({
  pages: pages.map((page, index) => ({
    page,
    formCode: formOf(texts[index + 1]),
    taxYear: 2024,
    jurisdiction: "federal",
    title: "",
  })),
});

/* The first and last name before these words and the number after them, all as tokens. */
function person({ texts }: Asked, words: string) {
  const [first, last, number] = Array<string>(3).fill("(\\[[A-Z]+-\\d+[a-z]?\\])");
  const found = new RegExp(`${first} ${last} ${words} ${number}`).exec(
    texts.join("\n").replace(/ +/g, " "),
  );
  if (!found) throw new Error(`no name before "${words}"`);
  const [, firstName, lastName, ssn] = found;
  return { firstName, lastName, ssn };
}
const readCore = (request: Asked) =>
  core({
    taxpayer: { ...nobody, ...person(request, "Your social security number") },
    spouse: { ...nobody, ssn: person(request, "Spouse's social security number").ssn },
    dependents: [
      {
        ...person(request, "Social security number"),
        relationship: "Daughter",
        childTaxCredit: "unknown",
        creditForOtherDependents: "unknown",
      },
    ],
  });
const kelp = (request: Asked) => ({
  entityName: after(request, "28 A"),
  ein: after(request, "Employer identification number"),
  entityType: "1065",
  finalInPriorYear: "unknown",
  endingBasis: null,
  suspendedBasisLoss: null,
  suspendedAtRiskLoss: null,
  suspendedPassiveLoss: 1250,
});

/* A model that reads what is there. */
function reader(request: Asked): unknown {
  if (request.step === "triage") return triage(request);
  return request.texts[1].includes("Schedule E")
    ? entities({ k1s: [kelp(request)] })
    : readCore(request);
}

const connect = vi.spyOn(net.Socket.prototype, "connect");
afterEach(() => {
  vi.unstubAllEnvs();
  expect(connect).not.toHaveBeenCalled();
});

const FORM = "prior_year_return.form_1040";
const ENTITIES = "prior_year_return.entity_carryovers";
const expectNothingOfTheReturn = (text: string) => {
  for (const value of [...NUMBERS, "Ashgrove", "Kelp", "481,105", "481105"]) {
    expect(text).not.toContain(value);
  }
};

describe("last year's return, REDACT_IDS on", () => {
  it("goes out as text with tokens and is stored with the numbers they stand for", async () => {
    setAnswer(reader);
    const { scope, run, facts } = await importReturn([COVER, FORM_1040, SCAN, SCAN, SCHEDULE_E]);
    expect(run).toMatchObject({ status: "completed", pageCount: 5, error: null });

    /* The numbers over the pages are the file's own, with the unread ones left out. */
    expect(asked.map(({ step, pages }) => [step, pages])).toEqual([
      ["triage", [1, 2, 5]],
      ["extract", [2]],
      ["extract", [5]],
    ]);
    for (const { body, texts } of asked) {
      for (const value of NUMBERS) {
        expect(body).not.toContain(value);
        expect(body).not.toContain(value.replace(/\D/g, ""));
      }
      expect(body).not.toMatch(/Rowan|Imke|Wren|Ashgrove|Kelp/i);
      expect(texts.every((text) => !["image", "document", "file"].includes(text))).toBe(true);
      expect(body).not.toMatch(/JVBERi|iVBORw/);
    }
    expect(asked[1].texts.join("\n")).toContain("11 Adjusted gross income 481,105.");

    expect(facts.get(FORM)).toEqual({
      returnYear: 2024,
      filingStatus: "married_filing_jointly",
      taxpayer: { firstName: "Rowan", lastName: "Ashgrove", ssn: ROWAN },
      spouse: { ssn: IMKE },
      dependents: [
        { firstName: "Wren", lastName: "Ashgrove", ssn: WREN, relationship: "Daughter" },
      ],
      lines: { line11: 481105 },
    });
    expect(facts.get(ENTITIES)).toMatchObject({
      k1s: [{ entityName: "Tidewater Kelp Partners LP", ein: KELP, suspendedPassiveLoss: 1250 }],
    });
    /* No token outside the vault, and nothing of the return in the run's records or the log. */
    expect(await everythingIn("app", ["id_vault"])).not.toMatch(/\[[A-Z]+-\d/);
    expectNothingOfTheReturn(await everythingIn("mastra"));
    expect(printed).toEqual([]);

    /* The taxpayer and Cade read what is missing with the workpaper's own warnings. */
    const missing = `Pages 3-4 were not read, each for this reason: ${REFUSALS.picture}`;
    expect(run.warnings).toEqual([missing]);
    const scenario = await loadAndEvaluateScenario(scope, { id: scope.filingId, taxYear: 2025 });
    const runs = await listPriorYearRuns(scope);
    expect(workpaperOf(scenario, runs).warnings).toContain(missing);
    vi.stubEnv("REDACT_IDS", "");
    expect(workpaperOf(scenario, runs).warnings).not.toContain(missing);
  });

  it("asks once more after a token that is not on the page, and keeps the better answer", async () => {
    setAnswer((request) => {
      const answer = reader(request) as ReturnType<typeof readCore>;
      const slip = request.step === "extract" && asked.length === 2;
      return slip ? { ...answer, spouse: { ...nobody, ssn: "[SSN-9]" } } : answer;
    });
    const { run, facts } = await importReturn([FORM_1040]);
    expect(asked.map(({ step }) => step)).toEqual(["triage", "extract", "extract"]);
    expect(asked[2].texts.at(-1)).toMatch(/^Your last answer held a token/);
    expect(facts.get(FORM)).toMatchObject({ taxpayer: { ssn: ROWAN }, spouse: { ssn: IMKE } });
    expect(run.warnings).toEqual([]);
  });

  it("stores nothing for a token made up twice, and keeps all that stands beside it", async () => {
    /* [SSN-1] is another person of this filing, from the chat: known, and not on these pages. */
    const chat = (scope: { userId: string; filingId: string }) =>
      tokenFor(scope, "SSN", "666-99-0001");
    setAnswer((request) => {
      if (request.step === "triage") return triage(request);
      if (request.texts[1].includes("Schedule E")) return reader(request);
      return {
        ...readCore(request),
        taxpayer: {
          ...person(request, "Your social security number"),
          ...{ lastName: "", ssn: "[SSN-1]", ...unknown },
        },
        preparerName: "[NAME-7] of [SSN-9]",
      };
    });
    const { run, facts } = await importReturn([FORM_1040, SCHEDULE_E], chat);
    expect(facts.get(FORM)).toMatchObject({
      taxpayer: { firstName: "Rowan" },
      spouse: { ssn: IMKE },
      lines: { line11: 481105 },
    });
    expect(JSON.stringify(facts.get(FORM))).not.toMatch(/666-99-0001|SSN-|preparerName/);
    expect(facts.get(ENTITIES)).toMatchObject({ k1s: [{ ein: KELP }] });
    expect(run.warnings).toEqual([
      "2 names or numbers on page 1 could not be matched to the return, so nothing was taken for it.",
    ]);
  });

  it("takes a masked SSN for a blank one, with no second request", async () => {
    const masked = FORM_1040.map((line) => line.replace(ROWAN, "XXX-XX-3826"));
    setAnswer(reader);
    const { run, facts } = await importReturn([masked]);
    expect(asked).toHaveLength(2);
    expect(facts.get(FORM)).toMatchObject({ spouse: { ssn: IMKE }, lines: { line11: 481105 } });
    expect(facts.get(FORM)).not.toHaveProperty("taxpayer.ssn");
    expect(run.warnings).toEqual([]);
  });

  it("uses only the pages it sent, and says which the model passed over", async () => {
    setAnswer((request) => {
      if (request.step === "extract") return reader(request);
      const [page] = triage(request).pages;
      return { pages: [page, { ...page, page: 3 }, { ...page, page: 77, formCode: "schedule_a" }] };
    });
    const { run } = await importReturn([FORM_1040, SCHEDULE_E, SCAN]);
    expect(asked.map(({ pages }) => pages)).toEqual([[1, 2], [1]]);
    expect(run.warnings).toEqual([
      `Page 3 was not read. ${REFUSALS.picture}`,
      "Page 2 was not used. The model did not say what form it is.",
    ]);
  });
});

describe("an import that stops, REDACT_IDS on", () => {
  const damaged = () => Promise.resolve(new Uint8Array(Buffer.from(`%PDF-1.7 SSN ${ROWAN}`)));
  const locked = async () => {
    const pdf = await pdfOf([FORM_1040]);
    pdf.encrypt({ userPassword: "open sesame", ownerPassword: "owner" });
    return pdf.save();
  };
  const scans = async () => (await pdfOf([SCAN, SCAN])).save();
  it.each([
    ["is damaged", damaged, "The file is damaged, or it is not what its name says."],
    ["needs a password", locked, "The file is password-protected. An unlocked copy can be read."],
    [
      "is all pictures",
      scans,
      `Pages 1-2 were not read, each for this reason: ${REFUSALS.picture}`,
    ],
  ])("sends nothing and says why when the file %s", async (_, make, error) => {
    setAnswer(reader);
    const { run, facts } = await importReturn(await make());
    expect(run).toMatchObject({ status: "failed", error });
    expect(asked).toEqual([]);
    expect(facts.size).toBe(0);
  });

  it("says what was not read when what was read holds nothing to save", async () => {
    setAnswer(reader);
    const { run } = await importReturn([COVER, SCAN]);
    expect(run).toMatchObject({
      status: "failed",
      error: `Page 2 was not read. ${REFUSALS.picture}`,
    });
  });

  it("sends no further page once a number on file is still in one", async () => {
    let added: Promise<unknown> | undefined;
    const statement = [...SCHEDULE_E, "Units held at year end 12345678"];
    const { run, facts } = await importReturn([statement], async (scope) => {
      setAnswer((request) => {
        expect(request.body).toContain("12345678");
        /* From here on the filing knows this number as an account: a fault the last check has to see. */
        added ??= tokenFor(scope, "ACCT", "12345678");
        return triage(request);
      });
    });
    await added;
    expect(asked.map(({ step }) => step)).toEqual(["triage"]);
    expect(run.status).toBe("failed");
    expect(run.error).toMatch(/stopped and nothing was sent.*\(1 found\)/);
    expect(facts.size).toBe(0);
  });

  const echo = ({ texts }: Asked) =>
    Response.json(
      { type: "error", error: { type: "invalid_request_error", message: texts.join("\n") } },
      { status: 400 },
    );
  const notInSchema = (request: Asked) => ({ pages: [{ page: request.texts.join("\n") }] });
  it.each([
    ["the model's server quotes the request", echo, /AI_APICallError, status 400/],
    ["an answer quotes a page in a field that holds a number", notInSchema, /error \(\w+\)/],
  ])("names only the error's class when %s", async (_, answer, error) => {
    setAnswer(answer);
    const { run } = await importReturn([FORM_1040]);
    expect(run).toMatchObject({ status: "failed", error: expect.stringMatching(error) });
    expectNothingOfTheReturn(
      [JSON.stringify(run), await everythingIn("mastra"), ...printed].join("\n"),
    );
    /* What the operator gets: one line or more that says an error's details were withheld. */
    expect(printed.join("\n")).toContain("Details withheld (REDACT_IDS)");
  });

  it("names only the error's class when a crash quotes what was to be stored", async () => {
    setAnswer(reader);
    await getAppDb().execute(
      `CREATE TRIGGER fault BEFORE INSERT ON tax_facts BEGIN SELECT RAISE(ABORT, 'bad value ${ROWAN} Ashgrove'); END`,
    );
    try {
      const { run, facts } = await importReturn([FORM_1040]);
      expect(run).toMatchObject({
        status: "failed",
        error: expect.stringMatching(/^The import stopped on an error \(Lib\w+\)\./),
      });
      expect(facts.size).toBe(0);
      expectNothingOfTheReturn(
        [JSON.stringify(run), await everythingIn("mastra"), ...printed].join("\n"),
      );
    } finally {
      await getAppDb().execute("DROP TRIGGER fault");
    }
  });
});
