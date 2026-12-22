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

import * as ts from 'typescript/ast';

export type Edit = { start: number; end: number; text: string };

function scan(stmt: ts.Node) {
  const refs: ts.Node[] = [];
  const edits: Edit[] = [];
  const start = stmt.getStart();
  const visit = (node: ts.Node) => {
    if (
      ts.isClassElement(node) &&
      !ts.isConstructorDeclaration(node) &&
      (((ts.isPropertyDeclaration(node) || ts.isMethodDeclaration(node)) &&
        ts.isPrivateIdentifier(node.name)) ||
        (ts.canHaveModifiers(node) &&
          node.modifiers?.some(m => m.kind === ts.SyntaxKind.PrivateKeyword)))
    ) {
      edits.push({ start: node.pos, end: node.end, text: '' });
      return;
    }
    // Limit comment removal to leading trivia so string literal types stay intact.
    if (
      node !== stmt &&
      node.pos >= start &&
      node.getStart() > node.pos &&
      !ts.isJSDoc(node)
    ) {
      const trivia = node.getSourceFile().text.slice(node.pos, node.getStart());
      if (trivia.includes('/**')) {
        edits.push({
          start: node.pos,
          end: node.getStart(),
          text: trivia.includes('@deprecated')
            ? '\n/** @deprecated */\n'
            : '\n',
        });
      }
    }
    if (ts.isExportSpecifier(node)) {
      refs.push(node.propertyName ?? node.name);
    }
    if (ts.isTypeReferenceNode(node)) {
      refs.push(node.typeName);
    }
    if (
      ts.isExpressionWithTypeArguments(node) ||
      ts.isComputedPropertyName(node)
    ) {
      refs.push(node.expression);
    }
    if (ts.isTypeQueryNode(node)) {
      refs.push(node.exprName);
    }
    if (ts.isImportTypeNode(node) && node.qualifier) {
      refs.push(node.qualifier);
    } else if (
      ts.isImportTypeNode(node) &&
      node.isTypeOf &&
      ts.isLiteralTypeNode(node.argument) &&
      ts.isStringLiteral(node.argument.literal) &&
      node.argument.literal.text.startsWith('.')
    ) {
      refs.push(node.argument.literal);
    }
    node.forEachChild(visit);
  };
  visit(stmt);
  return {
    refs: refs
      .map(reference => {
        let ref = reference;
        while (ts.isQualifiedName(ref) || ts.isPropertyAccessExpression(ref)) {
          ref = ts.isQualifiedName(ref) ? ref.left : ref.expression;
        }
        return ref;
      })
      .filter(
        (ref): ref is ts.Identifier | ts.StringLiteral =>
          ts.isIdentifier(ref) ||
          (ts.isStringLiteral(ref) && ts.isLiteralTypeNode(ref.parent)),
      ),
    edits,
  };
}

// Keep the declaration emitter's syntax, editing only the identifiers and
// trivia that need to change when declarations move into one report.
export function prepareSignature(
  node: ts.Declaration,
  stmt: ts.Node,
  name: string,
) {
  // A single statement may declare several independently exported names.
  const variable =
    ts.isVariableDeclaration(node) && ts.isVariableStatement(stmt);
  const signature = variable ? node : stmt;
  const { refs, edits } = scan(signature);
  const identifier = ts.getNameOfDeclaration(node);
  if (identifier && ts.isIdentifier(identifier) && identifier.text !== name) {
    edits.push({
      start: identifier.getStart(),
      end: identifier.end,
      text: name,
    });
  }
  return {
    refs,
    edits,
    render() {
      const start = signature.getStart();
      let text = signature.getText();
      let boundary = signature.end;
      for (const edit of edits.sort((a, b) => b.start - a.start)) {
        if (edit.end > boundary) {
          continue;
        }
        boundary = edit.start;
        text =
          text.slice(0, edit.start - start) +
          edit.text +
          text.slice(edit.end - start);
      }
      text = text.replace(/^(export |default |declare )+/, '');
      if (variable) {
        const kind = stmt.declarationList.getText().split(/\s/)[0];
        text = `${kind} ${text};`;
      }
      if (
        !identifier &&
        (ts.isClassDeclaration(node) || ts.isFunctionDeclaration(node))
      ) {
        text = text.replace(/^(abstract )?(class|function)\b/, `$& ${name}`);
      }
      return text;
    },
  };
}
