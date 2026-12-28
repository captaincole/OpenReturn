/*
 * Static wiring, dead-code, field-usage, conflict-wiring, and citation-literal
 * checker for Dafny 4.11 statute modules.
 *
 * For every module `.dfy` in `irs/` and/or `ca/` (excluding `IrsChecker.dfy`,
 * `CaChecker.dfy`, `IrsSourceIds.dfy`, `CaSourceIds.dfy`, and `shared/`), fails
 * on any of:
 *   1. Unreachable `Clause_*` function/predicate (not reachable from any `Check_*`).
 *   2. Unused `datatype Facts` field (`.fieldName` never read in code reachable from `Check_*`).
 *   3. Unwired `RuleChoice` / `RuleOverride` const (not reachable from `Check_*`;
 *      referencing it only in `ActiveRuleConflicts()` / `ConflictRecord()` does not count).
 *      In a converted module the code must read `.chosen`, so that the recorded choice is
 *      what selects the rule. A `RuleOverride` holds no readings to select from, so a
 *      converted module states every conflict as a `RuleChoice`.
 *   4. Invalid `ClauseCitations()` reference (a `ClauseCitation("...", ...)` whose
 *      clause name is not an actual `Clause_*` reachable from `Check_*`).
 *   5. Raw block-ID string literal outside comments (all citations must reference
 *      compiled constants from `IrsSourceIds` / `CaSourceIds`).
 *   6. Code that cannot change a result: a discarded binding (`var _ := X`), a test of an
 *      override's own id (`|X.id| > 0`), or a condition with two equal branches. This
 *      fails a module that declares its numbers with `StatuteNumber` (a converted module,
 *      see checkNumbers.mjs). In any other module it is counted and printed.
 *
 * Usage:
 *   node formal/dafny/scripts/checkWiring.mjs [--scope=all|irs|ca]
 */

import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { listStatutes, parseScopeAndStatute } from "./statutes.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const dafnyRoot = resolve(__dirname, "..");

const SKIP_FILES = new Set([
  "IrsChecker.dfy",
  "CaChecker.dfy",
  "IrsSourceIds.dfy",
  "CaSourceIds.dfy",
  "SourceIds.dfy",
]);

const RAW_BLOCK_ID_RE =
  /(?:usc-26-2025|cfr-26-2025|ca-rtc-2025|irs-[a-z0-9-]+|ca-[a-z0-9-]+)::[^"]+/;

const TOP_LEVEL_DECL_KEYWORDS = new Set([
  "function",
  "predicate",
  "lemma",
  "method",
  "const",
  "datatype",
  "codatatype",
  "type",
  "newtype",
  "class",
  "trait",
  "import",
  "export",
  "module",
  "iterator",
  "ghost",
  "static",
  "opaque",
  "twostate",
  "least",
  "greatest",
]);

const MODIFIER_KEYWORDS = new Set(["ghost", "static", "opaque", "twostate", "least", "greatest"]);

/**
 * Strip `//` and (possibly nested) `/* ... *\/` comments while keeping string
 * literals intact and preserving exact line numbers.
 */
export function stripComments(src) {
  let out = "";
  let i = 0;
  const length = src.length;
  while (i < length) {
    const ch = src[i];
    const next = src[i + 1];

    // Verbatim string @"..."
    if (ch === "@" && next === '"') {
      out += '@"';
      i += 2;
      while (i < length) {
        if (src[i] === '"') {
          if (src[i + 1] === '"') {
            out += '""';
            i += 2;
            continue;
          }
          out += '"';
          i += 1;
          break;
        }
        out += src[i++];
      }
      continue;
    }

    // Standard string "..."
    if (ch === '"') {
      out += '"';
      i += 1;
      while (i < length) {
        if (src[i] === "\\" && i + 1 < length) {
          out += src[i] + src[i + 1];
          i += 2;
          continue;
        }
        const inner = src[i++];
        out += inner;
        if (inner === '"') break;
      }
      continue;
    }

    // Char literal '...'
    if (ch === "'") {
      out += "'";
      i += 1;
      while (i < length) {
        if (src[i] === "\\" && i + 1 < length) {
          out += src[i] + src[i + 1];
          i += 2;
          continue;
        }
        const inner = src[i++];
        out += inner;
        if (inner === "'") break;
      }
      continue;
    }

    // Line comment
    if (ch === "/" && next === "/") {
      out += "  ";
      i += 2;
      while (i < length && src[i] !== "\n") {
        out += " ";
        i += 1;
      }
      continue;
    }

    // Block comment (Dafny supports nesting)
    if (ch === "/" && next === "*") {
      let depth = 1;
      out += "  ";
      i += 2;
      while (i < length && depth > 0) {
        if (src[i] === "/" && src[i + 1] === "*") {
          depth += 1;
          out += "  ";
          i += 2;
        } else if (src[i] === "*" && src[i + 1] === "/") {
          depth -= 1;
          out += "  ";
          i += 2;
        } else {
          out += src[i] === "\n" ? "\n" : " ";
          i += 1;
        }
      }
      continue;
    }

    out += ch;
    i += 1;
  }
  return out;
}

/**
 * Tokenize comment-stripped Dafny source into identifiers, strings, punctuation,
 * and operators with exact character offsets and 1-based line numbers.
 */
function tokenize(code) {
  const tokens = [];
  let i = 0;
  let line = 1;
  const length = code.length;

  while (i < length) {
    const ch = code[i];
    if (ch === "\n") {
      line += 1;
      i += 1;
      continue;
    }
    if (ch === " " || ch === "\t" || ch === "\r") {
      i += 1;
      continue;
    }

    // Verbatim string @"..."
    if (ch === "@" && code[i + 1] === '"') {
      const start = i;
      const startLine = line;
      i += 2;
      let val = "";
      while (i < length) {
        if (code[i] === '"') {
          if (code[i + 1] === '"') {
            val += '"';
            i += 2;
            continue;
          }
          i += 1;
          break;
        }
        if (code[i] === "\n") line += 1;
        val += code[i++];
      }
      tokens.push({
        type: "string",
        value: val,
        raw: code.slice(start, i),
        start,
        end: i,
        line: startLine,
      });
      continue;
    }

    // Standard string "..."
    if (ch === '"') {
      const start = i;
      const startLine = line;
      i += 1;
      let val = "";
      while (i < length) {
        if (code[i] === "\\" && i + 1 < length) {
          val += code[i + 1];
          if (code[i + 1] === "\n") line += 1;
          i += 2;
          continue;
        }
        if (code[i] === '"') {
          i += 1;
          break;
        }
        if (code[i] === "\n") line += 1;
        val += code[i++];
      }
      tokens.push({
        type: "string",
        value: val,
        raw: code.slice(start, i),
        start,
        end: i,
        line: startLine,
      });
      continue;
    }

    // Char literal '...'
    if (ch === "'") {
      const start = i;
      const startLine = line;
      i += 1;
      while (i < length) {
        if (code[i] === "\\" && i + 1 < length) {
          i += 2;
          continue;
        }
        if (code[i] === "'") {
          i += 1;
          break;
        }
        if (code[i] === "\n") line += 1;
        i += 1;
      }
      tokens.push({ type: "char", value: code.slice(start, i), start, end: i, line: startLine });
      continue;
    }

    // Identifier / keyword
    if (/[A-Za-z_]/.test(ch)) {
      const start = i;
      while (i < length && /[A-Za-z0-9_']/.test(code[i])) i += 1;
      tokens.push({ type: "ident", value: code.slice(start, i), start, end: i, line });
      continue;
    }

    // Number literal
    if (/[0-9]/.test(ch)) {
      const start = i;
      while (i < length && /[0-9_.]/.test(code[i])) i += 1;
      tokens.push({ type: "number", value: code.slice(start, i), start, end: i, line });
      continue;
    }

    // Multi-char punctuation useful to distinguish `:=` and `..`
    if (ch === ":" && code[i + 1] === "=") {
      tokens.push({ type: "punct", value: ":=", start: i, end: i + 2, line });
      i += 2;
      continue;
    }
    if (ch === "." && code[i + 1] === ".") {
      tokens.push({ type: "punct", value: "..", start: i, end: i + 2, line });
      i += 2;
      continue;
    }

    tokens.push({ type: "punct", value: ch, start: i, end: i + 1, line });
    i += 1;
  }

  return tokens;
}

function skipBalanced(tokens, idx, open, close) {
  let depth = 0;
  let i = idx;
  while (i < tokens.length) {
    const value = tokens[i].value;
    if (tokens[i].type === "punct") {
      if (value === open) depth += 1;
      else if (value === close) {
        depth -= 1;
        if (depth === 0) return i + 1;
      }
    }
    i += 1;
  }
  return i;
}

function skipAttributes(tokens, idx) {
  let i = idx;
  while (
    i + 1 < tokens.length &&
    tokens[i].type === "punct" &&
    tokens[i].value === "{" &&
    tokens[i + 1].type === "punct" &&
    tokens[i + 1].value === ":"
  ) {
    i = skipBalanced(tokens, i, "{", "}");
  }
  return i;
}

/**
 * Parse a single `module Name { ... }` body (tokens[bodyStart..bodyEnd-1],
 * excluding the enclosing `{` and `}`).
 */
function parseModuleBody(moduleName, tokens, bodyStart, bodyEnd) {
  const decls = new Map(); // name -> { name, kind, line, tokens, isRuleChoiceOrOverride }
  const factsFields = []; // [{ name, line }]
  let i = bodyStart;

  while (i < bodyEnd) {
    let cursor = i;
    const startLine = tokens[cursor].line;

    // Skip stray semicolons
    if (tokens[cursor].type === "punct" && tokens[cursor].value === ";") {
      i += 1;
      continue;
    }

    // Consume leading modifiers (ghost, static, opaque, twostate, least, greatest)
    while (
      cursor < bodyEnd &&
      tokens[cursor].type === "ident" &&
      MODIFIER_KEYWORDS.has(tokens[cursor].value)
    ) {
      cursor += 1;
    }
    if (cursor >= bodyEnd) break;

    const kw = tokens[cursor];
    if (kw.type !== "ident") {
      if (kw.type === "punct" && kw.value === "{") {
        i = skipBalanced(tokens, cursor, "{", "}");
      } else {
        i = cursor + 1;
      }
      continue;
    }

    // datatype Facts = [|] Facts(field1: Type1, field2: Type2, ...)
    if (kw.value === "datatype") {
      let pos = skipAttributes(tokens, cursor + 1);
      const dtName = tokens[pos]?.type === "ident" ? tokens[pos].value : null;
      pos += 1;
      // Skip optional type params <...>
      if (pos < bodyEnd && tokens[pos].type === "punct" && tokens[pos].value === "<") {
        pos = skipBalanced(tokens, pos, "<", ">");
      }
      // Advance to `=`
      while (pos < bodyEnd && !(tokens[pos].type === "punct" && tokens[pos].value === "="))
        pos += 1;
      if (pos < bodyEnd) pos += 1; // skip '='

      // Find end of datatype declaration (next top-level keyword at depth 0)
      const dtBodyStart = pos;
      let parenDepth = 0;
      let braceDepth = 0;
      let bracketDepth = 0;
      let angleDepth = 0;
      while (pos < bodyEnd) {
        const token = tokens[pos];
        if (token.type === "punct") {
          if (token.value === "(") parenDepth += 1;
          else if (token.value === ")") parenDepth = Math.max(0, parenDepth - 1);
          else if (token.value === "{") braceDepth += 1;
          else if (token.value === "}") braceDepth = Math.max(0, braceDepth - 1);
          else if (token.value === "[") bracketDepth += 1;
          else if (token.value === "]") bracketDepth = Math.max(0, bracketDepth - 1);
          else if (token.value === "<") angleDepth += 1;
          else if (token.value === ">") angleDepth = Math.max(0, angleDepth - 1);
          else if (
            token.value === ";" &&
            parenDepth === 0 &&
            braceDepth === 0 &&
            bracketDepth === 0
          ) {
            pos += 1;
            break;
          }
        } else if (
          token.type === "ident" &&
          parenDepth === 0 &&
          braceDepth === 0 &&
          bracketDepth === 0 &&
          angleDepth === 0 &&
          TOP_LEVEL_DECL_KEYWORDS.has(token.value)
        ) {
          break;
        }
        pos += 1;
      }

      if (dtName === "Facts") {
        let fieldPos = dtBodyStart;
        if (fieldPos < pos && tokens[fieldPos].type === "punct" && tokens[fieldPos].value === "|")
          fieldPos += 1;
        fieldPos = skipAttributes(tokens, fieldPos);
        // Constructor name (usually Facts)
        if (fieldPos < pos && tokens[fieldPos].type === "ident") fieldPos += 1;
        if (fieldPos < pos && tokens[fieldPos].type === "punct" && tokens[fieldPos].value === "(") {
          const parenEnd = skipBalanced(tokens, fieldPos, "(", ")") - 1;
          // Parse top-level comma-separated parameters inside (...)
          let fIdx = fieldPos + 1;
          let depth = 0;
          let expectField = true;
          while (fIdx < parenEnd) {
            const tok = tokens[fIdx];
            if (tok.type === "punct") {
              if (
                tok.value === "(" ||
                tok.value === "[" ||
                tok.value === "{" ||
                tok.value === "<"
              ) {
                depth += 1;
              } else if (
                tok.value === ")" ||
                tok.value === "]" ||
                tok.value === "}" ||
                tok.value === ">"
              ) {
                depth = Math.max(0, depth - 1);
              } else if (tok.value === "," && depth === 0) {
                expectField = true;
              }
            } else if (expectField && depth === 0 && tok.type === "ident") {
              if (tok.value === "ghost") {
                fIdx += 1;
                continue;
              }
              if (
                fIdx + 1 < parenEnd &&
                tokens[fIdx + 1].type === "punct" &&
                tokens[fIdx + 1].value === ":"
              ) {
                factsFields.push({ name: tok.value, line: tok.line });
                expectField = false;
              }
            }
            fIdx += 1;
          }
        }
      }

      i = pos;
      continue;
    }

    // function / predicate / lemma / method
    if (
      kw.value === "function" ||
      kw.value === "predicate" ||
      kw.value === "lemma" ||
      kw.value === "method"
    ) {
      const kind = kw.value;
      let pos = cursor + 1;
      // Legacy Dafny `function method` / `predicate method`
      if (
        (kind === "function" || kind === "predicate") &&
        pos < bodyEnd &&
        tokens[pos].type === "ident" &&
        tokens[pos].value === "method"
      ) {
        pos += 1;
      }
      pos = skipAttributes(tokens, pos);
      if (pos >= bodyEnd || tokens[pos].type !== "ident") {
        i = pos + 1;
        continue;
      }
      const name = tokens[pos].value;
      const declStart = pos + 1;
      pos += 1;

      // Scan forward to the declaration body `{ ... }` (skipping `{:...}` attributes and balanced `(...)` / `[...]`)
      let parenDepth = 0;
      let bracketDepth = 0;
      let declEnd = pos;
      while (pos < bodyEnd) {
        const token = tokens[pos];
        if (token.type === "punct") {
          if (token.value === "(") parenDepth += 1;
          else if (token.value === ")") parenDepth = Math.max(0, parenDepth - 1);
          else if (token.value === "[") bracketDepth += 1;
          else if (token.value === "]") bracketDepth = Math.max(0, bracketDepth - 1);
          else if (token.value === "{" && parenDepth === 0 && bracketDepth === 0) {
            if (
              pos + 1 < bodyEnd &&
              tokens[pos + 1].type === "punct" &&
              tokens[pos + 1].value === ":"
            ) {
              // Attribute `{:...}` — skip it
              pos = skipBalanced(tokens, pos, "{", "}");
              continue;
            }
            // Found body `{ ... }`
            pos = skipBalanced(tokens, pos, "{", "}");
            // Handle optional `by method { ... }`
            if (
              pos + 1 < bodyEnd &&
              tokens[pos].type === "ident" &&
              tokens[pos].value === "by" &&
              tokens[pos + 1].type === "ident" &&
              tokens[pos + 1].value === "method"
            ) {
              pos += 2;
              if (pos < bodyEnd && tokens[pos].type === "punct" && tokens[pos].value === "{") {
                pos = skipBalanced(tokens, pos, "{", "}");
              }
            }
            declEnd = pos;
            break;
          } else if (token.value === ";" && parenDepth === 0 && bracketDepth === 0) {
            pos += 1;
            declEnd = pos;
            break;
          }
        } else if (
          token.type === "ident" &&
          parenDepth === 0 &&
          bracketDepth === 0 &&
          TOP_LEVEL_DECL_KEYWORDS.has(token.value) &&
          token.value !== "method"
        ) {
          // Bodyless declaration followed by another declaration
          declEnd = pos;
          break;
        }
        pos += 1;
        declEnd = pos;
      }

      decls.set(name, {
        name,
        kind,
        line: startLine,
        tokens: tokens.slice(declStart, declEnd),
        isRuleChoiceOrOverride: false,
      });
      i = declEnd;
      continue;
    }

    // const NAME[: Type] := Expr
    if (kw.value === "const") {
      let pos = skipAttributes(tokens, cursor + 1);
      if (pos >= bodyEnd || tokens[pos].type !== "ident") {
        i = pos + 1;
        continue;
      }
      const name = tokens[pos].value;
      const declStart = pos + 1;
      pos += 1;

      let parenDepth = 0;
      let braceDepth = 0;
      let bracketDepth = 0;
      while (pos < bodyEnd) {
        const token = tokens[pos];
        if (token.type === "punct") {
          if (token.value === "(") parenDepth += 1;
          else if (token.value === ")") parenDepth = Math.max(0, parenDepth - 1);
          else if (token.value === "{") braceDepth += 1;
          else if (token.value === "}") braceDepth = Math.max(0, braceDepth - 1);
          else if (token.value === "[") bracketDepth += 1;
          else if (token.value === "]") bracketDepth = Math.max(0, bracketDepth - 1);
          else if (
            token.value === ";" &&
            parenDepth === 0 &&
            braceDepth === 0 &&
            bracketDepth === 0
          ) {
            pos += 1;
            break;
          }
        } else if (
          token.type === "ident" &&
          parenDepth === 0 &&
          braceDepth === 0 &&
          bracketDepth === 0 &&
          TOP_LEVEL_DECL_KEYWORDS.has(token.value)
        ) {
          break;
        }
        pos += 1;
      }

      const slice = tokens.slice(declStart, pos);
      // Detect RuleChoice<...> / RuleOverride either in type annotation or constructor call
      const isRuleChoiceOrOverride = slice.some(
        (token) =>
          token.type === "ident" &&
          (token.value === "RuleChoice" || token.value === "RuleOverride"),
      );

      decls.set(name, {
        name,
        kind: "const",
        line: startLine,
        tokens: slice,
        isRuleChoiceOrOverride,
      });
      i = pos;
      continue;
    }

    // Any other declaration (import, type, newtype, etc.) — advance cleanly
    i = cursor + 1;
  }

  return { moduleName, decls, factsFields };
}

/**
 * Extract all modules from a `.dfy` source file.
 */
function parseModules(code) {
  const tokens = tokenize(code);
  const modules = [];
  let i = 0;
  while (i < tokens.length) {
    if (tokens[i].type === "ident" && tokens[i].value === "module") {
      let pos = skipAttributes(tokens, i + 1);
      const name = tokens[pos]?.type === "ident" ? tokens[pos].value : "<anonymous>";
      // Advance to opening `{` of module body (skipping optional `refines ...` / attributes)
      while (pos < tokens.length) {
        if (tokens[pos].type === "punct" && tokens[pos].value === "{") {
          if (
            pos + 1 < tokens.length &&
            tokens[pos + 1].type === "punct" &&
            tokens[pos + 1].value === ":"
          ) {
            pos = skipBalanced(tokens, pos, "{", "}");
            continue;
          }
          break;
        }
        pos += 1;
      }
      if (pos < tokens.length && tokens[pos].type === "punct" && tokens[pos].value === "{") {
        const end = skipBalanced(tokens, pos, "{", "}");
        modules.push(parseModuleBody(name, tokens, pos + 1, end - 1));
        i = end;
        continue;
      }
    }
    i += 1;
  }
  return { tokens, modules };
}

/**
 * Collect local identifier references and `.fieldName` accesses from a declaration's tokens
 * (string literals are ignored because they have type === "string").
 */
function extractReferences(declTokens, moduleName) {
  const idents = new Set();
  const dotFields = new Set();
  for (let i = 0; i < declTokens.length; i++) {
    const tok = declTokens[i];
    if (tok.type !== "ident") continue;
    const prev = i > 0 ? declTokens[i - 1] : null;
    if (prev && prev.type === "punct" && prev.value === ".") {
      dotFields.add(tok.value);
      // Also allow self-qualified `ModuleName.Decl`
      const prev2 = i > 1 ? declTokens[i - 2] : null;
      if (prev2 && prev2.type === "ident" && prev2.value === moduleName) {
        idents.add(tok.value);
      }
    } else {
      idents.add(tok.value);
    }
  }
  return { idents, dotFields };
}

/**
 * Extract all `ClauseCitation("...", ...)` first-argument strings from a `ClauseCitations` declaration.
 */
function extractClauseCitationNames(declTokens) {
  const results = [];
  for (let i = 0; i < declTokens.length; i++) {
    if (
      declTokens[i].type === "ident" &&
      declTokens[i].value === "ClauseCitation" &&
      i + 2 < declTokens.length &&
      declTokens[i + 1].type === "punct" &&
      declTokens[i + 1].value === "("
    ) {
      const arg = declTokens[i + 2];
      if (arg.type === "string") {
        results.push({ name: arg.value, line: arg.line });
      }
    }
  }
  return results;
}

const NO_EFFECT = [
  { what: "the binding is discarded", pattern: /\bvar\s+_\s*(?::[^=;]*)?:=/g },
  { what: "the id of an override is never empty", pattern: /\|\s*\w+\.id\s*\|\s*>\s*0/g },
  { what: "both branches are equal", pattern: /\bthen\s+([\w.]+)\s+else\s+\1(?![\w.(])/g },
];

/* Code that `Check_*` reaches and that cannot change a result. */
function findNoEffect(code) {
  return NO_EFFECT.flatMap(({ what, pattern }) =>
    [...code.matchAll(pattern)].map((match) => ({
      what,
      line: code.slice(0, match.index).split("\n").length,
      text: match[0].replace(/\s+/g, " "),
    })),
  );
}

/* Why a conflict const does not decide a rule, or undefined when it does. */
function conflictProblem(name, decl, mod, reachable, converted) {
  if (!reachable.has(name)) return "is not reachable from any Check_*";
  if (!converted) return undefined;
  if (decl.tokens.some((token) => token.value === "RuleOverride")) {
    return "is a RuleOverride, which names no readings: state it as a RuleChoice";
  }
  const readsChoice = [...reachable].some((user) =>
    (mod.decls.get(user)?.tokens ?? []).some(
      (token, index, all) =>
        token.value === name && all[index + 1]?.value === "." && all[index + 2]?.value === "chosen",
    ),
  );
  return readsChoice ? undefined : `decides nothing: no reachable code reads ${name}.chosen`;
}

/**
 * Analyze a single `.dfy` statute module file and return parsed metadata,
 * reachable declarations/clauses, and all wiring violations.
 */
export function analyzeModuleFile(filePath) {
  const src = readFileSync(filePath, "utf8");
  const clean = stripComments(src);
  const { tokens, modules } = parseModules(clean);
  const rel = relative(dafnyRoot, filePath);
  const converted = /\bStatuteNumber\(/.test(clean);
  const violations = [];
  const moduleSummaries = [];

  // Check (e): Raw block-ID string literal anywhere in code (outside comments)
  for (const tok of tokens) {
    if (tok.type === "string" && RAW_BLOCK_ID_RE.test(tok.value)) {
      violations.push(
        `${rel}:${tok.line}: raw block-ID string literal "${tok.value}" — must reference a compiled constant from IrsSourceIds / CaSourceIds`,
      );
    }
  }

  for (const mod of modules) {
    const checkRoots = [];
    for (const [name, decl] of mod.decls) {
      if ((decl.kind === "function" || decl.kind === "predicate") && name.startsWith("Check_")) {
        checkRoots.push(name);
      }
    }

    // BFS reachability from Check_* across functions, predicates, and consts
    const reachable = new Set(checkRoots);
    const queue = [...checkRoots];
    const reachableDotFields = new Set();

    while (queue.length > 0) {
      const curName = queue.shift();
      const decl = mod.decls.get(curName);
      if (!decl) continue;
      const { idents, dotFields } = extractReferences(decl.tokens, mod.moduleName);
      for (const field of dotFields) reachableDotFields.add(field);
      for (const id of idents) {
        if (mod.decls.has(id) && !reachable.has(id)) {
          const target = mod.decls.get(id);
          if (target.kind !== "lemma") {
            reachable.add(id);
            queue.push(id);
          }
        }
      }
    }

    const reachableClauses = new Set();
    for (const [name, decl] of mod.decls) {
      if ((decl.kind === "function" || decl.kind === "predicate") && name.startsWith("Clause_")) {
        if (reachable.has(name)) {
          reachableClauses.add(name);
        } else {
          // Check (a): Unreachable Clause_*
          violations.push(
            `${rel}:${decl.line}: unreachable ${decl.kind} "${name}" in module ${mod.moduleName} (not reachable from any Check_*)`,
          );
        }
      }
    }

    // Check (b): Unused Facts field
    for (const field of mod.factsFields) {
      if (!reachableDotFields.has(field.name)) {
        violations.push(
          `${rel}:${field.line}: unused Facts field ".${field.name}" in module ${mod.moduleName} (never read by any declaration reachable from Check_*)`,
        );
      }
    }

    // Check (c): a recorded conflict that does not decide a rule
    for (const [name, decl] of mod.decls) {
      if (decl.kind !== "const" || !decl.isRuleChoiceOrOverride) continue;
      const problem = conflictProblem(name, decl, mod, reachable, converted);
      if (problem) {
        violations.push(`${rel}:${decl.line}: conflict "${name}" in ${mod.moduleName} ${problem}`);
      }
    }

    // Check (d): Invalid ClauseCitations() reference
    const citationsDecl = mod.decls.get("ClauseCitations");
    if (citationsDecl) {
      const citedClauses = extractClauseCitationNames(citationsDecl.tokens);
      for (const cited of citedClauses) {
        if (!reachableClauses.has(cited.name)) {
          violations.push(
            `${rel}:${cited.line}: ClauseCitations() in module ${mod.moduleName} references "${cited.name}", which is not a Clause_* reachable from Check_*`,
          );
        }
      }
    }

    moduleSummaries.push({
      file: rel,
      moduleName: mod.moduleName,
      checkRoots,
      reachableClauses,
      factsFields: mod.factsFields.map((field) => field.name),
    });
  }

  // Check (f): code that cannot change a result
  const noEffect = findNoEffect(clean);
  if (converted) {
    for (const { what, line, text } of noEffect) {
      violations.push(`${rel}:${line}: "${text}" cannot change a result: ${what}`);
    }
  }

  return { file: rel, modules: moduleSummaries, violations, noEffect };
}

export function listJurisdictionModuleFiles(scope, statuteFilter = null) {
  const registered = listStatutes(scope, statuteFilter, dafnyRoot);
  if (registered.length > 0) return registered.map((entry) => entry.dfyFile).sort();
  if (statuteFilter) return [];

  const scopes = scope === "all" ? ["irs", "ca"] : [scope];
  const files = [];
  for (const jurisdiction of scopes) {
    const dir = join(dafnyRoot, jurisdiction);
    if (!existsSync(dir)) continue;
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (!entry.isFile() || !entry.name.endsWith(".dfy")) continue;
      if (SKIP_FILES.has(entry.name)) continue;
      files.push(join(dir, entry.name));
    }
  }
  return files.sort();
}

export function getReachableClausesByModule(scope, statuteFilter = null) {
  const map = new Map(); // moduleName -> Set<clauseName>
  for (const file of listJurisdictionModuleFiles(scope, statuteFilter)) {
    const { modules } = analyzeModuleFile(file);
    for (const mod of modules) {
      map.set(mod.moduleName, mod.reachableClauses);
    }
  }
  return map;
}

function main() {
  const { scope: scopeArg, statute: statuteArg } = parseScopeAndStatute(process.argv);

  const files = listJurisdictionModuleFiles(scopeArg, statuteArg);
  if (files.length === 0) {
    console.log(
      `Wiring check PASSED (0 jurisdiction module files for scope=${scopeArg}; infra-only branch)`,
    );
    process.exit(0);
  }

  const allViolations = [];
  const noEffectByFile = [];
  let totalModules = 0;
  let totalClauses = 0;
  let totalFactsFields = 0;

  for (const file of files) {
    const res = analyzeModuleFile(file);
    allViolations.push(...res.violations);
    if (res.noEffect.length > 0) noEffectByFile.push([res.file, res.noEffect.length]);
    for (const mod of res.modules) {
      totalModules += 1;
      totalClauses += mod.reachableClauses.size;
      totalFactsFields += mod.factsFields.length;
    }
  }

  if (allViolations.length > 0) {
    console.error(`Wiring check FAILED with ${allViolations.length} violation(s):`);
    for (const violation of allViolations) {
      console.error(`  - ${violation}`);
    }
    process.exit(1);
  }

  if (noEffectByFile.length > 0) {
    const total = noEffectByFile.reduce((sum, [, count]) => sum + count, 0);
    console.log(
      `Wiring note: ${total} place(s) in ${noEffectByFile.length} module(s) cannot change a result; remove them when the module is converted:`,
    );
    for (const [file, count] of noEffectByFile) console.log(`  - ${file}: ${count}`);
  }

  console.log(
    `Wiring check PASSED (${files.length} files, ${totalModules} modules, ${totalClauses} reachable clauses, ${totalFactsFields} Facts fields, 0 violations, scope=${scopeArg})`,
  );
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main();
}
