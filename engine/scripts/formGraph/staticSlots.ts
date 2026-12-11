/*
 * Pass 1 of the static dependency analyzer: map every FilingInfo slot to the
 * single form whose resolveInfo actually returns it (ignoring slots a form's
 * FilingInfo interface only declares to read from another form).
 */

import { readdirSync } from "node:fs";
import { resolve } from "node:path";
import ts from "typescript";
import { ENGINE_ROOT, engineSrcDir } from "../../paths.js";
import { SHARED_SLOTS } from "../../src/filingInfo.js";
import { FORMS } from "../../src/registry.js";
import { executableBodyOf, resolveDeclarations, unwrapExpression } from "./staticAst.js";

/*
 * Raw taxpayer-fact slots populated by a form's resolver rather than
 * resolveBaseInfo: reading these reads user facts, not that form's output.
 */
const RAW_FACT_SLOTS = new Set([
  "dependents",
  "dependentCount",
  "livedApartAllYear",
  "livedApartFromSpouseAllYear",
]);

type FormOwnerLookup = (fileName: string) => string | undefined;

interface SlotScanContext {
  ownFormId: string | undefined;
  ownerFormOfFile: FormOwnerLookup;
  checker: ts.TypeChecker;
  keys: Set<string>;
  visited: Set<ts.Node>;
}

function scanObjectSlots(expr: ts.ObjectLiteralExpression, ctx: SlotScanContext): void {
  for (const prop of expr.properties) {
    if (ts.isPropertyAssignment(prop)) {
      if (ts.isIdentifier(prop.name) || ts.isStringLiteral(prop.name)) ctx.keys.add(prop.name.text);
    } else if (ts.isShorthandPropertyAssignment(prop)) {
      ctx.keys.add(prop.name.text);
    } else if (ts.isSpreadAssignment(prop)) {
      scanReturnedExpr(prop.expression, ctx);
    }
  }
}

function scanReturnedExpr(expr: ts.Expression, ctx: SlotScanContext): void {
  if (ctx.visited.has(expr)) return;
  ctx.visited.add(expr);
  const current = unwrapExpression(expr);
  if (ts.isObjectLiteralExpression(current)) return scanObjectSlots(current, ctx);
  if (ts.isConditionalExpression(current)) {
    scanReturnedExpr(current.whenTrue, ctx);
    scanReturnedExpr(current.whenFalse, ctx);
    return;
  }
  if (ts.isBinaryExpression(current)) {
    scanReturnedExpr(current.left, ctx);
    scanReturnedExpr(current.right, ctx);
    return;
  }
  if (ts.isIdentifier(current)) {
    for (const decl of resolveDeclarations(ctx.checker.getSymbolAtLocation(current), ctx.checker)) {
      if (ts.isVariableDeclaration(decl) && decl.initializer) {
        scanReturnedExpr(decl.initializer, ctx);
      }
    }
    return;
  }
  if (ts.isCallExpression(current)) {
    for (const decl of resolveDeclarations(
      ctx.checker.getSymbolAtLocation(current.expression),
      ctx.checker,
    )) {
      const file = decl.getSourceFile().fileName;
      if (!file.startsWith(engineSrcDir)) continue;
      const calleeForm = ctx.ownerFormOfFile(file);
      /* Do not claim slots spread from another form's resolver (e.g. 8889 spreading 8853). */
      if (calleeForm && ctx.ownFormId && calleeForm !== ctx.ownFormId) continue;
      scanReturnedFn(decl, ctx);
    }
  }
}

function isNestedFunction(node: ts.Node, body: ts.Node): boolean {
  return (
    node !== body &&
    (ts.isFunctionDeclaration(node) ||
      ts.isArrowFunction(node) ||
      ts.isFunctionExpression(node) ||
      ts.isMethodDeclaration(node))
  );
}

function scanReturnedFn(decl: ts.Declaration, ctx: SlotScanContext): void {
  if (ctx.visited.has(decl)) return;
  ctx.visited.add(decl);
  const body = executableBodyOf(decl, ctx.checker);
  if (!body) return;
  if (ts.isExpression(body)) {
    scanReturnedExpr(body, ctx);
    return;
  }
  const walk = (node: ts.Node) => {
    if (isNestedFunction(node, body)) return;
    if (ts.isReturnStatement(node) && node.expression) scanReturnedExpr(node.expression, ctx);
    ts.forEachChild(node, walk);
  };
  walk(body);
}

/* Collect every property key actually returned by a resolver function. */
export function collectReturnedSlots(
  fnDecl: ts.Declaration,
  ownFormId: string | undefined,
  ownerFormOfFile: FormOwnerLookup,
  checker: ts.TypeChecker,
): Set<string> {
  const ctx: SlotScanContext = {
    ownFormId,
    ownerFormOfFile,
    checker,
    keys: new Set(),
    visited: new Set(),
  };
  scanReturnedFn(fnDecl, ctx);
  return ctx.keys;
}

function addInterfaceProperties(
  sourceFile: ts.SourceFile | undefined,
  interfaceName: string,
  checker: ts.TypeChecker,
  slots: Set<string>,
): void {
  if (!sourceFile) return;
  for (const stmt of sourceFile.statements) {
    if (ts.isInterfaceDeclaration(stmt) && stmt.name.text === interfaceName) {
      for (const prop of checker.getTypeAtLocation(stmt).getProperties()) slots.add(prop.getName());
    }
  }
}

/* Extract the property names owned by BaseFilingInfo, resolveBaseInfo, or resolveQbiInfo. */
export function baseFilingInfoSlots(
  program: ts.Program,
  checker: ts.TypeChecker,
  ownerFormOfFile: FormOwnerLookup,
): Set<string> {
  const slots = new Set<string>(["mustFile", "missingInputs", ...RAW_FACT_SLOTS]);
  addInterfaceProperties(
    program.getSourceFile(resolve(engineSrcDir, "baseFilingInfo.ts")),
    "BaseFilingInfo",
    checker,
    slots,
  );
  addInterfaceProperties(
    program.getSourceFile(resolve(engineSrcDir, "federal/qbi/filingInfo.ts")),
    "QbiFilingInfo",
    checker,
    slots,
  );
  const resolversFile = program.getSourceFile(resolve(engineSrcDir, "filingInfoResolvers.ts"));
  if (resolversFile) {
    for (const stmt of resolversFile.statements) {
      if (ts.isFunctionDeclaration(stmt) && stmt.name?.text === "resolveBaseInfo") {
        for (const key of collectReturnedSlots(stmt, undefined, ownerFormOfFile, checker)) {
          slots.add(key);
        }
      }
    }
  }
  return slots;
}

export function listTsFiles(dir: string): string[] {
  return readdirSync(dir, { recursive: true, encoding: "utf8" })
    .filter((file) => file.endsWith(".ts") && !file.endsWith(".d.ts"))
    .map((file) => resolve(dir, file));
}

export function createEngineProgram(): ts.Program {
  const tsconfigPath = resolve(ENGINE_ROOT, "tsconfig.json");
  const parsed = ts.readConfigFile(tsconfigPath, ts.sys.readFile);
  if (parsed.error) {
    throw new Error(`Failed to read ${tsconfigPath}: ${String(parsed.error.messageText)}`);
  }
  const config = ts.parseJsonConfigFileContent(parsed.config, ts.sys, ENGINE_ROOT);
  return ts.createProgram(listTsFiles(engineSrcDir), { ...config.options, noEmit: true });
}

export function buildDirIndex(): Array<{ dir: string; formId: string }> {
  return FORMS.map((spec) => ({
    dir: `${resolve(engineSrcDir, spec.relativeDir)}/`,
    formId: spec.formId,
  })).sort((left, right) => right.dir.length - left.dir.length);
}

/* Map each FilingInfo slot to its single owning form, plus each form's resolveInfo declaration. */
export function indexResolversAndSlots(
  program: ts.Program,
  checker: ts.TypeChecker,
  baseSlots: Set<string>,
  ownerFormOfFile: FormOwnerLookup,
): {
  slotOwner: Map<string, string>;
  resolverByForm: Map<string, ts.Declaration>;
} {
  const slotOwner = new Map<string, string>();
  const resolverByForm = new Map<string, ts.Declaration>();
  const sharedSlotMap = new Map(SHARED_SLOTS.map((entry) => [String(entry.slot), entry]));

  for (const spec of FORMS) {
    const specFile = program.getSourceFile(resolve(engineSrcDir, spec.relativeDir, "spec.ts"));
    if (!specFile) continue;
    const visit = (node: ts.Node) => {
      if (
        ts.isPropertyAssignment(node) &&
        ts.isIdentifier(node.name) &&
        node.name.text === "resolveInfo"
      ) {
        const fnDecl = resolveDeclarations(
          checker.getSymbolAtLocation(node.initializer),
          checker,
        )[0];
        if (fnDecl) {
          resolverByForm.set(spec.formId, fnDecl);
          for (const name of collectReturnedSlots(fnDecl, spec.formId, ownerFormOfFile, checker)) {
            if (baseSlots.has(name)) continue;
            const shared = sharedSlotMap.get(name);
            slotOwner.set(name, shared ? shared.later : spec.formId);
          }
        }
      }
      ts.forEachChild(node, visit);
    };
    visit(specFile);
  }
  return { slotOwner, resolverByForm };
}

export interface StaticFieldRead {
  readerFormId: string;
  /* Specific binding field on the reader form, when traceable to a binding entry. */
  readerFieldId?: string;
  /* Full fieldId of the field being read (same form or another form). */
  fieldId: string;
}

export interface StaticFormLink {
  readerFormId: string;
  /* Binding fields on the reader form that depend on sourceFormId (empty if resolver-only). */
  readerFieldIds: string[];
  sourceFormId: string;
  /* Human-readable reasons for spot-checking (e.g. "filingInfo:form8949BoxTotals"). */
  via: string[];
}

export interface FormLinkAcc {
  readerFormId: string;
  sourceFormId: string;
  readerFieldIds: Set<string>;
  via: Set<string>;
}

export function createAccumulators(validFormIds: Set<string>) {
  const fieldReadSet = new Set<string>();
  const fieldReads: StaticFieldRead[] = [];
  const formLinkMap = new Map<string, FormLinkAcc>();
  const addFieldRead = (
    readerFormId: string,
    readerFieldId: string | undefined,
    fieldId: string,
  ) => {
    if (readerFieldId && readerFieldId === fieldId) return;
    const key = `${readerFormId}|${readerFieldId ?? ""}|${fieldId}`;
    if (fieldReadSet.has(key)) return;
    fieldReadSet.add(key);
    fieldReads.push({ readerFormId, readerFieldId, fieldId });
  };
  const addFormLink = (
    readerFormId: string,
    sourceFormId: string,
    readerFieldId: string | undefined,
    via: string,
  ) => {
    if (readerFormId === sourceFormId || !validFormIds.has(sourceFormId)) return;
    const key = `${readerFormId}|${sourceFormId}`;
    const entry = formLinkMap.get(key) ?? {
      readerFormId,
      sourceFormId,
      readerFieldIds: new Set<string>(),
      via: new Set<string>(),
    };
    formLinkMap.set(key, entry);
    if (readerFieldId) entry.readerFieldIds.add(readerFieldId);
    entry.via.add(via);
  };
  return { fieldReads, formLinkMap, addFieldRead, addFormLink };
}
