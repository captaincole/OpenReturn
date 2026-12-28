/*
 * The Reference Library: the list of documents, the pictures of charts, and the law reader.
 * A computer with no library files (GitHub) skips each test.
 */
import { $, browser, expect } from "@wdio/globals";
import {
  invoke,
  openApp,
  openNewSampleReturn,
  openScreen,
  reloadApp,
  screenshot,
  switchUser,
} from "../support/app.ts";

describe("the Reference Library", () => {
  before(openApp);

  it("keeps the tabs in one place when the open tab changes", async () => {
    await openScreen("Reference Library");
    const places: Record<string, string> = {};
    for (const tab of ["Form graph", "Forms and publications", "The law"]) {
      await $(`button=${tab}`).click();
      await expect($(`button=${tab}`)).toHaveAttribute("aria-pressed", "true");
      const { x, y } = await $("button=Form graph").getLocation();
      places[tab] = `${x}, ${y}`;
    }
    expect(places).toEqual({
      "Form graph": places["Form graph"],
      "Forms and publications": places["Form graph"],
      "The law": places["Form graph"],
    });
  });

  it("lists the documents and filters them by title", async function () {
    const status = await invoke<{ corpusDocCount: number }>("corpus_status");
    if (status.corpusDocCount === 0) return this.skip();

    await openScreen("Reference Library");
    await $("button=Forms and publications").click();
    const search = $("input[placeholder*='find a document']");
    await search.waitForDisplayed();
    await $("h2*=forms").waitForDisplayed();
    await screenshot("library-forms");
    await search.setValue("Form 540 2EZ");
    await expect($('button[aria-label*="Form 540 2EZ"]')).toBeDisplayed();
    await screenshot("library-filtered");
    await search.clearValue();
  });

  it("shows the picture of a chart above its words", async function () {
    const [row] = await invoke<{ found: number }[]>("corpus_query", {
      library: "corpus",
      sql: "SELECT count(*) AS found FROM ref_documents WHERE doc_id = ?",
      params: ["irs-8889-inst-2025"],
    }).catch(() => []);
    if (!row?.found) return this.skip();

    await openScreen("Reference Library");
    await $("button=Forms and publications").click();
    await $("input[placeholder*='find a document']").setValue("Form 8889");
    await $('button[aria-label*="Instructions for Form 8889"]').click();
    await $("button*=Figure: Line 3 Limitation Chart").click();
    const picture = $("main").$("img");
    await picture.waitForDisplayed();
    expect(await picture.getProperty("naturalWidth")).toBeGreaterThan(400);
    await screenshot("library-chart");
    await $("button*=All documents").click();
  });

  it("opens a law section at the cited subdivision, and its place in the contents", async function () {
    const status = await invoke<{ federalLawDocCount: number }>("corpus_status");
    if (status.federalLawDocCount === 0) return this.skip();

    await openScreen("Reference Library");
    await $("button=The law").click();
    await expect($("main")).toHaveText(expect.stringMatching(/Internal Revenue Code[^]*sections/));
    await screenshot("library-law");
    await $("input[placeholder*='469(g)']").setValue("469(g)(1)(A)");
    await browser.keys("Enter");
    const cited = $('[aria-current="location"]');
    await cited.waitForDisplayed();
    expect(await cited.getText()).toContain("Fully taxable transaction");
    await expect($("h1*=26 U.S.C. § 469")).toExist();
    await screenshot("law-section");

    await $("nav[aria-label='Contents']").$("button=Internal Revenue Code").click();
    await $("button*=Subtitle A").waitForDisplayed();
    await screenshot("law-contents");
    await $("button*=Back").click();
    await cited.waitForDisplayed();
  });

  it("reads a bare number on the California tab as California's code", async function () {
    const status = await invoke<{ caLawDocCount: number }>("corpus_status");
    if (status.caLawDocCount === 0) return this.skip();

    await openScreen("Reference Library");
    await $("button=The law").click();
    await $("main").$("button=California").click();
    await $("input[placeholder*='17041(a)']").setValue("17041(a)");
    await browser.keys("Enter");
    await $("h1*=Cal. Rev. & Tax. Code § 17041").waitForExist();
    await $('[aria-current="location"]').waitForDisplayed();
    await $("button*=All documents").click();
  });

  it("goes from a quote of the law to its section, and back to the question", async function () {
    const status = await invoke<{ federalLawDocCount: number }>("corpus_status");
    if (status.federalLawDocCount === 0) return this.skip();

    const write = (sql: string, params: string[]) => invoke("db_execute", { sql, params });
    const question = "When are suspended passive losses allowed?";
    const quote = {
      n: 1,
      blockId: "usc-26-2025::sec::s469::g-1",
      docId: "usc-26-2025",
      citation: "26 U.S.C. § 469(g)(1)",
      documentTitle: "Internal Revenue Code",
      quote: "shall be treated as a loss which is not from a passive activity",
    };
    await write("INSERT INTO ask_threads (id, user_id, title) VALUES ('e2e-law', 'local', ?)", [
      question,
    ]);
    await write(
      `INSERT INTO ask_turns (id, thread_id, user_id, turn_index, question, status, answer, coverage,
         citations_json, missing_docs_json, log_json, duration_ms)
       VALUES ('e2e-law-1', 'e2e-law', 'local', 0, ?, 'completed', 'In the year you sell it [1].',
         'covered', ?, '[]', '{}', 1000)`,
      [question, JSON.stringify([quote])],
    );
    try {
      await openScreen("Ask the Tax Code");
      await $(`button*=${question}`).click();
      await $("button*=26 U.S.C. § 469(g)(1)").click();
      await $('[aria-current="location"]').waitForDisplayed();
      await screenshot("law-from-a-quote");
      await $("button*=Back to the question").click();
      await $("button*=26 U.S.C. § 469(g)(1)").waitForDisplayed();
      await screenshot("ask-with-law-quote");
      /* The sidebar leads to the start of the library, not to the section left open. */
      await $("button*=26 U.S.C. § 469(g)(1)").click();
      await $('[aria-current="location"]').waitForDisplayed();
      await openScreen("Reference Library");
      await $("button=The law").waitForDisplayed();
      await openScreen("Ask the Tax Code");
      await $("button*=All questions").click();
    } finally {
      await write("DELETE FROM ask_threads WHERE id = ?", ["e2e-law"]);
    }
  });

  it("goes from a decision to the law, and back to the decisions of the ledger", async function () {
    const status = await invoke<{ federalLawDocCount: number }>("corpus_status");
    if (status.federalLawDocCount === 0) return this.skip();

    const filing = await openNewSampleReturn();
    await invoke("db_execute", {
      sql: `UPDATE ai_decisions SET verdict = 'accurate', verdict_reason = 'It matches.', authority_citations = ?
             WHERE filing_id = ? AND decision_key = 'decisions.scope.filing_status'`,
      params: [
        JSON.stringify([{ blockId: "usc-26-2025::sec::s469::g-1", quote: "a passive activity" }]),
        filing,
      ],
    });
    await reloadApp();
    await switchUser("Alex Morales");
    await $("nav").$("button*=Ledger").click();
    await $("main").$("button*=AI Decisions").click();
    await $("main").$("td*=decisions.scope.filing_status").click();
    await $('button[title="Read it in the law"]').click();
    await $('[aria-current="location"]').waitForDisplayed();
    await $("button*=Back to the decision").click();
    await $("main").$("td*=decisions.scope.filing_status").waitForDisplayed();
  });
});
