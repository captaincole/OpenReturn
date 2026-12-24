import { RequestContext } from "@mastra/core/request-context";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { beforeAll, describe, expect, it, vi } from "vitest";
import type { CadeRequestContext } from "../../src/mastra/server/requestContext";

/*
 * REDACT_IDS end to end: Cade's real agent, processors, tools and databases, with a
 * scripted model that records every prompt it is sent. The user types a spouse's
 * SSN, a routing number and an account number, answers Cade's question with a bare
 * routing and account number, and Cade records a decision whose grounding review
 * runs (DECISION_REVIEW on). A tool ingests a W-2 with the taxpayer's SSN. No
 * prompt, and nothing sent to Canon's judges, may hold a number the vault keeps;
 * tax_facts must hold the real numbers. Test SSNs use area 666, never issued.
 */

const dir = mkdtempSync(path.join(tmpdir(), "openreturn-id-redaction-test-"));
process.env.APP_DB_PATH = path.join(dir, "app.db");
process.env.MASTRA_DB_PATH = path.join(dir, "mastra.db");
delete process.env.DECISION_REVIEW;
/* A hosted model name: the scripted model replaces it before any call. */
process.env.CADE_MODEL = "anthropic/claude-sonnet-4-6";
delete process.env.CADE_MODEL_URL;
process.env.REDACT_IDS = "1";

/*
 * Canon's grounding, recorded: everything Canon's judges would put in their
 * prompts comes from this input (decision, rationale, fact values, notes).
 */
const groundInputs: unknown[] = [];
vi.mock("../../src/mastra/canon/client", async (importOriginal) => {
  const real = await importOriginal<typeof import("../../src/mastra/canon/client")>();
  return {
    ...real,
    groundCanon: async (input: unknown) => {
      groundInputs.push(input);
      return {
        status: "ok",
        verdict: "accurate",
        reason: "the facts support it",
        citations: [],
        riskTier: "low",
        iterationCount: 1,
        log: { steps: [] },
      };
    },
  };
});

const { Mastra } = await import("@mastra/core");
const { cade } = await import("../../src/mastra/agents/cade");
const { createStorage } = await import("../../src/mastra/server/storage");
const filings = await import("../../src/mastra/db/filings");
const taxFacts = await import("../../src/mastra/db/taxFacts");
const vault = await import("../../src/mastra/db/idVault");
const { resolveDeep } = await import("../../src/mastra/redact/idResolve");
const aiDecisions = await import("../../src/mastra/db/aiDecisions");

const userId = "owner-test";
const filingId = crypto.randomUUID();
const scope = { userId, filingId };
const { mainThreadId } = await import("../../src/mastra/threads");
const threadId = mainThreadId(userId, 2025);

const SPOUSE_SSN = "666-65-4321";
const ROUTING = "011000015";
const ACCOUNT = "44556677";
const W2_SSN = "666-12-3456";
const W2_EIN = "12-3456789";
const CA_ROUTING = "021000021";
const CA_ACCOUNT = "4455667788";
/* Every number the vault keeps, in each spelling a prompt could show it. */
const ID_VALUES = [
  SPOUSE_SSN,
  "666654321",
  ROUTING,
  ACCOUNT,
  W2_SSN,
  "666123456",
  W2_EIN,
  "123456789",
  CA_ROUTING,
  CA_ACCOUNT,
];

type Prompt = Array<{ role: string; content: unknown }>;
type CallOptions = { prompt: Prompt; tools?: Array<{ name: string }> };

/* Every prompt the model was sent, as JSON. */
const prompts: string[] = [];
const conversation = (prompt: Prompt) =>
  JSON.stringify(prompt.filter((message) => message.role !== "system"));

const textOf = (message: Prompt[number]) =>
  typeof message.content === "string"
    ? message.content
    : (message.content as Array<{ type: string; text?: string }>)
        .filter((part) => part.type === "text")
        .map((part) => part.text)
        .join(" ");

type Content =
  | { type: "text"; text: string }
  | { type: "tool-call"; toolCallId: string; toolName: string; input: string };

const usage = { inputTokens: 10, outputTokens: 5, totalTokens: 15 };
const reply = (text: string): Content => ({ type: "text", text });
const callTool = (options: CallOptions, id: string, input: unknown): Content => {
  /* The model sees each tool under its registry key or its id. */
  const camel = id.replace(/-([a-z])/g, (_, char: string) => char.toUpperCase());
  const name = options.tools?.find(
    (tool) => tool.name === id || tool.name.toLowerCase() === camel.toLowerCase(),
  )?.name;
  if (!name) throw new Error(`scripted model: no tool ${id} in this step`);
  return {
    type: "tool-call",
    toolCallId: crypto.randomUUID(),
    toolName: name,
    input: JSON.stringify(input),
  };
};

/* The same answer as a stream, for a caller that streams. */
const streamOf = (content: Content) =>
  new ReadableStream({
    start(controller) {
      controller.enqueue({ type: "stream-start", warnings: [] });
      if (content.type === "text") {
        controller.enqueue({ type: "text-start", id: "t" });
        controller.enqueue({ type: "text-delta", id: "t", delta: content.text });
        controller.enqueue({ type: "text-end", id: "t" });
      } else {
        controller.enqueue(content);
      }
      controller.enqueue({ type: "finish", finishReason: finishOf(content), usage });
      controller.close();
    },
  });
const finishOf = (content: Content) => (content.type === "text" ? "stop" : "tool-calls");

/* One turn's script: the step is the number of tool results since the user's message. */
function respond(options: CallOptions) {
  const { prompt } = options;
  const lastUser = prompt.map((message) => message.role).lastIndexOf("user");
  const said = textOf(prompt[lastUser]);
  const step = prompt.slice(lastUser).filter((message) => message.role === "tool").length;
  const tokens = said.match(/\[[A-Z]+-\d+\]/g) ?? [];
  const token = (kind: string) => tokens.find((each) => each.startsWith(`[${kind}-`));

  if (said.includes("my own SSN")) {
    if (step > 0) return reply("Saved your number.");
    return callTool(options, "record-tax-facts", {
      year: 2025,
      facts: [
        {
          key: "identity.ssn",
          value: token("SSN"),
          category: "identity",
          sourceNote: "conversation",
        },
      ],
    });
  }
  if (said.includes("routing")) {
    if (step > 0) return reply("Saved your spouse's number and the refund account.");
    return callTool(options, "record-tax-facts", {
      year: 2025,
      facts: [
        {
          category: "identity",
          key: "identity.spouse.ssn",
          value: token("SSN") ?? "missing",
          sourceNote: "conversation",
        },
        {
          category: "other",
          key: "refund_deposit.account_1",
          value: {
            routingNumber: token("RTN") ?? "missing",
            accountNumber: token("ACCT") ?? "missing",
            accountType: "checking",
          },
          sourceNote: "conversation",
        },
      ],
    });
  }
  if (said.includes("second account")) {
    return reply("Sure. What are the routing and account numbers for your California refund?");
  }
  if (said.startsWith("[RTN-")) {
    /* The bare reply: its labels came from the question before it. */
    if (step > 0) return reply("Saved the California refund account.");
    return callTool(options, "record-tax-facts", {
      year: 2025,
      facts: [
        {
          category: "other",
          key: "ca_refund_deposit.account_1",
          value: {
            routingNumber: token("RTN") ?? "missing",
            accountNumber: token("ACCT") ?? "missing",
            accountType: "savings",
          },
          sourceNote: "conversation",
        },
      ],
    });
  }
  if (said.includes("jointly")) {
    if (step > 0) return reply("Recorded: married filing jointly.");
    return callTool(options, "record-ai-decision", {
      year: 2025,
      decisionKey: "decisions.filing_status",
      decision: "married_filing_jointly",
      /* The spouse's token from an earlier turn, as the model would quote it. */
      rationale: `The taxpayer is married to the spouse with SSN ${conversation(prompt).match(/\[SSN-\d+\]/)?.[0] ?? "missing"}, who lived with them all year.`,
      supportingFactKeys: ["identity.spouse.ssn", "refund_deposit.account_1"],
      confidence: "high",
      sourceNote: "conversation",
    });
  }
  if (said.includes("W-2")) {
    if (step === 0) return callTool(options, "load_tool", { toolNames: ["ingest-w2-structured"] });
    if (step === 1) {
      /* Exercise the tool boundary with synthetic raw arguments from the scripted model. */
      return callTool(options, "ingest-w2-structured", {
        year: 2025,
        employer: { name: "Acme Robotics", ein: W2_EIN },
        employee: { firstName: "Alex", lastName: "Rivera", ssn: W2_SSN },
        box1: 85000,
        box2: 9000,
        box3: 85000,
        box4: 5270,
        box5: 85000,
        box6: 1232.5,
        box15: "CA",
        box16: 85000,
        box17: 4000,
      });
    }
    return reply("Your W-2 from Acme Robotics is in.");
  }
  return reply("You're welcome.");
}

const scriptedModel = {
  specificationVersion: "v2" as const,
  provider: "scripted",
  modelId: "scripted-recorder",
  supportedUrls: {},
  async doGenerate(options: CallOptions) {
    prompts.push(JSON.stringify(options.prompt));
    const content = respond(options);
    return { content: [content], finishReason: finishOf(content), usage, warnings: [] };
  },
  async doStream(options: CallOptions) {
    prompts.push(JSON.stringify(options.prompt));
    return { stream: streamOf(respond(options)) };
  },
};

const requestContext = () =>
  new RequestContext<CadeRequestContext>([
    ["userId", userId],
    ["userEmail", "alex@example.com"],
  ]);

const turn = async (text: string) => {
  const result = await cade.stream(text, {
    memory: { thread: threadId, resource: userId },
    requestContext: requestContext() as never,
  });
  return result.text;
};

/* The conversation every test reads. The last turn replays the earlier ones from memory. */
const TURNS = [
  `My wife's SSN is ${SPOUSE_SSN}. For the refund use routing number ${ROUTING}, checking account ${ACCOUNT}.`,
  "Here is my W-2.",
  "I have a second account for my state refund.",
  `${CA_ROUTING} / ${CA_ACCOUNT}`,
  "We file jointly.",
  "Thanks!",
];

/*
 * What the conversation left, read once it is over. The tests below add to the
 * same filing and thread, so the ones that judge the conversation read this
 * and pass in any order, or alone.
 */
const after = {
  replies: [] as string[],
  prompts: [] as string[],
  known: [] as Awaited<ReturnType<typeof vault.allValues>>,
  facts: [] as Awaited<ReturnType<typeof taxFacts.listFacts>>,
  reviews: [] as unknown[],
};

/* The token the conversation gave a number. */
const tokenOf = (value: string) => {
  const entry = after.known.find((item) => item.value === value);
  if (!entry) throw new Error("the vault has no token for a number the conversation typed");
  return entry.token;
};

/* Six turns of the real agent: about 4.5 seconds alone, more beside other suites. */
beforeAll(async () => {
  new Mastra({ agents: { cade }, storage: await createStorage(), logger: false });
  cade.__updateModel({ model: scriptedModel as never });
  await filings.createOwnerFiling({ userId, filingId, taxYear: 2025 });
  for (const text of TURNS) after.replies.push(await turn(text));
  /* The decision's review runs in the background after its tool returns. */
  for (let wait = 0; wait < 200 && groundInputs.length === 0; wait++) {
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
  after.prompts = [...prompts];
  after.known = await vault.allValues(scope);
  after.facts = await taxFacts.listFacts(scope, { filingId, limit: 100 });
  after.reviews = [...groundInputs];
}, 60_000);

describe("REDACT_IDS: the model sees tokens, the return keeps the numbers", () => {
  it("runs the turns with no ID number in any prompt", () => {
    expect(after.replies).toEqual([
      expect.stringContaining("Saved"),
      expect.stringContaining("Acme Robotics"),
      expect.stringContaining("routing"),
      expect.stringContaining("California"),
      expect.stringContaining("jointly"),
      "You're welcome.",
    ]);
    expect(after.prompts.length).toBeGreaterThan(6);
    for (const value of ID_VALUES) {
      const held = after.prompts.some((prompt) => prompt.includes(value));
      expect(held, `a prompt held ${value}`).toBe(false);
    }
    /* The model was shown the tokens, and they stand for the same numbers every turn. */
    expect(
      after.known
        .filter((entry) => entry.kind === "ACCT")
        .map((entry) => entry.value)
        .sort(),
    ).toEqual([ACCOUNT, CA_ACCOUNT].sort());
    const last = conversation(JSON.parse(after.prompts.at(-1)!) as Prompt);
    for (const value of [SPOUSE_SSN, ROUTING, ACCOUNT, CA_ROUTING, CA_ACCOUNT]) {
      expect(last).toContain(tokenOf(value));
    }
  });

  it("sends Canon's judges tokens, not the numbers", async () => {
    expect(after.reviews).toHaveLength(1);
    const sent = JSON.stringify(after.reviews);
    for (const value of ID_VALUES) expect(sent, `Canon was sent ${value}`).not.toContain(value);
    expect(sent).toContain(tokenOf(SPOUSE_SSN));
    expect(sent).toContain(tokenOf(ACCOUNT));
    /* The decision row keeps the real number the token stood for. */
    const [decision] = await aiDecisions.listDecisions(scope, {
      decisionKey: "decisions.filing_status",
    });
    expect(decision.rationale).toContain(SPOUSE_SSN);
  });

  it("masks legacy numeric IDs and dynamic keys in a grounding request", async () => {
    const key = "payer.tin-666-21-8777.1099nec.ab-0712";
    const details = { [key]: { accountNumber: "AB-0712", ssn: 666487733 } };
    const record = { ...scope, taxYear: 2025, id: crypto.randomUUID() };
    await taxFacts.recordFact(scope, {
      ...record,
      category: "other",
      key,
      value: details,
      sourceNote: "statement",
    });
    await aiDecisions.recordDecision(scope, {
      ...record,
      decisionKey: "decisions.status",
      decision: true,
      rationale: "confirmed",
      confidence: "high",
      supportingFactKeys: [key],
    });
    const { reviewDecision } = await import("../../src/mastra/workflows/reviewDecision");
    const before = groundInputs.length;
    const result = await reviewDecision(scope, record.id);
    expect(result.finalVerdict).toBe("accurate");
    expect(groundInputs).toHaveLength(before + 1);
    const sent = JSON.stringify(groundInputs.at(-1));
    expect(sent).not.toMatch(/666-21-8777|0712|666487733/);
    const restored = (await resolveDeep(scope, groundInputs.at(-1))).value;
    expect(restored).toMatchObject({
      decision: { supportingFactKeys: [key] },
      facts: [{ key, value: { [key]: { accountNumber: "AB-0712", ssn: "666487733" } } }],
    });
  });

  it("stores the real numbers in tax_facts", () => {
    const { facts } = after;
    const value = (key: string) => facts.find((fact) => fact.key === key)?.value;
    expect(value("identity.spouse.ssn")).toBe(SPOUSE_SSN);
    expect(value("refund_deposit.account_1")).toMatchObject({
      routingNumber: ROUTING,
      accountNumber: ACCOUNT,
    });
    expect(value("ca_refund_deposit.account_1")).toMatchObject({
      routingNumber: CA_ROUTING,
      accountNumber: CA_ACCOUNT,
    });
    expect(String(value("identity.ssn")).replace(/\D/g, "")).toBe("666123456");
    expect(JSON.stringify(facts)).not.toMatch(/\[(SSN|ITIN|ATIN|EIN|TIN|RTN|ACCT)-\d+\]/);
  });

  it("keeps the thread as the model saw it: tokens in mastra_messages, not the numbers", async () => {
    const { createClient } = await import("@libsql/client");
    const db = createClient({ url: `file:${process.env.MASTRA_DB_PATH}` });
    const stored = JSON.stringify((await db.execute("SELECT content FROM mastra_messages")).rows);
    expect(stored).toContain(tokenOf(SPOUSE_SSN));
    for (const value of ID_VALUES)
      expect(stored, `mastra_messages held ${value}`).not.toContain(value);
  });

  it.each([
    [
      "statement.pdf",
      {
        type: "file",
        mediaType: "application/pdf",
        filename: "statement.pdf",
        data: "JVBERi0xLjQ=",
      },
    ],
    [
      "photo.png",
      { type: "file", mediaType: "image/png", filename: "photo.png", data: "iVBORw0KGgo=" },
    ],
    ["file", { type: "image", image: "data:image/png;base64,iVBORw0KGgo=" }],
  ])(
    "says that it could not read %s and runs the turn on the text typed with it",
    async (name, part) => {
      const before = prompts.length;
      const result = await cade.stream(
        [{ role: "user", content: [{ type: "text", text: "Read this." }, part] }] as never,
        {
          memory: { thread: threadId, resource: userId },
          requestContext: requestContext() as never,
        },
      );
      const chunks = [];
      for await (const chunk of result.fullStream) chunks.push(chunk.type);
      /* No tripwire: Cade gets the turn, and his instructions say what an unread file means. */
      expect(chunks).not.toContain("tripwire");
      expect(prompts).toHaveLength(before + 1);
      const prompt = JSON.parse(prompts[before]) as Prompt;
      expect(prompt.filter(({ role }) => role === "user").at(-1)?.content).toMatchObject([
        { type: "text", text: "Read this." },
        { type: "text", text: expect.stringMatching(`^\\[Document "${name}" was not read\\. `) },
      ]);
      expect(prompts[before]).not.toMatch(/JVBERi0xLjQ|iVBORw0KGgo|"type":"(?:file|image)"/);
      expect(textOf(prompt[0])).toContain("## ID redaction is on");
    },
  );

  it("keeps text and working memory safe, and prior files out, on replay", async () => {
    const memory = await cade.getMemory();
    if (!memory) throw new Error("missing Cade memory");
    await memory.updateWorkingMemory({
      threadId,
      resourceId: userId,
      workingMemory: JSON.stringify({
        plan: [
          {
            id: "confirm",
            title: "Confirm spouse",
            status: "todo",
            note: "Spouse SSN 666-21-3333",
          },
        ],
      }),
    });
    const signed = "Historical reasoning 666-43-2145";
    await memory.saveMessages({
      messages: [
        {
          id: crypto.randomUUID(),
          createdAt: new Date(),
          threadId,
          resourceId: userId,
          role: "assistant",
          content: {
            format: 2,
            parts: [
              {
                type: "reasoning",
                reasoning: signed,
                details: [{ type: "text", text: signed, signature: "synthetic" }],
                providerMetadata: { anthropic: { signature: "synthetic" } },
              },
              { type: "text", text: "I recorded 666-54-4321." },
            ],
          },
        },
      ],
    });
    /* An older turn saved before redaction was enabled can still contain a file. */
    await memory.saveMessages({
      messages: [
        {
          id: crypto.randomUUID(),
          createdAt: new Date(),
          threadId,
          resourceId: userId,
          role: "user",
          content: {
            format: 2,
            parts: [
              { type: "text", text: "Previous statement" },
              {
                type: "file",
                mimeType: "application/pdf",
                data: "data:application/pdf;base64,JVBERi0xLjQ=",
              },
              { type: "file", mimeType: "image/png", data: "data:image/png;base64,iVBORw0KGgo=" },
            ],
            experimental_attachments: [
              {
                name: "statement-666-64-2301.pdf",
                contentType: "application/pdf",
                url: "data:application/pdf;base64,JVBERi0xLjQ=",
              },
            ],
          },
        },
      ],
    });
    expect(await turn("I'll type the details.")).toBe("You're welcome.");
    const prompt = prompts.at(-1);
    expect(prompt).toMatch(/Spouse SSN \[SSN-\d+\]/);
    expect(prompt).toMatch(/I recorded \[SSN-\d+\]/);
    expect(prompt).toContain("Previous statement");
    expect(prompt).not.toMatch(/JVBERi0xLjQ|iVBORw0KGgo|"type":"(?:file|image)"|statement-666/);
    expect(prompt).not.toMatch(/666-(?:21-3333|43-2145|54-4321|64-2301)|Historical reasoning/);
  });

  /* The redactor picks the filing the way the tools do, so a token restores where it was issued. */
  it("keeps one vault and one filing for a thread named for another year", async () => {
    const prior = { userId, filingId: crypto.randomUUID() };
    const number = "666-31-7755";
    await filings.createOwnerFiling({ ...prior, taxYear: 2024 });
    const result = await cade.stream(`For the record, my own SSN is ${number}.`, {
      memory: { thread: mainThreadId(userId, 2024), resource: userId },
      requestContext: requestContext() as never,
    });
    expect(await result.text).toContain("Saved");
    expect(prompts.some((prompt) => prompt.includes(number))).toBe(false);
    const known = await vault.allValues(scope);
    expect(known.find((entry) => entry.value === number)?.token).toMatch(/^\[SSN-\d+\]$/);
    expect(known.find((entry) => entry.value === SPOUSE_SSN)?.token).toBe(tokenOf(SPOUSE_SSN));
    expect(await taxFacts.listFactsByKeys(scope, 2025, ["identity.ssn"])).toMatchObject([
      { key: "identity.ssn", value: number },
    ]);
    expect(await vault.allValues(prior)).toEqual([]);
    expect(await taxFacts.listFacts(prior)).toEqual([]);
  });

  it("leaves new chat text untouched when redaction is disabled", async () => {
    const original = "666-39-8521";
    const before = await vault.allValues(scope);
    vi.stubEnv("REDACT_IDS", "0");
    try {
      await turn("My SSN is " + original);
      expect(prompts.at(-1)).toContain(original);
      expect(await vault.allValues(scope)).toEqual(before);
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it("restores the short account in a fact and keeps it out of grounding prose", async () => {
    const { withIdTokens } = await import("../../src/mastra/redact/withIdTokens");
    const { recordTaxFacts } = await import("../../src/mastra/tools/core/taxFacts");
    const { recordAIDecision } = await import("../../src/mastra/tools/core/aiDecisions");
    const { reviewDecision } = await import("../../src/mastra/workflows/reviewDecision");
    const account = await vault.tokenFor(scope, "ACCT", "04257");
    const key = "refund_deposit.account_2";
    const context = { requestContext: requestContext() } as never;
    const note = "Confirmed " + account;
    const value = {
      accountNumber: account,
      routingNumber: tokenOf(ROUTING),
      accountType: "checking",
    };
    await withIdTokens(recordTaxFacts).execute!(
      { year: 2025, facts: [{ category: "other", key, value, sourceNote: note }] },
      context,
    );
    const [stored] = await taxFacts.listFactsByKeys(scope, 2025, [key]);
    expect(stored.value).toMatchObject({ accountNumber: "04257", routingNumber: ROUTING });
    vi.stubEnv("DECISION_REVIEW", "off");
    try {
      await withIdTokens(recordAIDecision).execute!(
        {
          year: 2025,
          decisionKey: "decisions.deposit",
          decision: true,
          rationale: note,
          dissentingConsiderations: note,
          supportingFactKeys: [key],
          confidence: "high",
          sourceNote: note,
        },
        context,
      );
      const [decision] = await aiDecisions.listDecisions(scope, {
        decisionKey: "decisions.deposit",
      });
      expect((await reviewDecision(scope, decision.id)).finalVerdict).toBe("accurate");
      const sent = groundInputs.at(-1);
      expect(sent).toMatchObject({
        decision: { rationale: note, dissentingConsiderations: note },
        facts: [{ sourceNote: note, value: { accountNumber: account } }],
      });
      expect(JSON.stringify(sent)).not.toContain("04257");
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it.each(["0", "1"])("ingests Bank 1 with its generated interest key, flag %s", async (flag) => {
    const { withIdTokens } = await import("../../src/mastra/redact/withIdTokens");
    const { ingest1099Int } = await import("../../src/mastra/tools/ingest/ingest1099Forms");
    vi.stubEnv("REDACT_IDS", flag);
    try {
      const key = "account.bank-1.interest";
      const input = { year: 2025, payer: { name: "Bank 1", tin: W2_EIN }, box1: 4500 };
      const result = await withIdTokens(ingest1099Int).execute!(input, {
        requestContext: requestContext(),
      } as never);
      expect(result).toMatchObject({ factKey: key, accountSlug: "bank-1" });
      expect(await taxFacts.listFactsByKeys(scope, 2025, [key])).toMatchObject([
        { key, value: { payerName: "Bank 1", payerTin: W2_EIN, box1: 4500 } },
      ]);
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it("retains image input when redaction is disabled", async () => {
    vi.stubEnv("REDACT_IDS", "0");
    try {
      const before = prompts.length;
      const file = {
        type: "file" as const,
        filename: "photo.png",
        mediaType: "image/png",
        data: "data:image/png;base64,iVBORw0KGgo=",
      };
      const result = await cade.stream(
        [{ role: "user", content: [{ type: "text", text: "See photo." }, file] }],
        {
          memory: { thread: threadId, resource: userId },
          requestContext: requestContext() as never,
        },
      );
      expect(await result.text).toBe("You're welcome.");
      expect(prompts).toHaveLength(before + 1);
      const prompt = JSON.parse(prompts[before]) as Prompt;
      expect(prompt.filter(({ role }) => role === "user").at(-1)?.content).toContainEqual(
        expect.objectContaining({ type: "file", mediaType: "image/png" }),
      );
    } finally {
      vi.unstubAllEnvs();
    }
  });

  /* A taxpayer of its own: a reset of the conversation's would take the other tests' thread and vault. */
  it("empties the vault when the user resets their data", async () => {
    const { resetCurrentUserData } = await import("../../src/mastra/db/resetUserData");
    const other = { userId: "reset-test", filingId: crypto.randomUUID() };
    await filings.createOwnerFiling({ ...other, taxYear: 2025 });
    await vault.tokenFor(other, "SSN", SPOUSE_SSN);
    await resetCurrentUserData(other.userId);
    expect(await vault.allValues(other)).toEqual([]);
    expect(await vault.allValues(scope)).not.toEqual([]);
  });
});
