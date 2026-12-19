/*
 * Copyright 2024 The Backstage Authors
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

export * from './blueprints';
export * from './converters';
import { catalogReactTranslationRef as _catalogReactTranslationRef } from '../translation';

/**
 * @alpha
 * @deprecated Import from `@backstage/plugin-catalog-react` instead.
 */
export const catalogReactTranslationRef = _catalogReactTranslationRef;
export { isOwnerOf } from '../utils/isOwnerOf';
export { useEntityPermission } from '../hooks/useEntityPermission';
export * from '../components/EntityTable/TitleColumn';
export * from '../components/EntityDataTable';
export * from '../components/EntityRelationCard';
export * from '../components/EntitySelectionPicker';
