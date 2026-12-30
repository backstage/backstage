#!/usr/bin/env node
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

const fs = require('node:fs');
const { createHash } = require('node:crypto');
const { basename, join, resolve } = require('node:path');

/**
 * This script checks that the create-app templates follow this repository,
 * which Renovate can't do for them: Renovate doesn't update Yarn here, and it
 * doesn't read the `package.json.hbs` templates.
 *
 * - The templates bundle the Yarn release of this repository, and their
 *   `yarnPath` and `packageManager` point at it. Run it with `--fix` to copy
 *   the release into the templates after a Yarn bump.
 * - The dependencies that the root, app and backend packages of the templates
 *   share with the root package of this repository are on the same major
 *   version. A mismatch needs a decision and a create-app changeset, so it's
 *   not fixed automatically.
 *
 * This runs in CI for every pull request, because the tests of create-app
 * only run when create-app itself changes.
 */

const rootDir = resolve(__dirname, '..');
const templatePackages = [
  'package.json.hbs',
  'packages/app/package.json.hbs',
  'packages/backend/package.json.hbs',
];

const yarnPathPattern = /^yarnPath: (.+)$/m;

function readJson(path) {
  return JSON.parse(fs.readFileSync(path, 'utf8'));
}

// The templates have parts that are only for one of the package managers
function readTemplateJson(path, packageManager) {
  const pnpm = packageManager === 'pnpm';
  const text = fs
    .readFileSync(path, 'utf8')
    .replace(
      /\{\{#(if|unless) pnpm\}\}\n(.*?)(?:\{\{else\}\}\n(.*?))?\{\{\/\1\}\}\n/gs,
      (_, helper, first, second = '') =>
        (helper === 'if') === pnpm ? first : second,
    );
  return JSON.parse(text);
}

function hashFile(path) {
  return createHash('sha256').update(fs.readFileSync(path)).digest('hex');
}

// The major version that a plain range like ^1.2.3, ~1.2.3, 1.2.3 or ^1
// starts at, and undefined for anything else, such as workspace ranges
function majorOf(range) {
  return range?.match(/^[\^~]?(\d+)(?:\.|$)/)?.[1];
}

function checkYarn(templateDir, shouldFix, errors) {
  const templatePath = join(rootDir, templateDir);
  const yarnPath = fs
    .readFileSync(join(rootDir, '.yarnrc.yml'), 'utf8')
    .match(yarnPathPattern)?.[1];
  const { packageManager } = readJson(join(rootDir, 'package.json'));
  if (!yarnPath || !packageManager) {
    throw new Error('Could not find yarnPath and packageManager of the root');
  }

  const yarnrcPath = join(templatePath, '.yarnrc.yml.hbs');
  const yarnrc = fs.readFileSync(yarnrcPath, 'utf8');
  const releasesDir = join(templatePath, '.yarn/releases');
  const releases = fs.readdirSync(releasesDir);
  const packagePath = join(templatePath, 'package.json.hbs');
  const packageText = fs.readFileSync(packagePath, 'utf8');
  const templatePackageManager = readTemplateJson(
    packagePath,
    'yarn',
  ).packageManager;

  const releaseMatches =
    releases.length === 1 &&
    releases[0] === basename(yarnPath) &&
    hashFile(join(releasesDir, releases[0])) ===
      hashFile(join(rootDir, yarnPath));
  const yarnPathMatches = yarnrc.match(yarnPathPattern)?.[1] === yarnPath;
  const packageManagerMatches = templatePackageManager === packageManager;

  if (releaseMatches && yarnPathMatches && packageManagerMatches) {
    return;
  }

  if (!shouldFix) {
    errors.push(
      `${templateDir} doesn't bundle the Yarn release of this repository, ${yarnPath} with packageManager ${packageManager}`,
    );
    return;
  }

  for (const release of releases) {
    fs.rmSync(join(releasesDir, release));
  }
  fs.copyFileSync(
    join(rootDir, yarnPath),
    join(releasesDir, basename(yarnPath)),
  );
  fs.writeFileSync(
    yarnrcPath,
    yarnrc.replace(yarnPathPattern, `yarnPath: ${yarnPath}`),
  );
  fs.writeFileSync(
    packagePath,
    packageText.replace(
      `"packageManager": ${JSON.stringify(templatePackageManager)}`,
      `"packageManager": ${JSON.stringify(packageManager)}`,
    ),
  );
  // Check again, in case the template no longer has a line to replace
  const errorCount = errors.length;
  checkYarn(templateDir, false, errors);
  if (errors.length === errorCount) {
    console.log(`Updated the Yarn release of ${templateDir}`);
  }
}

function checkMajors(templateDir, errors) {
  const rootPackage = readJson(join(rootDir, 'package.json'));
  const rootRanges = {
    ...rootPackage.dependencies,
    ...rootPackage.devDependencies,
  };

  for (const templatePackage of templatePackages) {
    // Keyed by name and range, so that both package managers are checked
    const ranges = new Map(
      ['yarn', 'pnpm'].flatMap(packageManager => {
        const pkg = readTemplateJson(
          join(rootDir, templateDir, templatePackage),
          packageManager,
        );
        return Object.entries({
          ...pkg.dependencies,
          ...pkg.devDependencies,
        }).map(entry => [entry.join('@'), entry]);
      }),
    );
    for (const [name, range] of ranges.values()) {
      const rootMajor = majorOf(rootRanges[name]);
      if (name.startsWith('@backstage/') || !rootMajor) {
        continue;
      }
      if (majorOf(range) !== rootMajor) {
        errors.push(
          `${join(
            templateDir,
            templatePackage,
          )} has ${name} ${range}, but this repository uses ${
            rootRanges[name]
          }`,
        );
      }
    }
  }
}

function main(args) {
  const shouldFix = args.includes('--fix');
  const errors = [];

  const templateDir = 'packages/create-app/templates/default-app';
  checkYarn(templateDir, shouldFix, errors);
  checkMajors(templateDir, errors);

  if (errors.length > 0) {
    for (const error of errors) {
      console.error(error);
    }
    console.error();
    console.error(
      'Run `node scripts/verify-create-app-templates.js --fix` to copy the Yarn release into the templates, and update major version mismatches by hand. Either change needs a changeset for @backstage/create-app.',
    );
    process.exit(1);
  }
}

main(process.argv.slice(2));
