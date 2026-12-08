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

import {
  createEnginesFixer,
  derivePackageEngines,
  FixablePackage,
} from './fix';

function mockPackage(packageJson: Record<string, unknown>): FixablePackage {
  return {
    dir: '/root/packages/a',
    packageJson: packageJson as unknown as FixablePackage['packageJson'],
    changed: false,
  };
}

describe('derivePackageEngines', () => {
  it('opens up the last node range and keeps other engines', () => {
    expect(
      derivePackageEngines({ node: '^24.15.0 || ^26.13.0', npm: '>=10' }),
    ).toEqual({ node: '^24.15.0 || >=26.13.0', npm: '>=10' });
    expect(derivePackageEngines({ node: '^26.13.0' })).toEqual({
      node: '>=26.13.0',
    });
    expect(derivePackageEngines({ node: '>=22 <27' })).toEqual({
      node: '>=22 <27',
    });
  });
});

describe('createEnginesFixer', () => {
  it('adds, updates, and skips engines fields as needed', () => {
    const fix = createEnginesFixer({ node: '^24.15.0 || ^26.13.0' });
    const expected = { node: '^24.15.0 || >=26.13.0' };

    const missing = mockPackage({ name: 'a', version: '1.0.0', backstage: {} });
    fix(missing);
    expect(missing.changed).toBe(true);
    expect(Object.keys(missing.packageJson)).toEqual([
      'name',
      'version',
      'engines',
      'backstage',
    ]);
    expect(missing.packageJson).toMatchObject({ engines: expected });

    const outdated = mockPackage({ name: 'b', engines: { node: '>=18' } });
    fix(outdated);
    expect(outdated.changed).toBe(true);
    expect(outdated.packageJson).toMatchObject({ engines: expected });

    const upToDate = mockPackage({ name: 'c', engines: { ...expected } });
    fix(upToDate);
    expect(upToDate.changed).toBe(false);

    const privatePkg = mockPackage({ name: 'd', private: true });
    fix(privatePkg);
    expect(privatePkg.changed).toBe(false);
    expect(privatePkg.packageJson).not.toHaveProperty('engines');
  });

  it('does nothing without root engines', () => {
    const pkg = mockPackage({ name: 'a' });
    createEnginesFixer(undefined)(pkg);
    expect(pkg.changed).toBe(false);
  });
});
