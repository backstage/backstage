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

import { ActionsRegistryService } from '@backstage/backend-plugin-api/alpha';
import {
  CatalogModel,
  CatalogModelKind,
  CatalogModelAnnotationSummary,
  CatalogModelKindSummary,
  CatalogModelLabelSummary,
  CatalogModelRelationSummary,
  CatalogModelTagSummary,
  compileCatalogModel,
  defaultCatalogEntityModel,
} from '@backstage/catalog-model/alpha';
import {
  createZodV3FilterPredicateSchema,
  evaluateFilterPredicate,
  FilterPredicate,
} from '@backstage/filter-predicates';
import { JsonObject } from '@backstage/types';
import { ModelHolder } from '../model/ModelHolder';

// Every item of the model is matched against the query as one of these
// documents. Keys that appear in several documents have the same meaning in
// each of them, e.g. "kind" is always a kind name and "apiVersions" and
// "specTypes" are always the deduplicated versions and spec types that apply.
type KindQueryDocument = {
  type: 'kind';
  name: string;
  kind: string;
  singular: string;
  plural: string;
  apiVersions: string[];
  specTypes: string[];
  description: string;
};

type RelationQueryDocument = {
  type: 'relation';
  name: string;
  title: string;
  reverse: string;
  fromKind: string[];
  toKind: string[];
  description: string;
};

type MetadataQueryDocument = {
  type: 'annotation' | 'label' | 'tag';
  name: string;
  title?: string;
  description: string;
};

type QueryDocument =
  | KindQueryDocument
  | RelationQueryDocument
  | MetadataQueryDocument;

// Documents every key of each query document, so that the input description
// can not drift from the documents that the query is evaluated against
const QUERY_DOCUMENT_KEYS: {
  kind: Record<keyof KindQueryDocument, string>;
  relation: Record<keyof RelationQueryDocument, string>;
  'annotation | label | tag': Record<keyof MetadataQueryDocument, string>;
} = {
  kind: {
    type: '"kind"',
    name: 'kind name',
    kind: 'kind name',
    singular: 'string',
    plural: 'string',
    apiVersions: 'string[]',
    specTypes: 'string[]',
    description: 'string',
  },
  relation: {
    type: '"relation"',
    name: 'forward relation type',
    title: 'string',
    reverse: 'reverse relation type',
    fromKind: 'string[] of kind names',
    toKind: 'string[] of kind names',
    description: 'string',
  },
  'annotation | label | tag': {
    type: '"annotation" | "label" | "tag"',
    name: 'string',
    title: 'string (optional)',
    description: 'string',
  },
};

const QUERY_DESCRIPTION = `Optional predicate query that narrows the description to specific model items. Every kind, relation, annotation, label and tag is matched as a flat document, and only matching items are described. Keys shared between documents have the same meaning in each. The document shapes are:
${Object.entries(QUERY_DOCUMENT_KEYS)
  .map(
    ([name, keys]) =>
      `- ${name}: { ${Object.entries(keys)
        .map(([key, hint]) => `${key}: ${hint}`)
        .join(', ')} }`,
  )
  .join('\n')}
Examples:
- { "kind": "Component" } describes everything about the Component kind, including its JSON schemas
- { "type": "kind", "name": { "$in": ["Component", "API"] } }
- { "$any": [{ "type": "kind", "name": "Component" }, { "type": "relation", "fromKind": { "$contains": "Component" } }] }
- { "type": "annotation", "name": { "$hasPrefix": "github.com/" } }
If omitted, the full model is described.`;

const PREAMBLE = `# Catalog Model

The software catalog contains a few key concepts:

* Entities
  * rich objects with various kinds, with different schemas
  * can have relations between each other
* Locations
  * registered as type/target pairs
  * typically in the form of URLs that the catalog has been tasked with keeping track of

## Entities

The catalog contains entities of different kinds. Every entity is an object with
fields "kind", "apiVersion", "metadata", and optionally "spec" and "relations".

When querying the catalog you use dot path notation to address fields, e.g. "metadata.name".
When querying for entity relationships, prefer using relations over spec fields, e.g. the
special syntax "relations.ownedBy" instead of "spec.owner".

The unique identifying key for an entity is its so called entity reference (or entity ref
for short), on the form of "kind:namespace/name", e.g. "component:default/my-service".
These are always uniformly lowercased in the "en-US" locale.

`;

const METADATA_SECTION = `## Entity Metadata field

The "metadata" object field on all entities has the same static schema. Some common fields
there are:

* "name": The name of the entity. Must be unique within the catalog at any given point in time, for any given namespace + kind pair. This value is part of the technical identifier of the entity, and as such it will appear in URLs, database tables, entity references, and similar. It is subject to restrictions regarding what characters are allowed. If you want to use a different, more human readable string with fewer restrictions on it in user interfaces, see the "title" field below.
* "namespace" (default value: "default"): The namespace that the entity belongs to.
* "uid": A globally unique ID for the entity. This field can not be set by the user at creation time, and the server will reject an attempt to do so. The field will be populated in read operations. The field can (optionally) be specified when performing update or delete operations, but the server is free to reject requests that do so in such a way that it breaks semantics.
* "etag": An opaque string that changes for each update operation to any part of the entity, including metadata. This field can not be set by the user at creation time, and the server will reject an attempt to do so. The field will be populated in read operations. The field can (optionally) be specified when performing update or delete operations, and the server will then reject the operation if it does not match the current stored value.
* "title": A display name of the entity, to be presented in user interfaces instead of the name property, when available. This field is sometimes useful when the name is cumbersome or ends up being perceived as overly technical. The title generally does not have as stringent format requirements on it, so it may contain special characters and be more explanatory. Do keep it very short though, and avoid situations where a title can be confused with the name of another entity, or where two entities share a title. Note that this is only for display purposes, and may be ignored by some parts of the code. Entity references still always make use of the name property, not the title.
* "description": A short (typically relatively few words, on one line) description of the entity.
* "annotations": A map of annotations on the entity.
* "labels": A map of labels on the entity.
* "tags": A list of tags on the entity.
* "links": A list of links on the entity.
`;

/**
 * Lets users fetch a markdown formatted description of the catalog model. This
 * is useful for informing LLMs how to properly work with it.
 */
export const createGetCatalogModelDescriptionAction = ({
  modelHolder,
  actionsRegistry,
}: {
  modelHolder: ModelHolder | undefined;
  actionsRegistry: ActionsRegistryService;
}) => {
  actionsRegistry.register({
    name: 'get-catalog-model-description',
    title: 'Get a Catalog Model Description',
    description:
      'Returns a markdown formatted description of the current catalog model, including all registered entity kinds with their JSON schemas, annotations, labels, tags, and relations. Accepts an optional predicate query to narrow the description to specific items.',
    attributes: {
      destructive: false,
      readOnly: true,
      idempotent: true,
    },
    schema: {
      input: z =>
        z.object({
          query: createZodV3FilterPredicateSchema(z)
            .optional()
            .describe(QUERY_DESCRIPTION),
        }),
      output: z =>
        z.object({
          description: z
            .string()
            .describe(
              'Markdown description of the catalog model including entity kinds with their JSON schemas, and relations.',
            ),
        }),
    },
    action: async ({ input }) => {
      return {
        output: {
          description: describeCatalogModel(modelHolder?.model, input.query),
        },
      };
    },
  });
};

// Fields shared by all entities, which are described once instead of in every
// kind schema. The apiVersion of each schema is given in its heading, and the
// kind in the section of the kind.
const BASE_FIELDS = ['apiVersion', 'kind', 'metadata'];

// Compile the default model once (if needed) and cache it
let defaultModel: CatalogModel | undefined;

function getDefaultModel(): CatalogModel {
  if (!defaultModel) {
    defaultModel = compileCatalogModel([defaultCatalogEntityModel]);
  }
  return defaultModel;
}

// Descriptions of models, cached per model instance
const modelDescriptions = new WeakMap<CatalogModel, string>();

function describeCatalogModel(
  model: CatalogModel | undefined,
  query?: FilterPredicate,
): string {
  const resolvedModel = model ?? getDefaultModel();
  if (query) {
    return describeModel(resolvedModel, query);
  }
  let description = modelDescriptions.get(resolvedModel);
  if (!description) {
    description = describeModel(resolvedModel);
    modelDescriptions.set(resolvedModel, description);
  }
  return description;
}

function describeModel(model: CatalogModel, query?: FilterPredicate): string {
  if (!query) {
    return describeFullModel(model);
  }
  const matches = (doc: QueryDocument) => evaluateFilterPredicate(query, doc);

  const metadata = model.getMetadata();
  const annotations = metadata.annotations.filter(a =>
    matches(toMetadataDocument('annotation', a)),
  );
  const labels = metadata.labels.filter(l =>
    matches(toMetadataDocument('label', l)),
  );
  const tags = metadata.tags.filter(t => matches(toMetadataDocument('tag', t)));
  const kinds = model.listKinds().filter(k => matches(toKindDocument(k)));
  const relations = model
    .listRelations()
    .filter(r => matches(toRelationDocument(r)));

  const sections: string[] = [];
  if (annotations.length) {
    sections.push(annotations.map(describeAnnotation).join('\n'));
  }
  if (labels.length) {
    sections.push(labels.map(describeLabel).join('\n'));
  }
  if (tags.length) {
    sections.push(tags.map(describeTag).join('\n'));
  }
  if (kinds.length) {
    sections.push(`## Entity Kinds

The model contains the following entity kinds:

${kinds.map(k => describeKind(k, model)).join('\n')}`);
  }
  if (relations.length) {
    sections.push(`## Entity Relations

The model contains the following entity relations:

${relations.map(describeRelation).join('\n')}`);
  }
  if (!sections.length) {
    sections.push('No items in the catalog model matched the given query.');
  }

  const preamble = `${PREAMBLE}${METADATA_SECTION}`;

  return `${preamble.trimEnd()}

${sections.join('\n\n')}
`;
}

function describeFullModel(model: CatalogModel): string {
  return `${PREAMBLE}${METADATA_SECTION}
${model.getMetadata().annotations.map(describeAnnotation).join('\n')}
${model.getMetadata().labels.map(describeLabel).join('\n')}
${model.getMetadata().tags.map(describeTag).join('\n')}

## Entity Kinds

The model contains the following entity kinds. The JSON schemas of the kinds leave out
the "apiVersion", "kind" and "metadata" fields that are shared by all entities. The
"apiVersion" is given in the heading of each schema, and the "kind" by the entity kind
that it is listed under.

${model
  .listKinds()
  .map(k => describeKind(k, model))
  .join('\n')}

## Entity Relations

The model contains the following entity relations:

${model.listRelations().map(describeRelation).join('\n')}
`;
}

function toKindDocument(kind: CatalogModelKindSummary): KindQueryDocument {
  return {
    type: 'kind',
    name: kind.names.kind,
    kind: kind.names.kind,
    singular: kind.names.singular,
    plural: kind.names.plural,
    apiVersions: unique(kind.versions.map(v => v.apiVersion)),
    specTypes: unique(kind.versions.map(v => v.specType)),
    description: kind.description,
  };
}

function toRelationDocument(
  relation: CatalogModelRelationSummary,
): RelationQueryDocument {
  return {
    type: 'relation',
    name: relation.forward.type,
    title: relation.forward.title,
    reverse: relation.reverse.type,
    fromKind: relation.fromKind,
    toKind: relation.toKind,
    description: relation.description,
  };
}

function toMetadataDocument(
  type: MetadataQueryDocument['type'],
  item:
    | CatalogModelAnnotationSummary
    | CatalogModelLabelSummary
    | CatalogModelTagSummary,
): MetadataQueryDocument {
  return {
    type,
    name: item.name,
    title: item.title,
    description: item.description,
  };
}

// Deduplicates values while keeping their order, dropping undefined ones
function unique(values: Array<string | undefined>): string[] {
  return [...new Set(values.filter((v): v is string => v !== undefined))];
}

function describeKind(
  kind: CatalogModelKindSummary,
  model: CatalogModel,
): string {
  return `### Entity Kind "${kind.names.kind}"

* Singular in text: "${kind.names.singular}"
* Plural in text: "${kind.names.plural}"
* Versions:
${kind.versions
  .map(
    version =>
      `  * apiVersion: "${version.apiVersion}"${
        version.specType ? ` (spec.type: "${version.specType}")` : ''
      }`,
  )
  .join('\n')}

${kind.description}
${describeVersionSchemas(resolveVersionSchemas(kind, model))}`;
}

type VersionSchema = {
  apiVersion: string;
  specType?: string;
  schema: string;
  relationFields: string[];
};

// Removes the fields shared by all entities from a kind schema, since they are
// described separately and would otherwise be repeated for every kind
function omitBaseFields(schema: JsonObject): JsonObject {
  const { properties, required, ...rest } = schema;
  const result: JsonObject = { ...rest };
  if (
    properties &&
    typeof properties === 'object' &&
    !Array.isArray(properties)
  ) {
    const remaining = Object.fromEntries(
      Object.entries(properties).filter(
        ([name]) => !BASE_FIELDS.includes(name),
      ),
    );
    if (Object.keys(remaining).length) {
      result.properties = remaining;
    }
  }
  if (Array.isArray(required)) {
    const remaining = required.filter(
      name => typeof name !== 'string' || !BASE_FIELDS.includes(name),
    );
    if (remaining.length) {
      result.required = remaining;
    }
  }
  return result;
}

// Resolves the JSON schema of every version (and spec type) of a kind
function resolveVersionSchemas(
  kind: CatalogModelKindSummary,
  model: CatalogModel,
): VersionSchema[] {
  return kind.versions.flatMap(version => {
    const resolved = model.getKind({
      kind: kind.names.kind,
      apiVersion: version.apiVersion,
      spec: version.specType ? { type: version.specType } : undefined,
    });
    if (!resolved) {
      return [];
    }
    return [
      {
        schema: JSON.stringify(omitBaseFields(resolved.jsonSchema)),
        relationFields: resolved.relationFields.map(describeRelationField),
        apiVersion: version.apiVersion,
        specType: version.specType,
      },
    ];
  });
}

function describeVersionSchemas(versions: VersionSchema[]): string {
  const blocks = versions.map(version => {
    const label = `${version.apiVersion}${
      version.specType ? `; spec.type: "${version.specType}"` : ''
    }`;
    const relations = version.relationFields.length
      ? `\nRelation fields:\n\n${version.relationFields
          .map(f => `* ${f}`)
          .join('\n')}\n`
      : '';
    return `#### JSON Schema (${label})\n\n\`\`\`json\n${version.schema}\n\`\`\`\n${relations}`;
  });
  return blocks.length ? `\n${blocks.join('\n')}` : '';
}

function describeRelationField(
  field: CatalogModelKind['relationFields'][number],
): string {
  const details = [
    field.defaultKind ? `default kind: ${field.defaultKind}` : undefined,
    field.defaultNamespace === 'inherit'
      ? "default namespace: the entity's own"
      : undefined,
    field.defaultNamespace === 'default'
      ? 'default namespace: default'
      : undefined,
    field.allowedKinds?.length
      ? `allowed kinds: ${field.allowedKinds.join(', ')}`
      : undefined,
  ].filter(Boolean);
  return `"${field.path}": relation "${field.relation}"${
    details.length ? ` [${details.join('; ')}]` : ''
  }`;
}

function describeAnnotation(annotation: CatalogModelAnnotationSummary): string {
  const title = annotation.title ? `: ${annotation.title}` : '';
  return `### Annotation "${annotation.name}"${title}

${annotation.description}
`;
}

function describeLabel(label: CatalogModelLabelSummary): string {
  const title = label.title ? `: ${label.title}` : '';
  return `### Label "${label.name}"${title}

${label.description}
`;
}

function describeTag(tag: CatalogModelTagSummary): string {
  const title = tag.title ? `: ${tag.title}` : '';
  return `### Tag "${tag.name}"${title}

${tag.description}
`;
}

function describeRelation(relation: CatalogModelRelationSummary): string {
  return `### Relation "${relation.forward.type}": ${relation.forward.title}

* Reverse type: "${relation.reverse.type}": ${relation.reverse.title}

${relation.description}
`;
}
