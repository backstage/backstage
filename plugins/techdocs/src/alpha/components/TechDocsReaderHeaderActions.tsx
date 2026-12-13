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

import { ReactNode } from 'react';
import { CompoundEntityRef } from '@backstage/catalog-model';
import { ButtonLink } from '@backstage/ui';
import { RiCodeLine } from '@remixicon/react';
import { TechDocsReaderSearch } from './TechDocsReaderSearch';

export type TechDocsReaderHeaderActionsProps = {
  entityRef: CompoundEntityRef;
  withSearch?: boolean;
  searchResultUrlMapper?: (url: string) => string;
  showSourceLink?: boolean;
  sourceLink?: string;
  headerAddons?: ReactNode;
  searchClassName?: string;
};

export const TechDocsReaderHeaderActions = (
  props: TechDocsReaderHeaderActionsProps,
) => {
  const {
    entityRef,
    withSearch = true,
    searchResultUrlMapper,
    showSourceLink,
    sourceLink,
    headerAddons,
    searchClassName,
  } = props;

  const search = withSearch ? (
    <TechDocsReaderSearch
      entityId={entityRef}
      searchResultUrlMapper={searchResultUrlMapper}
    />
  ) : null;

  return (
    <>
      {search &&
        (searchClassName ? (
          <div className={searchClassName}>{search}</div>
        ) : (
          search
        ))}
      {showSourceLink && sourceLink && (
        <ButtonLink
          href={sourceLink}
          target="_blank"
          rel="noopener noreferrer"
          variant="secondary"
          size="small"
          iconStart={<RiCodeLine />}
          aria-label="View source"
        />
      )}
      {headerAddons}
    </>
  );
};
