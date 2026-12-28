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
  if (
    ts.isImportEqualsDeclaration(stmt) &&
    ts.isExternalModuleReference(stmt.moduleReference)
  ) {
    const spec = stmt.moduleReference.expression;
    if (ts.isStringLiteral(spec) && !spec.text.startsWith('.')) {
      return { from: spec.text, name: '*' };
    }
  }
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
  const canonical = (path: string) =>
    program.getCanonicalFileName(path.replaceAll('\\', '/'));
  const localRoot = `${canonical(dir)}/`;
  const localPath = (path: string) => canonical(path).startsWith(localRoot);
  const warnings = new Set<string>();
  const names = new Map<number, string>();
  // Reserve public names before allocating names for local helpers.
  const direct = new Map<number, { name: string; inline: boolean }>();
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
      direct.get(symbol.id)?.name ??
      allocate(
        preferredName ?? (symbol.name === 'default' ? '_default' : symbol.name),
      );
    names.set(symbol.id, name);
    declarations.set(symbol.id, { symbol, name, exported });
    return name;
  }
  // getExportsOfModule flattens wildcards. Track their origins by symbol,
  // so an explicit export of the same name still takes precedence.
  type StarMember = { typeOnly: boolean; from?: string };
  async function collectStars(root: ts.SourceFile) {
    const stars = new Map<string, boolean>();
    const members = new Map<number, StarMember>();
    const valueNames = new Set<string>();
    const visited = new Set<string>();
    async function visit(barrel: ts.SourceFile, typesOnly: boolean) {
      const key = `${barrel.fileName}:${typesOnly}`;
      if (visited.has(key)) return;
      visited.add(key);
      for (const stmt of barrel.statements) {
        if (
          !ts.isExportDeclaration(stmt) ||
          stmt.exportClause ||
          !stmt.moduleSpecifier ||
          !ts.isStringLiteral(stmt.moduleSpecifier)
        ) {
          continue;
        }
        const spec = stmt.moduleSpecifier;
        const typeOnly = typesOnly || stmt.isTypeOnly;
        const mod = await checker.getSymbolAtLocation(spec);
        const from = spec.text.startsWith('.') ? undefined : spec.text;
        if (from) {
          stars.set(from, typeOnly && stars.get(from) !== false);
        } else {
          const child = await mod?.declarations[0]?.resolve();
          if (!child || !ts.isSourceFile(child) || !localPath(child.fileName)) {
            continue;
          }
          await visit(child, typeOnly);
        }
        if (!mod) continue;
        for (const member of await checker.getExportsOfModule(mod)) {
          // A nested wildcard is handled on its own edge, where we still
          // know whether it was type-only and which package it came from.
          if (
            !from &&
            member.declarations[0]?.path !== mod.declarations[0]?.path
          ) {
            continue;
          }
          if (!typeOnly) {
            valueNames.add(member.name);
          }
          if (!members.has(member.id) || !typeOnly) {
            members.set(member.id, { typeOnly, from });
          }
        }
      }
    }
    await visit(root, false);
    return {
      member(symbol: ApiSymbol) {
        const star = members.get(symbol.id);
        // A value re-export under the same name can use a different alias ID.
        if (star?.typeOnly && valueNames.has(symbol.name)) {
          return { ...star, typeOnly: false };
        }
        return star;
      },
      lines: Array.from(
        stars,
        ([from, typeOnly]) =>
          `export${typeOnly ? ' type' : ''} * from ${JSON.stringify(from)};`,
      ),
    };
  }
  const stars = await collectStars(source);
  lines.push(...stars.lines);
  const sorted = symbols
    .filter(s => !stars.member(s)?.from)
    .sort((a, b) => a.name.localeCompare(b.name, 'en'));
  // Follow local barrels one hop at a time, stopping at the package boundary.
  async function resolveAlias(symbol: ApiSymbol, starTypeOnly = false) {
    let typeOnly = starTypeOnly;
    let target = symbol;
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
      // A named alias may reach a dependency via a local wildcard barrel.
      if (
        decl &&
        next.declarations[0] &&
        !localPath(next.declarations[0].path)
      ) {
        const stmt = statement(decl);
        if (
          (ts.isExportDeclaration(stmt) || ts.isImportDeclaration(stmt)) &&
          stmt.moduleSpecifier
        ) {
          const mod = await checker.getSymbolAtLocation(stmt.moduleSpecifier);
          const barrel = await mod?.declarations[0]?.resolve();
          if (barrel && ts.isSourceFile(barrel)) {
            const star = (await collectStars(barrel)).member(next);
            if (star?.from) {
              return {
                symbol,
                target,
                typeOnly: typeOnly || star.typeOnly,
                imported: { from: star.from, name: next.name },
              };
            }
          }
        }
      }
      target = next;
    }
    return { symbol, target, typeOnly, imported: undefined };
  }
  function renderExternal(
    name: string,
    imported: { name: string; from: string },
    typeOnly: boolean,
  ) {
    const specifier =
      imported.name === '*'
        ? `* as ${name}`
        : `{ ${alias(imported.name, name)} }`;
    return `export${typeOnly ? ' type' : ''} ${specifier} from ${JSON.stringify(
      imported.from,
    )};`;
  }

  async function includeNamespace(
    target: ApiSymbol,
    name: string,
    exported: boolean,
  ) {
    names.set(target.id, name);
    const fileNode = await target.declarations[0].resolve();
    if (!fileNode || !ts.isSourceFile(fileNode)) {
      throw new Error(`Missing namespace ${name}`);
    }
    const scope = await collectStars(fileNode);
    const items = [];
    for (const member of await checker.getExportsOfModule(target)) {
      const star = scope.member(member);
      if (star?.from) continue;
      const {
        target: actual,
        imported,
        typeOnly,
      } = await resolveAlias(member, star?.typeOnly);
      if (imported) {
        scope.lines.push(renderExternal(member.name, imported, typeOnly));
        continue;
      }
      const preferred = `${name}_${member.name}`;
      let local = names.get(actual.id);
      if (!local && actual.declarations[0]?.kind === ts.SyntaxKind.SourceFile) {
        // Register each namespace before descending so cyclic exports reuse it.
        local = allocate(preferred);
        await includeNamespace(actual, local, false);
      }
      local ??= include(actual, true, preferred);
      items.push(`${typeOnly ? 'type ' : ''}${alias(local, member.name)}`);
    }
    if (items.length) scope.lines.push(`export { ${items.join(', ')} };`);
    lines.push(
      `${
        exported ? 'export' : 'declare'
      } namespace ${name} { ${scope.lines.join('\n')} }`,
    );
  }
  const exports = await Promise.all(
    sorted.map(symbol => resolveAlias(symbol, stars.member(symbol)?.typeOnly)),
  );
  // The checker calls even a named default class or function "default".
  // Use its public name so unrelated re-exports can't renumber it. For
  // multiple aliases prefer the declared name, then the first sorted alias.
  for (const { symbol, target, typeOnly, imported } of exports) {
    if (imported || symbol.name === 'default') continue;
    if (target.name !== 'default' && symbol.name !== target.name) continue;
    if (direct.has(target.id)) {
      const node = await target.declarations[0]?.resolve();
      const declared = node && ts.getNameOfDeclaration(node);
      if (
        !declared ||
        !ts.isIdentifier(declared) ||
        declared.text !== symbol.name
      ) {
        continue;
      }
    }
    // A type-only class re-export must not expose the constructor as a value.
    direct.set(target.id, {
      name: symbol.name,
      inline: !typeOnly || !(target.flags & SymbolFlags.Value),
    });
  }
  for (const { symbol, target, imported, typeOnly } of exports) {
    const keyword = typeOnly ? 'export type' : 'export';
    if (imported) {
      lines.push(renderExternal(symbol.name, imported, typeOnly));
      continue;
    }
    if (!target.declarations.some(d => localPath(d.path))) {
      throw new Error(`Unresolved export ${symbol.name} in ${file}`);
    }
    if (target.declarations[0]?.kind === ts.SyntaxKind.SourceFile) {
      await includeNamespace(target, symbol.name, !typeOnly);
      if (typeOnly) aliases.push(`export type { ${symbol.name} };`);
      continue;
    }
    const name = include(target, true);
    if (name !== symbol.name || !direct.get(target.id)?.inline) {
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
  // Keep the full graph in the report, but only warn about the first
  // non-exported declaration reached from a public signature.
  const directReferences = new Set<number>();
  async function rewriteReferences(
    refs: (ts.Identifier | ts.StringLiteral)[],
    edits: Edit[],
    exported: boolean,
  ) {
    const targets = refs.length ? await checker.getSymbolAtLocation(refs) : [];
    for (const [i, ref] of refs.entries()) {
      const target = targets[i];
      if (!target) {
        continue;
      }

      let parent = ref.parent;
      while (ts.isQualifiedName(parent)) {
        parent = parent.parent;
      }
      if (
        ts.isImportTypeNode(parent) &&
        !parent.argument.getText().slice(1).startsWith('.')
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
            start: parent.getStart(),
            end: ref.end,
            text: (parent.isTypeOf ? 'typeof ' : '') + local,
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
        const access = ref.parent;
        let member;
        if (ts.isQualifiedName(access)) {
          member = access.right;
        } else if (ts.isPropertyAccessExpression(access)) {
          member = access.name;
        }
        if (member) {
          const symbolAtMember = await checker.getSymbolAtLocation(member);
          if (!symbolAtMember) {
            throw new Error(`Unresolved ${access.getText()}`);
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
        if (
          !resolved.declarations[0] ||
          !localPath(resolved.declarations[0].path)
        ) {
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
        if (exported) directReferences.add(resolved.id);
        replacement = include(resolved, false);
      }
      parent = moduleImport ?? parent;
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
      await rewriteReferences(refs, edits, exported);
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
      const missing =
        !exported &&
        directReferences.has(symbol.id) &&
        !tags.includes('ignore');
      if (missing) {
        warnings.add(`Missing export for ${name}`);
      }
      const text = render();
      const prefix = direct.get(symbol.id)?.inline ? 'export ' : '';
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
