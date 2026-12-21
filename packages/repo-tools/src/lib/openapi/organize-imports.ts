/*
 * Copyright 2025 The Backstage Authors
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

import fs from 'node:fs';
import { join } from 'node:path';
import * as tsAst from 'typescript/ast';
import { API } from 'typescript/sync';

type Edit = { start: number; end: number; text: string };

/** Compares module specifiers and names like TypeScript's "Organize Imports" */
function compareText(a: string, b: string) {
  const lowerA = a.toLowerCase();
  const lowerB = b.toLowerCase();
  if (lowerA !== lowerB) {
    return lowerA < lowerB ? -1 : 1;
  }
  if (a === b) {
    return 0;
  }
  return a < b ? -1 : 1;
}

function isRelativeModuleName(name: string) {
  return /^\.\.?($|[\\/])/.test(name) || /^([\\/]|[a-zA-Z]:)/.test(name);
}

function getModuleName(declaration: {
  moduleSpecifier?: tsAst.Expression;
}): string | undefined {
  const specifier = declaration.moduleSpecifier;
  return specifier && tsAst.isStringLiteral(specifier)
    ? specifier.text
    : undefined;
}

function getFromClause(
  sourceFile: tsAst.SourceFile,
  declaration: tsAst.ImportDeclaration | tsAst.ExportDeclaration,
  semicolon: string,
) {
  if (!declaration.moduleSpecifier) {
    return semicolon;
  }
  const attributes = declaration.attributes
    ? ` ${declaration.attributes.getText(sourceFile)}`
    : '';
  return ` from ${declaration.moduleSpecifier.getText(
    sourceFile,
  )}${attributes}${semicolon}`;
}

function compareModuleSpecifiers(a: string | undefined, b: string | undefined) {
  if ((a === undefined) !== (b === undefined)) {
    return a === undefined ? 1 : -1;
  }
  if (a === undefined || b === undefined) {
    return 0;
  }
  const relativeA = isRelativeModuleName(a);
  if (relativeA !== isRelativeModuleName(b)) {
    return relativeA ? 1 : -1;
  }
  return compareText(a, b);
}

type Specifier = { name: string; text: string };

function compareSpecifiers(a: Specifier, b: Specifier) {
  return compareText(a.name, b.name);
}

function stableSort<T>(items: T[], compare: (a: T, b: T) => number): T[] {
  return items
    .map((item, index) => ({ item, index }))
    .sort((a, b) => compare(a.item, b.item) || a.index - b.index)
    .map(({ item }) => item);
}

/**
 * Splits declarations into groups that are not separated by blank lines,
 * matching how TypeScript groups declarations when organizing imports.
 */
function groupByNewlineContiguous<T extends tsAst.Statement>(
  sourceFile: tsAst.SourceFile,
  declarations: T[],
): T[][] {
  const groups: T[][] = [];
  for (const declaration of declarations) {
    const trivia = sourceFile.text
      .slice(declaration.pos, declaration.getStart(sourceFile))
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/\r\n/g, '\n');
    const newLines = trivia.split(/[\n\r\u2028\u2029]/).length - 1;
    if (groups.length === 0 || newLines >= 2) {
      groups.push([declaration]);
    } else {
      groups[groups.length - 1].push(declaration);
    }
  }
  return groups;
}

/** Groups declarations by module name, in order of first appearance */
function groupByModuleName<T extends { moduleSpecifier?: tsAst.Expression }>(
  declarations: T[],
) {
  const groups = new Map<string | undefined, T[]>();
  for (const declaration of declarations) {
    const name = getModuleName(declaration);
    const group = groups.get(name);
    if (group) {
      group.push(declaration);
    } else {
      groups.set(name, [declaration]);
    }
  }
  return stableSort([...groups.entries()], ([a], [b]) =>
    compareModuleSpecifiers(a, b),
  ).map(([, group]) => group);
}

function printSpecifiers(specifiers: Specifier[]) {
  return `{ ${stableSort(specifiers, compareSpecifiers)
    .map(specifier => specifier.text)
    .join(', ')} }`;
}

const statementKindsRequiringSemicolon = new Set<tsAst.SyntaxKind>([
  tsAst.SyntaxKind.VariableStatement,
  tsAst.SyntaxKind.ExpressionStatement,
  tsAst.SyntaxKind.DoStatement,
  tsAst.SyntaxKind.ContinueStatement,
  tsAst.SyntaxKind.BreakStatement,
  tsAst.SyntaxKind.ReturnStatement,
  tsAst.SyntaxKind.ThrowStatement,
  tsAst.SyntaxKind.DebuggerStatement,
  tsAst.SyntaxKind.PropertyDeclaration,
  tsAst.SyntaxKind.TypeAliasDeclaration,
  tsAst.SyntaxKind.ImportDeclaration,
  tsAst.SyntaxKind.ImportEqualsDeclaration,
  tsAst.SyntaxKind.ExportDeclaration,
  tsAst.SyntaxKind.NamespaceExportDeclaration,
  tsAst.SyntaxKind.ExportAssignment,
]);

const memberKindsRequiringSeparator = new Set<tsAst.SyntaxKind>([
  tsAst.SyntaxKind.CallSignature,
  tsAst.SyntaxKind.ConstructSignature,
  tsAst.SyntaxKind.IndexSignature,
  tsAst.SyntaxKind.PropertySignature,
  tsAst.SyntaxKind.MethodSignature,
]);

/**
 * Detects whether a file uses semicolons, by looking at the first few places
 * where they are expected, in the same way as TypeScript does when printing.
 */
function probablyUsesSemicolons(sourceFile: tsAst.SourceFile): boolean {
  const maxObservations = 5;
  let withSemicolon = 0;
  let withoutSemicolon = 0;
  const text = sourceFile.text;

  const visit = (node: tsAst.Node): boolean | undefined => {
    if (statementKindsRequiringSemicolon.has(node.kind)) {
      if (node.getText(sourceFile).endsWith(';')) {
        withSemicolon++;
      } else {
        withoutSemicolon++;
      }
    } else if (memberKindsRequiringSeparator.has(node.kind)) {
      const nodeText = node.getText(sourceFile);
      if (nodeText.endsWith(';')) {
        withSemicolon++;
      } else if (!nodeText.endsWith(',')) {
        const following = /^\s*/.exec(text.slice(node.end))![0];
        if (following.includes('\n')) {
          withoutSemicolon++;
        }
      }
    }
    if (withSemicolon + withoutSemicolon >= maxObservations) {
      return true;
    }
    return node.forEachChild(visit);
  };
  sourceFile.forEachChild(visit);

  if (withSemicolon === 0 && withoutSemicolon <= 1) {
    return true;
  }
  return withSemicolon / withoutSemicolon > 1 / maxObservations;
}

type UsedImport = {
  declaration: tsAst.ImportDeclaration;
  isTypeOnly: boolean;
  phase: string;
  defaultName?: string;
  namespaceName?: string;
  namedSpecifiers?: Specifier[];
};

function getPhasePrefix(clause: tsAst.ImportClause) {
  switch (clause.phaseModifier) {
    case tsAst.SyntaxKind.TypeKeyword:
      return 'type ';
    case tsAst.SyntaxKind.DeferKeyword:
      return 'defer ';
    default:
      return '';
  }
}

function getUsedImport(
  sourceFile: tsAst.SourceFile,
  declaration: tsAst.ImportDeclaration,
  isUsed: (name: string) => boolean,
): UsedImport | undefined {
  const clause = declaration.importClause!;
  const used: UsedImport = {
    declaration,
    isTypeOnly: clause.phaseModifier === tsAst.SyntaxKind.TypeKeyword,
    phase: getPhasePrefix(clause),
  };
  if (clause.name && isUsed(clause.name.text)) {
    used.defaultName = clause.name.text;
  }
  const bindings = clause.namedBindings;
  if (bindings && tsAst.isNamespaceImport(bindings)) {
    if (isUsed(bindings.name.text)) {
      used.namespaceName = bindings.name.text;
    }
  } else if (bindings && tsAst.isNamedImports(bindings)) {
    const specifiers = bindings.elements
      .filter(element => isUsed(element.name.text))
      .map(element => ({
        name: element.name.text,
        text: element.getText(sourceFile),
      }));
    if (specifiers.length) {
      used.namedSpecifiers = specifiers;
    }
  }
  if (!used.defaultName && !used.namespaceName && !used.namedSpecifiers) {
    return undefined;
  }
  return used;
}

/** The order of import declarations of the same module */
enum ImportKind {
  SideEffect,
  TypeOnly,
  Namespace,
  Default,
  Named,
}

function coalesceImports(
  sourceFile: tsAst.SourceFile,
  declarations: tsAst.ImportDeclaration[],
  isUsed: (name: string) => boolean,
  semicolon: string,
): string[] {
  const from = getFromClause(sourceFile, declarations[0], semicolon);
  const result: { kind: ImportKind; text: string }[] = [];
  const withoutClause = declarations.find(d => !d.importClause);
  if (withoutClause) {
    result.push({
      kind: ImportKind.SideEffect,
      text: withoutClause.getText(sourceFile),
    });
  }
  const used = declarations.flatMap(d =>
    d.importClause ? getUsedImport(sourceFile, d, isUsed) ?? [] : [],
  );

  for (const isTypeOnly of [false, true]) {
    const category = used.filter(u => u.isTypeOnly === isTypeOnly);
    const defaults = category.filter(u => u.defaultName);
    const namespaces = category.filter(u => u.namespaceName);
    const named = category.filter(u => u.namedSpecifiers);
    const phase = category[0]?.phase ?? '';
    const kindOf = (kind: ImportKind) =>
      isTypeOnly ? ImportKind.TypeOnly : kind;

    if (
      !isTypeOnly &&
      defaults.length === 1 &&
      namespaces.length === 1 &&
      named.length === 0
    ) {
      result.push({
        kind: ImportKind.Namespace,
        text: `import ${phase}${defaults[0].defaultName}, * as ${namespaces[0].namespaceName}${from}`,
      });
      continue;
    }
    for (const namespace of stableSort(namespaces, (a, b) =>
      compareText(a.namespaceName!, b.namespaceName!),
    )) {
      result.push({
        kind: kindOf(ImportKind.Namespace),
        text: `import ${phase}* as ${namespace.namespaceName}${from}`,
      });
    }
    if (defaults.length === 0 && named.length === 0) {
      continue;
    }

    const defaultName =
      defaults.length === 1 ? defaults[0].defaultName : undefined;
    const specifiers: Specifier[] =
      defaults.length > 1
        ? defaults.map(d => ({
            name: d.defaultName!,
            text: `default as ${d.defaultName}`,
          }))
        : [];
    specifiers.push(...named.flatMap(u => u.namedSpecifiers!));
    const namedText =
      specifiers.length || !defaultName
        ? printSpecifiers(specifiers)
        : undefined;

    if (isTypeOnly && defaultName && namedText) {
      result.push({
        kind: ImportKind.TypeOnly,
        text: `import ${phase}${defaultName}${from}`,
      });
      result.push({
        kind: ImportKind.TypeOnly,
        text: `import ${phase}${namedText}${from}`,
      });
    } else {
      const clause = [defaultName, namedText].filter(Boolean).join(', ');
      result.push({
        kind: kindOf(defaultName ? ImportKind.Default : ImportKind.Named),
        text: `import ${phase}${clause}${from}`,
      });
    }
  }
  return stableSort(result, (a, b) => a.kind - b.kind).map(r => r.text);
}

function coalesceExports(
  sourceFile: tsAst.SourceFile,
  declarations: tsAst.ExportDeclaration[],
  semicolon: string,
): string[] {
  const from = getFromClause(sourceFile, declarations[0], semicolon);
  const result: string[] = [];
  const withoutClause = declarations.find(d => !d.exportClause);
  if (withoutClause) {
    result.push(`export *${from}`);
  }
  for (const isTypeOnly of [false, true]) {
    const category = declarations.filter(
      d => d.exportClause && d.isTypeOnly === isTypeOnly,
    );
    if (category.length === 0) {
      continue;
    }
    const keyword = isTypeOnly ? 'export type' : 'export';
    const first = category[0].exportClause!;
    if (tsAst.isNamespaceExport(first)) {
      result.push(`${keyword} ${first.getText(sourceFile)}${from}`);
      continue;
    }
    const specifiers = category.flatMap(d =>
      d.exportClause && tsAst.isNamedExports(d.exportClause)
        ? d.exportClause.elements.map(element => ({
            name: element.name.text,
            text: element.getText(sourceFile),
          }))
        : [],
    );
    result.push(`${keyword} ${printSpecifiers(specifiers)}${from}`);
  }
  return result;
}

/** Replaces a group of declarations with new declarations at the first one */
function replaceGroup(
  sourceFile: tsAst.SourceFile,
  declarations: tsAst.Statement[],
  newDeclarations: string[],
): Edit[] {
  const text = sourceFile.text;
  const lineEnd = (end: number) =>
    end + (/^\r?\n/.exec(text.slice(end))?.[0].length ?? 0);
  const [first, ...rest] = declarations;
  return [
    {
      start: first.getStart(sourceFile),
      end: lineEnd(first.end),
      text: newDeclarations.map(declaration => `${declaration}\n`).join(''),
    },
    ...rest.map(declaration => ({
      start: declaration.getStart(sourceFile),
      end: lineEnd(declaration.end),
      text: '',
    })),
  ];
}

/**
 * Merges duplicate imports and exports of the same module, removes unused
 * import bindings and sorts the declarations, following the behavior of the
 * "Organize Imports" action of the TypeScript language service.
 */
function organizeImports(sourceFile: tsAst.SourceFile): string {
  const text = sourceFile.text;

  const usedNames = new Set<string>();
  const collectNames = (node: tsAst.Node): void => {
    if (tsAst.isIdentifier(node)) {
      usedNames.add(node.text);
    }
    node.forEachChild(collectNames);
  };
  for (const statement of sourceFile.statements) {
    if (!tsAst.isImportDeclaration(statement)) {
      collectNames(statement);
    }
  }
  // Only the first import of a name is used, later duplicates are removed
  const claimedNames = new Set<string>();
  const isUsed = (name: string) => {
    if (!usedNames.has(name) || claimedNames.has(name)) {
      return false;
    }
    claimedNames.add(name);
    return true;
  };

  const semicolon = probablyUsesSemicolons(sourceFile) ? ';' : '';
  const edits: Edit[] = [];
  const imports = sourceFile.statements.filter(tsAst.isImportDeclaration);
  for (const group of groupByNewlineContiguous(sourceFile, imports)) {
    const newImports = groupByModuleName(group).flatMap(moduleGroup =>
      getModuleName(moduleGroup[0]) === undefined
        ? moduleGroup.map(d => d.getText(sourceFile))
        : coalesceImports(sourceFile, moduleGroup, isUsed, semicolon),
    );
    edits.push(...replaceGroup(sourceFile, group, newImports));
  }
  const exports = sourceFile.statements.filter(tsAst.isExportDeclaration);
  for (const group of groupByNewlineContiguous(sourceFile, exports)) {
    const newExports = groupByModuleName(group).flatMap(moduleGroup =>
      coalesceExports(sourceFile, moduleGroup, semicolon),
    );
    edits.push(...replaceGroup(sourceFile, group, newExports));
  }

  // Apply from the end of the file so earlier offsets stay valid
  return edits
    .sort((a, b) => b.start - a.start)
    .reduce(
      (result, edit) =>
        result.slice(0, edit.start) + edit.text + result.slice(edit.end),
      text,
    );
}

function organizeFileImports(api: API, filePath: string): void {
  const content = fs.readFileSync(filePath, 'utf8');
  const retained = api.createSourceFile(filePath, content);
  try {
    const result = organizeImports(retained.sourceFile);
    if (result !== content) {
      fs.writeFileSync(filePath, result);
    }
  } finally {
    retained.dispose();
  }
}

function organizeImportsWithApi(api: API, directory: string): void {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const entryPath = join(directory, entry.name);
    if (entry.isDirectory()) {
      organizeImportsWithApi(api, entryPath);
    } else if (entry.name.endsWith('.ts')) {
      organizeFileImports(api, entryPath);
    }
  }
}

/**
 * Merges duplicate imports and removes unused ones in every TypeScript file in
 * a directory, including files in nested directories such as `apis/`.
 *
 * @param directory - Absolute path to the directory to process
 */
export function organizeImportsInDirectory(directory: string): void {
  // The TypeScript API runs the parser in a separate process
  const api = new API();
  try {
    organizeImportsWithApi(api, directory);
  } finally {
    api.close();
  }
}
