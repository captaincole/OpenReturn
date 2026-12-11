/*
 * TypeScript AST helpers for the form-graph static analyzer: resolving string
 * literals/templates, unwrapping declarations and binding wrappers, and
 * distinguishing cross-form domain helpers from pure primitive utilities.
 */

import ts from "typescript";
import { engineSrcDir } from "../../paths.js";

export interface BindingEntry {
  shortKey?: string;
  node: ts.Node;
}

export function unwrapExpression(expr: ts.Expression): ts.Expression {
  let current = expr;
  while (
    ts.isParenthesizedExpression(current) ||
    ts.isAsExpression(current) ||
    ts.isSatisfiesExpression(current)
  ) {
    current = current.expression;
  }
  return current;
}

/* Unwrap an aliased/imported symbol to its real declaration(s). */
export function resolveDeclarations(
  symbol: ts.Symbol | undefined,
  checker: ts.TypeChecker,
): ts.Declaration[] {
  if (!symbol) return [];
  const target =
    (symbol.flags & ts.SymbolFlags.Alias) !== 0 ? checker.getAliasedSymbol(symbol) : symbol;
  return target.getDeclarations() ?? [];
}

function resolveIdentifierStrings(
  node: ts.Identifier,
  checker: ts.TypeChecker,
  depth: number,
): string[] {
  const type = checker.getTypeAtLocation(node);
  if (type.isStringLiteral()) return [type.value];
  if (type.isUnion()) {
    const literals = type.types.filter((part): part is ts.StringLiteralType =>
      part.isStringLiteral(),
    );
    if (literals.length > 0 && literals.length === type.types.length && literals.length <= 16) {
      return literals.map((part) => part.value);
    }
  }
  const decl = checker.getSymbolAtLocation(node)?.valueDeclaration;
  if (decl && ts.isVariableDeclaration(decl) && decl.initializer) {
    return resolveStaticStrings(decl.initializer, checker, depth + 1);
  }
  return [];
}

function resolveTemplateStrings(
  node: ts.TemplateExpression,
  checker: ts.TypeChecker,
  depth: number,
): string[] {
  let prefixes = [node.head.text];
  for (const span of node.templateSpans) {
    const parts = resolveStaticStrings(span.expression, checker, depth + 1);
    if (parts.length === 0 || parts.length * prefixes.length > 32) return [];
    const next: string[] = [];
    for (const prefix of prefixes) {
      for (const part of parts) next.push(`${prefix}${part}${span.literal.text}`);
    }
    prefixes = next;
  }
  return prefixes;
}

/* Resolve an expression to static string values when it is a literal, const, or finite template. */
export function resolveStaticStrings(
  node: ts.Expression,
  checker: ts.TypeChecker,
  depth = 0,
): string[] {
  if (depth > 4) return [];
  const expr = unwrapExpression(node);
  if (ts.isStringLiteral(expr) || ts.isNoSubstitutionTemplateLiteral(expr)) return [expr.text];
  if (ts.isConditionalExpression(expr)) {
    return [
      ...resolveStaticStrings(expr.whenTrue, checker, depth + 1),
      ...resolveStaticStrings(expr.whenFalse, checker, depth + 1),
    ];
  }
  if (ts.isIdentifier(expr)) return resolveIdentifierStrings(expr, checker, depth);
  if (ts.isTemplateExpression(expr)) return resolveTemplateStrings(expr, checker, depth);
  return [];
}

/* Return the executable node for a function, method, const initializer, or default parameter. */
export function executableBodyOf(
  decl: ts.Declaration,
  checker: ts.TypeChecker,
  seen = new Set<ts.Declaration>(),
): ts.Node | undefined {
  if (seen.has(decl)) return undefined;
  seen.add(decl);
  if (ts.isFunctionDeclaration(decl) || ts.isMethodDeclaration(decl)) return decl.body;
  const initExpr =
    ts.isVariableDeclaration(decl) || ts.isParameter(decl) ? decl.initializer : undefined;
  if (!initExpr) return undefined;
  const init = unwrapExpression(initExpr);
  if (ts.isArrowFunction(init) || ts.isFunctionExpression(init)) return init.body;
  /* Factory/curried binding helpers like `const basisComputationColumn = amountColumn(...)`. */
  if (ts.isCallExpression(init)) return init;
  if (ts.isIdentifier(init)) {
    for (const item of resolveDeclarations(checker.getSymbolAtLocation(init), checker)) {
      const found = executableBodyOf(item, checker, seen);
      if (found) return found;
    }
  }
  return undefined;
}

const NON_DOMAIN_FLAGS =
  ts.TypeFlags.StringLike |
  ts.TypeFlags.NumberLike |
  ts.TypeFlags.BooleanLike |
  ts.TypeFlags.Null |
  ts.TypeFlags.Undefined |
  ts.TypeFlags.Void |
  ts.TypeFlags.Never |
  ts.TypeFlags.Any |
  ts.TypeFlags.Unknown;

const BUILTIN_NON_DOMAIN = new Set(["Date", "RegExp", "Set", "Map"]);

function isSingleDomainType(part: ts.Type, checker: ts.TypeChecker): boolean {
  if ((part.getFlags() & NON_DOMAIN_FLAGS) !== 0) return false;
  const sym = part.aliasSymbol ?? part.getSymbol();
  const name = sym?.getName() ?? "";
  if (BUILTIN_NON_DOMAIN.has(name)) return false;
  if (name === "Array" || name === "ReadonlyArray") {
    const typeArgs = checker.getTypeArguments(part as ts.TypeReference);
    return typeArgs.some((arg) => isDomainType(arg, checker));
  }
  return (sym?.getDeclarations() ?? []).some((decl) =>
    decl.getSourceFile().fileName.startsWith(engineSrcDir),
  );
}

/* True if a type references an engine domain type (FilingInfo, facts, resolver inputs, form types). */
function isDomainType(type: ts.Type, checker: ts.TypeChecker): boolean {
  if (type.isUnionOrIntersection()) {
    return type.types.some((part) => isSingleDomainType(part, checker));
  }
  return isSingleDomainType(type, checker);
}

function signatureNodeOf(decl: ts.Declaration): ts.SignatureDeclaration | undefined {
  if (ts.isFunctionDeclaration(decl) || ts.isMethodDeclaration(decl)) return decl;
  if (ts.isVariableDeclaration(decl) && decl.initializer) {
    const init = unwrapExpression(decl.initializer);
    if (ts.isArrowFunction(init) || ts.isFunctionExpression(init)) return init;
  }
  return undefined;
}

/* True if a callee inside another form's directory is a domain computation rather than a utility. */
export function isDomainHelper(decl: ts.Declaration, checker: ts.TypeChecker): boolean {
  const fnNode = signatureNodeOf(decl);
  if (!fnNode) return false;
  for (const param of fnNode.parameters) {
    if (isDomainType(checker.getTypeAtLocation(param), checker)) return true;
  }
  const sig = checker.getSignatureFromDeclaration(fnNode);
  return sig !== undefined && isDomainType(checker.getReturnTypeOfSignature(sig), checker);
}

/* True if an expression's TypeScript type looks like a FilingInfo object. */
export function isFilingInfoExpression(expr: ts.Expression, checker: ts.TypeChecker): boolean {
  const type = checker.getTypeAtLocation(expr);
  return (
    type.getProperty("mustFile") !== undefined || type.getProperty("filingStatus") !== undefined
  );
}

function entriesFromObject(
  expr: ts.ObjectLiteralExpression,
  checker: ts.TypeChecker,
  visited: Set<ts.Node>,
): BindingEntry[] {
  const entries: BindingEntry[] = [];
  for (const prop of expr.properties) {
    if (ts.isPropertyAssignment(prop)) {
      const key = ts.isStringLiteral(prop.name)
        ? prop.name.text
        : ts.isIdentifier(prop.name)
          ? prop.name.text
          : ts.isComputedPropertyName(prop.name)
            ? resolveStaticStrings(prop.name.expression, checker)[0]
            : undefined;
      entries.push({ shortKey: key, node: prop.initializer });
    } else if (ts.isShorthandPropertyAssignment(prop)) {
      entries.push({ shortKey: prop.name.text, node: prop.name });
    } else if (ts.isSpreadAssignment(prop)) {
      entries.push(...extractBindingEntries(prop.expression, checker, visited));
    }
  }
  return entries;
}

function entriesFromPropertyAccess(
  expr: ts.PropertyAccessExpression,
  checker: ts.TypeChecker,
  visited: Set<ts.Node>,
): BindingEntry[] {
  const propName = expr.name.text;
  const out: BindingEntry[] = [];
  const unwrapBase = (base: ts.Expression) => {
    if (visited.has(base)) return;
    visited.add(base);
    const current = unwrapExpression(base);
    if (ts.isObjectLiteralExpression(current)) {
      for (const prop of current.properties) {
        if (
          ts.isPropertyAssignment(prop) &&
          ts.isIdentifier(prop.name) &&
          prop.name.text === propName
        ) {
          out.push(...extractBindingEntries(prop.initializer, checker, visited));
        } else if (ts.isShorthandPropertyAssignment(prop) && prop.name.text === propName) {
          out.push(...extractBindingEntries(prop.name, checker, visited));
        }
      }
    } else if (ts.isIdentifier(current)) {
      for (const decl of resolveDeclarations(checker.getSymbolAtLocation(current), checker)) {
        if (ts.isVariableDeclaration(decl) && decl.initializer) unwrapBase(decl.initializer);
      }
    } else if (ts.isCallExpression(current)) {
      for (const arg of current.arguments)
        out.push(...extractBindingEntries(arg, checker, visited));
      for (const decl of resolveDeclarations(
        checker.getSymbolAtLocation(current.expression),
        checker,
      )) {
        const body = executableBodyOf(decl, checker);
        if (!body) continue;
        const scan = (node: ts.Node) => {
          if (ts.isReturnStatement(node) && node.expression) unwrapBase(node.expression);
          ts.forEachChild(node, scan);
        };
        scan(body);
      }
    }
  };
  unwrapBase(expr.expression);
  return out;
}

function entriesFromCall(
  expr: ts.CallExpression,
  checker: ts.TypeChecker,
  visited: Set<ts.Node>,
): BindingEntry[] {
  const out: BindingEntry[] = [];
  /* Unwrap higher-order binding wrappers like `withForm540RdpGaps({ ... })`. */
  for (const arg of expr.arguments) {
    if (ts.isObjectLiteralExpression(arg) || ts.isCallExpression(arg) || ts.isIdentifier(arg)) {
      out.push(...extractBindingEntries(arg, checker, visited));
    }
  }
  for (const decl of resolveDeclarations(checker.getSymbolAtLocation(expr.expression), checker)) {
    const body = executableBodyOf(decl, checker);
    if (!body || visited.has(body)) continue;
    visited.add(body);
    let foundNamed = false;
    const scan = (node: ts.Node) => {
      if (ts.isReturnStatement(node) && node.expression) {
        const inner = extractBindingEntries(node.expression, checker, visited);
        if (inner.some((entry) => entry.shortKey !== undefined)) foundNamed = true;
        out.push(...inner);
      }
      ts.forEachChild(node, scan);
    };
    if (ts.isObjectLiteralExpression(body)) {
      foundNamed = true;
      out.push(...extractBindingEntries(body, checker, visited));
    } else {
      scan(body);
    }
    if (!foundNamed && out.length === 0) out.push({ shortKey: undefined, node: body });
  }
  return out;
}

/* Extract binding entries from a `bindings` expression (literals, spreads, wrappers, spec.bindings). */
export function extractBindingEntries(
  bindingsExpr: ts.Expression,
  checker: ts.TypeChecker,
  visited = new Set<ts.Node>(),
): BindingEntry[] {
  if (visited.has(bindingsExpr)) return [];
  visited.add(bindingsExpr);
  const expr = unwrapExpression(bindingsExpr);
  if (ts.isObjectLiteralExpression(expr)) return entriesFromObject(expr, checker, visited);
  if (ts.isIdentifier(expr)) {
    const out: BindingEntry[] = [];
    for (const decl of resolveDeclarations(checker.getSymbolAtLocation(expr), checker)) {
      if (ts.isVariableDeclaration(decl) && decl.initializer) {
        out.push(...extractBindingEntries(decl.initializer, checker, visited));
      }
    }
    return out;
  }
  if (ts.isPropertyAccessExpression(expr)) return entriesFromPropertyAccess(expr, checker, visited);
  if (ts.isCallExpression(expr)) return entriesFromCall(expr, checker, visited);
  return [{ shortKey: undefined, node: expr }];
}

/* Unwrap a defineForm(..., spec) argument (object literal, identifier, or specOf() call) to its properties. */
export function extractSpecProperties(
  specExpr: ts.Expression,
  checker: ts.TypeChecker,
  seen = new Set<ts.Node>(),
): Array<{ name: string; valueExpr: ts.Expression }> {
  if (seen.has(specExpr)) return [];
  seen.add(specExpr);
  const current = unwrapExpression(specExpr);
  if (ts.isObjectLiteralExpression(current)) {
    const out: Array<{ name: string; valueExpr: ts.Expression }> = [];
    for (const prop of current.properties) {
      if (ts.isPropertyAssignment(prop) && ts.isIdentifier(prop.name)) {
        out.push({ name: prop.name.text, valueExpr: prop.initializer });
      } else if (ts.isShorthandPropertyAssignment(prop)) {
        out.push({ name: prop.name.text, valueExpr: prop.name });
      }
    }
    return out;
  }
  if (ts.isIdentifier(current)) {
    return resolveDeclarations(checker.getSymbolAtLocation(current), checker).flatMap((decl) =>
      ts.isVariableDeclaration(decl) && decl.initializer
        ? extractSpecProperties(decl.initializer, checker, seen)
        : [],
    );
  }
  if (ts.isCallExpression(current)) {
    const out: Array<{ name: string; valueExpr: ts.Expression }> = [];
    for (const decl of resolveDeclarations(
      checker.getSymbolAtLocation(current.expression),
      checker,
    )) {
      const body = executableBodyOf(decl, checker);
      if (!body) continue;
      if (ts.isExpression(body)) {
        out.push(...extractSpecProperties(body, checker, seen));
      } else {
        const scan = (inner: ts.Node) => {
          if (ts.isReturnStatement(inner) && inner.expression) {
            out.push(...extractSpecProperties(inner.expression, checker, seen));
          }
          ts.forEachChild(inner, scan);
        };
        scan(body);
      }
    }
    return out;
  }
  return [];
}
