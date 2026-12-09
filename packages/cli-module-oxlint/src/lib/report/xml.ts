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

import { XMLBuilder, XMLParser, XMLValidator } from 'fast-xml-parser';
import type { AuditDiagnostic } from './types';
import { isRecord, reportPath, samePath, reportSpan } from './reportUtils';

const XML_PARSE_OPTIONS = {
  ignoreAttributes: false,
  attributeNamePrefix: '@_',
  parseAttributeValue: false,
  parseTagValue: false,
  htmlEntities: false,
  processEntities: true,
};
const XML_BUILD_OPTIONS = {
  ignoreAttributes: false,
  attributeNamePrefix: '@_',
  processEntities: true,
};

function toArray(value: unknown): unknown[] {
  if (value === undefined) {
    return [];
  }
  return Array.isArray(value) ? value : [value];
}

function requireRecord(
  value: unknown,
  description: string,
): Record<string, unknown> {
  if (!isRecord(value)) {
    throw new Error(`Invalid Oxlint XML report: expected ${description}`);
  }
  return value;
}

function parseXmlReport(output: string): Record<string, unknown> {
  if (/<!DOCTYPE\b|<!ENTITY\b/i.test(output)) {
    throw new Error(
      'Oxlint XML reports must not contain DTD or entity declarations',
    );
  }
  const validation = XMLValidator.validate(output);
  if (validation !== true) {
    throw new Error(`Invalid XML document: ${JSON.stringify(validation)}`);
  }
  const parsed: unknown = new XMLParser({
    ...XML_PARSE_OPTIONS,
    ignoreDeclaration: true,
    ignorePiTags: true,
  }).parse(output);
  return requireRecord(parsed, 'an XML document object');
}

function buildXmlReport(
  document: Record<string, unknown>,
  declaration: string,
  format: string,
): string {
  const output = `${declaration}${new XMLBuilder({
    ...XML_BUILD_OPTIONS,
    format: format === 'junit',
    indentBy: '    ',
  }).build(document)}`;
  if (XMLValidator.validate(output) !== true) {
    throw new Error('Could not build a valid merged XML report');
  }
  return output;
}

function checkstyleDiagnostic(
  diagnostic: AuditDiagnostic,
): Record<string, unknown> {
  const span = reportSpan(diagnostic);
  return {
    '@_line': String(span?.start.line ?? diagnostic.line ?? 1),
    '@_column': String(
      span?.start.byteColumn ??
        (diagnostic.column === undefined ? 1 : diagnostic.column + 1),
    ),
    '@_severity': 'error',
    '@_message': diagnostic.message,
    '@_source': diagnostic.code,
  };
}

function hasCheckstyleDiagnostic(
  existing: unknown,
  diagnostic: AuditDiagnostic,
): boolean {
  if (
    !isRecord(existing) ||
    existing['@_source'] !== diagnostic.code ||
    existing['@_message'] !== diagnostic.message
  ) {
    return false;
  }
  const span = reportSpan(diagnostic);
  return (
    span !== undefined &&
    Number(existing['@_line']) === span.start.line &&
    Number(existing['@_column']) === span.start.byteColumn
  );
}

function assembleCheckstyle(
  output: string,
  diagnostics: AuditDiagnostic[],
  cwd: string,
): string {
  const document = parseXmlReport(output);
  const root = requireRecord(document.checkstyle, '<checkstyle> root');
  if (diagnostics.length === 0) {
    return output;
  }
  const files = toArray(root.file).map(file => ({
    ...requireRecord(file, '<file> element'),
  }));
  for (const diagnostic of diagnostics) {
    const name = diagnostic.filePath
      ? reportPath(diagnostic.filePath, cwd)
      : 'Oxlint audit';
    let file = files.find(
      candidate =>
        typeof candidate['@_name'] === 'string' &&
        samePath(candidate['@_name'], name, cwd),
    );
    if (!file) {
      file = { '@_name': name };
      files.push(file);
    }
    const errors = toArray(file.error);
    const node = checkstyleDiagnostic(diagnostic);
    if (
      !errors.some(existing => hasCheckstyleDiagnostic(existing, diagnostic))
    ) {
      errors.push(node);
    }
    file.error = errors;
  }
  root.file = files;
  document.checkstyle = root;
  return buildXmlReport(
    document,
    '<?xml version="1.0" encoding="utf-8"?>',
    'checkstyle',
  );
}

function numericAttribute(value: unknown, name: string): number {
  const number = typeof value === 'number' ? value : Number(value);
  if (!Number.isSafeInteger(number) || number < 0) {
    throw new Error(`Invalid Oxlint JUnit count attribute ${name}`);
  }
  return number;
}

function assembleJunit(
  output: string,
  diagnostics: AuditDiagnostic[],
  cwd: string,
): string {
  const document = parseXmlReport(output);
  const root = requireRecord(document.testsuites, '<testsuites> root');
  if (diagnostics.length === 0) {
    return output;
  }
  const suites = toArray(root.testsuite).map(suite => ({
    ...requireRecord(suite, '<testsuite> element'),
  }));
  const tests = numericAttribute(root['@_tests'], 'tests');
  const failures = numericAttribute(root['@_failures'], 'failures');
  const grouped = new Map<string, AuditDiagnostic[]>();
  for (const diagnostic of diagnostics) {
    const suiteName = diagnostic.filePath
      ? reportPath(diagnostic.filePath, cwd)
      : 'Oxlint audit';
    let group = grouped.get(suiteName);
    if (!group) {
      group = [];
      grouped.set(suiteName, group);
    }
    group.push(diagnostic);
  }
  let addedTests = 0;
  let addedFailures = 0;
  for (const [name, group] of grouped) {
    const testCases: Record<string, unknown>[] = [];
    for (const diagnostic of group) {
      const span = reportSpan(diagnostic);
      const line = span?.start.line ?? diagnostic.line ?? 1;
      const column =
        span?.start.byteColumn ??
        (diagnostic.column === undefined ? 1 : diagnostic.column + 1);
      const testcaseName = `${diagnostic.code}:${line}:${column}`;
      const duplicate = suites.some(
        suite =>
          suite['@_name'] === name &&
          toArray(suite.testcase).some(
            testcase =>
              isRecord(testcase) && testcase['@_name'] === testcaseName,
          ),
      );
      if (duplicate) {
        continue;
      }
      testCases.push({
        '@_name': testcaseName,
        failure: {
          '@_message': diagnostic.message,
          '#text': `line ${line}, column ${column}: ${diagnostic.message}`,
        },
      });
      addedTests += 1;
      addedFailures += 1;
    }
    if (testCases.length > 0) {
      suites.push({
        '@_name': name,
        '@_tests': String(testCases.length),
        '@_disabled': '0',
        '@_errors': '0',
        '@_failures': String(testCases.length),
        testcase: testCases,
      });
    }
  }
  root['@_tests'] = String(tests + addedTests);
  root['@_failures'] = String(failures + addedFailures);
  root.testsuite = suites;
  document.testsuites = root;
  return buildXmlReport(
    document,
    '<?xml version="1.0" encoding="UTF-8"?>\n',
    'junit',
  );
}

export function assembleXml(
  reports: string[],
  format: string,
  diagnostics: AuditDiagnostic[],
  cwd: string,
  errors: string[],
): string {
  const output = reports[0] ?? '';
  if (!output) {
    errors.push(`Oxlint produced no ${format} report for config group 1`);
    return output;
  }
  try {
    return format === 'checkstyle'
      ? assembleCheckstyle(output, diagnostics, cwd)
      : assembleJunit(output, diagnostics, cwd);
  } catch (error) {
    errors.push(`Could not merge Oxlint ${format} report: ${String(error)}`);
    return output;
  }
}
