/* The published returns: each has its forms, with Form 1040 first. */
import { expect, it } from "vitest";
import { formsOf, PUBLISHED_RETURNS } from "../../../src/core/publishedReturns";

it.each(PUBLISHED_RETURNS)("$name's return has its forms, Form 1040 first", ({ id }) => {
  const forms = formsOf(id);
  expect(forms.length).toBeGreaterThan(5);
  expect(forms[0]).toContain("-1040-Golden.pdf");
});
