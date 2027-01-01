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

const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const { builtinModules } = require('node:module');
const path = require('node:path');
const ts = require('typescript');

/**
 * This script checks that packages declare everything that their files import,
 * including the `@types` packages that provide the types. Undeclared packages
 * can still be found through a hoisted `node_modules`, but not with strict
 * layouts, such as pnpm without hoisting or the pnpm linker of Yarn.
 *
 * It accepts any kind of dependency, so it doesn't catch a published file that
 * imports a development dependency. The `@backstage/no-undeclared-imports` lint
 * rule covers that for files in `src`.
 *
 * It can be run with a `--fix` flag to add missing `@types` packages, peer
 * dependencies, and packages that are only used in tests or types, to
 * `devDependencies`.
 */

// Executables in `bin` have no extension
const SOURCE_FILE = /\.[cm]?[jt]sx?$|^[^/]+\/[^/]+\/bin\/[^/.]+$/;
const TYPESCRIPT_FILE = /\.[cm]?tsx?$/;
const IGNORED_DIR =
  /\/__fixtures__\/|^([^/]+\/[^/]+|scripts)\/(fixtures|templates|sample-templates)\//;
const DEV_FILE =
  /\.(test|stories)\.|\/(__testUtils__|__mocks__)\/|\/setupTests\.|^[^/]+\/[^/]+\/(dev|e2e-tests)\//;
// The root package, and the files in the repository that belong to it
const ROOT = '.';
const ROOT_FILE =
  /^((scripts|\.changeset|\.github|\.lighthouseci|\.patches|\.storybook)\/.+|[^/]+)$/;
const JEST_MODULE_FN =
  /^jest\.(mock|doMock|unmock|dontMock|requireActual|requireMock|createMockFromModule|unstable_mockModule)$/;

function getPackageName(specifier) {
  return specifier
    .split('/')
    .slice(0, specifier.startsWith('@') ? 2 : 1)
    .join('/');
}

function isPackageImport(specifier) {
  return (
    /^(@[a-z0-9-~][a-z0-9-._~]*\/)?[a-z0-9-~][a-z0-9-._~]*(\/|$)/i.test(
      specifier,
    ) && !builtinModules.includes(specifier)
  );
}

/** Matches `import type { A }` and `import { type A }`, and exports alike */
function isTypeOnly(clause, bindings) {
  return Boolean(
    clause?.isTypeOnly ||
      (!clause?.name &&
        bindings?.elements?.length > 0 &&
        bindings.elements.every(element => element.isTypeOnly)),
  );
}

/** Finds the packages that a file imports, and whether it's only for types */
function findImports(filePath, content) {
  const source = ts.createSourceFile(
    filePath,
    content,
    ts.ScriptTarget.Latest,
    true,
  );
  const imports = [];
  const isDeclaration = /\.d\.[cm]?ts$/.test(filePath);

  const add = (node, isType) => {
    if (node && ts.isStringLiteralLike(node) && isPackageImport(node.text)) {
      imports.push({
        specifier: node.text,
        isType: isType || isDeclaration,
      });
    }
  };

  const getCallee = node => {
    if (node.kind === ts.SyntaxKind.ImportKeyword) {
      return 'import';
    }
    if (ts.isIdentifier(node)) {
      return node.text;
    }
    if (ts.isPropertyAccessExpression(node)) {
      return `${getCallee(node.expression)}.${node.name.text}`;
    }
    return '';
  };

  const visit = node => {
    if (ts.isImportDeclaration(node)) {
      add(
        node.moduleSpecifier,
        isTypeOnly(node.importClause, node.importClause?.namedBindings),
      );
    } else if (ts.isExportDeclaration(node)) {
      add(node.moduleSpecifier, isTypeOnly(node, node.exportClause));
    } else if (ts.isExternalModuleReference(node)) {
      add(node.expression, node.parent.isTypeOnly);
    } else if (ts.isJSDocImportTag(node)) {
      add(node.moduleSpecifier, true);
    } else if (ts.isImportTypeNode(node)) {
      add(node.argument.literal, true);
    } else if (ts.isModuleDeclaration(node) && ts.isExternalModule(source)) {
      // Augments the types of another package
      add(node.name, true);
    } else if (ts.isCallExpression(node)) {
      const callee = getCallee(node.expression);
      // Lookups with a `paths` option start from another package
      if (
        callee === 'import' ||
        JEST_MODULE_FN.test(callee) ||
        (/^require(\.resolve)?$/.test(callee) && node.arguments.length === 1)
      ) {
        add(node.arguments[0], false);
      }
    }
    // The types in the comments of JavaScript files
    if (!TYPESCRIPT_FILE.test(filePath)) {
      node.jsDoc?.forEach(visit);
    }
    ts.forEachChild(node, visit);
  };
  visit(source);

  // <reference types="..." />
  for (const { fileName } of source.typeReferenceDirectives) {
    if (isPackageImport(fileName)) {
      imports.push({ specifier: fileName, isType: true });
    }
  }

  return imports;
}

/** Checks if a package can import itself through its `exports` field */
function hasOwnExport(packageJson, specifier) {
  const subpath = `.${specifier.slice(packageJson.name.length)}`;
  const { exports } = packageJson;
  return Boolean(exports && (typeof exports === 'string' || exports[subpath]));
}

function main(args) {
  const shouldFix = args.includes('--fix');
  const rootDir = path.resolve(__dirname, '..');

  const files = execFileSync(
    'git',
    ['ls-files', '-z', '--cached', '--others', '--exclude-standard'],
    { cwd: rootDir, encoding: 'utf8', maxBuffer: 1024 ** 3 },
  )
    .split('\0')
    // Files can be deleted without being staged
    .filter(file => file && fs.existsSync(path.join(rootDir, file)));

  const packages = new Map();
  for (const file of files) {
    if (/^(packages|plugins)\/[^/]+\/package\.json$/.test(file)) {
      const packageJson = JSON.parse(
        fs.readFileSync(path.join(rootDir, file), 'utf8'),
      );
      packages.set(path.dirname(file), packageJson);
    }
  }
  const rootPackageJson = JSON.parse(
    fs.readFileSync(path.join(rootDir, 'package.json'), 'utf8'),
  );
  packages.set(ROOT, rootPackageJson);
  const inlinePackages = new Set(
    [...packages.values()]
      .filter(packageJson => packageJson.backstage?.inline)
      .map(packageJson => packageJson.name),
  );

  const { options } = ts.parseJsonConfigFileContent(
    ts.readConfigFile(path.join(rootDir, 'tsconfig.json'), ts.sys.readFile)
      .config,
    ts.sys,
    rootDir,
  );
  const resolutionCache = ts.createModuleResolutionCache(
    rootDir,
    name => name,
    options,
  );
  const getTypesPackage = (specifier, filePath) => {
    const { resolvedModule } = ts.resolveModuleName(
      specifier,
      filePath,
      options,
      ts.sys,
      resolutionCache,
    );
    // Not based on the path, as that is a store path with some linkers
    const name = resolvedModule?.packageId?.name;
    return name?.startsWith('@types/') ? name : undefined;
  };

  // Package directory -> message -> { dependency, isDev, files }
  const problems = new Map();
  const report = (dir, file, message, dependency, isDev) => {
    const packageProblems = problems.get(dir) ?? new Map();
    problems.set(dir, packageProblems);
    const problem = packageProblems.get(message) ?? {
      dependency,
      isDev: true,
      files: new Set(),
    };
    packageProblems.set(message, problem);
    problem.isDev &&= isDev;
    problem.files.add(path.posix.relative(dir, file));
  };

  for (const file of files) {
    const dir = ROOT_FILE.test(file) ? ROOT : file.split('/', 2).join('/');
    const packageJson = packages.get(dir);
    if (!packageJson || !SOURCE_FILE.test(file) || IGNORED_DIR.test(file)) {
      continue;
    }
    const filePath = path.join(rootDir, file);

    const installed = {
      ...packageJson.devDependencies,
      ...packageJson.optionalDependencies,
      ...packageJson.dependencies,
    };
    const peers = packageJson.peerDependencies ?? {};

    for (const { specifier, isType } of findImports(
      filePath,
      fs.readFileSync(filePath, 'utf8'),
    )) {
      const name = getPackageName(specifier);

      // Tools read these files, and they are the same in every package
      if (
        path.basename(file) === '.eslintrc.js' &&
        rootPackageJson.devDependencies[name]
      ) {
        continue;
      }

      if (name === packageJson.name) {
        if (!hasOwnExport(packageJson, specifier)) {
          report(
            dir,
            file,
            `imports itself as '${specifier}', which its 'exports' don't include. Use a relative import instead`,
          );
        }
        continue;
      }
      // These come from the root, as checked by verify-local-dependencies.js
      if (inlinePackages.has(name)) {
        continue;
      }

      const isDev = isType || DEV_FILE.test(file);
      const typesPackage =
        isType || TYPESCRIPT_FILE.test(file)
          ? getTypesPackage(specifier, filePath)
          : undefined;

      if (name in peers) {
        // Yarn doesn't link the peers of workspaces, and optional peers are
        // expected to be missing
        if (
          !(name in installed) &&
          !packageJson.peerDependenciesMeta?.[name]?.optional
        ) {
          report(
            dir,
            file,
            `imports its peer dependency '${name}', which should also be in 'devDependencies'`,
            name,
            true,
          );
        }
      } else if (!(name in installed) && !(isType && typesPackage)) {
        report(
          dir,
          file,
          `imports '${name}' without declaring it`,
          name,
          isDev,
        );
      }

      // Also when it's a peer, as Yarn doesn't link the peers of workspaces
      if (typesPackage && !(typesPackage in installed)) {
        report(
          dir,
          file,
          `uses the types of '${typesPackage}' without declaring it`,
          typesPackage,
          true,
        );
      }
    }
  }

  if (problems.size === 0) {
    return;
  }

  // The range that most packages use
  const getCommonRange = name => {
    const counts = new Map();
    for (const { devDependencies, dependencies } of packages.values()) {
      const range = dependencies?.[name] ?? devDependencies?.[name];
      if (range) {
        counts.set(range, (counts.get(range) ?? 0) + 1);
      }
    }
    return [...counts].sort((a, b) => b[1] - a[1])[0]?.[0];
  };

  let hasUnfixed = false;
  for (const [dir, packageProblems] of [...problems].sort()) {
    const packageJson = packages.get(dir);
    let hasFixes = false;

    for (const [message, { dependency, isDev, files: sources }] of [
      ...packageProblems,
    ].sort()) {
      const range =
        shouldFix && dependency && isDev && getCommonRange(dependency);
      if (range) {
        // Keeps the order of the existing entries, to not add unrelated changes
        const entries = Object.entries(packageJson.devDependencies ?? {});
        const index = entries.findIndex(([name]) => name > dependency);
        entries.splice(index === -1 ? entries.length : index, 0, [
          dependency,
          range,
        ]);
        packageJson.devDependencies = Object.fromEntries(entries);
        hasFixes = true;
      } else {
        hasUnfixed = true;
        const [first, ...rest] = sources;
        console.error(
          `${packageJson.name} ${message} (${first}${
            rest.length ? ` and ${rest.length} more` : ''
          })`,
        );
      }
    }

    if (hasFixes) {
      fs.writeFileSync(
        path.join(rootDir, dir, 'package.json'),
        `${JSON.stringify(packageJson, null, 2)}\n`,
      );
    }
  }

  if (hasUnfixed) {
    console.error();
    console.error(
      shouldFix
        ? 'The problems above have to be fixed by hand'
        : 'Some packages use dependencies that they do not declare. Run `node scripts/verify-undeclared-dependencies.js --fix` to fix, followed by `yarn install`',
    );
    process.exit(1);
  }
}

main(process.argv.slice(2));
