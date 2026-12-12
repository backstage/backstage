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
  appLanguageApiRef,
  AppNode,
  errorApiRef,
  TranslationRefTuple,
  translationApiRef,
  useApi,
} from '@backstage/frontend-plugin-api';
import { useNodeTitle, useTranslatedTitles } from '@internal/frontend';

// The plain title is used until the translation is ready
function useTranslatedTitle(
  title: string,
  translation?: TranslationRefTuple<undefined>,
): string {
  const titles = useTranslatedTitles({
    translationApi: useApi(translationApiRef),
    languageApi: useApi(appLanguageApiRef),
    errorApi: useApi(errorApiRef),
    selections: [translation],
  });
  return titles?.[0] ?? title;
}

/**
 * Adds the title of an entity content as the default document title segment
 * of its node, below the entity. The content can replace it with
 * `usePageTitle`, and add segments below it with `useNestedPageTitle`.
 *
 * @internal
 */
export function EntityContentTitle(props: {
  node: AppNode;
  title: string;
  translation?: TranslationRefTuple<undefined>;
}) {
  useNodeTitle(
    props.node,
    useTranslatedTitle(props.title, props.translation),
    'default',
  );
  return null;
}
