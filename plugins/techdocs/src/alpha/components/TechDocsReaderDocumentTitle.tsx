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

import { useParams } from 'react-router-dom';
import { stringifyEntityRef } from '@backstage/catalog-model';
import { useApiHolder } from '@backstage/core-plugin-api';
import {
  useNestedPageTitle,
  usePageTitle,
} from '@backstage/frontend-plugin-api';
import { entityPresentationApiRef } from '@backstage/plugin-catalog-react';
import { useTechDocsReaderPage } from '@backstage/plugin-techdocs-react';
import { getDocPathTitles } from '../../hooks/useTechDocsReaderHeaderData';

/**
 * Sets the document title of the reader page: the entity names the page, and
 * the documentation page currently shown is added below it. Rendered whether
 * or not the header is shown.
 */
export function TechDocsReaderDocumentTitle() {
  const { '*': path = '' } = useParams();
  const {
    entityRef,
    metadata: { value: metadata },
    entityMetadata: { value: entityMetadata },
  } = useTechDocsReaderPage();
  // The entity presentation API is optional here, so that the reader works
  // without it when the header is not shown
  const entityPresentationApi = useApiHolder().get(entityPresentationApiRef);

  const shown = Boolean(metadata && entityMetadata);
  const entityTitle = shown
    ? entityPresentationApi?.forEntity(stringifyEntityRef(entityRef)).snapshot
        .primaryTitle ?? entityRef.name
    : undefined;
  const docPageTitle = shown ? getDocPathTitles(path).at(-1) : undefined;

  usePageTitle(entityTitle);
  useNestedPageTitle(docPageTitle);
  return null;
}
