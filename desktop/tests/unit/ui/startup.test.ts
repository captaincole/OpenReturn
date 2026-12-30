/* The window before the app has read the returns on this computer. */
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { App } from "../../../src/ui/App";

it("offers no button until the returns are loaded", () => {
  const firstPicture = renderToStaticMarkup(createElement(App));
  expect(firstPicture).toContain("Opening your returns");
  expect(firstPicture).not.toContain("<button");
});
