/*
 * Copyright 2027 The Backstage Authors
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

import { KubernetesAction } from '@backstage/plugin-kubernetes-node';

/**
 * Parsed attributes from a Kubernetes API request path and method.
 */
export interface ParsedKubernetesRequest {
  /** The Kubernetes API verb (get, list, create, update, patch, delete, watch, deletecollection, proxy) */
  verb: string;
  /** The high-level action category */
  action: KubernetesAction;
  /** The plural resource type (e.g., pods, secrets, deployments) */
  resourceType: string | undefined;
  /** The namespace, if the request is namespace-scoped */
  namespace: string | undefined;
}

/** HTTP methods that map to a trustworthy Kubernetes API verb */
const SUPPORTED_METHODS = new Set([
  'GET',
  'HEAD',
  'POST',
  'PUT',
  'PATCH',
  'DELETE',
]);

/** Subresources that can open interactive or tunneled connections */
const EXEC_SUBRESOURCES = new Set(['exec', 'attach', 'proxy', 'portforward']);

/** Subresources that represent read operations regardless of HTTP method */
const READ_SUBRESOURCES = new Set(['log']);

/** Subresources of the Namespace resource itself (not namespaced child resources) */
const NAMESPACE_SUBRESOURCES = new Set(['status', 'finalize']);

/**
 * Parses a Kubernetes API path and HTTP method into structured request attributes.
 *
 * Handles both core API paths (`/api/v1/...`) and API group paths (`/apis/group/version/...`).
 * Returns undefined for non-resource or ambiguous paths (healthz, openapi, version, etc.).
 *
 * @param path - The proxy-relative path (e.g., `/api/v1/namespaces/default/pods/mypod`)
 * @param method - The HTTP method (GET, POST, PUT, PATCH, DELETE)
 * @param queryString - Optional query string for watch detection on collection GETs
 * @returns Parsed request attributes, or undefined for non-resource or ambiguous paths
 */
export function parseKubernetesPath(
  path: string,
  method: string,
  queryString?: string,
): ParsedKubernetesRequest | undefined {
  const upperMethod = method.toUpperCase();

  // Fail closed before interpreting special path prefixes so unsupported
  // methods cannot bypass verb resolution (e.g. TRACE /api/v1/proxy/...).
  if (!SUPPORTED_METHODS.has(upperMethod)) {
    return undefined;
  }

  // Decode each segment before matching it, while rejecting paths whose
  // interpretation could differ between this parser and the API server.
  const cleanPath = path.split(/[?#]/, 1)[0];
  const pathWithoutLeadingSlash = cleanPath.startsWith('/')
    ? cleanPath.slice(1)
    : cleanPath;
  const encodedSegments = pathWithoutLeadingSlash.split('/');
  if (encodedSegments.some(segment => segment.length === 0)) {
    return undefined;
  }

  let segments: string[];
  try {
    segments = encodedSegments.map(segment => decodeURIComponent(segment));
  } catch {
    return undefined;
  }

  if (
    segments.some(
      segment =>
        segment.length === 0 ||
        segment === '.' ||
        segment === '..' ||
        segment.includes('/') ||
        segment.includes('\\') ||
        segment.includes('%'),
    )
  ) {
    return undefined;
  }

  if (segments.length === 0) {
    return undefined;
  }

  let resourceSegments: string[];

  if (segments[0] === 'api') {
    // Core API: /api/v1/...
    // Skip 'api' and version
    resourceSegments = segments.slice(2);
  } else if (segments[0] === 'apis') {
    // API group: /apis/{group}/{version}/...
    if (segments.length < 3) {
      return undefined;
    }
    // Skip 'apis', group, and version
    resourceSegments = segments.slice(3);
  } else {
    // Non-resource paths: healthz, openapi, version, etc.
    return undefined;
  }

  // Kubernetes special path-prefix verbs (watch, proxy) come before the
  // resource segments and are recognized independently of the HTTP method.
  let specialVerb: string | undefined;
  if (resourceSegments[0] === 'watch' || resourceSegments[0] === 'proxy') {
    specialVerb = resourceSegments[0];
    resourceSegments = resourceSegments.slice(1);
  }

  if (resourceSegments.length === 0) {
    // Root API path (e.g., /api/v1) — not a resource request
    return undefined;
  }

  const parsed = parseResourceSegments(resourceSegments);
  if (!parsed) {
    return undefined;
  }

  const { resourceType, namespace, subresource, hasResourceName } = parsed;

  const verb =
    specialVerb ?? resolveVerb(upperMethod, hasResourceName, queryString);
  // Fail closed when the HTTP method has no trustworthy Kubernetes verb.
  if (!verb) {
    return undefined;
  }

  // Proxy-prefix routes have no Kubernetes subresource; trailing path
  // components are part of the proxied target, not /log|/exec|/status.
  const action = resolveAction(
    verb,
    specialVerb === 'proxy' ? undefined : subresource,
  );

  return {
    verb,
    action,
    resourceType,
    namespace,
  };
}

interface ParsedResourceSegments {
  resourceType: string | undefined;
  namespace: string | undefined;
  /** Internal only — used to derive action, not returned on ParsedKubernetesRequest */
  subresource: string | undefined;
  hasResourceName: boolean;
}

/**
 * Parses the resource portion of the path (after api/v1 or apis/group/version).
 *
 * Patterns:
 *   - `{resource}` → list
 *   - `{resource}/{name}` → single resource
 *   - `{resource}/{name}/{subresource}` → subresource
 *   - `namespaces/{ns}/{resource}` → namespaced list
 *   - `namespaces/{ns}/{resource}/{name}` → namespaced resource
 *   - `namespaces/{ns}/{resource}/{name}/{subresource}` → namespaced subresource
 *   - `namespaces/{name}/status|finalize` → Namespace subresource (cluster-scoped)
 */
function parseResourceSegments(
  segments: string[],
): ParsedResourceSegments | undefined {
  if (segments[0] === 'namespaces' && segments.length >= 2) {
    const namespaceName = segments[1];
    const afterNamespace = segments.slice(2);

    // Namespace object subresources: /namespaces/{name}/status|finalize
    if (
      afterNamespace.length === 1 &&
      NAMESPACE_SUBRESOURCES.has(afterNamespace[0])
    ) {
      return {
        resourceType: 'namespaces',
        namespace: undefined,
        subresource: afterNamespace[0],
        hasResourceName: true,
      };
    }

    if (afterNamespace.length === 0) {
      // /namespaces/{ns} — GET of a Namespace object
      return {
        resourceType: 'namespaces',
        namespace: undefined,
        subresource: undefined,
        hasResourceName: true,
      };
    }

    // Namespace-scoped child resource under /namespaces/{ns}/...
    const resourceType = afterNamespace[0];
    const hasResourceName = afterNamespace.length >= 2;
    const subresource =
      afterNamespace.length >= 3 ? afterNamespace[2] : undefined;

    return {
      resourceType,
      namespace: namespaceName,
      subresource,
      hasResourceName,
    };
  }

  if (segments[0] === 'namespaces' && segments.length === 1) {
    // /namespaces — list Namespace objects
    return {
      resourceType: 'namespaces',
      namespace: undefined,
      subresource: undefined,
      hasResourceName: false,
    };
  }

  const resourceType = segments[0];
  const hasResourceName = segments.length >= 2;
  const subresource = segments.length >= 3 ? segments[2] : undefined;

  return {
    resourceType,
    namespace: undefined,
    subresource,
    hasResourceName,
  };
}

/**
 * Whether a watch query parameter value is true, matching Kubernetes'
 * boolean decoder: the first value is true unless it is `false` or `0`.
 */
function isWatchQueryEnabled(queryString: string): boolean {
  const params = new URLSearchParams(queryString);
  const values = params.getAll('watch');
  if (values.length === 0) {
    return false;
  }
  const first = values[0].toLocaleLowerCase('en-US');
  return first !== 'false' && first !== '0';
}

/**
 * Maps HTTP method + context to a Kubernetes API verb.
 * Returns undefined for unsupported methods so callers can fail closed.
 *
 * `?watch=` only converts unnamed collection GETs to watch — the same rule
 * as Kubernetes RequestInfo. Named resource GETs stay `get`.
 */
function resolveVerb(
  method: string,
  hasResourceName: boolean,
  queryString?: string,
): string | undefined {
  if (
    method === 'GET' &&
    !hasResourceName &&
    queryString &&
    isWatchQueryEnabled(queryString)
  ) {
    return 'watch';
  }

  switch (method) {
    case 'GET':
    case 'HEAD':
      return hasResourceName ? 'get' : 'list';
    case 'POST':
      return 'create';
    case 'PUT':
      return 'update';
    case 'PATCH':
      return 'patch';
    case 'DELETE':
      return hasResourceName ? 'delete' : 'deletecollection';
    default:
      return undefined;
  }
}

/**
 * Maps a K8s verb + subresource to a high-level action category.
 */
function resolveAction(
  verb: string,
  subresource: string | undefined,
): KubernetesAction {
  // Path-prefix /proxy/... is always a tunneled connection.
  if (verb === 'proxy') {
    return 'exec';
  }

  if (subresource && EXEC_SUBRESOURCES.has(subresource)) {
    return 'exec';
  }

  // Read-only subresources (e.g. log) stay read regardless of method.
  if (subresource && READ_SUBRESOURCES.has(subresource)) {
    return 'read';
  }

  switch (verb) {
    case 'get':
    case 'list':
    case 'watch':
      return 'read';
    case 'create':
    case 'update':
    case 'patch':
      return 'write';
    case 'delete':
    case 'deletecollection':
      return 'delete';
    default:
      // Should be unreachable — parseKubernetesPath rejects unknown verbs.
      return 'write';
  }
}
