/*
 * A Zod schema in the JSON Schema that Claude's native output format takes (output_config):
 * `anyOf` for a union, and no limits on values, which the API refuses. The schema's own parse
 * checks those after the call.
 */
import { z } from "zod";

const REFUSED_KEYWORDS = new Set([
  "$schema",
  "minimum",
  "maximum",
  "exclusiveMinimum",
  "exclusiveMaximum",
  "multipleOf",
  "maxItems",
]);

export function outputFormatSchema(schema: z.ZodType): unknown {
  const convert = (node: unknown): unknown => {
    if (Array.isArray(node)) return node.map(convert);
    if (typeof node !== "object" || node === null) return node;
    return Object.fromEntries(
      Object.entries(node)
        .filter(([key]) => !REFUSED_KEYWORDS.has(key))
        .map(([key, value]) => [key === "oneOf" ? "anyOf" : key, convert(value)]),
    );
  };
  return convert(z.toJSONSchema(schema));
}
