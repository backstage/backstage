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

import { FilterPredicate } from '@backstage/filter-predicates';
import { planEntityQuery } from './plan';
import { SearchDocumentCounts } from './rules/documentSelectivity';

/** Counts as if every condition matched `n` entities */
function countsOf(n: number) {
  const counts = new SearchDocumentCounts();
  jest.spyOn(counts, 'count').mockReturnValue(n);
  return counts;
}

const broad = countsOf(Number.MAX_SAFE_INTEGER);
const small = countsOf(3);

function plan(
  options: Partial<Parameters<typeof planEntityQuery>[0]> & {
    filter?: FilterPredicate;
  },
) {
  return planEntityQuery({
    filter: undefined,
    sortKey: undefined,
    fullTextFields: undefined,
    limit: 20,
    isPostgres: true,
    documents: undefined,
    ...options,
  });
}

const owners = Array.from({ length: 12 }, (_, i) => `group:default/g${i}`);

describe('planEntityQuery', () => {
  describe('with the search table', () => {
    it('lists final_entities for an unsorted request', () => {
      expect(plan({})).toEqual({
        engine: 'search',
        prefetchIds: false,
        list: {
          driver: 'entities',
          idColumn: 'final_entities.entity_id',
          filter: 'search',
          fullText: 'matchSubquery',
          smallPage: true,
          sortAfterMatching: false,
          idOrderAfterMatching: false,
          cursor: 'expanded',
        },
        count: {
          source: 'entities',
          filter: 'search',
          fullText: 'matchSubquery',
          sortKeyCondition: 'none',
        },
      });
    });

    it('walks the search rows of the sort field', () => {
      const p = plan({ sortKey: 'spec.type', filter: { kind: 'component' } });
      expect(p.list.driver).toBe('searchSortRows');
      expect(p.list.sortAfterMatching).toBe(false);
      expect(p.count.sortKeyCondition).toBe('valueRowExists');
      expect(plan({ sortKey: 'metadata.name' }).count.sortKeyCondition).toBe(
        'noNullRow',
      );
    });

    it('sorts after matching a long direct list', () => {
      const filter = { 'relations.ownedBy': { $in: owners } };
      expect(
        plan({ sortKey: 'metadata.name', filter }).list.sortAfterMatching,
      ).toBe(true);
      expect(
        plan({ sortKey: 'metadata.name', filter, isPostgres: false }).list
          .sortAfterMatching,
      ).toBe(false);
    });

    it('counts $any and $not filters as sets on PostgreSQL only', () => {
      const filter = { $not: { kind: 'api' } };
      expect(plan({ filter }).count.filter).toBe('set');
      expect(plan({ filter }).list.filter).toBe('search');
      expect(plan({ filter, isPostgres: false }).count.filter).toBe('search');
    });

    it('matches the full text on the sort row it walks', () => {
      const p = plan({
        sortKey: 'metadata.name',
        fullTextFields: ['metadata.name'],
      });
      expect(p.list.fullText).toBe('sortRow');
      expect(p.count.fullText).toBe('matchSubquery');
    });

    it('probes long indirect lists per row on small pages only', () => {
      expect(plan({ limit: 100 }).list.smallPage).toBe(true);
      expect(plan({ limit: 101 }).list.smallPage).toBe(false);
    });
  });

  describe('with the document engine', () => {
    it('drives a name sort from search_documents', () => {
      const p = plan({
        documents: broad,
        sortKey: 'metadata.name',
        filter: { kind: 'component' },
        fullTextFields: ['metadata.name'],
      });
      expect(p.engine).toBe('documents');
      expect(p.list).toMatchObject({
        driver: 'documentName',
        filter: 'documents',
        fullText: 'nameColumn',
        cursor: 'rowComparison',
      });
      expect(p.count).toEqual({
        source: 'documents',
        filter: 'documents',
        fullText: 'nameColumn',
        sortKeyCondition: 'documentName',
      });
    });

    it('counts final_entities for a list that does not need documents', () => {
      const p = plan({ documents: broad });
      expect(p.list.driver).toBe('entities');
      expect(p.count.source).toBe('entities');
    });

    it('fetches the IDs of a small result first', () => {
      const unsorted = plan({ documents: small, filter: { 'spec.x': 'y' } });
      expect(unsorted.prefetchIds).toBe(true);
      expect(unsorted.list.filter).toBe('rowCheck');
      expect(unsorted.count.filter).toBe('rowCheck');
      expect(unsorted.list.idOrderAfterMatching).toBe(true);

      const sorted = plan({
        documents: small,
        filter: { 'spec.x': 'y' },
        sortKey: 'metadata.title',
      });
      expect(sorted.list.sortAfterMatching).toBe(true);
      expect(sorted.list.idOrderAfterMatching).toBe(false);
    });

    it('does without the first phase when it found too many', () => {
      const p = plan({
        documents: small,
        filter: { 'spec.x': 'y' },
        prefetchAllowed: false,
      });
      expect(p.prefetchIds).toBe(false);
      expect(p.list.filter).toBe('documents');
      expect(p.count.filter).toBe('documents');
    });

    it('leaves filters on the fixed columns alone to the planner', () => {
      expect(
        plan({ documents: small, filter: { kind: 'component' } }).prefetchIds,
      ).toBe(false);
    });

    it('counts $any and $not filters as sets on search_documents', () => {
      const p = plan({
        documents: broad,
        filter: { $any: [{ kind: 'api' }, { 'spec.x': 'y' }] },
      });
      expect(p.list.filter).toBe('documents');
      expect(p.count).toMatchObject({ source: 'documents', filter: 'set' });
    });

    it('matches wide disjunctions before walking the name index on a cold cache', () => {
      const documents = new SearchDocumentCounts();
      const branches = Array.from({ length: 17 }, (_, i) => ({
        'spec.owner': `team-${i}`,
      }));
      const options = { documents, sortKey: 'metadata.name' };
      expect(
        plan({ ...options, filter: { $any: branches.slice(0, 16) } }).list
          .filter,
      ).toBe('documents');
      const filter = {
        $any: [{ $any: branches.slice(0, 9) }, { $any: branches.slice(9) }],
      };
      expect(plan({ ...options, filter }).list).toMatchObject({
        filter: 'set',
        sortAfterMatching: true,
      });
    });

    it('uses sets for broad name pages that must sort all matches', () => {
      const many = Array.from({ length: 51 }, (_, i) => `group:default/g${i}`);
      const permission = { $not: { kind: 'template' } };
      const options = {
        documents: broad,
        sortKey: 'metadata.name',
        filter: { $all: [{ 'relations.ownedBy': { $in: many } }, permission] },
      };
      expect(plan(options).list.filter).toBe('set');
      expect(plan({ ...options, documents: small }).list.filter).toBe(
        'rowCheck',
      );
      expect(plan({ ...options, sortKey: 'spec.type' }).list.filter).toBe(
        'documents',
      );
      expect(
        plan({ ...options, filter: { 'relations.ownedBy': { $in: many } } })
          .list.filter,
      ).toBe('documents');
      expect(
        plan({
          ...options,
          filter: {
            $all: [{ 'relations.ownedBy': { $in: many.slice(1) } }, permission],
          },
        }).list.filter,
      ).toBe('documents');
    });

    it('sorts after matching a long list that it matches as a set', () => {
      // more than the 50 values of the default `longList` threshold
      const many = Array.from({ length: 60 }, (_, i) => `group:default/g${i}`);
      const filter = { 'relations.ownedBy': { $in: many } };
      const nested = {
        relations: {
          $contains: { type: 'ownedBy', targetRef: { $in: many } },
        },
      };
      expect(
        plan({
          documents: broad,
          sortKey: 'metadata.name',
          filter: { $all: [nested] },
        }).list.sortAfterMatching,
      ).toBe(true);
      expect(
        plan({ documents: broad, sortKey: 'metadata.name', filter }).list
          .sortAfterMatching,
      ).toBe(true);
      expect(
        plan({
          documents: broad,
          sortKey: 'metadata.name',
          filter: { 'relations.ownedBy': { $in: owners } },
        }).list.sortAfterMatching,
      ).toBe(false);
    });
  });
});
