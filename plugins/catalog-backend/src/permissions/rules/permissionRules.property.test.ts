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

import { Entity } from '@backstage/catalog-model';
import { EntitiesSearchFilter } from '@backstage/plugin-catalog-node';
import {
  PermissionCriteria,
  PermissionRuleParams,
} from '@backstage/plugin-permission-common';
import * as fc from 'fast-check';
import { buildEntitySearch } from '../../database/operations/stitcher/buildEntitySearch';
import { DbSearchRow } from '../../database/tables';
import { hasAnnotation } from './hasAnnotation';
import { hasLabel } from './hasLabel';
import { hasMetadata } from './hasMetadata';
import { hasSpec } from './hasSpec';
import { isEntityKind } from './isEntityKind';
import { isEntityOwner } from './isEntityOwner';
import { matchesOwner, matchesOwnerQuery } from './ownerMatching';

function arbitraryCase(values: string[]): fc.Arbitrary<string> {
  return fc.constantFrom(...values).chain(value =>
    fc
      .array(fc.boolean(), {
        minLength: value.length,
        maxLength: value.length,
      })
      .map(flags =>
        Array.from(value, (char, index) =>
          flags[index] ? char.toUpperCase() : char.toLowerCase(),
        ).join(''),
      ),
  );
}

const arbitraryRelationTargetRef = () =>
  arbitraryCase([
    'user:default/spiderman',
    'group:default/platform',
    'user:default/other',
  ]);

const arbitraryEntity: fc.Arbitrary<Entity> = fc.record({
  apiVersion: fc.constant('backstage.io/v1alpha1'),
  kind: arbitraryCase(['Component', 'API', 'Group']),
  metadata: fc.record({
    name: fc.constant('example'),
    namespace: fc.option(arbitraryCase(['default', 'internal']), {
      nil: undefined,
    }),
    owner: fc.option(arbitraryCase(['Platform', 'Other']), { nil: undefined }),
    annotations: fc.option(
      fc
        .dictionary(
          fc.constantFrom('example.com/owner', 'team', 'tier'),
          arbitraryCase(['Platform', 'Gold', 'true']),
          { maxKeys: 3 },
        )
        .map(annotations => ({ ...annotations })),
      { nil: undefined },
    ),
    labels: fc.option(
      fc
        .dictionary(
          fc.constantFrom('team', 'tier', 'env'),
          arbitraryCase(['Platform', 'Gold']),
          { maxKeys: 3 },
        )
        .map(labels => ({ ...labels })),
      { nil: undefined },
    ),
    tags: fc.array(arbitraryCase(['Java', 'Go', 'Internal']), { maxLength: 3 }),
    org: fc.option(fc.record({ name: arbitraryCase(['Platform', 'Other']) }), {
      nil: undefined,
    }),
  }),
  spec: fc.option(
    fc.record({
      owner: fc.option(arbitraryCase(['Platform', 'Other']), {
        nil: undefined,
      }),
      Type: fc.option(arbitraryCase(['Service', 'Website']), {
        nil: undefined,
      }),
      audiences: fc.array(arbitraryCase(['Internal', 'External']), {
        maxLength: 2,
      }),
    }),
    { nil: undefined },
  ),
  relations: fc.option(
    fc
      .record({
        ownedByType: arbitraryCase(['ownedBy']),
        partOfType: arbitraryCase(['partOf']),
      })
      .chain(({ ownedByType, partOfType }) => {
        const ownerRelation = fc.record({
          type: fc.constant(ownedByType),
          targetRef: arbitraryRelationTargetRef(),
        });
        const partOfRelation = fc.record({
          type: fc.constant(partOfType),
          targetRef: arbitraryRelationTargetRef(),
        });
        return fc.oneof(
          fc.constant([]),
          fc.array(ownerRelation, { minLength: 1, maxLength: 4 }),
          fc.array(partOfRelation, { minLength: 1, maxLength: 4 }),
          fc
            .tuple(
              ownerRelation,
              partOfRelation,
              fc.array(fc.oneof(ownerRelation, partOfRelation), {
                maxLength: 2,
              }),
            )
            .map(([owner, partOf, rest]) => [owner, partOf, ...rest]),
        );
      }),
    { nil: undefined },
  ),
}) as fc.Arbitrary<Entity>;

function matchesFilter(
  rows: DbSearchRow[],
  filter: EntitiesSearchFilter,
): boolean {
  const key = filter.key.toLowerCase();
  const values = filter.values?.map(value => value.toLowerCase());

  return rows.some(
    row =>
      row.key === key &&
      (values === undefined ||
        (row.value !== null && values.includes(row.value))),
  );
}

function matchesCriteria(
  rows: DbSearchRow[],
  criteria: PermissionCriteria<EntitiesSearchFilter>,
): boolean {
  if ('allOf' in criteria) {
    return criteria.allOf.every(child => matchesCriteria(rows, child));
  }
  if ('anyOf' in criteria) {
    return criteria.anyOf.some(child => matchesCriteria(rows, child));
  }
  if ('not' in criteria) {
    return !matchesCriteria(rows, criteria.not);
  }
  return matchesFilter(rows, criteria);
}

function matchesQuery(
  entity: Entity,
  criteria: PermissionCriteria<EntitiesSearchFilter>,
): boolean {
  return matchesCriteria(buildEntitySearch('test', entity), criteria);
}

type QueryEquivalentRule<TParams> = {
  apply: (entity: Entity, params: TParams) => boolean;
  toQuery: (params: TParams) => PermissionCriteria<EntitiesSearchFilter>;
};

async function expectQueryEquivalence<TParams extends PermissionRuleParams>(
  rule: QueryEquivalentRule<TParams>,
  params: fc.Arbitrary<TParams>,
) {
  await fc.assert(
    fc.property(arbitraryEntity, params, (entity, ruleParams) => {
      expect(rule.apply(entity, ruleParams)).toBe(
        matchesQuery(entity, rule.toQuery(ruleParams)),
      );
    }),
    { numRuns: 500, seed: 0x5eed1234 },
  );
}

describe('catalog permission rule query equivalence', () => {
  it('matchesOwner agrees with its query formulation', async () => {
    expect.hasAssertions();
    await fc.assert(
      fc.property(
        fc.array(
          fc.record({
            type: arbitraryCase(['ownedBy', 'partOf']),
            targetRef: arbitraryCase([
              'user:default/spiderman',
              'group:default/platform',
            ]),
          }),
          { maxLength: 4 },
        ),
        fc.array(
          arbitraryCase(['user:default/spiderman', 'group:default/platform']),
          { maxLength: 3 },
        ),
        arbitraryCase(['ownedBy']),
        (relations, claims, ownedByType) => {
          expect(matchesOwner(relations, claims, ownedByType)).toBe(
            matchesOwnerQuery(relations, claims, ownedByType),
          );
        },
      ),
      { numRuns: 500, seed: 0x5eed1234 },
    );
  });

  it('hasAnnotation', async () => {
    expect.hasAssertions();
    await expectQueryEquivalence(
      hasAnnotation,
      fc.record({
        annotation: arbitraryCase(['example.com/owner', 'team', 'tier']),
        value: fc.option(arbitraryCase(['Platform', 'Gold', 'true']), {
          nil: undefined,
        }),
      }),
    );
  });

  it('hasLabel', async () => {
    expect.hasAssertions();
    await expectQueryEquivalence(
      hasLabel,
      fc.record({
        label: arbitraryCase(['team', 'tier', 'env']),
        value: fc.option(arbitraryCase(['Platform', 'Gold']), {
          nil: undefined,
        }),
      }),
    );
  });

  it('hasMetadata', async () => {
    expect.hasAssertions();
    await expectQueryEquivalence(
      hasMetadata,
      fc.record({
        key: arbitraryCase(['owner', 'org.name', 'tags']),
        value: fc.option(arbitraryCase(['Platform', 'Java', 'Go']), {
          nil: undefined,
        }),
      }),
    );
  });

  it('hasSpec', async () => {
    expect.hasAssertions();
    await expectQueryEquivalence(
      hasSpec,
      fc.record({
        key: arbitraryCase(['owner', 'Type', 'audiences']),
        value: fc.option(arbitraryCase(['Platform', 'Service', 'Internal']), {
          nil: undefined,
        }),
      }),
    );
  });

  it('isEntityKind', async () => {
    expect.hasAssertions();
    await expectQueryEquivalence(
      isEntityKind,
      fc.record({
        kinds: fc.array(arbitraryCase(['Component', 'API', 'Group']), {
          maxLength: 3,
        }),
      }),
    );
  });

  it('isEntityOwner', async () => {
    expect.hasAssertions();
    await expectQueryEquivalence(
      isEntityOwner,
      fc.record({
        claims: fc.array(
          arbitraryCase([
            'user:default/spiderman',
            'group:default/platform',
            'user:default/other',
          ]),
          { maxLength: 3 },
        ),
      }),
    );
  });
});
