/*
 * Copyright 2021 The Backstage Authors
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

import { ReactNode } from 'react';
import Box from '@material-ui/core/Box';
import Chip from '@material-ui/core/Chip';
import ListItemIcon from '@material-ui/core/ListItemIcon';
import ListItemText from '@material-ui/core/ListItemText';
import Typography from '@material-ui/core/Typography';
import { makeStyles } from '@material-ui/core/styles';
import { Link } from '@backstage/core-components';
import {
  IndexableDocument,
  ResultHighlight,
} from '@backstage/plugin-search-common';
import { HighlightedSearchResultText } from '@backstage/plugin-search-react';
import { catalogTranslationRef } from '../../alpha/translation';
import { useTranslationRef } from '@backstage/frontend-plugin-api';

/** @public */
export type CatalogSearchResultListItemClassKey =
  | 'item'
  | 'flexContainer'
  | 'itemText'
  | 'chipLabel';

const useStyles = makeStyles(
  {
    item: {
      display: 'flex',
    },
    flexContainer: {
      flexWrap: 'wrap',
    },
    itemText: {
      width: '100%',
      wordBreak: 'break-all',
      marginBottom: '1rem',
    },
    chipLabel: {
      maxWidth: '280px',
      display: 'inline-block',
      overflow: 'hidden',
      textOverflow: 'ellipsis',
      whiteSpace: 'nowrap',
    },
  },
  { name: 'CatalogSearchResultListItem' },
);

/**
 * Props for {@link CatalogSearchResultListItem}.
 *
 * @public
 */
export interface CatalogSearchResultListItemProps {
  icon?: ReactNode | ((result: IndexableDocument) => ReactNode);
  result?: IndexableDocument;
  highlight?: ResultHighlight;
  rank?: number;
  lineClamp?: number;
}

const HIDDEN_MATCH_FIELDS = new Set([
  'title',
  'text',
  'location',
  'kind',
  'type',
  'lifecycle',
  'owner',
]);

const SYSTEM_FIELD_PREFIXES = [
  'authorization.',
  'annotations.backstage.io/',
  'labels.backstage.io/',
];

const matchFieldLabel = (field: string): string => {
  if (field.startsWith('annotations.') || field.startsWith('labels.')) {
    return field.slice(field.indexOf('.') + 1);
  }
  if (field.startsWith('links.')) {
    return 'link';
  }
  if (field === 'tags') {
    return 'tag';
  }
  return field;
};

const getMatchedFields = (highlight?: ResultHighlight): string[] => {
  return Object.entries(highlight?.fields ?? {}).reduce<string[]>(
    (fields, [field, excerpt]) => {
      if (
        excerpt &&
        !HIDDEN_MATCH_FIELDS.has(field) &&
        !field.endsWith('.keyword') &&
        !SYSTEM_FIELD_PREFIXES.some(prefix => field.startsWith(prefix))
      ) {
        fields.push(field);
      }
      return fields;
    },
    [],
  );
};

/** @public */
export function CatalogSearchResultListItem(
  props: CatalogSearchResultListItemProps,
) {
  const result = props.result as any;
  const highlight = props.highlight as ResultHighlight;

  const classes = useStyles();
  const { t } = useTranslationRef(catalogTranslationRef);

  const matchedFields = getMatchedFields(highlight);

  if (!result) return null;

  return (
    <div className={classes.item}>
      {props.icon && (
        <ListItemIcon>
          {typeof props.icon === 'function' ? props.icon(result) : props.icon}
        </ListItemIcon>
      )}
      <div className={classes.flexContainer}>
        <ListItemText
          className={classes.itemText}
          primaryTypographyProps={{ variant: 'h6' }}
          primary={
            <Link noTrack to={result.location}>
              {highlight?.fields.title ? (
                <HighlightedSearchResultText
                  text={highlight.fields.title}
                  preTag={highlight.preTag}
                  postTag={highlight.postTag}
                />
              ) : (
                result.title
              )}
            </Link>
          }
          secondary={
            <Typography
              component="span"
              style={{
                display: '-webkit-box',
                WebkitBoxOrient: 'vertical',
                WebkitLineClamp: props.lineClamp,
                overflow: 'hidden',
              }}
              color="textSecondary"
              variant="body2"
            >
              {highlight?.fields.text ? (
                <HighlightedSearchResultText
                  text={highlight.fields.text}
                  preTag={highlight.preTag}
                  postTag={highlight.postTag}
                />
              ) : (
                result.text
              )}
            </Typography>
          }
        />
        <Box>
          {result.kind && (
            <Chip
              label={`${t('searchResultItem.kind')}: ${result.kind}`}
              size="small"
            />
          )}
          {result.type && (
            <Chip
              label={`${t('searchResultItem.type')}: ${result.type}`}
              size="small"
            />
          )}
          {result.lifecycle && (
            <Chip
              label={`${t('searchResultItem.lifecycle')}: ${result.lifecycle}`}
              size="small"
            />
          )}
          {result.owner && (
            <Chip
              label={`${t('searchResultItem.owner')}: ${result.owner}`}
              size="small"
            />
          )}
          {matchedFields.map(field => (
            <Chip
              key={field}
              classes={{ label: classes.chipLabel }}
              label={
                <>
                  {matchFieldLabel(field)}:{' '}
                  <HighlightedSearchResultText
                    text={highlight.fields[field]}
                    preTag={highlight.preTag}
                    postTag={highlight.postTag}
                  />
                </>
              }
              size="small"
              variant="outlined"
              color="primary"
            />
          ))}
        </Box>
      </div>
    </div>
  );
}
