/*
 * Static dependency analyzer for the engine's form graph (TypeScript Compiler API).
 *
 * Walks each form's bindings and resolveInfo with a bounded visited-set DFS (never loops;
 * engine/tests/unit/importCycles.test.ts also enforces an acyclic module graph) to collect:
 *   1. Exact field-to-field reads (cross-form and intra-form), including reads inside
 *      shared helpers, constant tables, and multi-copy helpers like sumOverCopies.
 *   2. FilingInfo slot reads (every non-base slot has a single owning form per filingInfo.ts).
 *   3. Cross-form domain helper calls (excluding pure primitive/date utilities like utcDate).
 *   4. Declarative defineForm links (filesOnlyWith, filesOnlyWithAmountOn).
 */

import { relative, resolve } from "node:path";
import ts from "typescript";
import { engineSrcDir } from "../../paths.js";
import { SHARED_SLOTS, type SharedSlot } from "../../src/filingInfo.js";
import { FORMS } from "../../src/registry.js";
import type { FormInput } from "./graph.js";
import {
  executableBodyOf,
  extractBindingEntries,
  extractSpecProperties,
  isDomainHelper,
  isFilingInfoExpression,
  resolveDeclarations,
  resolveStaticStrings,
  unwrapExpression,
} from "./staticAst.js";
import {
  baseFilingInfoSlots,
  buildDirIndex,
  createAccumulators,
  createEngineProgram,
  indexResolversAndSlots,
  listTsFiles,
  type StaticFieldRead,
  type StaticFormLink,
} from "./staticSlots.js";

export type { StaticFieldRead, StaticFormLink };

export interface StaticAnalysisResult {
  fieldReads: StaticFieldRead[];
  formLinks: StaticFormLink[];
}

/* Shared calculation modules whose sole tax-form output is one form (outside that form's folder). */
const SHARED_FORM_MODULES: Record<string, string> = {
  "federal/passThrough/basis.ts": "form-7203",
};

interface AnalyzerEnv {
  program: ts.Program;
  checker: ts.TypeChecker;
  factsDir: string;
  receiptsFile: string;
  slotOwner: Map<string, string>;
  resolverByForm: Map<string, ts.Declaration>;
  validFormIds: Set<string>;
  validFieldIds: Set<string>;
  shortKeysByForm: Map<string, Set<string>>;
  sharedSlotsByName: Map<string, SharedSlot>;
  ownerFormOfFile: (fileName: string) => string | undefined;
  addFieldRead: (readerFormId: string, readerFieldId: string | undefined, fieldId: string) => void;
  addFormLink: (
    readerFormId: string,
    sourceFormId: string,
    readerFieldId: string | undefined,
    via: string,
  ) => void;
}

function recordSlotRead(
  env: AnalyzerEnv,
  readerFormId: string,
  readerFieldId: string | undefined,
  propName: string,
): void {
  const owner = env.slotOwner.get(propName);
  if (!owner || owner === readerFormId) return;
  const shared = env.sharedSlotsByName.get(propName);
  if (shared && (readerFormId === shared.earlier || readerFormId === shared.later)) return;
  env.addFormLink(readerFormId, owner, readerFieldId, `filingInfo:${propName}`);
}

function visitLiteralRead(
  env: AnalyzerEnv,
  node: ts.StringLiteral | ts.NoSubstitutionTemplateLiteral,
  readerFormId: string,
  readerFieldId: string | undefined,
  currentFileFormId: string | undefined,
): void {
  const text = node.text;
  if (env.validFieldIds.has(text)) {
    env.addFieldRead(readerFormId, readerFieldId, text);
    return;
  }
  if (
    currentFileFormId === readerFormId &&
    readerFieldId !== undefined &&
    env.shortKeysByForm.get(readerFormId)?.has(text) &&
    node.parent &&
    ts.isElementAccessExpression(node.parent) &&
    node.parent.argumentExpression === node
  ) {
    env.addFieldRead(readerFormId, readerFieldId, `${readerFormId}.${text}`);
  }
}

function bindingElementName(elem: ts.BindingElement): string | undefined {
  if (!elem.propertyName) return ts.isIdentifier(elem.name) ? elem.name.text : undefined;
  return ts.isIdentifier(elem.propertyName) || ts.isStringLiteral(elem.propertyName)
    ? elem.propertyName.text
    : undefined;
}

function visitBindingPatternSlots(
  env: AnalyzerEnv,
  node: ts.ObjectBindingPattern,
  readerFormId: string,
  readerFieldId: string | undefined,
): void {
  if (!node.parent || !ts.isVariableDeclaration(node.parent) || !node.parent.initializer) return;
  if (!isFilingInfoExpression(node.parent.initializer, env.checker)) return;
  for (const elem of node.elements) {
    const propName = bindingElementName(elem);
    if (propName) recordSlotRead(env, readerFormId, readerFieldId, propName);
  }
}

function visitCrossFormCall(
  env: AnalyzerEnv,
  node: ts.CallExpression,
  decl: ts.Declaration,
  calleeFormId: string,
  readerFormId: string,
  readerFieldId: string | undefined,
): void {
  const targetShorts = env.shortKeysByForm.get(calleeFormId);
  for (const arg of node.arguments) {
    for (const str of resolveStaticStrings(arg, env.checker)) {
      if (targetShorts?.has(str)) {
        env.addFieldRead(readerFormId, readerFieldId, `${calleeFormId}.${str}`);
      } else if (env.validFieldIds.has(str)) {
        env.addFieldRead(readerFormId, readerFieldId, str);
      }
    }
  }
  if (isDomainHelper(decl, env.checker)) {
    const fnName =
      ts.isFunctionDeclaration(decl) ||
      ts.isVariableDeclaration(decl) ||
      ts.isMethodDeclaration(decl)
        ? (decl.name?.getText() ?? "fn")
        : "fn";
    const relFile = relative(engineSrcDir, decl.getSourceFile().fileName);
    env.addFormLink(readerFormId, calleeFormId, readerFieldId, `helper:${relFile}#${fnName}`);
  }
}

/* Follow references to module-level const tables (e.g. `const DISQUALIFYING_LINES = [...]`). */
function followConstIdentifier(
  env: AnalyzerEnv,
  node: ts.Identifier,
  readerFormId: string,
  visitedDecls: Set<ts.Node>,
  walk: (child: ts.Node, formId: string | undefined) => void,
): void {
  if (
    node.parent &&
    ((ts.isPropertyAccessExpression(node.parent) && node.parent.name === node) ||
      (ts.isPropertyAssignment(node.parent) && node.parent.name === node) ||
      (ts.isVariableDeclaration(node.parent) && node.parent.name === node) ||
      ts.isImportSpecifier(node.parent))
  ) {
    return;
  }
  for (const decl of resolveDeclarations(env.checker.getSymbolAtLocation(node), env.checker)) {
    if (visitedDecls.has(decl) || !ts.isVariableDeclaration(decl) || !decl.initializer) continue;
    const declFile = decl.getSourceFile().fileName;
    if (!declFile.startsWith(engineSrcDir) || declFile.startsWith(env.factsDir)) continue;
    if (declFile === env.receiptsFile) continue;
    const ownerForm = env.ownerFormOfFile(declFile);
    if (ownerForm && ownerForm !== readerFormId) continue;
    const init = unwrapExpression(decl.initializer);
    if (
      ts.isArrayLiteralExpression(init) ||
      ts.isObjectLiteralExpression(init) ||
      ts.isStringLiteral(init) ||
      ts.isCallExpression(init)
    ) {
      visitedDecls.add(decl);
      walk(init, ownerForm);
    }
  }
}

/* Bounded DFS from a binding or resolveInfo root; visitedDecls guarantees termination. */
function walkFromRoot(
  env: AnalyzerEnv,
  readerFormId: string,
  readerFieldId: string | undefined,
  rootNode: ts.Node,
): void {
  const visitedDecls = new Set<ts.Node>();

  const walk = (node: ts.Node, currentFileFormId: string | undefined) => {
    if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) {
      visitLiteralRead(env, node, readerFormId, readerFieldId, currentFileFormId);
    } else if (ts.isTemplateExpression(node)) {
      for (const str of resolveStaticStrings(node, env.checker)) {
        if (env.validFieldIds.has(str)) env.addFieldRead(readerFormId, readerFieldId, str);
      }
    } else if (ts.isPropertyAccessExpression(node)) {
      if (isFilingInfoExpression(node.expression, env.checker)) {
        recordSlotRead(env, readerFormId, readerFieldId, node.name.text);
      }
    } else if (ts.isObjectBindingPattern(node)) {
      visitBindingPatternSlots(env, node, readerFormId, readerFieldId);
    } else if (ts.isCallExpression(node)) {
      visitCallExpression(env, node, readerFormId, readerFieldId, visitedDecls, walk);
    } else if (ts.isIdentifier(node)) {
      followConstIdentifier(env, node, readerFormId, visitedDecls, walk);
    }
    ts.forEachChild(node, (child) => walk(child, currentFileFormId));
  };

  if (ts.isIdentifier(rootNode)) {
    for (const decl of resolveDeclarations(
      env.checker.getSymbolAtLocation(rootNode),
      env.checker,
    )) {
      if (visitedDecls.has(decl)) continue;
      visitedDecls.add(decl);
      const body = executableBodyOf(decl, env.checker);
      if (body) walk(body, env.ownerFormOfFile(decl.getSourceFile().fileName));
    }
    return;
  }
  walk(rootNode, readerFormId);
}

function visitCallExpression(
  env: AnalyzerEnv,
  node: ts.CallExpression,
  readerFormId: string,
  readerFieldId: string | undefined,
  visitedDecls: Set<ts.Node>,
  walk: (child: ts.Node, formId: string | undefined) => void,
): void {
  for (const decl of resolveDeclarations(
    env.checker.getSymbolAtLocation(node.expression),
    env.checker,
  )) {
    const declFile = decl.getSourceFile().fileName;
    if (
      !declFile.startsWith(engineSrcDir) ||
      declFile.startsWith(env.factsDir) ||
      declFile === env.receiptsFile
    ) {
      continue;
    }
    const calleeFormId = env.ownerFormOfFile(declFile);
    if (calleeFormId && calleeFormId !== readerFormId) {
      visitCrossFormCall(env, node, decl, calleeFormId, readerFormId, readerFieldId);
      continue;
    }
    if (!visitedDecls.has(decl)) {
      visitedDecls.add(decl);
      const body = executableBodyOf(decl, env.checker);
      if (body) walk(body, calleeFormId);
    }
  }
}

function inspectDefineFormSpec(
  env: AnalyzerEnv,
  targetFormId: string,
  specExpr: ts.Expression,
): void {
  for (const { name, valueExpr } of extractSpecProperties(specExpr, env.checker)) {
    if (name === "bindings") {
      for (const entry of extractBindingEntries(valueExpr, env.checker)) {
        const readerFieldId =
          entry.shortKey && env.shortKeysByForm.get(targetFormId)?.has(entry.shortKey)
            ? `${targetFormId}.${entry.shortKey}`
            : undefined;
        walkFromRoot(env, targetFormId, readerFieldId, entry.node);
      }
    } else if (name === "filesOnlyWith") {
      for (const parentForm of resolveStaticStrings(valueExpr, env.checker)) {
        env.addFormLink(targetFormId, parentForm, undefined, "filesOnlyWith");
      }
    } else if (name === "filesOnlyWithAmountOn") {
      const collectIds = (idExpr: ts.Expression) => {
        if (ts.isArrayLiteralExpression(idExpr)) {
          for (const elem of idExpr.elements) collectIds(elem);
        } else {
          for (const id of resolveStaticStrings(idExpr, env.checker)) {
            if (env.validFieldIds.has(id)) env.addFieldRead(targetFormId, undefined, id);
          }
        }
      };
      collectIds(valueExpr);
    }
  }
}

function createAnalyzerEnv(forms: FormInput[]) {
  const program = createEngineProgram();
  const checker = program.getTypeChecker();
  const dirIndex = buildDirIndex();
  const ownerFormOfFile = (fileName: string): string | undefined => {
    const rel = relative(engineSrcDir, fileName);
    return (
      SHARED_FORM_MODULES[rel] ?? dirIndex.find((entry) => fileName.startsWith(entry.dir))?.formId
    );
  };
  const baseSlots = baseFilingInfoSlots(program, checker, ownerFormOfFile);
  const { slotOwner, resolverByForm } = indexResolversAndSlots(
    program,
    checker,
    baseSlots,
    ownerFormOfFile,
  );
  const validFormIds = new Set(forms.map((form) => form.formId));
  const { fieldReads, formLinkMap, addFieldRead, addFormLink } = createAccumulators(validFormIds);
  const env: AnalyzerEnv = {
    program,
    checker,
    factsDir: `${resolve(engineSrcDir, "facts")}/`,
    receiptsFile: resolve(engineSrcDir, "federal/passThrough/receipts.ts"),
    slotOwner,
    resolverByForm,
    validFormIds,
    validFieldIds: new Set(forms.flatMap((form) => form.fields.map((field) => field.fieldId))),
    shortKeysByForm: new Map(
      forms.map((form) => [
        form.formId,
        new Set(form.fields.map((field) => field.fieldId.slice(form.formId.length + 1))),
      ]),
    ),
    sharedSlotsByName: new Map(SHARED_SLOTS.map((entry) => [String(entry.slot), entry])),
    ownerFormOfFile,
    addFieldRead,
    addFormLink,
  };
  return { env, fieldReads, formLinkMap };
}

export function analyzeStaticDependencies(forms: FormInput[]): StaticAnalysisResult {
  const { env, fieldReads, formLinkMap } = createAnalyzerEnv(forms);

  for (const spec of FORMS) {
    for (const filePath of listTsFiles(resolve(engineSrcDir, spec.relativeDir))) {
      const sourceFile = env.program.getSourceFile(filePath);
      if (!sourceFile) continue;
      const findDefineForm = (node: ts.Node) => {
        if (
          ts.isCallExpression(node) &&
          ts.isIdentifier(node.expression) &&
          node.expression.text === "defineForm" &&
          node.arguments.length >= 2
        ) {
          const arg0 = resolveStaticStrings(node.arguments[0], env.checker)[0];
          inspectDefineFormSpec(
            env,
            arg0 && env.validFormIds.has(arg0) ? arg0 : spec.formId,
            node.arguments[1],
          );
        }
        ts.forEachChild(node, findDefineForm);
      };
      findDefineForm(sourceFile);
    }
    const resolverDecl = env.resolverByForm.get(spec.formId);
    const resolverBody = resolverDecl ? executableBodyOf(resolverDecl, env.checker) : undefined;
    if (resolverBody) walkFromRoot(env, spec.formId, undefined, resolverBody);
  }

  const formLinks: StaticFormLink[] = [...formLinkMap.values()]
    .map(({ readerFormId, sourceFormId, readerFieldIds, via }) => ({
      readerFormId,
      sourceFormId,
      readerFieldIds: [...readerFieldIds].sort(),
      via: [...via].sort(),
    }))
    .sort(
      (left, right) =>
        left.readerFormId.localeCompare(right.readerFormId) ||
        left.sourceFormId.localeCompare(right.sourceFormId),
    );

  return { fieldReads, formLinks };
}
