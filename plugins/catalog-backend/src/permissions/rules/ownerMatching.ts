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

/* eslint-disable spaced-comment -- LemmaScript annotations require `//@`. */

export type OwnerRelation = {
  type: string;
  targetRef: string;
};

// The Lean proof treats case normalization as an opaque function. The
// isEntityOwner apply-to-query property test covers the concrete toLowerCase
// behavior against the catalog search index.
//@ extern
function normalizeOwnerValue(value: string): string {
  return value.toLowerCase();
}

//@ verify
export function matchesOwnerQuery(
  relations: OwnerRelation[],
  claims: string[],
  ownedByType: string,
): boolean {
  return relations.some(
    relation =>
      normalizeOwnerValue(relation.type) === normalizeOwnerValue(ownedByType) &&
      claims.some(
        claim =>
          normalizeOwnerValue(claim) ===
          normalizeOwnerValue(relation.targetRef),
      ),
  );
}

//@ verify
//@ ensures relations.length === 0 ==> \result === false
//@ ensures claims.length === 0 ==> \result === false
//@ ensures \result === matchesOwnerQuery(relations, claims, ownedByType)
export function matchesOwner(
  relations: OwnerRelation[],
  claims: string[],
  ownedByType: string,
): boolean {
  const normalizedClaims = claims.map(claim => normalizeOwnerValue(claim));
  const normalizedType = normalizeOwnerValue(ownedByType);
  return relations.some(
    relation =>
      normalizeOwnerValue(relation.type) === normalizedType &&
      normalizedClaims.includes(normalizeOwnerValue(relation.targetRef)),
  );
}
