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

import { useRouteRefParams } from '@backstage/core-plugin-api';
import { usePageTitle } from '@backstage/frontend-plugin-api';
import {
  entityRouteRef,
  useAsyncEntity,
  useEntityPresentation,
} from '@backstage/plugin-catalog-react';

/**
 * The entity name replaces the entity page's document title segment, and the
 * selected entity content adds its own title as a segment below it.
 */
export function EntityDocumentTitle() {
  const routeParams = useRouteRefParams(entityRouteRef);
  const { entity } = useAsyncEntity();
  const presentation = useEntityPresentation(entity ?? routeParams);
  usePageTitle(presentation.primaryTitle);
  return null;
}
