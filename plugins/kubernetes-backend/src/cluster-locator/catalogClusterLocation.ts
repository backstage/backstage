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

/**
 * Locations that the catalog's built-in cluster ingestion assigns to the
 * clusters it creates: the GKE entity provider and the AWS EKS processor.
 * Their entities come from the cloud provider's API, not from files that
 * catalog contributors write, so they are always trusted.
 */
const BUILT_IN_TRUSTED_LOCATIONS = ['gcp-gke:*', 'aws-eks:*'];

const URL_LOCATION_PREFIX = 'url:';

/**
 * URL readers resolve `..` segments and percent-encoded forms of them before
 * fetching, so a raw `url:` target can name one repository and be read from
 * another. Only canonical URLs are compared against trusted patterns.
 */
function isCanonicalLocation(location: string): boolean {
  if (!location.startsWith(URL_LOCATION_PREFIX)) {
    return true;
  }
  const target = location.slice(URL_LOCATION_PREFIX.length);
  try {
    return new URL(target).href === target;
  } catch {
    return false;
  }
}

function locationMatchesPattern(location: string, pattern: string): boolean {
  if (pattern.endsWith('*')) {
    return location.startsWith(pattern.slice(0, -1));
  }
  return location === pattern;
}

/**
 * Whether a cluster entity's managed-by location is one whose clusters may
 * receive cluster credentials. The catalog sets that annotation itself, so
 * catalog contributors cannot choose it.
 */
export function isTrustedCatalogClusterLocation(
  location: string | undefined,
  trustedLocations: string[] = [],
): boolean {
  if (!location || !isCanonicalLocation(location)) {
    return false;
  }
  return [...BUILT_IN_TRUSTED_LOCATIONS, ...trustedLocations].some(pattern =>
    locationMatchesPattern(location, pattern),
  );
}
