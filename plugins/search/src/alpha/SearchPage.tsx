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

import Grid from '@material-ui/core/Grid';
import Paper from '@material-ui/core/Paper';
import { makeStyles, Theme } from '@material-ui/core/styles';
import {
  CatalogIcon,
  Content,
  useSidebarPinState,
} from '@backstage/core-components';
import { useApi } from '@backstage/core-plugin-api';
import { configApiRef } from '@backstage/frontend-plugin-api';
import {
  catalogApiRef,
  CATALOG_FILTER_EXISTS,
} from '@backstage/plugin-catalog-react';
import { ReactElement, useMemo } from 'react';
import { useEntityFacet } from '@backstage/plugin-catalog-react/alpha';
import { SearchResult } from '@backstage/plugin-search-common';
import {
  DefaultResultListItem,
  SearchBar,
  SearchContextProvider,
  SearchFilter,
  SearchPagination,
  SearchResult as SearchResults,
  SearchResultPager,
  useSearch,
  SearchFilterComponentProps,
} from '@backstage/plugin-search-react';
import {
  type SearchFilterExtensionComponent,
  type SearchFilterResultTypeBlueprintParams,
  type SearchResultItemExtensionComponent,
  type SearchResultItemExtensionPredicate,
} from '@backstage/plugin-search-react/alpha';
import { SearchType } from '../components/SearchType';
import { UrlUpdater } from '../components/SearchPage/SearchPage';

const useSearchPageStyles = makeStyles((theme: Theme) => ({
  filter: {
    '& + &': {
      marginTop: theme.spacing(2.5),
    },
  },
  filters: {
    padding: theme.spacing(2),
    marginTop: theme.spacing(2),
  },
}));

export interface SearchPageProps {
  noTrack: boolean;
  items: Array<{
    predicate?: SearchResultItemExtensionPredicate;
    component: SearchResultItemExtensionComponent;
  }>;
  resultTypes: SearchFilterResultTypeBlueprintParams[];
  searchFilters: SearchFilterExtensionComponent[];
}

// A filter with the values of a catalog facet, sorted by value. Uses remembered
// values right away when there are any, so the filter does not wait for the
// catalog. The facet only loads while the filter is shown.
function CatalogFacetFilter(
  props: Omit<SearchFilterComponentProps, 'values'> & {
    facet: string;
    component: (props: SearchFilterComponentProps) => ReactElement;
  },
) {
  const { facet, component: Filter, ...rest } = props;
  const { values } = useEntityFacet(facet);
  const names = useMemo(() => (values ?? []).map(v => v.value), [values]);
  return <Filter {...rest} values={names} />;
}

function SearchPageContent(props: SearchPageProps) {
  const getResultItemComponent = (result: SearchResult) =>
    props.items.find(item => item.predicate?.(result))?.component ??
    DefaultResultListItem;

  const classes = useSearchPageStyles();
  const { isMobile } = useSidebarPinState();
  const { types } = useSearch();
  const catalogApi = useApi(catalogApiRef);
  const configApi = useApi(configApiRef);

  return (
    <Content>
      <Grid container direction="row">
        <Grid item xs={12}>
          <SearchBar debounceTime={100} />
        </Grid>
        {!isMobile && (
          <Grid item xs={3}>
            <SearchType.Accordion
              name="Result Type"
              defaultValue={configApi.getOptionalString('search.defaultType')}
              showCounts
              types={[
                {
                  value: 'software-catalog',
                  name: 'Software Catalog',
                  icon: <CatalogIcon />,
                },
              ].concat(props.resultTypes)}
            />
            <Paper className={classes.filters}>
              {types.includes('techdocs') && (
                <SearchFilter.Select
                  className={classes.filter}
                  label="Entity"
                  name="name"
                  values={async () => {
                    const { items } = await catalogApi.getEntities({
                      fields: ['metadata.name'],
                      filter: {
                        'metadata.annotations.backstage.io/techdocs-ref':
                          CATALOG_FILTER_EXISTS,
                      },
                    });

                    const names = items.map(entity => entity.metadata.name);
                    names.sort();
                    return names;
                  }}
                />
              )}
              <CatalogFacetFilter
                component={SearchFilter.Select}
                facet="kind"
                className={classes.filter}
                label="Kind"
                name="kind"
              />
              <CatalogFacetFilter
                component={SearchFilter.Checkbox}
                facet="spec.lifecycle"
                className={classes.filter}
                label="Lifecycle"
                name="lifecycle"
              />
              {props.searchFilters.map((SearchFilterComponent, index) => (
                <SearchFilterComponent key={index} className={classes.filter} />
              ))}
            </Paper>
          </Grid>
        )}
        <Grid item xs>
          <SearchPagination />
          <SearchResults>
            {({ results }) => (
              <>
                {results.map((result, index) => {
                  const { document, ...rest } = result;
                  const SearchResultListItem = getResultItemComponent(result);
                  return (
                    <SearchResultListItem
                      {...rest}
                      key={index}
                      result={document}
                      noTrack={props.noTrack}
                    />
                  );
                })}
              </>
            )}
          </SearchResults>
          <SearchResultPager />
        </Grid>
      </Grid>
    </Content>
  );
}

export function SearchPage(props: SearchPageProps) {
  return (
    <SearchContextProvider>
      <UrlUpdater />
      <SearchPageContent {...props} />
    </SearchContextProvider>
  );
}
