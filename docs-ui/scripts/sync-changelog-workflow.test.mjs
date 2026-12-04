import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import {
  mkdtempSync,
  mkdirSync,
  writeFileSync,
  readFileSync,
  rmSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

const workflow = readFileSync(
  new URL('../../.github/workflows/sync_bui-changelog.yml', import.meta.url),
  'utf8',
);

const match = workflow.match(
  /- name: Commit and push generated changelog files\n[\s\S]*?run: \|\n([\s\S]*?)(?=\n      - name:|$)/,
);

assert.ok(match, 'Publish step must exist in workflow');

const publishScript = match[1]
  .split('\n')
  .map(line => line.replace(/^ {10}/, ''))
  .join('\n');

function createRepository(t) {
  const root = mkdtempSync(join(tmpdir(), 'bui-changelog-'));
  const repo = join(root, 'repo');
  const remote = join(root, 'remote.git');
  const output = join(root, 'output.txt');

  mkdirSync(repo);

  t.after(() => rmSync(root, { recursive: true, force: true }));

  const git = (...args) =>
    execFileSync('git', args, {
      cwd: repo,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    }).trim();

  git('init', '-b', 'test');
  git('config', 'user.name', 'Test User');
  git('config', 'user.email', 'test@example.com');
  git('config', 'commit.gpgsign', 'false');

  const changelogs = join(repo, 'docs-ui/src/utils/changelogs');

  mkdirSync(changelogs, { recursive: true });

  writeFileSync(join(changelogs, 'v1.0.0.ts'), 'export {};');
  writeFileSync(join(repo, 'docs-ui/src/utils/changelog.ts'), 'export {};');
  writeFileSync(join(repo, 'README.md'), 'Test repository');

  git('add', '.');
  git('commit', '-m', 'Initial commit');

  git('init', '--bare', remote);
  git('remote', 'add', 'origin', remote);
  git('push', '-u', 'origin', 'test');

  const run = () => {
    writeFileSync(output, '');

    execFileSync('bash', ['-e', '-o', 'pipefail', '-c', publishScript], {
      cwd: repo,
      env: { ...process.env, GITHUB_OUTPUT: output },
      stdio: ['ignore', 'pipe', 'pipe'],
    });

    return readFileSync(output, 'utf8');
  };

  return { repo, git, run };
}

test('does not create an empty changelog commit', t => {
  const { git, run } = createRepository(t);
  const before = git('rev-parse', 'HEAD');

  const result = run();

  assert.match(result, /changed_files=0/);
  assert.match(result, /published=false/);
  assert.equal(git('rev-parse', 'HEAD'), before);
});

test('ignores unrelated repository changes', t => {
  const { repo, git, run } = createRepository(t);
  const before = git('rev-parse', 'HEAD');

  writeFileSync(join(repo, 'README.md'), 'Unrelated change');
  git('add', 'README.md');

  const result = run();

  assert.match(result, /changed_files=0/);
  assert.match(result, /published=false/);
  assert.equal(git('rev-parse', 'HEAD'), before);
});

test('publishes only generated changelog files', t => {
  const { repo, git, run } = createRepository(t);

  writeFileSync(
    join(repo, 'docs-ui/src/utils/changelogs/v1.1.0.ts'),
    'export const version = "1.1.0";',
  );

  writeFileSync(join(repo, 'README.md'), 'Unrelated change');
  git('add', 'README.md');

  const result = run();

  assert.match(result, /changed_files=1/);
  assert.match(result, /published=true/);

  assert.equal(
    git('show', '--format=', '--name-only', 'HEAD'),
    'docs-ui/src/utils/changelogs/v1.1.0.ts',
  );

  assert.equal(
    git('rev-parse', 'HEAD'),
    git('rev-parse', 'origin/test'),
  );

  assert.match(git('status', '--short'), /README.md/);
});
