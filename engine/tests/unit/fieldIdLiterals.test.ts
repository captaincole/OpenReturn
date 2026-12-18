/*
 * A binding reads another form's line by its full field id, written as a
 * string ("form-1040.line.11b"). When the id is wrong, the form accessor
 * (defineForm.ts) blocks the reading line, but only on a return that reaches
 * the read. This test finds a wrong id in the source, for every return: each
 * string literal in engine/src that has the shape of a full field id must name
 * a field of a catalog or a required attachment (requiredAttachments.ts).
 * Comments are not string literals, and a template with a `${}` part is not
 * checked.
 */

import { readdirSync, readFileSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import ts from "typescript";
import { describe, expect, it } from "vitest";
import { FEDERAL_CATALOGS } from "../../src/federal/index.js";
import { FORMS } from "../../src/registry.js";
import { STATE_CATALOGS } from "../../src/state/index.js";

const ENGINE_SRC = resolve(__dirname, "../../src");

/* Every form id starts with one of these (the jurisdictions' catalogs). */
const FORM_ID_PREFIXES = ["form-", "schedule-"];

/* A literal that ends with one of these starts ids that code completes ("form-1040.line."). */
const ID_PREFIX_ENDS = [".", "_"];

function walk(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) return walk(full);
    return entry.name.endsWith(".ts") ? [full] : [];
  });
}

/* A form id, a dot, and more: not a form id alone, and not the start of ids. */
function hasFieldIdShape(text: string): boolean {
  if (!FORM_ID_PREFIXES.some((prefix) => text.startsWith(prefix))) return false;
  if (!text.includes(".") || ID_PREFIX_ENDS.some((end) => text.endsWith(end))) return false;
  return !text.includes(" ") && !text.includes("/");
}

function stringLiterals(file: string): string[] {
  const source = ts.createSourceFile(file, readFileSync(file, "utf8"), ts.ScriptTarget.Latest);
  const found: string[] = [];
  const visit = (node: ts.Node): void => {
    if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) {
      found.push(node.text);
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  return found;
}

function knownIds(): Set<string> {
  const fieldIds = [...FEDERAL_CATALOGS, ...STATE_CATALOGS].flatMap((catalog) =>
    catalog.fields.map((field) => field.fieldId),
  );
  const attachmentIds = FORMS.flatMap((spec) =>
    (spec.attachments ?? []).map((attachment) => attachment.id),
  );
  return new Set([...fieldIds, ...attachmentIds]);
}

describe("full field ids written in the engine's source", () => {
  it("each names a field of a catalog or a required attachment", () => {
    const known = knownIds();
    const unknown = walk(ENGINE_SRC).flatMap((file) =>
      stringLiterals(file)
        .filter((text) => hasFieldIdShape(text) && !known.has(text))
        .map((text) => `${relative(ENGINE_SRC, file)}: ${text}`),
    );
    expect(unknown).toEqual([]);
  });
});
