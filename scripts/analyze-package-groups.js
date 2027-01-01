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

const { getPackages } = require('@manypkg/get-packages');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const yaml = require('yaml');
const { z } = require('zod');

const configSchema = z.strictObject({
  groups: z.record(
    z.string().min(1),
    z.strictObject({
      packages: z.array(z.string()).min(1),
      localDependencies: z.array(z.string()).default([]),
    }),
  ),
});

async function loadPackages(root) {
  const { packages } = await getPackages(root);
  // These private sites currently have their own installs.
  for (const site of ['docs-ui', 'microsite']) {
    const dir = path.join(root, site);
    packages.push({
      dir,
      packageJson: JSON.parse(
        fs.readFileSync(path.join(dir, 'package.json'), 'utf8'),
      ),
    });
  }
  return new Map(
    packages.map(({ dir, packageJson }) => [
      path.relative(root, dir).split(path.sep).join('/'),
      packageJson,
    ]),
  );
}

// Backstage inlines private helpers at build time. Their imports don't need
// package.json entries, so a manifest-only report misses these dependencies.
function inlineImports(dir, names) {
  const imports = new Set();
  for (const file of fs.globSync('src/**/*.{js,jsx,ts,tsx}', { cwd: dir })) {
    const text = fs.readFileSync(path.join(dir, file), 'utf8');
    if (!names.some(name => text.includes(name))) {
      continue;
    }
    for (const { fileName } of ts.preProcessFile(text, true, true)
      .importedFiles) {
      const match = names.find(
        name => fileName === name || fileName.startsWith(`${name}/`),
      );
      if (match) imports.add(match);
    }
  }
  return imports;
}

function getMembership(config, packages) {
  const { groups } = configSchema.parse(config);
  const membership = new Map();
  for (const [group, { packages: dirs, localDependencies }] of Object.entries(
    groups,
  )) {
    for (const target of localDependencies) {
      if (target !== '*' && !Object.hasOwn(groups, target)) {
        throw new Error(`Unknown local dependency ${target} in ${group}`);
      }
    }
    for (const dir of dirs) {
      if (!packages.has(dir)) {
        throw new Error(`Unknown package directory: ${dir}`);
      }
      if (membership.has(dir)) {
        throw new Error(
          `${dir} listed twice (${membership.get(dir)}, ${group})`,
        );
      }
      membership.set(dir, group);
    }
  }

  const unassigned = [...packages.keys()].filter(dir => !membership.has(dir));
  return { groups, membership, unassigned };
}

function analyze(root, config, packages) {
  const { groups, membership, unassigned } = getMembership(config, packages);
  const byName = new Map();
  const inline = [];
  const warnings = unassigned.map(dir => `Unassigned package: ${dir}`);
  for (const [dir, pkg] of packages) {
    byName.set(pkg.name, { group: membership.get(dir), pkg });
    if (pkg.backstage?.inline) inline.push(pkg.name);
  }

  const edges = [];
  for (const [dir, from] of membership) {
    const pkg = packages.get(dir);
    const add = (name, kind, range) => {
      const target = byName.get(name);
      const to = target?.group;
      if (!to || to === from) {
        return;
      }
      const allowed = groups[from].localDependencies;
      const local =
        pkg.private && (allowed.includes('*') || allowed.includes(to));
      const detail = `${pkg.name} → ${name} (${kind}${
        range ? ` ${range}` : ''
      })`;
      let action;
      const isPrivate = target.pkg.private || kind === 'inline';
      if (isPrivate || range?.startsWith('workspace:')) {
        if (local) {
          action = 'local link allowed';
        } else if (isPrivate) {
          action = 'private dependency';
          warnings.push(`${from} → ${to}: ${detail}`);
        } else {
          action = 'replace link';
        }
      }
      edges.push({ from, to, detail, kind, action });
    };
    for (const kind of [
      'dependencies',
      'devDependencies',
      'peerDependencies',
      'optionalDependencies',
    ]) {
      for (const [name, range] of Object.entries(pkg[kind] ?? {})) {
        add(name, kind, range);
      }
    }
    for (const name of inlineImports(path.join(root, dir), inline)) {
      add(name, 'inline');
    }
  }

  const summary = Object.entries(groups).map(([group, { packages: dirs }]) => {
    const privateCount = dirs.filter(dir => packages.get(dir).private).length;
    return {
      group,
      public: dirs.length - privateCount,
      private: privateCount,
      dependencies: new Set(edges.filter(e => e.from === group).map(e => e.to))
        .size,
      toReplace: edges.filter(
        e => e.from === group && e.action === 'replace link',
      ).length,
      dependents: new Set(edges.filter(e => e.to === group).map(e => e.from))
        .size,
    };
  });
  return { summary, edges, warnings };
}

// Report mutually reachable groups together instead of enumerating every
// possible path through a cycle.
function cycles(edges) {
  function reachable(start) {
    const seen = new Set([start]);
    for (const group of seen) {
      for (const { from, to } of edges) {
        if (from === group) seen.add(to);
      }
    }
    return seen;
  }
  const remaining = new Set(edges.map(e => e.from));
  const result = [];
  for (const start of remaining) {
    const members = [...reachable(start)].filter(group =>
      reachable(group).has(start),
    );
    for (const group of members) remaining.delete(group);
    if (members.length > 1) result.push(members.sort());
  }
  return result;
}

async function main() {
  const root = path.resolve(__dirname, '..');
  const config = yaml.parse(
    fs.readFileSync(path.join(root, 'backstage-workspaces.yaml'), 'utf8'),
  );
  const [group, ...rest] = process.argv.slice(2);
  if (rest.length || (group && !Object.hasOwn(config.groups, group))) {
    throw new Error('Usage: node scripts/analyze-package-groups.js [group]');
  }
  const { summary, edges, warnings } = analyze(
    root,
    config,
    await loadPackages(root),
  );
  if (group) {
    for (const target of summary) {
      const matches = edges.filter(
        e => e.from === group && e.to === target.group,
      );
      if (!matches.length) continue;
      console.log(`\n${group} → ${target.group}`);
      for (const edge of matches) {
        const action = edge.action ? ` [${edge.action}]` : '';
        console.log(`  ${edge.detail}${action}`);
      }
    }
    return;
  }
  console.table(summary);
  console.log(
    'toReplace counts cross-group workspace: declarations to switch to published versions.',
  );
  console.log('Mutually dependent groups (including private packages)');
  for (const [label, selected] of [
    [
      'Dependencies, optional and inline',
      edges.filter(
        e =>
          e.kind === 'dependencies' ||
          e.kind === 'optionalDependencies' ||
          e.kind === 'inline',
      ),
    ],
    ['All dependency types', edges],
  ]) {
    console.log(
      `  ${label}: ${
        cycles(selected)
          .map(c => c.join(', '))
          .join(' / ') || 'none'
      }`,
    );
  }
  console.log(
    '\nWarnings (unassigned packages and cross-group private or inlined dependencies)',
  );
  for (const warning of warnings) console.log(`  ${warning}`);
  console.log('\nPass a group name to list its outgoing package dependencies.');
}

if (require.main === module) {
  main().catch(error => {
    console.error(error.message);
    process.exitCode = 1;
  });
}

module.exports = { analyze, cycles, getMembership, loadPackages };
