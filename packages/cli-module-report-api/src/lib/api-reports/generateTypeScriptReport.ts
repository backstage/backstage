/*
 * Copyright 2026 The Backstage Authors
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

import { prepareSignature, type Edit } from './signature';
import { tryRunPrettierAsync } from '../tryRunPrettier';
import * as ts from 'typescript/ast';
import {
  SymbolFlags,
  type Program,
  type Symbol as ApiSymbol,
} from 'typescript/async';

function statement(declaration: ts.Node) {
  let node = declaration;
  while (node.parent && !ts.isSourceFile(node.parent)) {
    node = node.parent;
  }
  return node;
}

function alias(local: string, name: string) {
  return local === name ? name : `${local} as ${name}`;
}

function external(node: ts.Node) {
  const stmt = statement(node);
  if (!ts.isImportDeclaration(stmt) && !ts.isExportDeclaration(stmt)) {
    return undefined;
  }
  const spec = stmt.moduleSpecifier;
  if (!spec || !ts.isStringLiteral(spec) || spec.text.startsWith('.')) {
    return undefined;
  }
  if (ts.isImportSpecifier(node) || ts.isExportSpecifier(node)) {
    return { from: spec.text, name: (node.propertyName ?? node.name).text };
  }
  return {
    from: spec.text,
    name:
      ts.isNamespaceImport(node) || ts.isNamespaceExport(node)
        ? '*'
        : 'default',
  };
}

export interface DeclarationOrigin {
  path: string;
  variableTags?: Map<string, string[]>;
}

export async function generateTypeScriptReport(
  program: Program,
  file: string,
  dir: string,
  pkg: string,
  entry: string,
  origins: ReadonlyMap<string, DeclarationOrigin> = new Map(),
  validateReleaseTags = false,
) {
  const checker = program.getProject().checker;
  const source = await program.getSourceFile(file);
  if (!source) {
    throw new Error(`Missing declarations for ${file}`);
  }
  const moduleSymbol = await checker.getSymbolAtLocation(source);
  const symbols = moduleSymbol
    ? await checker.getExportsOfModule(moduleSymbol)
    : [];
  const localRoot = `${program.getCanonicalFileName(dir)}/`;
  const warnings = new Set<string>();
  const names = new Map<number, string>();
  // Reserve public names before allocating names for local helpers.
  const direct = new Map<number, 'type' | 'value'>();
  const used = new Set(symbols.map(s => s.name));
  const declarations = new Map<
    number,
    { symbol: ApiSymbol; name: string; exported: boolean }
  >();
  const lines: string[] = [];
  const aliases: string[] = [];
  function allocate(base: string) {
    let name = base;
    for (let i = 2; used.has(name); i++) {
      name = `${base}_${i}`;
    }
    used.add(name);
    return name;
  }
  function include(
    symbol: ApiSymbol,
    exported: boolean,
    preferredName?: string,
  ) {
    if (names.has(symbol.id)) {
      return names.get(symbol.id)!;
    }
    const name =
      direct.has(symbol.id) && symbol.name !== 'default'
        ? symbol.name
        : allocate(
            preferredName ??
              (symbol.name === 'default' ? '_default' : symbol.name),
          );
    names.set(symbol.id, name);
    declarations.set(symbol.id, { symbol, name, exported });
    return name;
  }
  // The checker flattens wildcard exports. Follow just the local wildcard
  // edges to recover the original package specifiers and type-only boundaries.
  const stars = new Map<string, boolean>();
  const externalMembers = new Set<number>();
  const visitedBarrels = new Set<string>();
  async function collectStars(barrel: ts.SourceFile, typesOnly: boolean) {
    const key = `${barrel.fileName}:${typesOnly}`;
    if (visitedBarrels.has(key)) return;
    visitedBarrels.add(key);
    for (const stmt of barrel.statements) {
      if (
        !ts.isExportDeclaration(stmt) ||
        stmt.exportClause ||
        !stmt.moduleSpecifier ||
        !ts.isStringLiteral(stmt.moduleSpecifier)
      )
        continue;
      const spec = stmt.moduleSpecifier;
      const typeOnly = typesOnly || stmt.isTypeOnly;
      const module = await checker.getSymbolAtLocation(spec);
      if (spec.text.startsWith('.')) {
        const child = await module?.declarations[0]?.resolve();
        if (
          child &&
          ts.isSourceFile(child) &&
          program.getCanonicalFileName(child.fileName).startsWith(localRoot)
        ) {
          await collectStars(child, typeOnly);
        }
      } else {
        stars.set(spec.text, typeOnly && stars.get(spec.text) !== false);
        if (module) {
          for (const member of await checker.getExportsOfModule(module)) {
            externalMembers.add(member.id);
          }
        }
      }
    }
  }
  await collectStars(source, false);
  for (const [from, typeOnly] of stars) {
    lines.push(
      `export${typeOnly ? ' type' : ''} * from ${JSON.stringify(from)};`,
    );
  }
  const sorted = symbols
    .filter(s => !externalMembers.has(s.id))
    .sort((a, b) => a.name.localeCompare(b.name, 'en'));
  // Follow local barrels one hop at a time, stopping at the package boundary.
  async function resolveAlias(symbol: ApiSymbol) {
    let target = symbol;
    let typeOnly = false;
    const visited = new Set<number>();
    while (target.flags & SymbolFlags.Alias) {
      if (visited.has(target.id)) {
        throw new Error(`Circular alias ${symbol.name}`);
      }
      visited.add(target.id);
      const decl = await target.declarations[0]?.resolve();
      if (decl && ts.isTypeOnlyImportOrExportDeclaration(decl)) {
        typeOnly = true;
      }
      const imported = decl && external(decl);
      if (imported) {
        return { symbol, target, typeOnly, imported };
      }
      const next = await checker.getImmediateAliasedSymbol(target);
      if (!next || next === target) {
        break;
      }
      target = next;
    }
    return { symbol, target, typeOnly, imported: undefined };
  }
  async function includeNamespace(
    target: ApiSymbol,
    name: string,
    exported: boolean,
  ) {
    names.set(target.id, name);
    const items = [];
    for (const member of await checker.getExportsOfModule(target)) {
      const actual =
        member.flags & SymbolFlags.Alias
          ? await checker.getAliasedSymbol(member)
          : member;
      const local = include(actual, true, `${name}_${member.name}`);
      items.push(alias(local, member.name));
    }
    lines.push(
      `${
        exported ? 'export' : 'declare'
      } namespace ${name} { export { ${items.join(', ')} }; }`,
    );
  }
  const exports = await Promise.all(sorted.map(resolveAlias));
  for (const { symbol, target, typeOnly } of exports) {
    if (symbol.name === target.name && symbol.name !== 'default') {
      // A type-only class re-export must not expose the constructor as a value.
      direct.set(
        target.id,
        typeOnly && target.flags & SymbolFlags.Value ? 'type' : 'value',
      );
    }
  }
  for (const { symbol, target, imported, typeOnly } of exports) {
    const keyword = typeOnly ? 'export type' : 'export';
    if (imported) {
      const specifier =
        imported.name === '*'
          ? `* as ${symbol.name}`
          : `{ ${alias(imported.name, symbol.name)} }`;
      lines.push(
        `${keyword} ${specifier} from ${JSON.stringify(imported.from)};`,
      );
      continue;
    }
    if (!target.declarations.some(d => d.path.startsWith(localRoot))) {
      throw new Error(`Unresolved export ${symbol.name} in ${file}`);
    }
    if (target.declarations[0]?.kind === ts.SyntaxKind.SourceFile) {
      await includeNamespace(target, symbol.name, !typeOnly);
      if (typeOnly) aliases.push(`export type { ${symbol.name} };`);
      continue;
    }
    const name = include(target, true);
    if (name !== symbol.name || direct.get(target.id) !== 'value') {
      aliases.push(
        symbol.name === 'default' && !typeOnly
          ? `export default ${name};`
          : `${keyword} { ${alias(name, symbol.name)} };`,
      );
    }
  }
  // Inferred signatures sometimes use an import through another package
  // that re-exports a local symbol. Match both name and original source file.
  const localExports = new Map<string, string>();
  for (const { symbol, name } of declarations.values()) {
    const origin = origins.get(symbol.declarations[0].path);
    if (origin) {
      localExports.set(`${origin.path}#${symbol.name}`, name);
    }
  }
  async function rewriteReferences(
    refs: (ts.Identifier | ts.StringLiteral)[],
    edits: Edit[],
  ) {
    const targets = refs.length ? await checker.getSymbolAtLocation(refs) : [];
    for (const [i, ref] of refs.entries()) {
      const target = targets[i];
      if (!target) {
        continue;
      }

      if (
        ts.isImportTypeNode(ref.parent) &&
        !ref.parent.argument.getText().slice(1).startsWith('.')
      ) {
        const actual =
          target.flags & SymbolFlags.Alias
            ? await checker.getAliasedSymbol(target)
            : target;
        const local = localExports.get(
          `${actual.declarations[0]?.path}#${actual.name}`,
        );
        if (local) {
          edits.push({
            start: ref.parent.getStart(),
            end: ref.end,
            text: (ref.parent.isTypeOf ? 'typeof ' : '') + local,
          });
        }
        continue;
      }
      const moduleImport =
        ts.isStringLiteral(ref) &&
        ts.isLiteralTypeNode(ref.parent) &&
        ts.isImportTypeNode(ref.parent.parent)
          ? ref.parent.parent
          : undefined;
      let end = moduleImport?.end ?? ref.end;
      let { imported, target: resolved } = await resolveAlias(target);
      // Flatten references like localNamespace.Options, retaining any
      // qualification inside Options itself.
      if (
        !imported &&
        resolved.declarations[0]?.kind === ts.SyntaxKind.SourceFile &&
        !names.has(resolved.id)
      ) {
        const parent = ref.parent;
        let member;
        if (ts.isQualifiedName(parent)) {
          member = parent.right;
        } else if (ts.isPropertyAccessExpression(parent)) {
          member = parent.name;
        }
        if (member) {
          const symbolAtMember = await checker.getSymbolAtLocation(member);
          if (!symbolAtMember) {
            throw new Error(`Unresolved ${parent.getText()}`);
          }
          ({ imported, target: resolved } = await resolveAlias(symbolAtMember));
          end = member.end;
        }
      }
      let replacement: string;
      if (imported) {
        replacement = `import(${JSON.stringify(imported.from)})`;
        if (imported.name !== '*') {
          replacement += `.${imported.name}`;
        }
      } else {
        if (!resolved.declarations[0]?.path.startsWith(localRoot)) {
          continue;
        }
        const local = await resolved.declarations[0].resolve();
        if (
          !local ||
          (!ts.isSourceFile(local) &&
            !ts.isSourceFile(local.parent) &&
            !(
              ts.isVariableDeclaration(local) &&
              ts.isVariableStatement(local.parent.parent) &&
              ts.isSourceFile(local.parent.parent.parent)
            ))
        ) {
          continue;
        }
        if (ts.isSourceFile(local) && !names.has(resolved.id)) {
          const base = moduleImport
            ? ref.text.split('/').pop()!.replace(/\W/g, '_')
            : ref.text;
          await includeNamespace(resolved, allocate(base), false);
        }
        replacement = include(resolved, false);
      }
      const parent = moduleImport ?? ref.parent;
      if (
        ts.isExportSpecifier(parent) &&
        !parent.propertyName &&
        replacement !== ref.text
      ) {
        replacement += ` as ${ref.text}`;
      }
      edits.push({
        start: ts.isImportTypeNode(parent) ? parent.getStart() : ref.getStart(),
        end,
        text:
          (ts.isImportTypeNode(parent) && parent.isTypeOf ? 'typeof ' : '') +
          replacement,
      });
    }
  }

  // Iteration also visits local declarations reached from earlier signatures.
  for (const { symbol, name, exported } of declarations.values()) {
    for (const handle of symbol.declarations) {
      const node = await handle.resolve();
      if (!node) {
        throw new Error(`Missing declaration for ${name}`);
      }
      const stmt = statement(node);
      const { refs, edits, render } = prepareSignature(node, stmt, name);
      await rewriteReferences(refs, edits);
      const tags = ts.getJSDocTags(stmt).map(t => t.tagName.text);
      if (
        !tags.length &&
        (ts.isFunctionDeclaration(stmt) || ts.isModuleDeclaration(stmt))
      ) {
        tags.push(
          ...(origins.get(handle.path)?.variableTags?.get(symbol.name) ?? []),
        );
      }
      const tag =
        tags.find(t => ['public', 'alpha', 'beta', 'internal'].includes(t)) ??
        (name === '_default' ? 'public' : undefined);
      if (exported && !tag) {
        warnings.add(`Missing release tag on ${name}`);
      }
      if (
        validateReleaseTags &&
        exported &&
        tag &&
        ['index', 'alpha', 'beta'].includes(entry) &&
        tag !== 'public' &&
        tag !== entry
      ) {
        throw new Error(`Unexpected @${tag} on ${name} in ${file}`);
      }
      const missing = !exported && !tags.includes('ignore');
      if (missing) {
        warnings.add(`Missing export for ${name}`);
      }
      const text = render();
      const prefix = direct.get(symbol.id) === 'value' ? 'export ' : '';
      let label = missing ? '// Warning: missing export' : '// Not exported';
      if (exported) {
        label = tag ? `// @${tag}` : '// Missing release tag';
      }
      const deprecated = tags.includes('deprecated') ? ' @deprecated' : '';
      lines.push(`${label}${deprecated}\n${prefix}${text}`);
    }
  }
  const body = await tryRunPrettierAsync([...lines, ...aliases].join('\n\n'), {
    parser: 'typescript',
    singleQuote: true,
    trailingComma: 'all',
  });
  return {
    warnings: [...warnings],
    text: `## API Report File for "${pkg}"\n\n> Generated by \`backstage-repo-tools api-reports\`.\n\n\`\`\`ts\n${
      body ? `${body.trimEnd()}\n` : ''
    }\`\`\`\n`,
  };
}
