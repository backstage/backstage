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
import { createTranslationRef } from '@backstage/frontend-plugin-api';

/**
 * Translation reference for the app visualizer plugin.
 *
 * @public
 */
export const appVisualizerTranslationRef = createTranslationRef({
  id: 'app-visualizer',
  messages: {
    page: {
      title: 'Visualizer',
    },
    treeTab: {
      title: 'Tree',
    },
    detailedTab: {
      title: 'Detailed',
    },
    textTab: {
      title: 'Text',
    },
  },
});
