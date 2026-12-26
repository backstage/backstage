/*
 * Copyright 2020 The Backstage Authors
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
  ANNOTATION_EDIT_URL,
  ANNOTATION_VIEW_URL,
  Entity,
  RELATION_OWNED_BY,
  RELATION_PART_OF,
  stringifyEntityRef,
} from '@backstage/catalog-model';
import {
  CodeSnippet,
  Table,
  TableColumn,
  TableProps,
  WarningPanel,
} from '@backstage/core-components';
import {
  entityPresentationApiRef,
  entityPresentationSnapshot,
  getEntityRelations,
  useEntityList,
  useStarredEntities,
  type EntityPresentationApi,
} from '@backstage/plugin-catalog-react';
import CircularProgress from '@material-ui/core/CircularProgress';
import Typography from '@material-ui/core/Typography';
import Edit from '@material-ui/icons/Edit';
import OpenInNew from '@material-ui/icons/OpenInNew';
import { capitalize, sortBy } from 'lodash';
import pluralize from 'pluralize';
import { ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { columnFactories } from './columns';
import { CatalogTableColumnsFunc, CatalogTableRow } from './types';
import { OffsetPaginatedCatalogTable } from './OffsetPaginatedCatalogTable';
import { CursorPaginatedCatalogTable } from './CursorPaginatedCatalogTable';
import { defaultCatalogTableColumnsFunc } from './defaultCatalogTableColumnsFunc';
import { useApiHolder } from '@backstage/core-plugin-api';
import {
  appLanguageApiRef,
  useTranslationRef,
} from '@backstage/core-plugin-api/alpha';
import { catalogTranslationRef } from '../../alpha/translation';
import { FavoriteToggleIcon } from '@backstage/core-components';

const BUILTIN_KIND_TRANSLATION_KEYS = {
  api: 'catalogTable.kinds.api',
  component: 'catalogTable.kinds.component',
  domain: 'catalogTable.kinds.domain',
  group: 'catalogTable.kinds.group',
  location: 'catalogTable.kinds.location',
  resource: 'catalogTable.kinds.resource',
  system: 'catalogTable.kinds.system',
  template: 'catalogTable.kinds.template',
  user: 'catalogTable.kinds.user',
} as const;

const TITLE_TRANSLATION_KEYS = {
  all: 'catalogTable.title.all',
  owned: 'catalogTable.title.owned',
  starred: 'catalogTable.title.starred',
} as const;

/**
 * Props for {@link CatalogTable}.
 *
 * @public
 */
export interface CatalogTableProps {
  columns?: TableColumn<CatalogTableRow>[] | CatalogTableColumnsFunc;
  actions?: TableProps<CatalogTableRow>['actions'];
  tableOptions?: TableProps<CatalogTableRow>['options'];
  emptyContent?: ReactNode;
  /**
   * A static title to use for the table. If not provided, a title will be
   * generated based on the current Kind and Type filters and total number of items.
   */
  title?: string;
  subtitle?: string;
}

const sortEntities = (entities: Entity[], api?: EntityPresentationApi) => {
  return sortBy(
    entities,
    e =>
      entityPresentationSnapshot(e, { defaultKind: 'Component' }, api)
        .primaryTitle,
  );
};

/**
 * CatalogTable is a wrapper around the Table component that is pre-configured
 * to display catalog entities.
 *
 * @remarks
 *
 * See {@link https://backstage.io/docs/features/software-catalog/catalog-customization}
 *
 * @public
 */
export const CatalogTable = Object.assign(
  (props: CatalogTableProps) => {
    const {
      columns = defaultCatalogTableColumnsFunc,
      tableOptions,
      subtitle,
      emptyContent,
    } = props;
    const { isStarredEntity, toggleStarredEntity } = useStarredEntities();
    const apis = useApiHolder();
    const entityPresentationApi = apis.get(entityPresentationApiRef);
    const entityListContext = useEntityList();

    const {
      loading,
      error,
      entities,
      filters,
      pageInfo,
      totalItems,
      totalItemsLoading,
      paginationMode,
    } = entityListContext;

    // Track whether we've ever received data. The full-table spinner should
    // only show on the truly initial load — not when a filter change
    // empties the client-side entity list before the backend responds.
    const hasHadData = useRef(false);
    if (entities.length > 0) {
      hasHadData.current = true;
    }
    const isLoading = loading && !hasHadData.current;

    const tableColumns = useMemo(
      () =>
        typeof columns === 'function' ? columns(entityListContext) : columns,
      [columns, entityListContext],
    );
    const { t } = useTranslationRef(catalogTranslationRef);
    const languageApi = apis.get(appLanguageApiRef);
    const [language, setLanguage] = useState(
      () => languageApi?.getLanguage().language ?? 'en',
    );

    useEffect(() => {
      if (!languageApi) {
        return undefined;
      }
      setLanguage(languageApi.getLanguage().language);
      const subscription = languageApi
        .language$()
        .subscribe(({ language: nextLanguage }) => {
          setLanguage(nextLanguage);
        });
      return () => subscription.unsubscribe();
    }, [languageApi]);

    if (error) {
      return (
        <div>
          <WarningPanel
            severity="error"
            title={t('catalogTable.warningPanelTitle')}
          >
            <CodeSnippet language="text" text={error.toString()} />
          </WarningPanel>
        </div>
      );
    }

    const defaultActions: TableProps<CatalogTableRow>['actions'] = [
      ({ entity }) => {
        const url = entity.metadata.annotations?.[ANNOTATION_VIEW_URL];
        const title = t('catalogTable.viewActionTitle');

        return {
          icon: () => (
            <>
              <Typography variant="srOnly">{title}</Typography>
              <OpenInNew fontSize="small" />
            </>
          ),
          tooltip: title,
          disabled: !url,
          onClick: () => {
            if (!url) return;
            window.open(url, '_blank');
          },
        };
      },
      ({ entity }) => {
        const url = entity.metadata.annotations?.[ANNOTATION_EDIT_URL];
        const title = t('catalogTable.editActionTitle');

        return {
          icon: () => (
            <>
              <Typography variant="srOnly">{title}</Typography>
              <Edit fontSize="small" />
            </>
          ),
          tooltip: title,
          disabled: !url,
          onClick: () => {
            if (!url) return;
            window.open(url, '_blank');
          },
        };
      },
      ({ entity }) => {
        const isStarred = isStarredEntity(entity);
        const title = isStarred
          ? t('catalogTable.unStarActionTitle')
          : t('catalogTable.starActionTitle');

        return {
          cellStyle: { paddingLeft: '1em' },
          icon: () => <FavoriteToggleIcon isFavorite={isStarred} />,
          tooltip: title,
          onClick: () => toggleStarredEntity(entity),
        };
      },
    ];

    // Derive the title's kind label from the displayed entities so the
    // title stays consistent with the rows during filter transitions.
    // Use the filter's label when it matches (it has proper casing),
    // otherwise fall back to the entity's kind field directly.
    const displayedKind = entities[0]?.kind ?? filters.kind?.value;
    const displayedKindLabel =
      displayedKind?.toLowerCase() === filters.kind?.value?.toLowerCase()
        ? filters.kind?.label || ''
        : displayedKind || '';
    const currentType = filters.type?.value || '';
    // Show the count as long as we have one. Hide it only when new rows
    // have arrived but the count hasn't caught up yet — at that point
    // the old count would be wrong for the new data.
    const countIsStale = !loading && totalItemsLoading;
    const hasCount = typeof totalItems === 'number' && !countIsStale;
    const somethingIsLoading = loading || totalItemsLoading;
    // TODO(timbonicus): remove the title from the CatalogTable once using EntitySearchBar
    const normalizedKind = displayedKind?.toLowerCase();
    const baseKindLabel =
      normalizedKind && normalizedKind in BUILTIN_KIND_TRANSLATION_KEYS
        ? t(
            BUILTIN_KIND_TRANSLATION_KEYS[
              normalizedKind as keyof typeof BUILTIN_KIND_TRANSLATION_KEYS
            ],
          )
        : displayedKindLabel;
    // pluralize is English-only; non-English locales rely on i18n plural forms.
    const isEnglish = language === 'en' || language.startsWith('en-');
    const resolvedKindLabel =
      isEnglish && baseKindLabel ? pluralize(baseKindLabel) : baseKindLabel;
    const kindsLabel = [currentType, resolvedKindLabel]
      .filter(Boolean)
      .join(' ');
    const userFilter = filters.user?.value;
    const filterKey = !userFilter ? 'all' : userFilter;
    let defaultTitle: string;
    if (filterKey in TITLE_TRANSLATION_KEYS) {
      const titleKey =
        TITLE_TRANSLATION_KEYS[
          filterKey as keyof typeof TITLE_TRANSLATION_KEYS
        ];
      const translatedTitle = t(titleKey, {
        kind: kindsLabel,
        count: hasCount ? totalItems : 0,
      });
      defaultTitle = (
        hasCount
          ? translatedTitle
          : translatedTitle.replace(/\s*\(\s*0\s*\)/, '')
      )
        .replace(/\s+/g, ' ')
        .trim();
    } else {
      const customFilterTitle = [capitalize(userFilter), kindsLabel]
        .filter(Boolean)
        .join(' ');
      defaultTitle = hasCount
        ? `${customFilterTitle} (${totalItems})`
        : customFilterTitle;
    }
    const titleBase = props.title || defaultTitle;
    const title = props.title ? (
      titleBase
    ) : (
      <span
        style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5em' }}
      >
        {titleBase}
        {somethingIsLoading && !isLoading && (
          <CircularProgress size="0.8em" data-testid="loading-indicator" />
        )}
      </span>
    );

    const actions = props.actions || defaultActions;
    const options: TableProps['options'] = {
      actionsColumnIndex: -1,
      loadingType: 'linear' as const,
      showEmptyDataSourceMessage: !isLoading,
      padding: 'dense' as const,
      ...tableOptions,
    };

    if (paginationMode === 'cursor') {
      return (
        <CursorPaginatedCatalogTable
          columns={tableColumns}
          emptyContent={emptyContent}
          isLoading={isLoading}
          title={title}
          actions={actions}
          subtitle={subtitle}
          options={options}
          data={entities.map(e => toEntityRow(e, entityPresentationApi))}
          next={pageInfo?.next}
          prev={pageInfo?.prev}
        />
      );
    } else if (paginationMode === 'offset') {
      return (
        <OffsetPaginatedCatalogTable
          columns={tableColumns}
          emptyContent={emptyContent}
          isLoading={isLoading}
          title={title}
          actions={actions}
          subtitle={subtitle}
          options={options}
          data={entities.map(e => toEntityRow(e, entityPresentationApi))}
        />
      );
    }

    const rows = sortEntities(entities, entityPresentationApi).map(e =>
      toEntityRow(e, entityPresentationApi),
    );
    const pageSize = 20;
    const showPagination = rows.length > pageSize;

    return (
      <Table<CatalogTableRow>
        isLoading={isLoading}
        columns={tableColumns}
        options={{
          paging: showPagination,
          pageSize: pageSize,
          pageSizeOptions: [20, 50, 100],
          ...options,
        }}
        title={title}
        data={rows}
        actions={actions}
        subtitle={subtitle}
        emptyContent={emptyContent}
      />
    );
  },
  {
    columns: columnFactories,
    defaultColumnsFunc: defaultCatalogTableColumnsFunc,
  },
);

/**
 * A stable id lets the underlying table keep the same row elements across
 * re-renders instead of remounting every row.
 */
type CatalogTableRowWithId = CatalogTableRow & { id: string };

function toEntityRow(
  entity: Entity,
  api?: EntityPresentationApi,
): CatalogTableRowWithId {
  const partOfSystemRelations = getEntityRelations(entity, RELATION_PART_OF, {
    kind: 'system',
  });
  const ownedByRelations = getEntityRelations(entity, RELATION_OWNED_BY);
  const entityRef = stringifyEntityRef(entity);

  return {
    id: entityRef,
    entity,
    resolved: {
      // This name is here for backwards compatibility mostly; the
      // presentation of refs in the table should in general be handled with
      // EntityRefLink / EntityName components
      name: entityPresentationSnapshot(
        entity,
        { defaultKind: 'Component' },
        api,
      ).primaryTitle,
      entityRef,
      ownedByRelationsTitle: ownedByRelations
        .map(
          r =>
            entityPresentationSnapshot(r, { defaultKind: 'group' }, api)
              .primaryTitle,
        )
        .join(', '),
      ownedByRelations,
      partOfSystemRelationTitle: partOfSystemRelations
        .map(
          r =>
            entityPresentationSnapshot(r, { defaultKind: 'system' }, api)
              .primaryTitle,
        )
        .join(', '),
      partOfSystemRelations,
    },
  };
}
