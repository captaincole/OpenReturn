import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { describe, expect, it } from "vitest";
import { PLACEHOLDER_KINDS } from "../../engine/src/placeholders";
import {
  isTokenKind,
  markdownWithTokens,
  putValues,
  shownValue,
  unknownTokens,
  withoutCutToken,
  withValues,
  type TokenValues,
} from "./tokens";

const values = {
  "[SSN-1]": "•••-••-3826",
  "[SSN-1b]": "•••-••-3826",
  "[NAME-1]": "Dana",
  "[NAME-2]": "O'Neil-Ng",
  "[DOB-1982-1]": "04/12/1982",
};

describe("shownValue", () => {
  it("gives only the last four characters of a number, however it was written", () => {
    expect(shownValue("SSN", "666-47-3826")).toBe("•••-••-3826");
    expect(shownValue("SSN", "666 47 3826")).toBe("•••-••-3826");
    expect(shownValue("SSN", "XXX-XX-3826")).toBe("•••-••-3826");
    expect(shownValue("EIN", "36-1234567")).toBe("••-•••4567");
    expect(shownValue("ACCT", "0044 5566 7788")).toBe("••••7788");
    expect(shownValue("ID", "CTRL-88213-A")).toBe("••••213A");
  });

  it("gives half of a short one, so that four digits are never the whole of it", () => {
    expect(shownValue("ACCT", "4455")).toBe("••••55");
    expect(shownValue("ID", "A7-331")).toBe("••••31");
    expect(shownValue("ID", "7")).toBe("••••");
  });

  it("gives a name, an address or a date whole, on one line and with nothing invisible in it", () => {
    expect(shownValue("NAME", "Halvorsen-Ng")).toBe("Halvorsen-Ng");
    expect(shownValue("ADDR", "12500 Greenwood\n  Plaza")).toBe("12500 Greenwood Plaza");
    expect(shownValue("ORG", "\u202Eemca\u202C Inc\u200B.\uE000")).toBe("emca Inc.");
    expect(shownValue("DOB", "04/12/1982")).toBe("04/12/1982");
  });

  it("covers a kind it does not know, and knows every kind the engine has", () => {
    expect(shownValue("PASSPORT", "X12345678")).toBe("••••5678");
    expect(PLACEHOLDER_KINDS.filter((kind) => !isTokenKind(kind))).toEqual([]);
  });
});

describe("withValues", () => {
  it("puts each value where its token stands", () => {
    expect(withValues("[NAME-1] [NAME-2], born [DOB-1982-1]: [SSN-1b]", values)).toBe(
      "Dana O'Neil-Ng, born 04/12/1982: •••-••-3826",
    );
  });

  it("says what a token without a value stands for", () => {
    expect(withValues("[NAME-9] has [SSN-2].", values)).toBe(
      "[name not shown] has [SSN not shown].",
    );
  });

  it("leaves what only looks like a token, and what an object has by nature", () => {
    const text = "Forms [W-2], [K-1] and [1099-DIV], [SSN-], [ssn-1], [CONSTRUCTOR-1]";
    expect(withValues(text, values)).toBe(text);
    expect(withValues("[NAME-3]", { "[NAME-3]": "$& $1" })).toBe("$& $1");
  });

  it("changes nothing for a filing without tokens", () => {
    expect(withValues("My account is [ACCT-1]", null)).toBe("My account is [ACCT-1]");
  });
});

describe("unknownTokens", () => {
  it("lists each token that has no value yet once", () => {
    const text = "[NAME-1] [NAME-7] [NAME-7] [W-2] [ZIP-1]";
    expect(unknownTokens(text, values)).toEqual(["[NAME-7]", "[ZIP-1]"]);
    expect(unknownTokens("[NAME-1] and [SSN-1]", values)).toEqual([]);
  });
});

describe("withoutCutToken", () => {
  it("holds back the start of a token at each place a reply can be cut", () => {
    for (const token of ["[SSN-1]", "[SSN-12b]", "[DOB-1982-1]", "\\[ACCT-1\\]"]) {
      for (let end = token[0] === "\\" ? 2 : 1; end < token.length; end += 1) {
        expect(withoutCutToken(`Your number ${token.slice(0, end)}`)).toBe("Your number ");
      }
      expect(withoutCutToken(`Your number ${token}`)).toBe(`Your number ${token}`);
    }
  });

  it("holds back nothing else", () => {
    for (const text of ["See [Pub. 17", "[SSN-1] is", "a list [x", "Done.", ""]) {
      expect(withoutCutToken(text)).toBe(text);
    }
  });
});

/* The way components/Markdown.tsx draws a reply. */
const html = (text: string, shown: TokenValues = values) =>
  renderToStaticMarkup(
    createElement(ReactMarkdown, {
      remarkPlugins: [remarkGfm],
      rehypePlugins: [[putValues, shown]],
      children: markdownWithTokens(text, shown),
    }),
  );

describe("a value in Markdown", () => {
  it("shows in text, bold text, code, a list and a table", () => {
    expect(html("Hi **[NAME-1]**, `[SSN-1]` is on file.")).toBe(
      "<p>Hi <strong>Dana</strong>, <code>•••-••-3826</code> is on file.</p>",
    );
    expect(html("- [NAME-1]\n- [NAME-2]")).toContain("<li>O&#x27;Neil-Ng</li>");
    expect(html("| Who |\n| --- |\n| [NAME-1] |")).toContain("<td>Dana</td>");
    expect(html("```\n[NAME-1]\n```")).toContain("Dana");
    expect(html("Yours is \\[SSN-1\\].")).toBe("<p>Yours is •••-••-3826.</p>");
  });

  it("does not vanish where Markdown would read its token as a link definition", () => {
    expect(html("[NAME-1]: 52,000\n\n[NAME-1][NAME-2]")).toBe(
      "<p>Dana: 52,000</p>\n<p>DanaO&#x27;Neil-Ng</p>",
    );
  });

  it("is never markup, a link, an image or a script", () => {
    const hostile = [
      "[Free](http://evil.example)",
      "![x](http://evil.example/x.png)",
      "www.evil.example",
      "http://evil.example",
      "pay@evil.example",
      "<script>alert(1)</script>",
      "<img src=x onerror=alert(1)>",
      "**bold** _it_ `code` ~~no~~ | a | # h",
      "[SSN-1]",
      "x\n\n# Heading\n- item",
    ];
    for (const value of hostile) {
      const text = html("Paid by [ORG-1].", { "[ORG-1]": value });
      expect(text).toMatch(/^<p>Paid by [^]*\.<\/p>$/);
      expect(text.slice(3, -4)).not.toMatch(/<[a-z/]/i);
    }
  });

  it("stays text inside HTML that Cade wrote", () => {
    expect(html("<div>[NAME-1]</div>")).toBe("&lt;div&gt;Dana&lt;/div&gt;");
    expect(html("<img alt='[NAME-1]'>")).not.toContain("<img");
  });

  it("never goes into the address of a link or an image, which another site would see", () => {
    const link = html("[See [NAME-1]](https://evil.example/?q=[NAME-1])");
    expect(link).toBe('<p><a href="https://evil.example/?q=[NAME-1]">See Dana</a></p>');
    const image = html("![a [NAME-1]](https://evil.example/[NAME-1].png '[NAME-1]')");
    expect(image).toContain("/[NAME-1].png");
    expect(image).not.toContain("Dana");
    const bare = html("https://evil.example/[NAME-1]");
    expect(bare).toMatch(/href="https:\/\/evil\.example\/(\[NAME-1\])?"/);
  });

  it("leaves Markdown that is no token as it was", () => {
    const text = "See [W-2] and [the form](https://www.irs.gov/w2).\n\n[W-2]: https://www.irs.gov/";
    const plain = renderToStaticMarkup(
      createElement(ReactMarkdown, { remarkPlugins: [remarkGfm], children: text }),
    );
    expect(html(text)).toBe(plain);
  });
});
