/*
 * Copyright 2020 The Backstage Authors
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

import fs from 'fs-extra';
import { toError } from '@backstage/errors';
import type * as TsJsonSchemaGenerator from 'ts-json-schema-generator';
import type * as TypeScriptApi from 'typescript/sync';
import type * as TypeScriptAst from 'typescript/ast';
import { createHash } from 'node:crypto';
import {
  resolve as resolvePath,
  relative as relativePath,
  dirname,
  sep,
} from 'node:path';
import { ConfigSchemaPackageEntry } from './types';
import type { JsonObject } from '@backstage/types';
import { ConfigSchemaError } from './ConfigSchemaError';

type Item = {
  name?: string;
  parentPath?: string;
  packagePath?: string;
};

type CollectConfigSchemasOptions = {
  excludePackageDependencies?: boolean;
  onSchemaError?: (error: ConfigSchemaError) => void;
};

const req =
  typeof __non_webpack_require__ === 'undefined'
    ? require
    : __non_webpack_require__;

/**
 * Exported for test mocking. Jest 30's module resolver has issues with
 * nested node_modules, requiring tests to use an alternative resolution strategy.
 * @internal
 */
export const internal = {
  resolvePackagePath(name: string, options?: { paths: string[] }): string {
    return req.resolve(name, options);
  },
};

/**
 * This collects all known config schemas across all dependencies of the app.
 */
export async function collectConfigSchemas(
  packageNames: string[],
  packagePaths: string[],
  options?: CollectConfigSchemasOptions,
): Promise<ConfigSchemaPackageEntry[]> {
  const schemas = new Array<ConfigSchemaPackageEntry>();
  const tsSchemaPaths = new Array<{ packageName: string; path: string }>();
  const visitedPackageVersions = new Map<string, Set<string>>(); // pkgName: [versions...]

  const currentDir = await fs.realpath(process.cwd());

  async function processItem(item: Item) {
    let pkgPath = item.packagePath;

    if (pkgPath) {
      const pkgExists = await fs.pathExists(pkgPath);
      if (!pkgExists) {
        return;
      }
    } else if (item.name) {
      const { name, parentPath } = item;

      try {
        pkgPath = internal.resolvePackagePath(
          `${name}/package.json`,
          parentPath ? { paths: [parentPath] } : undefined,
        );
      } catch {
        // We can somewhat safely ignore packages that don't export package.json,
        // as they are likely not part of the Backstage ecosystem anyway.
      }
    }
    if (!pkgPath) {
      return;
    }

    const pkg = await fs.readJson(pkgPath);

    // Ensures that we only process the same version of each package once.
    let versions = visitedPackageVersions.get(pkg.name);
    if (versions?.has(pkg.version)) {
      return;
    }
    if (!versions) {
      versions = new Set();
      visitedPackageVersions.set(pkg.name, versions);
    }
    versions.add(pkg.version);

    const depNames = [
      ...Object.keys(pkg.dependencies ?? {}),
      ...Object.keys(pkg.devDependencies ?? {}),
      ...Object.keys(pkg.optionalDependencies ?? {}),
      ...Object.keys(pkg.peerDependencies ?? {}),
    ];

    // TODO(Rugvip): Trying this out to avoid having to traverse the full dependency graph,
    //               since that's pretty slow. We probably need a better way to determine when
    //               we've left the Backstage ecosystem, but this will do for now.
    const hasSchema = 'configSchema' in pkg;
    const hasBackstageDep = depNames.some(_ => _.startsWith('@backstage/'));
    if (!hasSchema && !hasBackstageDep) {
      return;
    }
    if (hasSchema) {
      if (typeof pkg.configSchema === 'string') {
        const isJson = pkg.configSchema.endsWith('.json');
        const isDts = pkg.configSchema.endsWith('.d.ts');
        if (!isJson && !isDts) {
          throw new Error(
            `Config schema files must be .json or .d.ts, got ${pkg.configSchema}`,
          );
        }
        if (isDts) {
          tsSchemaPaths.push({
            path: relativePath(
              currentDir,
              resolvePath(dirname(pkgPath), pkg.configSchema),
            ),
            packageName: pkg.name,
          });
        } else {
          const path = resolvePath(dirname(pkgPath), pkg.configSchema);
          const value = await fs.readJson(path);
          schemas.push({
            packageName: pkg.name,
            value,
            path: relativePath(currentDir, path),
          });
        }
      } else {
        schemas.push({
          packageName: pkg.name,
          value: pkg.configSchema,
          path: relativePath(currentDir, pkgPath),
        });
      }
    }

    if (!options?.excludePackageDependencies) {
      await Promise.all(
        depNames.map(depName =>
          processItem({ name: depName, parentPath: pkgPath }),
        ),
      );
    }
  }

  await Promise.all([
    ...packageNames.map(name => processItem({ name, parentPath: currentDir })),
    ...packagePaths.map(path => processItem({ name: path, packagePath: path })),
  ]);

  const tsSchemas = await compileTsSchemas(tsSchemaPaths, options);
  const allSchemas = schemas.concat(tsSchemas);

  const hasBackendDefaults = allSchemas.some(
    ({ packageName }) => packageName === '@backstage/backend-defaults',
  );

  if (hasBackendDefaults) {
    // We filter out backend-common schemas here to avoid issues with
    // schema merging over different versions of the same schema.
    // led to issues such as https://github.com/backstage/backstage/issues/28170
    return allSchemas.filter(
      ({ packageName }) => packageName !== '@backstage/backend-common',
    );
  }

  return allSchemas;
}

function namespaceSchemaDefinitions(
  schema: JsonObject,
  namespace: string,
): JsonObject {
  const definitions = schema.definitions;
  if (
    !definitions ||
    typeof definitions !== 'object' ||
    Array.isArray(definitions) ||
    Object.keys(definitions).length === 0
  ) {
    delete schema.definitions;
    return schema;
  }

  const renamedDefinitions = Object.fromEntries(
    Object.entries(definitions).map(([name, definition]) => [
      `${namespace}-${name}`,
      definition,
    ]),
  );
  const renamedRefs = new Map<string, string>();
  for (const name of Object.keys(definitions)) {
    const renamed = `${namespace}-${name}`;
    renamedRefs.set(`#/definitions/${name}`, `#/definitions/${renamed}`);
    renamedRefs.set(
      `#/definitions/${encodeURIComponent(name)}`,
      `#/definitions/${encodeURIComponent(renamed)}`,
    );
  }

  function rewriteRefs(value: unknown): void {
    if (Array.isArray(value)) {
      value.forEach(rewriteRefs);
      return;
    }
    if (!value || typeof value !== 'object') {
      return;
    }

    const object = value as Record<string, unknown>;
    if (typeof object.$ref === 'string') {
      object.$ref = renamedRefs.get(object.$ref) ?? object.$ref;
    }
    Object.values(object).forEach(rewriteRefs);
  }

  schema.definitions = renamedDefinitions;
  rewriteRefs(schema);
  return schema;
}

function parseNestedSchemaAnnotation(annotation: unknown) {
  if (typeof annotation !== 'string') {
    return undefined;
  }

  const match = annotation.match(/^\.([\w-]+)\s+([\s\S]+)$/);
  if (!match) {
    return undefined;
  }

  const [, key, text] = match;
  let value: unknown = text.trim();
  try {
    value = JSON.parse(value as string);
  } catch {
    // Plain strings such as visibility values are not JSON encoded.
  }
  return { key, value };
}

function handleSchemaError(
  options: CollectConfigSchemasOptions | undefined,
  error: ConfigSchemaError,
) {
  if (!options?.onSchemaError) {
    throw error;
  }
  options.onSchemaError(error);
}

// This handles the support of TypeScript .d.ts config schema declarations.
// We collect all TypeScript schema definitions and compile them in one shared
// program, which avoids repeatedly resolving and parsing imported types.
async function compileTsSchemas(
  entries: { path: string; packageName: string }[],
  options?: CollectConfigSchemasOptions,
) {
  if (entries.length === 0) {
    return [];
  }

  // Lazy loaded, because these bring up all of TypeScript and we don't want
  // that eagerly loaded when collecting JSON schemas.
  const tsApi: typeof TypeScriptApi = require('typescript/sync');
  const tsAst: typeof TypeScriptAst = require('typescript/ast');
  const {
    AnnotatedTypeFormatter,
    AnyType,
    createFormatter,
    createParser,
    DEFAULT_CONFIG,
    SchemaGenerator,
  }: typeof TsJsonSchemaGenerator = require('ts-json-schema-generator');

  const currentDir = process.cwd();
  const rootNames = entries.map(({ path }) => resolvePath(currentDir, path));
  const compilerOptions: TypeScriptApi.RawCompilerOptions = {
    incremental: false,
    jsx: tsApi.JsxEmit.Preserve,
    module: tsApi.ModuleKind.ESNext,
    moduleResolution: tsApi.ModuleResolutionKind.Bundler,
    noEmit: true,
    noResolve: false,
    skipDefaultLibCheck: true,
    skipLibCheck: false,
    strict: true,
    target: tsApi.ScriptTarget.ES2022,
    types: [],
  };

  // The TypeScript API runs the compiler in a separate process, which is
  // closed together with the program once the schemas have been generated.
  const api = new tsApi.API({ cwd: currentDir });
  try {
    const program = api.createProgram(rootNames, compilerOptions);
    const sharedDiagnostics = [
      ...program.getProgramDiagnostics(),
      ...program.getGlobalDiagnostics(),
    ];
    entries.forEach(({ packageName }, index) => {
      const sourceFile = program.getSourceFile(rootNames[index]);
      const diagnostics = [
        ...(index === 0 ? sharedDiagnostics : []),
        ...(sourceFile
          ? [
              ...program.getSyntacticDiagnostics(rootNames[index]),
              ...program.getSemanticDiagnostics(rootNames[index]),
            ]
          : []),
      ];
      if (diagnostics.length === 0) {
        return;
      }

      for (const diagnostic of diagnostics) {
        const cause = new Error(
          tsApi
            .formatDiagnostics([diagnostic], {
              getCanonicalFileName: fileName => fileName,
              getCurrentDirectory: () => currentDir,
              getNewLine: () => '\n',
            })
            .trimEnd(),
        );
        handleSchemaError(
          options,
          new ConfigSchemaError({ source: packageName, cause }),
        );
      }
    });

    return generateTsSchemas({
      entries,
      rootNames,
      program,
      tsAst,
      generator: {
        AnnotatedTypeFormatter,
        AnyType,
        createFormatter,
        createParser,
        DEFAULT_CONFIG,
        SchemaGenerator,
      },
      options,
    });
  } finally {
    api.close();
  }
}

function generateTsSchemas({
  entries,
  rootNames,
  program,
  tsAst,
  generator: {
    AnnotatedTypeFormatter,
    AnyType,
    createFormatter,
    createParser,
    DEFAULT_CONFIG,
    SchemaGenerator,
  },
  options,
}: {
  entries: { path: string; packageName: string }[];
  rootNames: string[];
  program: TypeScriptApi.Program;
  tsAst: typeof TypeScriptAst;
  generator: Pick<
    typeof TsJsonSchemaGenerator,
    | 'AnnotatedTypeFormatter'
    | 'AnyType'
    | 'createFormatter'
    | 'createParser'
    | 'DEFAULT_CONFIG'
    | 'SchemaGenerator'
  >;
  options?: CollectConfigSchemasOptions;
}) {
  const generatorConfig = {
    ...DEFAULT_CONFIG,
    additionalProperties: true,
    expose: 'none' as const,
    extraTags: ['visibility', 'deepVisibility', 'deprecated', 'items'],
    jsDoc: 'extended' as const,
    skipTypeCheck: true,
    topRef: false,
    tsProgram: program,
  };
  const typeChecker = program.getProject().checker;
  const parser = createParser(program, generatorConfig, mutableParser => {
    if (!options?.onSchemaError) {
      return;
    }

    // Preserve the rest of a schema by treating unresolved references as unconstrained values.
    mutableParser.addNodeParser({
      supportsNode(node) {
        if (!tsAst.isTypeReferenceNode(node)) {
          return false;
        }
        const symbol = typeChecker.getSymbolAtLocation(node.typeName);
        return !symbol?.declarations?.length;
      },
      createType() {
        return new AnyType();
      },
    });
  });
  class NestedAnnotationsFormatter extends AnnotatedTypeFormatter {
    override getDefinition(type: TsJsonSchemaGenerator.AnnotatedType) {
      const annotations = type.getAnnotations();
      const itemsAnnotation = annotations.items;
      const nestedItems = parseNestedSchemaAnnotation(itemsAnnotation);
      if (!nestedItems) {
        return super.getDefinition(type);
      }

      delete annotations.items;
      try {
        const definition = super.getDefinition(type);
        const items = definition.items;
        if (items && typeof items === 'object' && !Array.isArray(items)) {
          Object.assign(items, { [nestedItems.key]: nestedItems.value });
        }
        return definition;
      } finally {
        annotations.items = itemsAnnotation;
      }
    }
  }
  const formatter = createFormatter(
    generatorConfig,
    (chainFormatter, circularReferenceFormatter) => {
      chainFormatter.addTypeFormatter(
        new NestedAnnotationsFormatter(circularReferenceFormatter),
      );
    },
  );
  const generator = new SchemaGenerator(
    program,
    parser,
    formatter,
    generatorConfig,
  );

  const tsSchemas = entries.flatMap(({ path, packageName }, index) => {
    const sourceFile = program.getSourceFile(rootNames[index]);
    if (!sourceFile) {
      throw new ConfigSchemaError({
        source: packageName,
        cause: new Error('The schema source file could not be loaded'),
      });
    }
    const configNode = sourceFile.statements.find(
      statement =>
        (tsAst.isInterfaceDeclaration(statement) ||
          tsAst.isTypeAliasDeclaration(statement)) &&
        statement.name.text === 'Config',
    );
    if (!configNode) {
      throw new ConfigSchemaError({
        source: packageName,
        cause: new Error('The schema does not export a Config type'),
      });
    }

    const namespace = createHash('sha256')
      .update(packageName)
      .update('\0')
      .update(path.split(sep).join('/'))
      .digest('hex');
    try {
      const value = namespaceSchemaDefinitions(
        structuredClone(
          generator.createSchemaFromNodes([configNode]),
        ) as JsonObject,
        namespace,
      );

      return [{ path, value, packageName }];
    } catch (error) {
      const cause = toError(error);
      handleSchemaError(
        options,
        new ConfigSchemaError({ source: packageName, cause }),
      );
      return [];
    }
  });

  return tsSchemas;
}
