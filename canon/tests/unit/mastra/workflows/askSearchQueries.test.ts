import { describe, expect, it } from "vitest";
import { searchQueries } from "../../../../src/mastra/workflows/ask/searchQueries";

describe("searchQueries", () => {
  it("searches the user's own question first, then the judge's queries", () => {
    const queries = searchQueries(" How do I know if I can take the premium tax credit? ", [
      "premium tax credit eligibility requirements",
      "Form 8962 qualification rules",
    ]);
    expect(queries).toEqual([
      "How do I know if I can take the premium tax credit?",
      "premium tax credit eligibility requirements",
      "Form 8962 qualification rules",
    ]);
  });

  it("keeps at most three of the judge's queries, and drops an empty one", () => {
    expect(searchQueries("question", ["a", " ", "b", "c", "d"])).toEqual([
      "question",
      "a",
      "b",
      "c",
    ]);
  });

  it("does not search the same words twice", () => {
    expect(searchQueries("HSA limit", ["hsa limit", "HSA contribution limit 2025"])).toEqual([
      "HSA limit",
      "HSA contribution limit 2025",
    ]);
  });

  it("searches the question alone when the judge wrote no query", () => {
    expect(searchQueries("question", [])).toEqual(["question"]);
  });
});
