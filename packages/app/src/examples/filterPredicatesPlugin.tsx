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
  createFrontendPlugin,
  createRouteRef,
  PageBlueprint,
} from '@backstage/frontend-plugin-api';
import FilterListIcon from '@material-ui/icons/FilterList';

const rootRouteRef = createRouteRef();

const FilterPredicatesPage = PageBlueprint.make({
  params: {
    path: '/filter-predicates',
    routeRef: rootRouteRef,
    title: 'Filter Predicates',
    icon: <FilterListIcon />,
    loader: () =>
      import('./FilterPredicatesPlayground').then(m => (
        <m.FilterPredicatesPlayground />
      )),
  },
});

/**
 * A playground page for trying out the filter predicate editor against a
 * fixed set of sample entities.
 */
export const filterPredicatesPlugin = createFrontendPlugin({
  pluginId: 'filter-predicates-playground',
  title: 'Filter Predicates',
  icon: <FilterListIcon />,
  routes: { root: rootRouteRef },
  extensions: [FilterPredicatesPage],
});
